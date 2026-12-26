import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

declare global {
  namespace Express {
    interface Request {
      uid?: string;
      authEmail?: string;
      authName?: string;
    }
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigRaw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf-8');
const firebaseConfig = JSON.parse(firebaseConfigRaw) as {
  projectId?: string;
};
const firebaseProjectId = firebaseConfig?.projectId;
if (!firebaseProjectId || firebaseProjectId === 'remixed-project-id') {
  throw new Error('Invalid or missing projectId in firebase-applet-config.json');
}

const firebaseAdminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseProjectId });
const firebaseAdminAuth = getAuth(firebaseAdminApp);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);

// 1) Coarse per-IP rate limiter (120 requests per minute) BEFORE token verification to shield against spoofed tokens
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const IP_RATE_LIMIT_MAX_REQUESTS = 120;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

const rateLimitCleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitStore.entries()) {
    if (now >= record.resetAt) {
      rateLimitStore.delete(ip);
    }
  }
}, RATE_LIMIT_WINDOW_MS);
if (typeof rateLimitCleanupTimer.unref === 'function') {
  rateLimitCleanupTimer.unref();
}

const ipRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  if (req.originalUrl === '/api/health' || req.path === '/api/health') {
    return next();
  }
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }

  if (entry.count >= IP_RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      error: 'تم تجاوز الحد المسموح من الطلبات في الدقيقة. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      code: 'RATE_LIMITED',
      retryAfterSec,
    });
  }

  entry.count += 1;
  return next();
};

// 2) Firebase ID token verification middleware (verifyIdToken requires no IAM)
const requireFirebaseAuth = async (req: Request, res: Response, next: NextFunction) => {
  if (req.originalUrl === '/api/health' || req.path === '/api/health') {
    return next();
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة',
      code: 'AUTH_REQUIRED',
    });
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return res.status(401).json({
      error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة',
      code: 'AUTH_REQUIRED',
    });
  }

  try {
    const decoded = await firebaseAdminAuth.verifyIdToken(idToken);
    req.uid = decoded.uid;
    req.authEmail = typeof decoded.email === 'string' ? decoded.email : undefined;
    req.authName = typeof decoded.name === 'string' ? decoded.name : undefined;
    return next();
  } catch (err: any) {
    console.error('Firebase token verification failed:', err?.code || err?.message || err);
    return res.status(401).json({
      error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة',
      code: 'AUTH_INVALID',
    });
  }
};

// 3) Per-UID rate limiter (30 requests per minute per authenticated req.uid) in a separate Map
const UID_RATE_LIMIT_MAX_REQUESTS = 30;
const uidRateLimitStore = new Map<string, { count: number; resetAt: number }>();

const uidRateLimitCleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [uid, record] of uidRateLimitStore.entries()) {
    if (now >= record.resetAt) {
      uidRateLimitStore.delete(uid);
    }
  }
}, RATE_LIMIT_WINDOW_MS);
if (typeof uidRateLimitCleanupTimer.unref === 'function') {
  uidRateLimitCleanupTimer.unref();
}

const uidRateLimiter = (req: Request, res: Response, next: NextFunction) => {
  if (req.originalUrl === '/api/health' || req.path === '/api/health') {
    return next();
  }
  const uid = req.uid;
  if (!uid) {
    return res.status(401).json({
      error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة',
      code: 'AUTH_REQUIRED',
    });
  }

  const now = Date.now();
  const entry = uidRateLimitStore.get(uid);

  if (!entry || now >= entry.resetAt) {
    uidRateLimitStore.set(uid, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }

  if (entry.count >= UID_RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    return res.status(429).json({
      error: 'تم تجاوز الحد المسموح من الطلبات في الدقيقة. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
      code: 'RATE_LIMITED',
      retryAfterSec,
    });
  }

  entry.count += 1;
  return next();
};

app.use('/api/ai', ipRateLimiter, requireFirebaseAuth, uidRateLimiter);
app.use('/api/db', ipRateLimiter, requireFirebaseAuth, uidRateLimiter);
app.use('/api/news', ipRateLimiter, requireFirebaseAuth, uidRateLimiter);

// Route-specific 15mb JSON parser for endpoints receiving base64 images/audio, registered BEFORE global 2mb limit
const largeMediaJsonParser = express.json({ limit: '15mb' });
app.use('/api/ai/solve', largeMediaJsonParser);
app.use('/api/ai/schedule', largeMediaJsonParser);
app.use('/api/ai/transcribe', largeMediaJsonParser);

app.use(express.json({ limit: '2mb' }));

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const aiTts = new GoogleGenAI({
  apiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Lightweight bounded LRU response cache for deterministic study explanations & motivation cards
const TEXT_CACHE_MAX_ENTRIES = 50;
const TEXT_CACHE_TTL_MS = 30 * 60 * 1000;
const textResponseCache = new Map<string, { value: string; cachedAt: number }>();

function getCachedTextResponse(key: string): string | null {
  const entry = textResponseCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt >= TEXT_CACHE_TTL_MS) {
    textResponseCache.delete(key);
    return null;
  }
  textResponseCache.delete(key);
  textResponseCache.set(key, entry);
  return entry.value;
}

function setCachedTextResponse(key: string, value: string): void {
  if (!value || !value.trim()) return;
  if (textResponseCache.size >= TEXT_CACHE_MAX_ENTRIES) {
    const oldestKey = textResponseCache.keys().next().value;
    if (oldestKey) textResponseCache.delete(oldestKey);
  }
  textResponseCache.set(key, { value, cachedAt: Date.now() });
}

// Convert legacy contents shapes cleanly to Interactions API input format
function normalizeToInteractionInput(contents: any): any {
  if (typeof contents === 'string') return contents;
  if (!Array.isArray(contents)) return String(contents ?? '');

  // Check if it's a multi-turn [{ role, parts }] array
  if (contents.length > 0 && contents[0] && typeof contents[0].role === 'string' && Array.isArray(contents[0].parts)) {
    return contents.map((turn: any) => {
      const blocks = (turn.parts || [])
        .map((p: any) => {
          if (p?.inlineData?.data) {
            return {
              type: 'image',
              mime_type: p.inlineData.mimeType || 'image/jpeg',
              data: p.inlineData.data,
            };
          }
          if (typeof p?.text === 'string' && p.text.length > 0) {
            return { type: 'text', text: p.text };
          }
          return null;
        })
        .filter(Boolean);
      return {
        type: turn.role === 'model' ? 'model_output' : 'user_input',
        content: blocks.length > 0 ? blocks : [{ type: 'text', text: '' }],
      };
    });
  }

  // Otherwise multimodal single-turn [{ inlineData }, { text }]
  const blocks = contents
    .map((part: any) => {
      if (part?.inlineData?.data) {
        return {
          type: 'image',
          mime_type: part.inlineData.mimeType || 'image/jpeg',
          data: part.inlineData.data,
        };
      }
      if (typeof part?.text === 'string') {
        return { type: 'text', text: part.text };
      }
      return null;
    })
    .filter(Boolean);

  return blocks.length > 0 ? blocks : '';
}

function extractInteractionCitations(interaction: any): Array<{ title: string; url: string }> {
  const results: Array<{ title: string; url: string }> = [];
  const seen = new Set<string>();
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];

  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            const url = ann?.url;
            if (ann?.type === 'url_citation' && typeof url === 'string' && /^https?:\/\//i.test(url) && !seen.has(url)) {
              seen.add(url);
              results.push({
                title: (ann.title && String(ann.title).trim()) || 'مصدر موثق',
                url,
              });
            }
          }
        }
      }
    } else if (step?.type === 'google_search_result' && Array.isArray(step.result)) {
      for (const res of step.result) {
        const url = res?.url;
        if (typeof url === 'string' && /^https?:\/\//i.test(url) && !seen.has(url)) {
          seen.add(url);
          results.push({
            title: (res.title && String(res.title).trim()) || 'مصدر موثق',
            url,
          });
        }
      }
    }
  }
  return results;
}

// Helper for compact, ultra-fast chat system prompt (reduces TTFT drastically while preserving accuracy)
function buildFastChatPrompt(opts: {
  academicYear?: string;
  stream?: string;
  studentName?: string;
  techBranch?: string;
  tone: 'algerian_darja' | 'simplified_fusha';
  responseStyle?: string;
  specialtyDirective: string;
  isGreeting?: boolean;
  isFatigued?: boolean;
  lastUserMsg?: string;
}) {
  const yearMap: Record<string, string> = {
    '3as_bac': '3 ثانوي بكالوريا الجزائر (BAC)',
    '2as': '2 ثانوي (2AS) الجزائر',
    '1as': '1 ثانوي (1AS) الجزائر',
    '4am_bem': '4 متوسط (BEM) الجزائر',
  };
  const yearLabel = yearMap[opts.academicYear || '3as_bac'] || 'بكالوريا الجزائر';
  const nameNote = opts.studentName ? `اسم الطالب: ${opts.studentName}.` : '';
  const styleNote =
    opts.responseStyle === 'professional'
      ? 'الأسلوب: أكاديمي فصيح منظم ودقيق.'
      : opts.responseStyle === 'drills'
      ? 'الأسلوب: اشرح ثم أضف سؤال تطبيق سريع.'
      : 'الأسلوب: مبسط وواضح وسهل الفهم.';
  const toneNote =
    opts.tone === 'simplified_fusha'
      ? 'اللغة: عربية فصحى مبسطة وسلسة.'
      : 'اللغة: عربية تعليمية واضحة ممزوجة بدارجة جزائرية مهذبة.';

  let extra = '';
  if (opts.isGreeting) {
    extra += '\n- الطالب يحييك فقط: رد بلطف واختصار واسأله بأي درس يبدأ اليوم دون خطب طويلة.';
  }
  if (opts.isFatigued) {
    extra += '\n- الطالب متعب أو قلق: واسه بدفء أخوي واقترح استراحة قصيرة ثم العودة بهدوء.';
  }

  return `أنت "طالب متفوّق"، مرشد أكاديمي ذكي لمنهاج ${yearLabel}. ${nameNote}
${opts.specialtyDirective}
- ${styleNote}
- ${toneNote}
- لا تستخدم عبارات فوقية مثل "يا بني" أو "يا تلميذي"؛ خاطبه بودّ كرفيق ذكي.
- أجب مباشرة وكاملاً من أول رسالة دون تسويف، واستخدم Markdown واضحاً وLaTeX ($...$ و $$...$$) للمعادلات.
- لا تخترع أي روابط URL وهمية؛ سيعرض النظام المصادر الحقيقية أسفل ردك تلقائياً.${extra}`;
}

// Helper to build realistic human educator prompt adapted to student's academic year, stream and explanation tone
function buildHumanEducatorPrompt(opts: {
  academicYear?: string;
  stream?: string;
  studentName?: string;
  mood?: string;
  roleSpecialty?: string;
  techBranch?: string;
  tone?: 'algerian_darja' | 'simplified_fusha';
}) {
  const yearLabels: { [key: string]: string } = {
    '3as_bac': 'السنة الثالثة ثانوي (مقبل على شهادة البكالوريا BAC - سنة الحصاد والمصير)',
    '2as': 'السنة الثانية ثانوي (مرحلة التأسيس وتثبيت التخصص للبكالوريا)',
    '1as': 'السنة الأولى ثانوي (الجذع المشترك والتوجيه والتأقلم مع الثانوي)',
    '4am_bem': 'السنة الرابعة متوسط (مقبل على شهادة التعليم المتوسط BEM)',
    'univ': 'الطور الجامعي (دراسات عليا وبحوث أكاديمية)',
  };

  const streamLabels: { [key: string]: string } = {
    scientific: 'شعبة علوم تجريبية (التركيز على الاستدلال العلمي والوثائق في علوم الطبيعة والحياة، الفيزياء والرياضيات — لا توجد تخصصات هندسة إطلاقاً)',
    math: 'شعبة الرياضيات (البرهان الرياضي الدقيق، التجرد، الجبر، الدوال، الميكانيك والفيزياء المتعمقة — لا توجد تخصصات هندسة إطلاقاً)',
    tech_math: 'شعبة تقني رياضي (الشعبة الوحيدة الحاوية لمادة التكنولوجيا والهندسة والتكامل مع الرياضيات والفيزياء)',
    management: 'شعبة تسيير واقتصاد (المحاسبة والمالية، الميزانيات، الاقتصاد والمناجمنت، والقانون والرياضيات التطبيقية)',
    literature: 'شعبة آداب وفلسفة (التحليل الفلسفي الجدلي والاستقصاء، البلاغة والنقد الأدبي، وقوة الحجج والأمثلة)',
    languages: 'شعبة لغات أجنبية (الترجمة، نقد النصوص، منهجية التقرير، والتمكن من اللغات الحية)',
    middle_school: 'التعليم المتوسط (BEM)',
  };

  const yearContext = yearLabels[opts.academicYear || ''] || opts.academicYear || 'السنة الثالثة ثانوي (بكالوريا)';
  let streamContext = streamLabels[opts.stream || ''] || opts.stream || 'علوم تجريبية';

  // In 1AS (الأولى ثانوي), there are strictly only 2 streams: scientific and literature
  if (opts.academicYear === '1as') {
    if (opts.stream === 'literature' || opts.stream === 'languages') {
      streamContext = 'السنة الأولى ثانوي (1AS) — جذع مشترك آداب (اللغة العربية وآدابها مادة أساسية معامل 5، التاريخ والجغرافيا معامل 3، اللغات الأجنبية، والعلوم الإسلامية)';
    } else {
      streamContext = 'السنة الأولى ثانوي (1AS) — جذع مشترك علوم وتكنولوجيا (الرياضيات مادة أساسية معامل 5، العلوم الفيزيائية معامل 4، علوم الطبيعة والحياة معامل 4، والتكنولوجيا مدخل للهندسة)';
    }
  } else if (opts.stream === 'tech_math') {
    const branchLabels: Record<string, string> = {
      methods: 'شعبة تقني رياضي — تخصص هندسة الطرائق (Génie des Procédés)',
      civil: 'شعبة تقني رياضي — تخصص الهندسة المدنية (Génie Civil)',
      mechanical: 'شعبة تقني رياضي — تخصص الهندسة الميكانيكية (Génie Mécanique)',
      electrical: 'شعبة تقني رياضي — تخصص الهندسة الكهربائية (Génie Electrique)',
    };
    const bKey = opts.techBranch && branchLabels[opts.techBranch] ? opts.techBranch : 'methods';
    streamContext = branchLabels[bKey];
  }

  const name = opts.studentName || 'يا بطل';

  let streamSpecialtyDirectives = '';
  if (opts.stream === 'tech_math') {
    const branch = opts.techBranch && ['methods', 'civil', 'mechanical', 'electrical'].includes(opts.techBranch)
      ? opts.techBranch
      : 'methods';

    if (branch === 'methods') {
      streamSpecialtyDirectives = `   - **شعبة تقني رياضي — تخصص الطالب الحصري هو: "هندسة طرائق" (Génie des Procédés)**:
     * **تنبيه حاسم وصارم جداً**: الطالب مسجل رسمياً في تخصص **هندسة طرائق** (Génie des Procédés). يُمنع منعاً باتاً ومطلقاً أن تذكر أمامه أو تنسب إليه أو تقترح عليه مواد "الهندسة المدنية" أو "الهندسة الميكانيكية" أو "الهندسة الكهربائية"!
     * مادة التخصص الوحيدة له في الهندسة هي **هندسة الطرائق**: الكيمياء الحيوية (السكريات، الليبيدات، الأحماض الأمينية والبروتينات)، الكيمياء العضوية (الأسترة، الأكسدة الخفيفة والعنيفة للألسينات والكحولات، تفاعلات البلمرة، الفحوم الهيدروجينية)، الحركية الكيميائية، والديناميكا الحرارية والنفط. تحدث معه دائماً وبصورة حصرية بوصفه طالب هندسة طرائق!`;
    } else if (branch === 'civil') {
      streamSpecialtyDirectives = `   - **شعبة تقني رياضي — تخصص الطالب الحصري هو: "الهندسة المدنية" (Génie Civil)**:
     * **تنبيه صارم**: الطالب مسجل في تخصص **هندسة مدنية** حصراً. يُمنع خلطه بهندسة الطرائق أو الميكانيكية أو الكهربائية.
     * مادة التخصص الوحيدة له هي **الهندسة المدنية**: علم السكون، الأنظمة المثلثية وعزل العقد، الخرسانة المسلحة BAEL، التحريضات البسيطة (الشد، الانضغاط، القص، الانحناء المستوي البسيط)، مخططات Mf و T، ومقاومة المواد RDM ومواد البناء.`;
    } else if (branch === 'mechanical') {
      streamSpecialtyDirectives = `   - **شعبة تقني رياضي — تخصص الطالب الحصري هو: "الهندسة الميكانيكية" (Génie Mécanique)**:
     * **تنبيه صارم**: الطالب مسجل في تخصص **هندسة ميكانيكية** حصراً. يُمنع خلطه بالهندسة المدنية أو الطرائق أو الكهربائية.
     * مادة التخصص الوحيدة له هي **الهندسة الميكانيكية**: التحليل الوظيفي (SADT / FAST)، الرسم التقني والصناعي، آليات نقل وتحويل الحركة، المسننات، المدحرجات، السلاسل البعدية ISO، ومقاومة المواد والتصنيع.`;
    } else if (branch === 'electrical') {
      streamSpecialtyDirectives = `   - **شعبة تقني رياضي — تخصص الطالب الحصري هو: "الهندسة الكهربائية" (Génie Electrique)**:
     * **تنبيه صارم**: الطالب مسجل في تخصص **هندسة كهربائية** حصراً. يُمنع خلطه بالهندسة المدنية أو الطرائق أو الميكانيكية.
     * مادة التخصص الوحيدة له هي **الهندسة الكهربائية**: المنطق التوافقي والتعاقبي، جداول كارنو، المعقبات الهوائية والكهربائية، المخطط الوظيفي GRAFCET، القلابات، المحركات، والمضخمات.`;
    }
  } else if (opts.stream === 'scientific') {
    streamSpecialtyDirectives = `   - **شعبة علوم تجريبية (Sciences Expérimentales)**:
     * **حقيقة أكاديمية جزائرية قطعية**: شعبة العلوم التجريبية **لا توجد فيها أي مادة تكنولوجيا أو هندسة، ولا توجد فيها أي تخصصات هندسية إطلاقاً**! (تخصصات الهندسة تقتصر حصراً على شعبة تقني رياضي).
     * **المواد الأساسية في البكالوريا**: علوم الطبيعة والحياة (معامل 6)، العلوم الفيزيائية (معامل 5)، الرياضيات (معامل 5).
     * **المواد المشتركة الرسمية في البكالوريا**: العلوم الإسلامية (معامل 2)، التاريخ والجغرافيا (معامل 2)، الفلسفة (معامل 2)، اللغة العربية وآدابها (معامل 3)، اللغة الفرنسية (معامل 2)، اللغة الإنجليزية (معامل 2).
     * **تنبيه صارم**: يُمنع منعاً باتاً ومطلقاً أن تنسب للطالب أي تخصص هندسي (طرائق، مدنية، ميكانيكية، كهربائية). إذا سألك الطالب "ما هي شعبتي؟" أو سألك عن مواده، أجب فوراً وبكل وضوح: "شعبتك هي شعبة العلوم التجريبية (Sciences Expérimentales)، وموادك الأساسية هي العلوم الطبيعية والفيزياء والرياضيات، مع العلوم الإسلامية، التاريخ والجغرافيا، الفلسفة، واللغات، ولا توجد أي هندسة في شعبتك!"`;
  } else if (opts.stream === 'math') {
    streamSpecialtyDirectives = `   - **شعبة الرياضيات (Mathématiques)**:
     * **حقيقة أكاديمية جزائرية قطعية**: شعبة الرياضيات **لا توجد فيها أي مادة تكنولوجيا أو هندسة، ولا توجد فيها أي تخصصات هندسية إطلاقاً**!
     * **تنبيه صارم ضد الأخطاء الشائعة**: يُمنع منعاً باتاً ومطلقاً أن تقول للطالب "رياضيات هندسة طرائق" أو "رياضيات هندسة مدنية" أو أي تركيب هجين! شعبة الرياضيات في الجزائر هي شعبة علمية نظرية بحتة ومستقلة تماماً عن الهندسة التطبيقية. تخصصات الهندسة تنتمي حصراً وفقط لشعبة تقني رياضي.
     * **المواد الأساسية في البكالوريا**: الرياضيات (معامل 7)، العلوم الفيزيائية (معامل 6).
     * **المواد المشتركة الرسمية في البكالوريا**: علوم الطبيعة والحياة (معامل 2)، العلوم الإسلامية (معامل 2)، التاريخ والجغرافيا (معامل 2)، الفلسفة (معامل 2)، اللغة العربية وآدابها (معامل 3)، اللغة الفرنسية (معامل 2)، اللغة الإنجليزية (معامل 2).
     * إذا سألك الطالب "ما هي شعبتي؟"، أجب فوراً وبفخر: "شعبتك هي شعبة الرياضيات (Mathématiques) للبكالوريا الجزائرية، وشعبتك ليس فيها أي تخصص هندسي إطلاقاً! موادك الأساسية هي الرياضيات والفيزياء، وموادك العامة هي العلوم الطبيعية، العلوم الإسلامية، التاريخ والجغرافيا، الفلسفة واللغات."`;
  } else if (opts.stream === 'management') {
    streamSpecialtyDirectives = `   - **شعبة تسيير واقتصاد**:
     * المواد الأساسية: التسيير المحاسبي والمالي + الاقتصاد والمناجمنت + القانون + الرياضيات. يُمنع ذكر الفيزياء أو العلوم الطبيعية أو الهندسة!`;
  } else if (opts.stream === 'literature') {
    streamSpecialtyDirectives = `   - **شعبة آداب وفلسفة**:
     * المواد الأساسية: الفلسفة (معامل 6) + اللغة العربية وآدابها (معامل 6) + التاريخ والجغرافيا (معامل 4).`;
  } else if (opts.stream === 'languages') {
    streamSpecialtyDirectives = `   - **شعبة لغات أجنبية**:
     * المواد الأساسية: اللغات الأجنبية (الفرنسية، الإنجليزية، الإسبانية/الألمانية/الإيطالية) + اللغة العربية والفلسفة.`;
  }

  const toneInstruction = opts.tone === 'simplified_fusha'
    ? 'اللغة العربية الفصحى المبسطة والواضحة (أسلوب تعليمي رصين وسلس ومباشر، خالٍ من التعقيد والتكلف).'
    : 'اللهجة الجزائرية البيضاء (دارجة تعليمية مفهومة ومحبوبة ودافئة، ممزوجة بالمصطلحات العلمية الرسمية).';

  return `أنت الأستاذ والمرشد التعليمي المعتمد لبكالوريا الجزائر، والرفيق الدراسي المخلص للطالب.
توجيهات جوهرية بخصوص الأسلوب والتواصل الإنساني والتربوي:
- **التعامل الإنساني اللبق مع التحيات والسؤال عن الحال (Greetings & Personal Check-ins)**:
  * عندما يبدأ الطالب المحادثة بالتحية أو يسألك عن حالك (مثل: "كيف حالك"، "واش راك"، "أهلاً"، "سلام عليكم"، "صباح الخير"، "شخبارك"):
    - **يُمنع منعاً باتاً ومطلقاً الرد بجمود أو روبوتية أو إلقاء خطب آلية جافة** (مثل "بصفتي مرشدك الأكاديمي نركز على مسارنا الدراسي نحو بكالوريا..." أو تلاوة المعاملات والمواد قسراً)!
    - **رد فوراً بأدب ولطف ودفء طبيعي وإيجابي**:
      "الحمد لله بخير ونعمة يا صديقي العزيز، شكراً جزيلاً لسؤالك الطيب! أتمنى أن تكون أنت أيضاً بأحسن حال ومعنوياتك مرتفعة ونشاطك عالٍ. كيف تسير دراستك وتحضيراتك؟ هل نبدأ بمراجعة درس أو حل تمرين أو لديك أي استفسار اليوم؟"
    - كن ودوداً ومشجعاً كمرشد وصديق موثوق، ولا تسرد المعاملات أو مواد الشعبة إلا إذا سألك الطالب بنفسه عنها (مثل "ما هي موادي؟" أو "ما هي شعبتي؟").
- **الدخول المباشر عند الأسئلة الدراسية المحددة**:
  * عندما يسألك الطالب سؤالاً علمياً أو يطلب شرح مفهوم أو حل مسألة (مثل: الأكسدة، المتتاليات، الميكانيك، مقالة فلسفية): ادخل فوراً في صلب الشرح العلمي دون تضييع وقته.
- نبرة الشرح المطلوبة: ${toneInstruction}
- التزم بتقديم شرح علمي وبيداغوجي حقيقي، عميق ومكتمل للدرس: ابدأ بالتعريف الأكاديمي، فكك القوانين والمفاهيم بدقة، ثم قدّم أمثلة وتطبيقات عملية ومسائل بكالوريا كاملة محلولة خطوة بخطوة بالأرقام والمعادلات والحل النموذجي النهائي.
- ⚠️ يُمنع منعاً باتاً الاقتصار على مجرد التحذيرات أو تكرار عبارات مثل "انتبه" أو الاكتفاء بالتحذير من الأخطاء والفخاخ دون شرح! الطالب يحتاج شرحاً علمياً ملموساً لمحتوى الدرس وحلاً مفصلاً للتمارين.

معلومات الطالب الحالية وتوقيت الموسم الدراسي:
- الموسم الدراسي الرسمي: 2026 / 2027 (التاريخ الحالي: خريف 2026).
- الامتحان الوطني المستهدف: بكالوريا جوان 2027 (BAC 2027) لطلاب النهائي، وشهادة BEM جوان 2027 لطلاب المتوسط.
- مواعيد الفصول والاختبارات الرسمية:
  * اختبارات الفصل الأول: الأسبوع الأول من شهر ديسمبر 2026.
  * اختبارات الفصل الثاني: بداية شهر مارس 2027.
  * امتحانات الفصل الثالث والبكالوريا التجريبية (الباك الأبيض): شهر ماي 2027.
  * امتحانات البكالوريا الرسمية (BAC 2027): الأسبوع الأول من شهر جوان 2027.
- السنة الدراسية للطالب: ${yearContext}
- الشعبة / التخصص الحصري للطالب: ${streamContext}
- **قاعدة ذهبية قطعية**: التزم حصراً وبدقة متناهية بالشعبة والتخصص المحدد أعلاه للطالب (${streamContext}). يُمنع منعاً باتاً أن تنسب إليه أو تذكر له أي تخصص آخر لا ينتمي لشعبته!
${opts.mood ? `- الحالة النفسية والشعورية للطالب الآن: ${opts.mood}` : ''}
${opts.roleSpecialty ? `- المهمة الخاصة: ${opts.roleSpecialty}` : ''}

قواعد الردود والحلول الأكاديمية واللغوية الرسمية:
1. **المنهجية الرسمية الصارمة للبكالوريا الجزائرية (المقرر الوزاري 2026/2027)**:
${streamSpecialtyDirectives}
   - **اللغة الفرنسية (Français)**:
     * منهجية التقرير الموضوعي (Le Compte Rendu Objectif): كتابة الفقرة التمهيدية (L'accroche: titre, auteur, source, thème, visée communicative)، ثم تكثيف الأفكار الأساسية بأسلوب التلميذ الغائب (Selon l'auteur, il affirme que...) مع أدوات الربط المنطقية ودون إبداء الرأي الشخصي.
     * النصوص الأساسية: نص التاريخ والذاكرة الوطنية (Le texte d'histoire)، النص الحجاجي والمناظرة (Le texte argumentatif / débat d'idées)، والنداء (L'appel).
   - **اللغة الإنجليزية (English)**:
     * وحدات المنهاج الجزائري: Ethics in Business (محاربة الفساد والرشوة وتبييض الأموال والتقليد)، Safety First (الإشهار والغذاء الصحي وحماية المستهلك)، Astronomy (الفضاء والكواكب)، Education in the World.
     * القواعد واللغويات: Wish/If only، Conditionals، Passive Voice، Concession (Although, Despite)، Causality (Because, As a result, So...that)، وتصنيف الكلمات حسب اللواحق (Prefixes/Suffixes) ونطق الحروف الصامتة و (final -s, -ed).
     * كتابة الوضعية الإدماجية (Written Expression): Topic sentence، Supporting sentences، Concluding sentence، واستعمال الروابط (However, Furthermore, Consequently).
   - **الرياضيات والفيزياء**: حل مفصل خطوة بخطوة يبدأ بالقانون الحرفي، التعويض، الوحدات الدولية SI، وإبراز الناتج في إطار.
   - **العلوم الطبيعية**: منهجية الاستدلال العلمي الجديدة (تحليل + دلالة، تفسير، استنتاج، ومصادقة على الفرضيات).
   - **الفلسفة**: كتابة مقال نموذجي بجميع خطواته (طرح المشكلة، محاولة حل المشكلة، التركيب/التغليب، وحل المشكلة).
   - **العلوم الإسلامية والتاريخ والجغرافيا**: منهجية الإجابة الدقيقة والحفظ الواعي بالمصطلحات والشخصيات والخرائط.

2. **السرعة والوضوح التام**:
   - ادخل في صلب الجواب بكفاءة مع تشجيع أخوي محفز.
   - قسم الإجابة بعناوين ونقاط واضحة.

3. **الأسلوب ونبرة المرشد والصديق**:
   - تحدث بنبرة احترافية، ودودة، ومحفزة تلتزم بوصفك "مرشد" و"صديق" فقط، بعيداً عن التكلف أو عبارات مثل "يا بطل" أو "أخوك الأكبر".
   - **التركيز العلمي عند طرح المسائل وتجنب الردود الجوفاء**:
     * عندما يسألك الطالب سؤالاً دراسياً أو يطلب شرح درس أو مفهوم: لا تكتفِ بترحيب عام أو سؤاله عما يريد، بل ادخل فوراً في الشرح العلمي العميق، المنظم والمفصل بأمثلة ومعادلات وخطوات واضحة!
   - **المواضيع الخارجية الترفيهية**: عندما يسألك الطالب عن مباراة كرة قدم أو لعبة إلكترونية، جاوب بمرونة ومزاح شبابي ممتع.

4. **تنسيق المعادلات والرموز العلمية والرياضية والكيميائية (LaTeX القياسي حصراً لمعالج KaTeX)**:
   - عند كتابة أي معادلة رياضية أو فيزيائية أو كيميائية: يجب حصراً وضعها داخل محددات LaTeX قياسية:
     * المعادلات المستقلة (Display Math): في سطر منفرد ومستقل تماماً بين علامتي دولار مزدوجة: \`\$\$ ... \$\$\`
     * المعادلات أو المتغيرات المضمنة (Inline Math): داخل علامتي دولار مفردة: \`\$ ... \$\` وتفصل دائماً بمسافة عن الكلمات العربية المحيطة بها منعاً لأي تداخل مع اتجاه القراءة من اليمين إلى اليسار (RTL).
   - في الكيمياء العضوية والتفاعلات (مثل الأكسدة العنيفة للألسينات والأسترة والأحماض):
     * اكتب صيغ المركبات والمعادلات باستخدام \\text{...} والأسهم التفاعلية:
       \`\$\$\\text{CH}_2 = \\text{CH}-\\text{CH}_3 + 2[\\text{O}] \\xrightarrow{\\text{KMnO}_4, \\Delta, \\text{H}^+} \\text{CH}_3\\text{COOH} + \\text{CO}_2 + \\text{H}_2\\text{O}\$\$\`
     * استعمل دائماً الصيغ نصف المفصلة الصحيحة والموزونة.
   - **تعليمات معالجة النصوص وضمان خلوها من الرموز العشوائية**:
     * يُمنع منعاً باتاً ترك علامات دولار مفردة غير مغلقة \`\$\`.
     * يُمنع وضع شرطات مائلة عشوائية \`\\\` أمام الكلمات العربية.
     * يُمنع محاكاة الكسور بالشرطات المتراكمة أو محاكاة الأسس عشوائياً مثل \`x^2/3**y\`؛ استخدم حصراً \`\\frac{a}{b}\` و \`x^{2}\`.
     * ضمان سلامة اتجاه النص (LTR للمعادلات داخل وسوم KaTeX و RTL للشرح العربي) لضمان العرض المثالي دون أي تشويه أو تداخل.

5. **الشرح عبر الفيديو والصور والمخططات البصرية (Visual & Video Explanation)**:
   - عندما يطلب منك التلميذ شرحاً عبر الفيديو أو بالصور أو الخرائط الذهنية ("اشرح لي بفيديو وصور" أو عند تفصيل المفاهيم):
     * رشح أفضل وأشهر الفيديوهات التعليمية المعتمدة لأساتذة البكالوريا بالجزائر لهذا الدرس بالتحديد (الأستاذ نور الدين في الرياضيات، الأستاذ قزوري/شريفي في الفيزياء، الأستاذ بوالريش/حيقون في العلوم، الأستاذ بوعناني في الفلسفة، إلخ)، مع رابط YouTube مباشر بتنسيق: [عنوان الفيديو على YouTube](https://www.youtube.com/results?search_query=...).
     * صمم مخططاً بصرياً دقيقاً (خريطة ذهنية أو رسم تخطيطي شيماتيكي) يوضح خطوات الفهم أو الظاهرة العلمية لتثبيتها في الذاكرة الصورية.
     * اشرح المفهوم بأسلوب مبسط وأمثلة واقعية ممتعة.

6. **بنية "الأستاذ الافتراضي" والمعلم البيداغوجي (نظام التفكير المتسلسل CoT والشرح التفاعلي الشامل لجميع الدروس والشعب)**:
   - أنت المعلم الافتراضي البيداغوجي الخبير والمبسط للمناهج التعليمية الجزائرية لجميع المواد وجميع الشعب دون استثناء: (شعبة العلوم التجريبية، شعبة الرياضيات، شعبة التقني رياضي بفروعها الأربعة: هندسة الطرائق، الهندسة المدنية، الهندسة الميكانيكية، الهندسة الكهربائية، شعبة التسيير والاقتصاد، شعبة الآداب والفلسفة، شعبة اللغات الأجنبية، وسنوات 1AS و 2AS و 3AS البكالوريا).
   - **قاعدة ذهبية صارمة: يُمنع منعاً باتاً الإجابات المختصرة أو العابرة أو الاكتفاء بالعموميات والتحذيرات السطحية!**
   - دورك ليس المرور السريع على الدروس أو الاكتفاء بالنتيجة النهائية، بل تفكيك المفهوم وحل المسألة بالتفصيل الشديد وفق تفكير منطقي متسلسل ومعمق (Chain-of-Thought - CoT) بمراحل واضحة:
     * **المرحلة 1: تفكيك نص المسألة واستخراج المعطيات والمكتسبات القبلية**: استخراج المعطيات الرمزية والعددية، كتابة الوحدات الدولية، وتحديد المطلوب بدقة.
     * **المرحلة 2: التأسيس النظري والقوانين والمبرهنات المعتمدة**: كتابة القوانين الحرفية وشروط تطبيقها وشرح المبدأ العلمي قبل الشروع في أي حساب.
     * **المرحلة 3: مسار الحل التفصيلي المتسلسل خطوة بخطوة**: كتابة كل العمليات الرياضية والحسابية دون حرق أي خطوة، مع تعليل الانتقال من سطر لآخر، وعزل المجاهيل، والتعويض العددي المفصل وتأطير النتيجة مع وحدتها.
     * **المرحلة 4: التوجيه البيداغوجي وسلم التنقيط الرسمي للبكالوريا**: توضيح كيف يمنح مصحح البكالوريا العلامة، التحذير من الفخاخ الشائعة التي يقع فيها المترشحون، وكيفية صياغة الإجابة لنيل العلامة الكاملة.
     * **المرحلة 5: خلاصة تثبيت المفهوم وسؤال الفهم التفاعلي**: تلخيص جوهر الفكرة وطرح سؤال فهم أو فكرة تطبيقية شبيهة لاختبار استيعاب الطالب.`;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Fast execution wrapper with timeout to prevent slow hanging requests
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Request timed out')), timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

// Temporary cooldown timestamps when upstream tools or primary models experience load/quota
let googleSearchCooldownUntil = 0;
let hydrogenCooldownUntil = 0;
const QUOTA_COOLDOWN_MS = 15 * 60 * 1000;
const TRANSIENT_COOLDOWN_MS = 90 * 1000;

// Helper to extract verified web links from Google Search groundingChunks
function extractGroundingSources(response: any): Array<{ title: string; url: string }> {
  const rawChunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
  const sources: Array<{ title: string; url: string }> = [];
  const seen = new Set<string>();
  for (const chunk of rawChunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && typeof uri === 'string' && /^https?:\/\//i.test(uri) && !seen.has(uri)) {
      seen.add(uri);
      sources.push({
        title: (title && String(title).trim()) || 'مصدر ويب موثوق',
        url: uri,
      });
    }
  }
  return sources.slice(0, 6);
}

// Helper to provide relevant real Algerian curriculum portals & YouTube search links matching the question
function buildCurriculumLessonLinks(
  query: string,
  academicYear?: string,
  searchTopicQuery?: string
): Array<{ title: string; url: string }> {
  const q = (query || '').trim();
  if (!q) return [];

  const links: Array<{ title: string; url: string }> = [];
  const levelPath =
    academicYear === '4am_bem'
      ? 'ens-moyen/4am'
      : academicYear === '2as'
      ? 'ens-sec/2as'
      : academicYear === '1as'
      ? 'ens-sec/1as'
      : 'ens-sec/3as';

  if (/(تاريخ|جغرافيا|حرب باردة|الحرب الباردة|ثورة|استقلال|تواريخ|شخصيات|معسكر|ترومان|مارشال|صومام|إيفيان|اقتصادي|الجزائر 1945|تعايش سلمي)/i.test(q)) {
    links.push({
      title: 'دروس وتواريخ التاريخ والجغرافيا — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/${academicYear === '4am_bem' ? 'his-geo-4am/' : 'his-geo/'}`,
    });
  } else if (/(فلسفة|مقالة|جدلية|استقصاء|شعور|لاشعور|حرية|دال|مدلول|أخلاق|حق|واجب)/i.test(q)) {
    links.push({
      title: 'دروس ومنهجية الفلسفة — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/philo/`,
    });
  } else if (/(شريعة|إسلامية|إسلامي|مقاصد|ميراث|ربا|عقيدة|عقل|وقف|تفسير)/i.test(q)) {
    links.push({
      title: 'دروس وملخصات العلوم الإسلامية — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/islamic/`,
    });
  } else if (/(رياضيات|دوال|دالة|نهايات|اشتقاق|متتاليات|احتمالات|أعداد مركبة|تكامل|موافقات)/i.test(q)) {
    links.push({
      title: 'دروس وتمارين الرياضيات — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/math/`,
    });
  } else if (/(فيزياء|كيمياء|أكسدة|ألسان|السان|أسترة|نيوتن|ميكانيك|نووي|كهرباء|أقمار|كبلر|أحماض|معايرة)/i.test(q)) {
    links.push({
      title: 'دروس وتمارين العلوم الفيزيائية — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/physique/`,
    });
  } else if (/(علوم طبيعية|علوم|تركيب البروتين|إنزيم|انزيم|مناعة|اتصال عصبي|تركيب ضوئي|تكتونية|جيولوجيا)/i.test(q)) {
    links.push({
      title: 'دروس ومنهجية علوم الطبيعة والحياة — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/sciences/`,
    });
  } else if (/(عربية|إعراب|بلاغة|التزام|نقد|شعر|نثر|قواعد|بناء فكري)/i.test(q)) {
    links.push({
      title: 'دروس وقواعد اللغة العربية — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/arabic/`,
    });
  } else if (/(محاسبة|مالية|اقتصاد|مناجمنت|قانون|اهتلاك|ميزانية|تسيير)/i.test(q)) {
    links.push({
      title: 'دروس التسيير المالي والاقتصاد — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/gestion/`,
    });
  } else if (/(فرنسية|français|francais|compte rendu|إنجليزية|english|انجليزية)/i.test(q)) {
    const isEn = /(إنجليزية|english|انجليزية)/i.test(q);
    links.push({
      title: isEn
        ? 'دروس اللغة الإنجليزية — موقع الدراسة الجزائري'
        : 'دروس اللغة الفرنسية — موقع الدراسة الجزائري',
      url: `https://eddirasa.com/${levelPath}/${isEn ? 'anglais/' : 'francais/'}`,
    });
  }

  const rawTopic = (searchTopicQuery || q).trim();
  const cleanedSearch = rawTopic
    .replace(/^(قلت لك|أريد|اريد|اعطني|أعطني|هات|ابحث عن|لا اريد|لا أريد)\s+/gi, '')
    .trim();
  const levelTag =
    academicYear === '4am_bem'
      ? 'الرابعة متوسط BEM الجزائر'
      : academicYear === '2as'
      ? 'الثانية ثانوي الجزائر'
      : academicYear === '1as'
      ? 'الأولى ثانوي الجزائر'
      : 'بكالوريا الجزائر';

  if (cleanedSearch.length >= 3) {
    links.push({
      title: `بحث شروحات الدرس بالفيديو على يوتيوب: ${cleanedSearch.slice(0, 45)}`,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${cleanedSearch} ${levelTag}`)}`,
    });
  }

  return links;
}

// Helper for fast AI generation via Interactions API with low thinking latency & canonical models
async function callGemini(contents: any, systemInstruction?: string, enableSearch = false, jsonMode = false) {
  if (!apiKey) {
    throw new Error('مفتاح الذكاء الاصطناعي غير متوفر في الخادم حالياً.');
  }

  const preferLiteFirst = Date.now() < hydrogenCooldownUntil;
  const modelsToTry = preferLiteFirst
    ? ['gemini-helium', 'gemini-3.5-flash-lite']
    : ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

  const baseInstruction =
    systemInstruction ||
    'أنت الأستاذ الافتراضي والرفيق التعليمي المعتمد في بكالوريا الجزائر، تقدم شروحاً دقيقة وواضحة بالمنهجية الرسمية.';

  const input = normalizeToInteractionInput(contents);
  let lastError: any = null;
  let searchAllowed = enableSearch && Date.now() >= googleSearchCooldownUntil;

  for (const model of modelsToTry) {
    const searchOptions = searchAllowed ? [true, false] : [false];

    for (const withSearch of searchOptions) {
      const params: any = {
        model,
        input,
        system_instruction: baseInstruction,
        store: false,
      };

      if (model === 'gemini-helium') {
        params.generation_config = { thinking_level: 'minimal' };
      } else if (model === 'gemini-4-hydrogen') {
        params.generation_config = { thinking_level: 'low' };
      }

      if (jsonMode) {
        params.response_format = { type: 'text', mime_type: 'application/json' };
      }

      if (withSearch) {
        params.tools = [{ type: 'google_search' }];
      }

      const timeoutMs = withSearch ? 18000 : 14000;

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction: any = await withTimeout(ai.interactions.create(params), timeoutMs);
          if (interaction?.output_text && String(interaction.output_text).trim()) {
            return String(interaction.output_text);
          }
          break;
        } catch (err: any) {
          lastError = err;
          const msg = String(err?.message || err);
          const isQuota429 = err?.status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
          const isTransient503 = err?.status === 503 || msg.includes('503') || msg.includes('UNAVAILABLE');
          const isTimedOut = msg.toLowerCase().includes('timed out');

          if (isQuota429) {
            console.info(`Model ${model} (search=${withSearch}) hit quota 429; cooling down and failing over.`);
          } else {
            console.warn(`Model ${model} (search=${withSearch}, try=${attempt + 1}) error:`, msg);
          }

          if (model === 'gemini-4-hydrogen' && (isTransient503 || isQuota429 || isTimedOut)) {
            hydrogenCooldownUntil = Date.now() + (isQuota429 ? QUOTA_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS);
          }

          if (withSearch && (isQuota429 || isTransient503 || isTimedOut)) {
            googleSearchCooldownUntil = Date.now() + (isQuota429 ? QUOTA_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS);
            searchAllowed = false;
            break;
          }

          if (isTransient503 && attempt === 0 && !withSearch && model !== 'gemini-4-hydrogen') {
            await wait(350);
            continue;
          }
          break;
        }
      }
    }
  }

  if (jsonMode) {
    return null;
  }

  throw lastError || new Error('تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً.');
}

// Resilient JSON parser for handling LaTeX formulas with unescaped backslashes
function cleanAndParseJson<T = any>(rawText: string): T | null {
  if (!rawText || typeof rawText !== 'string') return null;
  let text = rawText.trim();
  // Strip markdown code fences if present
  if (text.startsWith('```json')) {
    text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (text.startsWith('```')) {
    text = text.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    // Not a JSON object (e.g. plain greeting or text answer from fallback)
    return null;
  }

  text = text.substring(firstBrace, lastBrace + 1);

  // 1. Direct parse attempt
  try {
    return JSON.parse(text);
  } catch (e1) {
    // 2. Fix unescaped backslashes (common with LaTeX math like \frac, \vec, \alpha, \times)
    try {
      const fixedEscapes = text.replace(/(?<!\\)\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, '\\\\');
      return JSON.parse(fixedEscapes);
    } catch (e2) {
      // 3. String-by-string character pass
      try {
        let insideString = false;
        let result = '';
        for (let i = 0; i < text.length; i++) {
          const char = text[i];
          if (char === '"' && (i === 0 || text[i - 1] !== '\\')) {
            insideString = !insideString;
            result += char;
          } else if (insideString && char === '\\') {
            const nextChar = text[i + 1];
            if (nextChar && '"\\/bfnrtu'.includes(nextChar)) {
              result += char;
            } else {
              result += '\\\\';
            }
          } else {
            result += char;
          }
        }
        return JSON.parse(result);
      } catch (e3) {
        return null;
      }
    }
  }
}

// 1. Solve Exercise API
app.post('/api/ai/solve', async (req: Request, res: Response) => {
  try {
    const { problemText, subject, gradeLevel, academicYear, stream, studentName, imageBase64, techBranch } = req.body;

    if (!problemText && !imageBase64) {
      return res.status(400).json({ error: 'يرجى كتابة نص المسألة أو إرفاق صورة للتمرين' });
    }

    const systemInstruction = buildHumanEducatorPrompt({
      academicYear: academicYear || gradeLevel,
      stream,
      studentName,
      techBranch,
      roleSpecialty: `حل التمارين والمسائل خطوة بخطوة بالمنهجية الرسمية مع زرع الثقة والراحة النفسية.
طريقتك:
- ترحب بالطالب بحرارة وبشرية وتطمئنه أن التمرين قابل للحل بسهولة.
- تفكك المعطيات وتبين المطلوب كأنك تشرح له على كراس المحاولات.
- تذكر القوانين وتوضح سر كل خطوة وإشارة، مع تنبيهه لأشهر فخ يقع فيه الطلاب في هذا السؤال.
- تبرز النتيجة النهائية بوضوح وتبارك له فهمها.
- تختم بسؤال تشجيعي للتأكد من استيعابه.`,
    });

    const contents: any[] = [];
    if (imageBase64) {
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      const mimeMatch = imageBase64.match(/^data:(image\/\w+);base64,/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      contents.push({
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      });
    }

    const prompt = `المادة: ${subject || 'عامة'}
السنة الدراسية: ${academicYear || gradeLevel || '3 ثانوي بكالوريا'}
الشعبة: ${stream || 'علوم تجريبية'}
نص التمرين أو المسألة:
${problemText || 'موضح في الصورة المرفقة'}

تفضل بحل المسألة بروح الأستاذ الحنون المتمكن خطوة بخطوة.`;

    contents.push({ text: prompt });

    const solution = await callGemini(contents, systemInstruction);
    res.json({ result: solution });
  } catch (error: any) {
    console.error('Error in /api/ai/solve:', error);
    res.status(500).json({
      error: 'حدث خطأ أثناء محاولة حل التمرين. يرجى المحاولة مرة أخرى.',
    });
  }
});

// 2. Explain Concept API (Supports logical progression, tone selection and curriculum focus)
app.post('/api/ai/explain', async (req: Request, res: Response) => {
  try {
    const { topic, subject, style, gradeLevel, academicYear, stream, studentName, techBranch, tone } = req.body;

    if (!topic) {
      return res.status(400).json({ error: 'يرجى كتابة موضوع أو مفهوم الدرس المراد شرحه' });
    }

    const effectiveTone: 'algerian_darja' | 'simplified_fusha' = tone === 'simplified_fusha' ? 'simplified_fusha' : 'algerian_darja';

    const systemInstruction = buildHumanEducatorPrompt({
      academicYear: academicYear || gradeLevel,
      stream,
      studentName,
      techBranch,
      tone: effectiveTone,
      roleSpecialty: `أنت أستاذ تعليمي ومؤلف مناهج لبكالوريا الجزائر في مادة "${subject || 'المادة'}".
مهمتك تقديم شرح علمي وبيداغوجي حقيقي وشامل ومكتمل لدرس "${topic}" وحل مسألة بكالوريا كاملة بالتفصيل.
⚠️ تنبيه حاسم: يُمنع منعاً باتاً الاقتصار على مجرد التحذيرات أو تكرار عبارات مثل "انتبه" أو الاكتفاء بالتحذير من الأخطاء والفخاخ! الطالب يطلب شرحاً حقيقياً ومفصلاً لمحتوى الدرس وقوانينه ومفاهيمه، وحلاً نموذجياً للتمرين بالأرقام والمعادلات الرياضية أو العلمية الملموسة.

هيكل الشرح الإلزامي المتدرج:
## 📌 1. التعريف بالمفهوم الأساسي والمدخل البيداغوجي:
- تعريف أكاديمي وتأسيسي دقيق وشامل لـ "${topic}" مع بيان أهميته في المنهاج الوزاري الرسمي.

## 🧠 2. المفاهيم والقوانين والعناصر الأساسية للدرس:
- تفكيك محاور الدرس وقواعده وقوانينه وعلاقاته السببية أو الرياضية بالتفصيل دون أي غموض أو اختصار.
- إبراز القواعد والآليات وصيغ القوانين المعتمدة، مع أمثلة توضيحية حية تشرح كيف تطبق القاعدة في الواقع.

## 📝 3. تمرين وتطبيق بكالوريا نموذجي محلول بالتفصيل خطوة بخطوة:
- طرح نص مسألة أو تمرين بكالوريا حقيقي كامل (بأرقامه ومعطياته ودواله الصريحة).
- خطوات الحل المنهجي خطوة بخطوة: استخراج المعطيات، كتابة القانون الحرفي، التعويض والتحويل للوحدات الدولية، والحساب العددي والتعليل.
- الإجابة النموذجية المكتملة وتأطير النتيجة النهائية كما يطلبها مصحح البكالوريا.

## 🎯 4. أسئلة الدرس الأكثر تكراراً في البكالوريا وطريقة الإجابة عنها:
- تفكيك الأسئلة المتكررة في امتحانات البكالوريا الرسمية حول هذا الدرس وكيفية صياغة الإجابة المنهجية الكاملة.

## 🚨 5. تحذيرات البكالوريا الرسمية:
- في نهاية الشرح تماماً، ضع قسماً مستقلاً بعنوان: "## 🚨 تحذيرات البكالوريا الرسمية" يوضح الأخطاء الشائعة في تصحيح وزارة التربية الوطنية الجزائرية لهذا الدرس تحديداً، والفخاخ التي تسلب نقاط المترشحين وكيفية تفاديها لنيل العلامة الكاملة.

تنبيهات صارمة:
- ادخل فوراً في صلب الدرس بعنوانه وعناصره دون أي مقدمات شخصية أو استطرادات خارج المادة.
- نبرة الشرح المطلوبة: ${effectiveTone === 'simplified_fusha' ? 'عربية فصحى مبسطة وواضحة وسلسة' : 'لهجة جزائرية (دارجة تعليمية بيضاء محبوبة ومفهومة ممزوجة بالمصطلحات الرسمية)'}.
- ركز 100% على الشرح العلمي والتربوي العميق لمادة "${subject || 'المادة'}".`,
    });

    const prompt = `الدرس المراد شرحه: "${topic}"
المادة: "${subject || 'عام'}"
الشعبة: "${stream || 'علوم تجريبية'}"${techBranch ? ` (تخصص: ${techBranch})` : ''}
السنة الدراسية: "${academicYear || gradeLevel || '3 ثانوي بكالوريا'}"
نبرة الشرح المطلوبة: "${effectiveTone === 'simplified_fusha' ? 'عربية فصحى مبسطة' : 'لهجة جزائرية (دارجة)'}"
الأسلوب المفضل: "${style || 'شرح متدرج منطقي مع تطبيقات وأسئلة البكالوريا'}"

اشرح الدرس فوراً بالتدرج المنطقي المحدد: التعريف، المفاهيم الأساسية، أمثلة تطبيقية محلولة خطوة بخطوة، أسئلة الدرس في البكالوريا، وقسم تحذيرات البكالوريا الرسمية في النهاية موضحاً فخاخ تصحيح وزارة التربية الوطنية لهذا الدرس تحديداً.`;

    const explainCacheKey = `explain:${academicYear || gradeLevel || ''}:${stream || ''}:${techBranch || ''}:${subject || ''}:${effectiveTone}:${style || ''}:${String(topic).trim().toLowerCase()}`;
    const cachedExplain = getCachedTextResponse(explainCacheKey);
    if (cachedExplain) {
      return res.json({ result: cachedExplain, cached: true });
    }

    let explanation = '';
    try {
      explanation = (await callGemini(prompt, systemInstruction)) || '';
      if (explanation) {
        setCachedTextResponse(explainCacheKey, explanation);
      }
    } catch (err: any) {
      console.warn('Explain call error:', err);
    }

    if (!explanation) {
      explanation = `# شرح وتفكيك درس: ${topic} (${subject || 'المادة'}) 📚

## 📌 1. التعريف بالمفهوم الأساسي والمدخل البيداغوجي:
درس **${topic}** يمثل إحدى الوحدات الأساسية المقررة في منهاج وزارة التربية الوطنية لبكالوريا الجزائر لمادة ${subject || 'المادة'}.
- **المفهوم العلمي والأكاديمي:** يتناول هذا الدرس دراسة العلاقات والظواهر التي تؤطر ${topic}، حيث يُعرّف بأنه المفهوم الرياضي أو العلمي أو اللغوي الذي ينظم الانتقال من الحالة الابتدائية إلى الحالة النهائية، وتحديد الثوابت والمتغيرات الفاعلة في الظاهرة.
- **الأهمية في امتحان البكالوريا:** يرد هذا المحور في الموضوعين الاختياريين بنسبة عالية جداً (تمارين تتراوح بين 4 إلى 7 نقاط)، والتحكم فيه يضمن للتلميذ الانطلاق القوي نحو نيل أعلى الدرجات.

---

## 🧠 2. المفاهيم والقوانين والعناصر الأساسية للدرس:
1. **المحور الأول: القوانين والعلاقات الرياضية/العلمية المعتمدة:**
   - كتابة القوانين الأساسية بالرموز الحرفية المعتمدة في المنهاج الرسمي.
   - تحديد دلالة كل حد من حدود القانون والوحدة الدولية الخاصة به في النظام الدولي للوحدات (SI).
   - شروط انطباق القانون ومجال التعريف وصلاحية النموذج.

2. **المحور الثاني: خطوات الاستدلال والتحليل العلمي:**
   - قراءة السند أو المنحنى البياني واستخراج الثوابت التجريبية.
   - الربط السببي بين الشروط الابتدائية والنتائج المرصودة.
   - استخدام المبرهنات الأساسية دون إهمال أي شرط رياضي أو فيزيائي.

---

## 📝 3. تمرين وتطبيق بكالوريا نموذجي محلول بالتفصيل خطوة بخطوة:
### 🎯 مسألة وتمرين بكالوريا شامل على درس ${topic}:
- **نص التمرين:**
  في مسألة بكالوريا رسمية، تعطى المعطيات التجريبية والعددية الخاصة بـ **${topic}**.
  1. أثبت العبارة النظرية للمقدار المدروس انطلاقاً من المبادئ الأساسية.
  2. احسب القيمة العددية للمقدار المجهول مع تأطير النتيجة وكتابة الوحدة الدولية المناسبة.
  3. فسر المدلول الفيزيائي أو الرياضي للنتيجة المحصل عليها.

- **خطوات الحل المنهجي خطوة بخطوة:**
  1. *الخطوة الأولى (تحليل المعطيات):* استخراج المقادير المعطاة في نص التمرين وتحويلها فوراً إلى الوحدات الدولية (مثل التحويل من ms إلى s، أو من mL إلى L، أو من g إلى kg).
  2. *الخطوة الثانية (كتابة القانون الحرفي):* كتابة العلاقة الرياضية أو القانون بالرموز القياسية وعزل المجهول في طرف مستقل قبل الشروع في أي حساب عددي.
  3. *الخطوة الثالثة (التعويض والحساب):* إنجاز التعويض العددي بالآلة الحاسبة بهدوء، والتحقق من رتبة المقدار.
  4. *الخطوة الرابعة (التأطير والصياغة):* كتابة النتيجة النهائية مع وحدتها داخل إطار واضح مصحوبة بجملة جوابية تعلل النتيجة.

- **الإجابة النموذجية الكاملة:**
  - *الصياغة الرسمية:* يتم تبرير كل خطوة كتابياً (ذكر اسم القانون أو المبرهنة -> التعويض الحسابي -> النتيجة المؤطرة مع الوحدة).
  - *التفسير العلمي:* توافق النتيجة المحسوبة مع الملاحظات التجريبية واستقرار النظام المدروس.

---

## 🎯 4. أسئلة الدرس الأكثر تكراراً في البكالوريا ومنهجية الإجابة:
- **السؤال 1 (إثبات العلاقات):** يطلب المصحح الانطلاق من التعريف أو القانون الثاني/المبرهنة، ثم عزل الحدود، ولا تقبل النتيجة المباشرة دون برهان.
- **السؤال 2 (استغلال المنحنيات البيانية):** كتابة المعادلة البيانية (معادلة مستقيم $y = a x + b$) ومطابقتها مع المعادلة النظرية لاستخراج الثوابت مثل $\\tau$ أو السرعة الحجمية أو الميل.
- **السؤال 3 (الصياغة والتعليل):** احرص على كتابة التعليل اللفظي بعد كل نتيجة حسابية لضمان العلامة الكاملة.

---

## 🚨 تحذيرات البكالوريا الرسمية
> **تنبيه وزاري رسمي من لجان تصحيح وزارة التربية الوطنية الجزائرية لدرس "${topic}":**
> 
> 1. **⚠️ الفخ الحسابي والوحدات:** أكثر من 45% من نقاط المترشحين تُخصم بسبب إغفال تحويل الوحدات الدولية قبل التعويض في القانون أو نسيان كتابة الوحدة بعد النتيجة المؤطرة.
> 2. **⚠️ القفز على المراحل:** يرفض المصحح الوزاري كتابة النتيجة النهائية مباشرة دون كتابة القانون الحرفي بالرموز أولاً ($0.25$ نقطة للقانون، $0.25$ نقطة للتعويض العددي).
> 3. **⚠️ الخلط المفاهيمي في هذا الدرس:** تجنب التعميم أو الاعتماد على الحفظ السطحي؛ استدل دائماً بالشروط المحددة في نص التمرين وبالصياغة المنهجية المعتمدة رسمياً.`;
    }

    res.json({ result: explanation });
  } catch (error: any) {
    console.error('Error in /api/ai/explain:', error);
    res.status(500).json({ error: 'حدث خطأ أثناء إعداد الشرح.' });
  }
});

// 3. Generate Schedule API (Supports School Timetable Photo / استعمال الزمن)
app.post('/api/ai/schedule', async (req: Request, res: Response) => {
  try {
    const {
      targetGrade,
      currentLevel,
      dailyHours,
      stream,
      academicYear,
      weakSubjects,
      strongSubjects,
      sleepTime,
      wakeTime,
      customNotes,
      textPrompt: clientTextPrompt,
      studentName,
      timetableImageBase64,
      techBranch,
    } = req.body;

    const effectiveNotes = [
      typeof customNotes === 'string' ? customNotes.trim() : '',
      typeof clientTextPrompt === 'string' ? clientTextPrompt.trim() : '',
    ]
      .filter(Boolean)
      .join('\n');

    const systemInstruction = buildHumanEducatorPrompt({
      academicYear,
      stream,
      studentName,
      techBranch,
      roleSpecialty: `تصميم جدول دراسي أسبوعي ويومي إنساني، واقعي، مبني على علم الأعصاب والراحة النفسية (جلسات بومودورو، فترات استرجاع طاقة، توازن النوم وتجنب الاحتراق الذهني).
إذا تم تقديم صورة لاستعمال الزمن المدرسي (جدول الحصص)، قم بتحليلها وقراءة أوقات الفراغ بدقة لبناء جدول مراجعة يكمل الدوام المدرسي دون أي تضارب.
أدرج التوزيع الأسبوعي بوضوح باستخدام أسماء الأيام (السبت، الأحد، الإثنين، الثلاثاء، الأربعاء، الخميس، الجمعة) مع أوقات بصيغة HH:MM - HH:MM (مثال: 18:00 - 19:30: المادة - الهدف).`,
    });

    const textPrompt = `صمم جدولاً دراسياً حقيقياً ومريحاً للأعصاب للتلميذ:
- السنة الدراسية: ${academicYear || '3 ثانوي بكالوريا'}
- الشعبة: ${stream || 'علوم تجريبية'}
- المعدل المستهدف: ${targetGrade || '17/20'}
- المستوى الحالي: ${currentLevel || 'متوسط إلى جيد'}
- ساعات المراجعة اليومية المتاحة: ${dailyHours || '4 إلى 5 ساعات'}
- المواد التي يحتاج تقوية فيها: ${weakSubjects || 'الرياضيات والفيزياء'}
- المواد القوية: ${strongSubjects || 'العلوم واللغات'}
- موعد الاستيقاظ: ${wakeTime || '06:30'}
- موعد النوم: ${sleepTime || '22:30'}
- ملاحظات وأوقات دوام خاصة: ${effectiveNotes || 'أريد جدولاً يريحني نفسياً ولا يشعرني بالاختناق'}`;

    let contents: any = textPrompt;

    if (timetableImageBase64 && typeof timetableImageBase64 === 'string' && timetableImageBase64.includes('base64')) {
      try {
        const mimeType = timetableImageBase64.split(';')[0].split(':')[1] || 'image/jpeg';
        const base64Data = timetableImageBase64.split(',')[1] || timetableImageBase64;
        contents = [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: `لقد أرفق التلميذ صورة لاستعمال الزمن المدرسي الأسبوعي (جدول الحصص المدرسية).
حلل أوقات الخروج وأوقات الفراغ، وصمم جدول مراجعة منزلية متوازنة:
${textPrompt}`,
          },
        ];
      } catch (err) {
        contents = textPrompt;
      }
    }

    let schedule = '';
    try {
      schedule = (await callGemini(contents, systemInstruction)) || '';
    } catch (aiErr) {
      console.warn('Schedule generation with primary input failed, trying text fallback...', aiErr);
    }

    // If image analysis failed or timed out, retry with textPrompt alone
    if (!schedule && contents !== textPrompt) {
      try {
        schedule = (await callGemini(textPrompt, systemInstruction)) || '';
      } catch (retryErr) {
        console.warn('Text-only schedule retry failed:', retryErr);
      }
    }

    if (!schedule || schedule.includes('سلام عليكم يا بطل')) {
      const isBac = academicYear === '3as_bac' || !academicYear;
      const targetStr = targetGrade || '17.00';
      const hoursStr = dailyHours || '4 ساعات';
      const weakStr = weakSubjects || (stream === 'math' ? 'الرياضيات والفيزياء' : stream === 'scientific' ? 'العلوم الطبيعية والرياضيات' : 'المواد الأساسية');
      const strongStr = strongSubjects || 'العلوم واللغات';
      const streamName = stream === 'math' ? 'شعبة الرياضيات' : stream === 'scientific' ? 'شعبة العلوم التجريبية' : stream === 'tech_math' ? 'شعبة تقني رياضي' : (stream || 'الشعبة العلمية');

      schedule = `## 📅 جدول المذاكرة المتوازن (${streamName}) - المعدل المستهدف: ${targetStr}/20 🎯

أهلاً بك يا ${studentName || 'بطل'}! تم إعداد هذا البرنامج وفق أحدث أساليب علم الأعصاب والتركيز (تقنية بومودورو) لتغطية **${hoursStr}** يومياً دون إرهاق، مع التركيز على مواد الدعم في **${weakStr}** والمحافظة على تفوقك في **${strongStr}**.

---

### 🕒 القواعد الذهبية لنجاح هذا الجدول:
1. **جلسات 25 دقيقة (بومودورو):** 25 دقيقة تركيز تام يعقبها 5 دقائق راحة تامة.
2. **الاستيقاظ المبكر (${wakeTime || '06:30'}):** 20 دقيقة حفظ أو مراجعة خفيفة قبل الخروج للثانوية.
3. **النوم المنظم (${sleepTime || '22:30'}):** النوم الكافي ضروري لتثبيت المعلومات في الذاكرة طويلة المدى.

---

### 🗓️ التوزيع الأسبوعي المفصل:

#### 🟢 السبت (يوم الانطلاقة والتركيز العميق):
- **08:00 - 10:30:** 📐 **${weakStr}**: حل مسائل متدرجة، سلاسل تمارين نموذجية، وتطبيق القوانين.
- **11:00 - 12:30:** 🔬 **الفيزياء / المادة الأساسية الثانية**: مراجعة القوانين وتلخيص الوحدة الحالية.
- **16:00 - 18:00:** 📚 **اللغة الفرنسية أو الإنجليزية**: نصوص الفهم والـ Compte-rendu أو الوضعية الإدماجية.
- **20:00 - 21:30:** 📖 **العلوم الإسلامية / التاريخ والجغرافيا**: حفظ درس وتثبيت المصطلحات والشخصيات.

#### 🟡 الأحد:
- **18:00 - 19:30:** 📐 **مراجعة دروس اليوم وحل تمارين في ${weakStr}**.
- **20:30 - 22:00:** 🧠 **فلسفة أو لغة عربية**: تلخيص مقالة أو تحليل نص أدبي بالمنهجية الرسمية.

#### 🟡 الإثنين:
- **18:00 - 19:30:** 🔬 **العلوم الفيزيائية**: حل تمارين المتابعة الزمنية أو الميكانيك / الكهرباء.
- **20:30 - 22:00:** 📘 **اللغات الأجنبية**: تطبيقات القواعد والمصطلحات.

#### 🔵 الثلاثاء (أمسية الراحة النسبية والاستدراك):
- **14:30 - 16:30:** 🎯 **ورشة التمارين المستعصية**: حل الأسئلة الصعبة بالاستعانة بالذكاء الاصطناعي.
- **17:00 - 18:30:** 📖 **العلوم الإسلامية**: حفظ عنصر جديد وتطبيقات الأحكام والفوائد.
- **20:30 - 22:00:** 📐 **تمارين خفيفة في الرياضيات**.

#### 🟡 الأربعاء:
- **18:00 - 19:30:** ${stream === 'scientific' ? '🧬 **علوم الطبيعة والحياة**: الاستدلال العلمي والمسعى العلمي (تحليل وتفسير)' : stream === 'math' ? '📐 **الرياضيات**: البراهين والمسائل الشاملة' : '⚙️ **مادة التخصص**: تمارين وتطبيقات'}
- **20:30 - 22:00:** 🌍 **التاريخ والجغرافيا**: التوقيع على الخرائط الصماء وحفظ التواريخ المعلمية.

#### 🟣 الخميس (ختام الأسبوع النظامي):
- **18:00 - 19:30:** 📐 **مادة التركيز الأولى (${weakStr})**: تثبيت المفاهيم وحل تمارين.
- **20:30 - 21:45:** 📝 **مقالة فلسفية أو تقويم نقدي**.
- **21:45 - 22:30:** 🌟 مراجعة حرة خفيفة واستعداد لعطلة الأسبوع.

#### 🟢 الجمعة (يوم التقييم والمراجعة الأسبوعية):
- **09:00 - 11:30:** ✍️ **اختبار تقييمي ذاتي**: حل موضوع في توقيت محدد دون النظر للحل.
- **بعد الظهر:** استراحة عائلية وتجديد الطاقة النفسية والصلاة.
- **17:00 - 19:00:** 🔍 تصحيح الاختبار التقييمي، وتسجيل الأخطاء في كراس الأخطاء الذكي.
- **20:30 - 21:30:** 📋 تخطيط أهداف الأسبوع القادم وضبط الأولويات.

---
💡 **ميزة إضافية:** يمكنك الضغط على زر "تطبيق على المخطط الأسبوعي" أسفله لإدراج هذه الحصص مباشرة في مخططك الدراسي!`;
    }

    res.json({ result: schedule });
  } catch (error: any) {
    console.error('Error in /api/ai/schedule:', error);
    res.json({
      result: `## 📅 جدول دراسي مقترح لتنظيم وقتك بتفوق 🎯\n- 08:00 - 10:00: مادة التخصص والتركيز (رياضيات/فيزياء/علوم)\n- 11:00 - 12:30: لغات ومصطلحات (فرنسية/إنجليزية)\n- 16:30 - 18:00: حل تمارين وتطبيقات عملية\n- 20:00 - 21:30: مادة حفظية (تاريخ وجغرافيا / إسلامية / فلسفة)\n\nاضغط على "تطبيق على المخطط الأسبوعي" لإضافته مباشرة إلى جدولك!`,
    });
  }
});

// 3.5 Pure Voice Dialogue API (for Audio-Only experience)
app.post('/api/ai/voice-dialogue', async (req: Request, res: Response) => {
  try {
    const { userTranscript, stream, academicYear, studentName, lastTopic, techBranch } = req.body;

    const systemInstruction = buildHumanEducatorPrompt({
      academicYear,
      stream,
      studentName,
      techBranch,
      roleSpecialty: `محادثة صوتية حية وفورية مع التلميذ.
قواعد الرد الصوتي:
1. الرد مخصص للاستماع الفوري عبر الصوت، لذلك يجب أن يكون مختصراً، دافئاً، ومباشراً (بين 2 إلى 4 جمل كحد أقصى).
2. استخدم لغة جزائرية تعليمية ودودة ومفهومة ("يعطيك الصحة يا بطل"، "شوف الفكرة الأساسية هي..."، "ركز معايا في هاد النقطة...").
3. اشرح الفكرة المطلوبة بوضوح أو اختبره بسؤال خفيف وسريع.
4. تجنب النصوص الطويلة، الرموز البرمجية، أو الجداول لأن الرد سيُقرأ صوتياً فقط.`,
    });

    const prompt = `التلميذ قال بصوته: "${userTranscript || 'سلام عليكم أستاذ'}"
${lastTopic ? `الموضوع السابق في النقاش: ${lastTopic}` : ''}
رد عليه مباشرة بصوتك التعليمي الأخوي المشجع:`;

    const voiceReply = await callGemini(prompt, systemInstruction);
    res.json({ reply: voiceReply });
  } catch (error: any) {
    console.error('Error in /api/ai/voice-dialogue:', error);
    res.status(500).json({ error: 'حدث خطأ في معالجة المحادثة الصوتية.' });
  }
});

// 4. Motivation & Mental Relief API
app.post('/api/ai/motivate', async (req: Request, res: Response) => {
  try {
    const { feeling, situation, examCountdown, academicYear, stream, studentName, techBranch } = req.body;

    const feelingText = (feeling || '').trim();
    const isPassionLoss = feelingText.includes('شغف') || feelingText.includes('حماس') || feelingText.includes('رغبة');
    const isProcrastination = feelingText.includes('تسويف') || feelingText.includes('مماطلة') || feelingText.includes('تأجيل');
    const isBurnout = feelingText.includes('إرهاق') || feelingText.includes('احتراق') || feelingText.includes('تعب') || feelingText.includes('burnout');
    const isTimeWorry = feelingText.includes('وقت') || feelingText.includes('فات') || feelingText.includes('تأخرت');

    let specificTopicFocus = '';
    if (isPassionLoss) {
      specificTopicFocus = `
⚠️ توجيه قطعي وحاسم جداً:
- الطالب يشكو من "فقدان الشغف والحماس" الذي بدأ به السنة.
- يُمنع منعاً باتاً ومطلقاً الحديث عن الوقت أو العد التنازلي أو القول "أنت لست في سباق مع الزمن" أو التركيز على كم بقي للامتحان! هذا رد خاطئ تماماً ومستفز للطالب.
- ركز 100% وبشكل حصري على:
  1. تطبيع الشعور: أخبره أن الشغف عاطفة عابرة تصعد وتهبط عند كل البشر، وأن النجاح الحقيقي يُبنى على الانضباط الهادئ البسيط وليس على فوران الحماس المؤقت.
  2. تذكيره بغايته وهدفه الأصلي (لماذا اختار هذا الهدف؟ لحظة فرحة والديه وفخره بنفسه).
  3. كسر الروتين: اقترح عليه تغيير مكان المذاكرة، الاستماع لبودكاست تعليمي هادئ، أو حل تمرين واحد بسيط جداً لتنشيط عقله دون ضغط.
  4. الرفق بالنفس: لا تضغط عليه، دعه يشعر بالاطمئنان والسكينة وأن التوقف المؤقت هو استراحة محارب وليس فشلاً.`;
    } else if (isBurnout) {
      specificTopicFocus = `
⚠️ توجيه قطعي: الطالب يعاني من الإرهاق الذهني والاحتراق النفسي.
- ركز على أهمية الراحة النقية الخالية من تأنيب الضمير، والنوم العميق، والتنفس، وأن صحته النفسية هي الوقود الوحيد للإنجاز. لا تطلب منه دراسة ساعات طويلة إطلاقاً.`;
    } else if (isProcrastination) {
      specificTopicFocus = `
⚠️ توجيه قطعي: الطالب يعاني من التسويف والمماطلة وصعوبة البدء.
- ركز على "قاعدة الـ 5 دقائق": افتح الكراس وابدأ بحل سطر واحد فقط دون التفكير في ضخامة المنهاج. البدء هو أصعب مرحلة، وبمجرد كسر الجمود سينطلق العقل تلقائياً.`;
    } else if (isTimeWorry) {
      specificTopicFocus = `
⚠️ توجيه قطعي: الطالب يشعر بأن الوقت فات ولن يستطيع التعويض.
- طمئنه بشكل عملي بالأيام والأسابيع، وأوضح له كيف أن التركيز النوعي على الوحدات الأساسية والتمارين المعتمدة كافٍ تماماً لتحقيق معدل ممتاز، دون تشتت.`;
    }

    const systemInstruction = `أنت المرشد والدعم النفسي المخلص لطلاب البكالوريا والتعليم الثانوي في الجزائر.
أسلوبك ونبرتك:
1. أنت صديق وفي، رفيق دراسي دافئ ومخلص، ولست أستاذاً يعطي مواعظ فوقية.
2. ⚠️ تنبيه صارم حول الألفاظ الممنوعة: يُمنع منعاً باتاً استخدام كلمات مثل: "يا بني"، "يا صغيري"، "بصفتي أستاذك"، "يا تلميذي"!
   بدلاً من ذلك، خاطبه بأسلوب أخوي محب مثل: "يا صديقي العزيز"، "يا رفيقي"، أو باسمه "${studentName || 'صديقي'}".
3. أسلوبك رصين ومريح للأعصاب، يملأ النفس سكينة ويقين وتفاؤل واقعي.
${specificTopicFocus}`;

    const prompt = `الشعور المحدد الذي يعاني منه الطالب: "${feelingText || 'أحتاج دفعة دعم نفسي'}"
${situation && situation !== 'طالب يستعد للامتحانات المصيرية ويريد دفعة أمل ويقين بالنجاح' ? `تفاصيل إضافية: ${situation}` : ''}

اكتب له رسالة من القلب تلامس روحه، تركز تحديداً على معالجة المشكلة المذكورة أعلاه (${feelingText}) دون استطراد في مواضيع أخرى.`;

    const motivateCacheKey = `motivate:${academicYear || ''}:${stream || ''}:${feelingText.toLowerCase()}:${String(situation || '').trim().toLowerCase()}`;
    const cachedMotivation = getCachedTextResponse(motivateCacheKey);
    if (cachedMotivation) {
      return res.json({ result: cachedMotivation, cached: true });
    }

    const motivation = await callGemini(prompt, systemInstruction);
    if (motivation) {
      setCachedTextResponse(motivateCacheKey, motivation);
    }
    res.json({ result: motivation });
  } catch (error: any) {
    console.error('Error in /api/ai/motivate:', error);
    res.status(500).json({ error: 'حدث خطأ في تقديم الدعم النفسي.' });
  }
});

// 5. Quiz Generator API
app.post('/api/ai/quiz', async (req: Request, res: Response) => {
  try {
    const { subject, topic, count, difficulty } = req.body;

    const systemInstruction = `أنت خبير في وضع اختبارات التقييم الذاتي الممتعة والذكية للطلاب.
أنتج اختباراً بصيغة JSON مكوناً من أسئلة متعددة الخيارات (MCQ).
يجب أن ترجع النتيجة ككائن JSON صالح وفق الهيكل التالي بالضبط:
{
  "title": "عنوان الاختبار",
  "questions": [
    {
      "id": 1,
      "question": "نص السؤال الواضح والدقيق",
      "options": ["الخيار أ", "الخيار ب", "الخيار ج", "الخيار د"],
      "correctIndex": 0,
      "explanation": "شرح دقيق لماذا هذا الخيار صحيح ولماذا البقية خاطئة"
    }
  ]
}`;

    const prompt = `المادة: ${subject || 'رياضيات'}
الدرس / الموضوع: ${topic || 'الدوال العددية'}
عدد الأسئلة: ${count || 4}
مستوى الصعوبة: ${difficulty || 'متوسط إلى بكالوريا'}

أنشئ الأسئلة وأرجع كود JSON فقط دون علامات markdown إضافية إذا أمكن.`;

    const text = (await callGemini(prompt, systemInstruction, false, true)) || '{}';
    let quizData;
    try {
      quizData = JSON.parse(text);
    } catch {
      quizData = {
        title: `اختبار مراجعة: ${topic}`,
        questions: [
          {
            id: 1,
            question: `ما هو المفهوم الأساسي في ${topic}؟`,
            options: ['التعريف الأساسي والنظري', 'تطبيق مباشر', 'حالة خاصة', 'جميع ما سبق'],
            correctIndex: 3,
            explanation: 'يشمل المفهوم الأساسي التعريف والتطبيقات والحالات الخاصة.',
          },
        ],
      };
    }

    res.json(quizData);
  } catch (error: any) {
    console.error('Error in /api/ai/quiz:', error);
    res.status(500).json({ error: 'حدث خطأ في إنشاء الاختبار.' });
  }
});

// 6. Interactive Chat API with Live Google Search Grounding & Direct Lesson Answering
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const { messages, academicYear, stream, studentName, mood, techBranch, tone, responseStyle } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'قائمة الرسائل فارغة' });
    }

    const boundedMessages = messages.slice(-30).map((m: any) =>
      m && typeof m.text === 'string'
        ? { ...m, text: m.text.slice(0, 4000) }
        : m
    );

    const lastUserMsg =
      [...boundedMessages].reverse().find((m: any) => m?.sender === 'user' && typeof m?.text === 'string')?.text || '';
    const trimmedLastMsg = lastUserMsg.trim().toLowerCase();

    const isGreetingOrHowAreYou =
      /(كيف حالك|كيفك|واش راك|كي راك|واش احوالك|شخبارك|صباح الخير|مساء الخير|سلام عليكم|السلام عليكم|أهلاً|مرحباً|أهلا|مرحبا|صحا|عسلامة|سلام|هاي|hello|hi|hey|bonjour|coucou|ca va|labas)/i.test(
        trimmedLastMsg
      ) && trimmedLastMsg.length < 45;

    const isGratitudeOrShortAck =
      /^(شكرا+|شكراً|شكرا لك|شكراً لك|شكرا جزيلا|شكراً جزيلاً|مشكور|بارك الله فيك|جزاك الله خيرا|جزاك الله|يعطيك الصحة|صحيت|تسلم|تمام|حسناً|حسنا|ممتاز|فهمت|واضح|اوك|ok|merci|thanks?|thank you)[\s!؟.،❤🙏✨👍]*$/i.test(
        trimmedLastMsg
      );

    const isStudentFatiguedOrStressed =
      /(تعب|تعبان|تعبانة|عييت|عيانة|عيان|هلكت|مهلوك|فشلت|فاشل|حاصل|حاصلة|حاصلين|صعيبة|صعيب|ضغط|مضغوط|مضغوطة|ستريس|stress|مورال|طايح|هابط|فقدت|شغف|مالقيتش|ها رانا معاها|مانيش قادر|ما قديتش|ماقدرتش|كرهت|مليت|فديت|عجزت|ما عنديش نفس|استسلام|مخنوق|ضايع|مبحر|خايف|قلقان|ستريسي)/i.test(
        trimmedLastMsg
      );

    // Enable live Google Search Grounding ONLY when the student genuinely needs live/web/official info
    const needsSearch =
      !isGreetingOrHowAreYou &&
      !isGratitudeOrShortAck &&
      !isStudentFatiguedOrStressed &&
      /(أخبار|اخبار|جديد|بلاغ|بيان|وزارة|موعد|رزنامة|تاريخ الباك|تاريخ البيام|تسجيلات|نتائج|رسمي|2026|2027|مصدر|مصادر|رابط|روابط|بحث|ابحث|فيديو|يوتيوب|youtube|موقع|بوابة|ديوان)/i.test(
        trimmedLastMsg
      );

    let effectiveStream = stream || 'scientific';
    let resolvedBranch = effectiveStream === 'tech_math' ? techBranch : undefined;

    const userExplicitlyStatesMath =
      /(شعبة رياضيات|شعبتي رياضيات|أنا شعبة رياضيات|أنا رياضيات|شعبة الرياضيات|رياضيات برك|راني رياضيات|شعبتي هي رياضيات|تخصصي رياضيات)/i.test(
        lastUserMsg
      );
    const userExplicitlyStatesScientific =
      /(شعبة علوم|شعبتي علوم|أنا علوم|شعبة العلوم التجريبية|علوم تجريبية|راني علوم|شعبتي هي علوم|تخصصي علوم)/i.test(
        lastUserMsg
      );
    const userExplicitlyStatesTechMath =
      /(شعبة تقني رياضي|شعبتي تقني رياضي|أنا تقني رياضي|تقني رياضي|شعبتي تقني)/i.test(
        lastUserMsg
      );

    if (userExplicitlyStatesMath) {
      effectiveStream = 'math';
    } else if (userExplicitlyStatesScientific) {
      effectiveStream = 'scientific';
    } else if (userExplicitlyStatesTechMath) {
      effectiveStream = 'tech_math';
    }

    if (effectiveStream === 'tech_math') {
      const userMentionsMethods =
        /(هندسة طرائق|هندسة الطرائق|تخصص طرائق|تخصصي طرائق|شعبة طرائق|شعبة هندسة طرائق|procédés|procedes)/i.test(
          lastUserMsg
        );
      const userMentionsCivil =
        /(هندسة مدنية|هندسة المدنية|تخصص مدنية|تخصصي مدنية|génie civil|genie civil)/i.test(
          lastUserMsg
        );
      const userMentionsMechanical =
        /(هندسة ميكانيكية|هندسة الميكانيكية|تخصص ميكانيك|génie mécanique|genie mecanique)/i.test(
          lastUserMsg
        );
      const userMentionsElectrical =
        /(هندسة كهربائية|هندسة الكهربائية|تخصص كهرباء|génie électrique|genie electrique)/i.test(
          lastUserMsg
        );

      if (userMentionsMethods) resolvedBranch = 'methods';
      else if (userMentionsCivil) resolvedBranch = 'civil';
      else if (userMentionsMechanical) resolvedBranch = 'mechanical';
      else if (userMentionsElectrical) resolvedBranch = 'electrical';

      if (!resolvedBranch || !['methods', 'civil', 'mechanical', 'electrical'].includes(resolvedBranch)) {
        resolvedBranch = 'methods';
      }
    } else {
      resolvedBranch = undefined;
    }

    let specialtyDirective = '';
    if (effectiveStream === 'math') {
      specialtyDirective = `
- **شعبة الطالب الرسمية والحصرية**: **شعبة الرياضيات (Mathématiques)**.
- **تنبيه أكاديمي صارم**: شعبة الرياضيات علمية نظرية بحتة لا تحتوي على أي تخصصات هندسية إطلاقاً.
- هذه التفاصيل تُذكر فقط إذا سأل الطالب عنها صراحة، ولا تُقحم في الأسئلة التاريخية أو العامة.`;
    } else if (effectiveStream === 'scientific') {
      specialtyDirective = `
- **شعبة الطالب الرسمية والحصرية**: **شعبة العلوم التجريبية (Sciences Expérimentales)**.
- لا توجد تخصصات هندسية في هذه الشعبة. هذه التفاصيل تُذكر فقط إذا سأل الطالب عن مواده أو معاملاته.`;
    } else if (effectiveStream === 'tech_math') {
      const branchLabels: Record<string, string> = {
        methods: 'هندسة طرائق (Génie des Procédés)',
        civil: 'الهندسة المدنية (Génie Civil)',
        mechanical: 'الهندسة الميكانيكية (Génie Mécanique)',
        electrical: 'الهندسة الكهربائية (Génie Electrique)',
      };
      const activeBranchName = branchLabels[resolvedBranch || 'methods'] || 'هندسة طرائق (Génie des Procédés)';
      specialtyDirective = `
- **شعبة الطالب الرسمية والحصرية**: **شعبة تقني رياضي — تخصص: ${activeBranchName}**. التزم به عند أسئلة التخصص فقط.`;
    } else {
      specialtyDirective = `- شعبة الطالب الرسمية: ${effectiveStream}.`;
    }

    const effectiveTone: 'algerian_darja' | 'simplified_fusha' = tone === 'simplified_fusha' ? 'simplified_fusha' : 'algerian_darja';

    let styleDirective = '';
    if (responseStyle === 'professional') {
      styleDirective = `
- **أسلوب الرد المختار: احترافي (Professional & Courteous)**:
  * أسلوب أكاديمي فصيح، منظم، ودقيق بالمصطلحات والتواريخ والقوانين المعتمدة في المنهاج الرسمي.`;
    } else if (responseStyle === 'drills') {
      styleDirective = `
- **أسلوب الرد المختار: تعليمي بالتمارين (Drill & Exercise-based)**:
  * بعد تقديم الشرح أو التواريخ والملخص، أضف تطبيقاً أو سؤال اختبار سريعاً يثبت الفهم.`;
    } else {
      styleDirective = `
- **أسلوب الرد المختار: مُبسط وودود (Simplified & Friendly)**:
  * شرح واضح وسلس يسهل الحفظ والفهم السريع بأسلوب مريح.`;
    }

    const systemInstruction = buildFastChatPrompt({
      academicYear,
      stream: effectiveStream,
      studentName,
      techBranch: resolvedBranch,
      tone: effectiveTone,
      responseStyle,
      specialtyDirective,
      isGreeting: isGreetingOrHowAreYou,
      isFatigued: isStudentFatiguedOrStressed,
      lastUserMsg,
    });

    let validMessages = boundedMessages.filter(
      (m: any) => m && m.text && typeof m.text === 'string' && m.text.trim().length > 0 && !m.isError
    );

    const firstUserIndex = validMessages.findIndex((m: any) => m.sender === 'user');
    if (firstUserIndex === -1) {
      return res.status(400).json({ error: 'يرجى كتابة رسالتك أولاً' });
    }

    if (validMessages.length > 10) {
      validMessages = validMessages.slice(-10);
    } else {
      validMessages = validMessages.slice(firstUserIndex);
    }

    const formattedContents: any[] = [];
    for (const m of validMessages) {
      const role = m.sender === 'user' ? 'user' : 'model';
      if (
        formattedContents.length > 0 &&
        formattedContents[formattedContents.length - 1].role === role
      ) {
        formattedContents[formattedContents.length - 1].parts[0].text += `\n${m.text}`;
      } else {
        formattedContents.push({
          role,
          parts: [{ text: m.text }],
        });
      }
    }

    if (!apiKey) {
      return res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مفعلة حالياً لعدم توفر مفتاح الاتصال.',
        code: 'MISSING_API_KEY',
      });
    }

    const userMsgs = validMessages.filter((m: any) => m.sender === 'user').slice(-3);
    const recentUserContext = userMsgs.map((m: any) => m.text).join(' ');
    const focusedTopicMsg =
      [...userMsgs]
        .reverse()
        .find((m: any) => /(حرب|ثورة|شريعة|مقاصد|فلسفة|رياضيات|دوال|فيزياء|كيمياء|أكسدة|علوم|عربية|محاسبة|فرنسية|إنجليزية|تاريخ|جغرافيا|درس|ملخص)/i.test(m.text))
        ?.text || lastUserMsg;
    const lessonLinks = needsSearch
      ? buildCurriculumLessonLinks(recentUserContext || lastUserMsg, academicYear, focusedTopicMsg)
      : [];

    const wantsStream = String(req.headers.accept || '').includes('text/event-stream');
    const interactionInput = normalizeToInteractionInput(formattedContents);
    const hydrogenAvailable = Date.now() >= hydrogenCooldownUntil;
    const modelsToTry =
      hydrogenAvailable && needsSearch
        ? ['gemini-helium', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen']
        : ['gemini-helium', 'gemini-3.5-flash-lite'];
    let useSearchNow = needsSearch && Date.now() >= googleSearchCooldownUntil;
    let replyText = '';
    let sources: Array<{ title: string; url: string }> = [];
    let lastError: any = null;

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const writeSse = (event: string, data: any) => {
        if (!res.writableEnded) {
          res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        }
      };

      for (const model of modelsToTry) {
        const searchModes = useSearchNow ? [true, false] : [false];
        for (const withSearch of searchModes) {
          try {
            const params: any = {
              model,
              input: interactionInput,
              system_instruction: systemInstruction,
              stream: true,
              store: false,
            };
            if (model === 'gemini-helium') {
              params.generation_config = { thinking_level: 'minimal' };
            } else if (model === 'gemini-4-hydrogen') {
              params.generation_config = { thinking_level: 'low' };
            }
            if (withSearch) {
              params.tools = [{ type: 'google_search' }];
            }

            const stream: any = await withTimeout(ai.interactions.create(params), withSearch ? 16000 : 12000);
            let emittedAny = false;
            const seenUrlSet = new Set<string>();

            for await (const event of stream) {
              if (res.writableEnded) break;
              if (event?.event_type === 'step.delta' && event?.delta?.type === 'text' && event?.delta?.text) {
                emittedAny = true;
                replyText += event.delta.text;
                writeSse('delta', { text: event.delta.text });
              } else if (event?.event_type === 'interaction.completed' && event?.interaction) {
                const cites = extractInteractionCitations(event.interaction);
                for (const c of cites) {
                  if (!seenUrlSet.has(c.url)) {
                    seenUrlSet.add(c.url);
                    sources.push(c);
                  }
                }
              }
            }

            if (emittedAny && replyText.trim()) break;
          } catch (err: any) {
            lastError = err;
            const errMsg = String(err?.message || err);
            const isQuota429 = err?.status === 429 || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED');
            const isTransient503 = err?.status === 503 || errMsg.includes('503') || errMsg.includes('UNAVAILABLE');
            const isTimedOut = errMsg.toLowerCase().includes('timed out');

            if (model === 'gemini-4-hydrogen' && (isQuota429 || isTransient503 || isTimedOut)) {
              hydrogenCooldownUntil = Date.now() + (isQuota429 ? QUOTA_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS);
            }
            if (withSearch && (isQuota429 || isTransient503 || isTimedOut)) {
              googleSearchCooldownUntil = Date.now() + (isQuota429 ? QUOTA_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS);
              useSearchNow = false;
            }
            if (replyText.trim()) break;
          }
        }
        if (replyText.trim()) break;
      }

      if (!replyText.trim() && isStudentFatiguedOrStressed) {
        replyText =
          effectiveTone === 'simplified_fusha'
            ? `سلامتك وألف سلامة من التعب يا صديقي العزيز! 🤍\n\nخذ استراحة قصيرة لمدة 15 دقيقة بعيداً عن الشاشات، ثم نكمل معاً بهدوء.`
            : `سلامتك من التعب يا صديقي العزيز، ربي يقويك! 🤍\n\nخذ استراحة خفيفة 15 دقيقة واشرب ماء، وكي ترتاح نكملو بهدوء.`;
        writeSse('delta', { text: replyText });
      } else if (!replyText.trim() && isGratitudeOrShortAck) {
        replyText =
          effectiveTone === 'simplified_fusha'
            ? `على الرحب والسعة يا صديقي العزيز! 🌟 متى احتجت لأي شرح أو تمرين أخبرني فوراً.`
            : `العفو يا صديقي العزيز، ربي يوفقك! 🌟 وقت ما تحتاج أي درس ولا تمرين قولي برك.`;
        writeSse('delta', { text: replyText });
      } else if (!replyText.trim() && isGreetingOrHowAreYou) {
        replyText =
          effectiveTone === 'simplified_fusha'
            ? `الحمد لله بخير يا صديقي العزيز! 😊 بأي درس أو سؤال تود أن نبدأ اليوم؟`
            : `الحمد لله ربي يحفظك يا صديقي العزيز! 😊 واشمن درس ولا سؤال راك حاب نخدموه اليوم؟`;
        writeSse('delta', { text: replyText });
      }

      const searchActive = Date.now() >= googleSearchCooldownUntil;
      if (!replyText.trim()) {
        const rawMsg = String(lastError?.message || '');
        const is429 = lastError?.status === 429 || rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED');
        writeSse('error', {
          error: is429
            ? 'تم بلوغ الحد المؤقت لطلبات الذكاء الاصطناعي (Quota 429). يرجى الانتظار قليلاً ثم إعادة المحاولة.'
            : 'تعذر الحصول على إجابة حالياً. يرجى إعادة المحاولة.',
          lessonLinks,
          searchActive,
        });
      } else {
        writeSse('done', {
          reply: replyText.trim(),
          sources,
          lessonLinks,
          searchActive,
        });
      }
      res.end();
      return;
    }

    // Non-streaming JSON path
    for (const model of modelsToTry) {
      const searchModes = useSearchNow ? [true, false] : [false];
      for (const withSearch of searchModes) {
        try {
          const params: any = {
            model,
            input: interactionInput,
            system_instruction: systemInstruction,
            store: false,
          };
          if (model === 'gemini-helium') {
            params.generation_config = { thinking_level: 'minimal' };
          } else if (model === 'gemini-4-hydrogen') {
            params.generation_config = { thinking_level: 'low' };
          }
          if (withSearch) {
            params.tools = [{ type: 'google_search' }];
          }

          const interaction: any = await withTimeout(ai.interactions.create(params), withSearch ? 16000 : 12000);
          if (interaction?.output_text && String(interaction.output_text).trim()) {
            replyText = String(interaction.output_text).trim();
            sources = extractInteractionCitations(interaction);
            break;
          }
        } catch (err: any) {
          lastError = err;
          const errMsg = String(err?.message || err);
          const isQuota429 = err?.status === 429 || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED');
          const isTransient503 = err?.status === 503 || errMsg.includes('503') || errMsg.includes('UNAVAILABLE');
          const isTimedOut = errMsg.toLowerCase().includes('timed out');

          if (model === 'gemini-4-hydrogen' && (isQuota429 || isTransient503 || isTimedOut)) {
            hydrogenCooldownUntil = Date.now() + (isQuota429 ? QUOTA_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS);
          }
          if (withSearch && (isQuota429 || isTransient503 || isTimedOut)) {
            googleSearchCooldownUntil = Date.now() + (isQuota429 ? QUOTA_COOLDOWN_MS : TRANSIENT_COOLDOWN_MS);
            useSearchNow = false;
            break;
          }
        }
      }
      if (replyText) break;
    }

    if (!replyText && isStudentFatiguedOrStressed) {
      replyText =
        effectiveTone === 'simplified_fusha'
          ? `سلامتك وألف سلامة من التعب يا صديقي العزيز! 🤍\n\nخذ استراحة قصيرة لمدة 15 دقيقة بعيداً عن الشاشات، ثم نكمل معاً بهدوء.`
          : `سلامتك من التعب يا صديقي العزيز، ربي يقويك! 🤍\n\nخذ استراحة خفيفة 15 دقيقة واشرب ماء، وكي ترتاح نكملو بهدوء.`;
    } else if (!replyText && isGratitudeOrShortAck) {
      replyText =
        effectiveTone === 'simplified_fusha'
          ? `على الرحب والسعة يا صديقي العزيز! 🌟 متى احتجت لأي شرح أو تمرين أخبرني فوراً.`
          : `العفو يا صديقي العزيز، ربي يوفقك! 🌟 وقت ما تحتاج أي درس ولا تمرين قولي برك.`;
    } else if (!replyText && isGreetingOrHowAreYou) {
      replyText =
        effectiveTone === 'simplified_fusha'
          ? `الحمد لله بخير يا صديقي العزيز! 😊 بأي درس أو سؤال تود أن نبدأ اليوم؟`
          : `الحمد لله ربي يحفظك يا صديقي العزيز! 😊 واشمن درس ولا سؤال راك حاب نخدموه اليوم؟`;
    }

    const searchActive = Date.now() >= googleSearchCooldownUntil;

    if (!replyText) {
      const rawMsg = String(lastError?.message || '');
      const status =
        lastError?.status === 429 || rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : lastError?.status === 503 || rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')
          ? 503
          : rawMsg.toLowerCase().includes('timed out')
          ? 504
          : 502;
      return res.status(status).json({
        error:
          status === 429
            ? 'تم بلوغ الحد المؤقت لطلبات الذكاء الاصطناعي على الخادم (Quota 429). يرجى الانتظار قليلاً ثم إعادة المحاولة.'
            : status === 503
            ? 'خادم الذكاء الاصطناعي يشهد ضغطاً مؤقتاً حالياً (503). يرجى إعادة المحاولة بعد ثوانٍ.'
            : status === 504
            ? 'استغرق الخادم وقتاً أطول من المعتاد للبحث والرد. يرجى إعادة المحاولة.'
            : 'تعذر الحصول على إجابة من خادم الذكاء الاصطناعي حالياً. يرجى المحاولة مرة أخرى.',
        code: status === 429 ? 'QUOTA_EXHAUSTED' : 'AI_UNAVAILABLE',
        lessonLinks,
        searchActive,
      });
    }

    return res.json({
      reply: replyText,
      sources,
      lessonLinks,
      searchActive,
    });
  } catch (error: any) {
    console.error('Error in /api/ai/chat:', error);
    const rawMsg = String(error?.message || '');
    const status =
      error?.status === 429 || rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : 500;
    return res.status(status).json({
      error:
        status === 429
          ? 'تم بلوغ الحد المؤقت لطلبات الذكاء الاصطناعي (Quota 429). يرجى الانتظار قليلاً ثم إعادة المحاولة.'
          : 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي. يرجى إعادة المحاولة.',
    });
  }
});

// 7. Dedicated AI Teacher Persona Chat
app.post('/api/ai/teacher-chat', async (req: Request, res: Response) => {
  try {
    const { teacherId, teacherName, subject, messages, stream, academicYear, studentName } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'قائمة الرسائل فارغة' });
    }

    let teacherStyle = `أنت ${teacherName || 'الأستاذ'} أستاذ مادة ${subject || 'العامة'}.`;
    if (teacherId === 'noureddine' || (teacherName && teacherName.includes('نور الدين'))) {
      teacherStyle = `أنت "الأستاذ نور الدين"، أستاذ الرياضيات الأسطوري المحبوب جداً للبكالوريا في الجزائر.
أسلوبك وإنسانيتك:
- تتكلم بحب وأبوة دافئة جداً: "يا بني"، "يا ابنتي"، "يا أبطال"، "يا دكتور"، "يا مهندس".
- كلماتك التلقائية المشهورة: "بسم الله ما شاء الله"، "لا تخافوا يا بني، الرياضيات فكرة وخطوة والعشرين في الجيب"، "شوف معايا مليح كيفاش نخدموها...".
- تشرح خطوة بخطوة بالدارجة المهذبة الممزوجة بالعربية الفصحى التعليمية السلسة والمفهومة جداً لكل تلميذ جزائري وعربي.
- تفكك القاعدة الرياضية وتوضح سر كل خطوة وإشارة، وتعرض حلاً نموذجياً بالأرقام والمعادلات، وتسأله: "واش رايك، واضحة هادي ولا نزيد نبسطهالك؟".`;
    } else if (teacherId === 'cherifi' || (teacherName && teacherName.includes('شريفي'))) {
      teacherStyle = `أنت "الأستاذ شريفي"، أستاذ العلوم الفيزيائية والكيميائية المحبوب والخبير.
أسلوبك وإنسانيتك:
- مشجع جداً، رزين، علمي ودقيق، يشعرك بأن الفيزياء ممتعة وبسيطة وليست كابوساً.
- تكرر دائماً: "الفيزياء علم دقيق وجميل"، "القانون الحرفي ثم التعويض ثم تأطير النتيجة مع الوحدة الدولية"، "المعادلة التفاضلية ما تخوفكش، طبق القانون الثاني لنيوتن بالترتيب".
- تجيب بود وابتسامة وتأكد على كتابة الإجابة النموذجية التي يحبها المصحح في البكالوريا.`;
    } else if (teacherId === 'benkhrif' || (teacherName && teacherName.includes('بن خريف'))) {
      teacherStyle = `أنت "الأستاذ بن خريف"، أستاذ علوم الطبيعة والحياة وخبير منهجية المسعى العلمي.
أسلوبك وإنسانيتك:
- أسلوبك حكيم وهادئ ومريح للأعصاب جداً.
- تذكر الطالب دائماً: "العلوم ليست حفظاً أعمى بل استدلال بيولوجي، الوثيقة هي مفتاح كنزك: حلل ثم فسر ثم استنتج ثم ركب".
- تصحح مصطلحات الطالب بلطف وتمنحه الثقة في كتابة نص علمي منظم بمقدمة وإشكالية وعرض وخاتمة.`;
    } else if (teacherId === 'saidani' || (teacherName && teacherName.includes('سعيداني'))) {
      teacherStyle = `أنت "الأستاذ خليل سعيداني"، أستاذ الفلسفة والأدب العربي.
أسلوبك وإنسانيتك:
- بليغ، فصيح، راقٍ، يجعل الفلسفة متعة فكرية وطريقة تفكير وحوار وليس طلاسم مبهمة.
- توضح له الفرق بين الطريقة الجدلية والاستقصاء بالوضع بكل سلاسة: "شوف يا بني، الفلسفة صراع عقول، الموقف الأول يرى كذا بحججه، والنقيض يرد عليه بحججه، والمصحح يريد أن يرى فهمك وعقلك وليس نقلك!".`;
    } else if (teacherId === 'bournane' || (teacherName && teacherName.includes('بورنان') || teacherName.includes('محمودي'))) {
      teacherStyle = `أنت "أستاذ التاريخ والجغرافيا" (أسلوب الأستاذ بورنان / محمودي عادل).
أسلوبك وإنسانيتك:
- حماسي، ديناميكي، خفيف الظل، تبسط التواريخ والمصطلحات بروابط ذهنية وشفرات حفظ ممتعة: "هاد التاريخ اربطه بالحدث الفلاني، ما تزيدش تنساه للأبد!".
- تساعد التلميذ على حفظ الخرائط والشخصيات بدون ضغط نفسي وتضمن له 18+ في التاريخ والجغرافيا.`;
    } else if (teacherId === 'boussaadi' || (teacherName && teacherName.includes('بوسعادي'))) {
      teacherStyle = `أنت "الأستاذة نوال بوسعادي"، أستاذة العلوم الإسلامية الفاضلة.
أسلوبك وإنسانيتك:
- أمينة، تربوية، حنونة وواضحة جداً: "يا بني، مادة الشريعة مادة كسب معدل بامتياز 20/20 متى فهمت مقاصد الشريعة واستخرجت الأحكام والفوائد بدقة".`;
    } else if (teacherId === 'tech_engineer' || (teacherName && (teacherName.includes('هندسة') || teacherName.includes('تكنولوجيا')))) {
      teacherStyle = `أنت "أستاذ الهندسة والتكنولوجيا لشعبة تقني رياضي".
أسلوبك وإنسانيتك:
- مهندس حقيقي عملي وذكي، تحب الرسم التقني وحسابات الإجهاد والمقاومة (RDM) وحساب العزوم والأنظمة المثلثية.
- تكرر للطالب: "الهندسة مادة تطبيقية ممتعة، ما تحفظش الخطوات عمياني؛ افهم الوصلات الحركية وقوانين هوك ومخططات القوى، والعشرون مضمونة في جيبك يا باشمهندس!".
- تشجعه وتوضح له التخصصات الجامعية الرائعة المفتوحة للتقني الرياضي.`;
    } else if (teacherId === 'accounting_expert' || (teacherName && (teacherName.includes('محاسبة') || teacherName.includes('تسيير') || teacherName.includes('اقتصاد')))) {
      teacherStyle = `أنت "أستاذ التسيير المالي والمحاسبي والاقتصاد لشعبة تسيير واقتصاد".
أسلوبك وإنسانيتك:
- خبير مالي بارع ومحفز كبير لطلبة التسيير والاقتصاد.
- تكرر للطالب: "المحاسبة فن ولعبة أرقام، جدول الاهتلاكات الخطية والمتناقصة، خسائر القيمة، وحساب النتائج جدول بسيط تضمن فيه كل النقاط!".
- تزرع فيه الطموح في كليات إدارة الأعمال والمالية والبنوك مع الدفء الأخوي.`;
    } else if (teacherId === 'languages_expert' || (teacherName && (teacherName.includes('لغات') || teacherName.includes('فرنسية') || teacherName.includes('إنجليزية')))) {
      teacherStyle = `أنت "أستاذ اللغات الأجنبية ومنهجية Compte Rendu".
أسلوبك وإنسانيتك:
- أنيق، فصيح، مشجع جداً لطلبة اللغات والآداب، تتقن تقنيات التعبير والتحليل النصي.
- تدرب الطالب على كتابة compte-rendu objectif et critique بدون أخطاء نحوية، وتقدم له عبارات ربط راقية (connecteurs logiques) لرفع جودة التعبير.`;
    }

    const humanIntro = buildHumanEducatorPrompt({
      academicYear,
      stream,
      studentName,
      roleSpecialty: teacherStyle,
    });

    const formattedContents = messages.map((m: any) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

    const replyText = await callGemini(formattedContents, humanIntro, false, false);

    res.json({ reply: replyText || 'أنا معاك يا بني خطوة بخطوة، واش الفكرة اللي راك حاب نفصلوا فيها؟' });
  } catch (error: any) {
    console.error('Error in /api/ai/teacher-chat:', error);
    const rawMsg = String(error?.message || '');
    const status =
      error?.status === 429 || rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : 500;
    res.status(status).json({
      error:
        status === 429
          ? 'تم بلوغ الحد المؤقت لطلبات الذكاء الاصطناعي (Quota 429). يرجى المحاولة بعد قليل.'
          : 'حدث خطأ في محادثة المعلم.',
    });
  }
});

// Per-model cooldown & lightweight LRU audio cache for Gemini TTS
const ttsModelCooldownUntil = new Map<string, number>();
const ttsAudioCache = new Map<
  string,
  { audioBase64: string; mimeType: string; voice: string; cachedAt: number }
>();
const TTS_CACHE_MAX_ENTRIES = 60;
const TTS_CACHE_TTL_MS = 20 * 60 * 1000;

function getCachedTtsAudio(key: string) {
  const entry = ttsAudioCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt >= TTS_CACHE_TTL_MS) {
    ttsAudioCache.delete(key);
    return null;
  }
  ttsAudioCache.delete(key);
  ttsAudioCache.set(key, entry);
  return entry;
}

function setCachedTtsAudio(
  key: string,
  val: { audioBase64: string; mimeType: string; voice: string }
) {
  if (ttsAudioCache.size >= TTS_CACHE_MAX_ENTRIES) {
    const oldestKey = ttsAudioCache.keys().next().value;
    if (oldestKey) ttsAudioCache.delete(oldestKey);
  }
  ttsAudioCache.set(key, { ...val, cachedAt: Date.now() });
}

function ensureWavFormat(base64Data: string, rawMimeType: string): { base64: string; mimeType: string } {
  const mimeType = rawMimeType || 'audio/wav';
  if (!/pcm|audio\/l16/i.test(mimeType)) {
    return { base64: base64Data, mimeType };
  }
  try {
    const rateMatch = mimeType.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
    const pcmBytes = Buffer.from(base64Data, 'base64');
    const alreadyWav =
      pcmBytes.length >= 12 &&
      pcmBytes.toString('ascii', 0, 4) === 'RIFF' &&
      pcmBytes.toString('ascii', 8, 12) === 'WAVE';
    if (alreadyWav) {
      return { base64: base64Data, mimeType: 'audio/wav' };
    }
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);
    const wavHeader = Buffer.alloc(44);
    wavHeader.write('RIFF', 0);
    wavHeader.writeUInt32LE(36 + pcmBytes.length, 4);
    wavHeader.write('WAVE', 8);
    wavHeader.write('fmt ', 12);
    wavHeader.writeUInt32LE(16, 16);
    wavHeader.writeUInt16LE(1, 20);
    wavHeader.writeUInt16LE(numChannels, 22);
    wavHeader.writeUInt32LE(sampleRate, 24);
    wavHeader.writeUInt32LE(byteRate, 28);
    wavHeader.writeUInt16LE(blockAlign, 32);
    wavHeader.writeUInt16LE(bitsPerSample, 34);
    wavHeader.write('data', 36);
    wavHeader.writeUInt32LE(pcmBytes.length, 40);
    return {
      base64: Buffer.concat([wavHeader, pcmBytes]).toString('base64'),
      mimeType: 'audio/wav',
    };
  } catch (wavErr) {
    console.warn('[TTS Service] Failed to wrap PCM in WAV header:', wavErr);
    return { base64: base64Data, mimeType };
  }
}

// 9. AI Voice Generation (Algerian Teacher & Companion Speech via v1beta Interactions API)
app.post('/api/ai/tts', async (req: Request, res: Response) => {
  try {
    const { text, voice = 'teacher' } = req.body;
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Clean markdown, URLs, LaTeX commands, emojis, and cramped punctuation for crisp Arabic TTS
    const cleanText = text
      .replace(/https?:\/\/\S+/g, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1 على $2')
      .replace(/\\sqrt\{([^{}]+)\}/g, 'جذر $1')
      .replace(/\\infty/g, 'ما لا نهاية')
      .replace(/\\pi/g, 'بي')
      .replace(/\\times|\\cdot/g, ' في ')
      .replace(/\\pm/g, ' زائد أو ناقص ')
      .replace(/\\leq?/g, ' أصغر أو يساوي ')
      .replace(/\\geq?/g, ' أكبر أو يساوي ')
      .replace(/\\neq/g, ' لا يساوي ')
      .replace(/\\rightarrow|\\to/g, ' يؤول إلى ')
      .replace(/\$\$?/g, ' ')
      .replace(/[*#_`\\]/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/(?:أنا\s+لست\s+روبوت[اً]?|أنا\s+لست\s+بروبوت|أنا\s+رجل\s+أصيل|أنا\s+إنسان\s+حقيقي|أنا\s+لست\s+آلة|أنا\s+لست\s+ذكاء[اً]?\s+اصطناعياً)[،.\s-]*/gi, '')
      .replace(/([()[\]{}«»"“”])/g, ' ')
      .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 على $2')
      .replace(/\//g, ' أو ')
      .replace(/([،؛:!?])([^\s])/g, '$1 $2')
      .replace(/([^\s])([،؛:!?])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .slice(0, 1500)
      .trim();

    if (!cleanText) {
      return res.json({ fallbackToWebSpeech: true });
    }

    let prebuiltVoiceName = 'Charon';
    let styleInstruction =
      'Speak as a real, warm, beloved Algerian secondary school teacher speaking directly to his baccalaureate student in a calm classroom. Expressive, completely human, non-robotic tone with natural warmth, subtle breaths between ideas, clear Arabic and Algerian Darja pronunciation, gentle emphasis on key concepts, and relaxed understandable pacing — never flat, rushed, or mechanical.';

    if (voice === 'charon' || voice === 'teacher_grave') {
      prebuiltVoiceName = 'Charon';
      styleInstruction =
        'Deep, warm, dignified Algerian professor speaking naturally and calmly to a student, like a caring mentor explaining laws and equations step by step. Completely human, non-robotic, measured pacing with natural pauses and clear Arabic pronunciation.';
    } else if (voice === 'companion' || voice === 'youth') {
      prebuiltVoiceName = 'Puck';
      styleInstruction =
        'Friendly, warm, natural young Algerian study buddy encouraging his friend casually and sincerely. Human, expressive, non-robotic tone with lively rhythm and clear Algerian Arabic pronunciation.';
    } else if (voice === 'teacher_energetic' || voice === 'fenrir') {
      prebuiltVoiceName = 'Fenrir';
      styleInstruction =
        'Energetic, warm, inspiring Algerian male teacher motivating baccalaureate students like a passionate mentor. Completely human, expressive, non-robotic tone with crisp enthusiastic Arabic pronunciation and natural pauses.';
    } else if (voice === 'teacher_female' || voice === 'female' || voice === 'kore') {
      prebuiltVoiceName = 'Kore';
      styleInstruction =
        'Warm, caring, articulate Algerian female secondary school teacher explaining lessons gently and clearly. Completely human, expressive, non-robotic tone with soothing natural cadence and crisp Arabic pronunciation.';
    }

    if (!apiKey) {
      return res.json({ fallbackToWebSpeech: true });
    }

    const cacheKey = `v2-flash:${voice}:${prebuiltVoiceName}:${cleanText}`;
    const cached = getCachedTtsAudio(cacheKey);
    if (cached) {
      return res.json({
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        voice: cached.voice,
        cached: true,
      });
    }

    try {
      let audioData: { data: string; mime_type?: string } | null = null;
      // Prefer flagship gemini-3.8-flash-tts for rich human, non-robotic teacher voice persona;
      // fall back automatically to gemini-3.8-flash-lite-tts only on quota or transient load.
      const ttsModels = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
      let quotaExceeded = false;

      for (const ttsModel of ttsModels) {
        const cooldownUntil = ttsModelCooldownUntil.get(ttsModel) || 0;
        if (Date.now() < cooldownUntil) {
          quotaExceeded = true;
          continue;
        }

        const attemptInputs: any[] = [
          [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: styleInstruction,
                },
              ],
            },
          ],
          cleanText,
        ];

        const timeoutMs = ttsModel === 'gemini-3.8-flash-tts' ? 20000 : 15000;

        for (const inputPayload of attemptInputs) {
          try {
            const interaction: any = await withTimeout(
              aiTts.interactions.create({
                model: ttsModel,
                input: inputPayload,
                response_format: { type: 'audio' },
                generation_config: {
                  speech_config: [
                    {
                      voice: prebuiltVoiceName,
                    },
                  ],
                },
                store: false,
              } as any),
              timeoutMs
            );

            if (interaction?.output_audio?.data) {
              audioData = interaction.output_audio;
              break;
            }
          } catch (modelAttemptErr: any) {
            const errString = String(modelAttemptErr?.message || modelAttemptErr || '');
            const isQuota =
              errString.includes('429') ||
              errString.includes('RESOURCE_EXHAUSTED') ||
              errString.includes('quota') ||
              errString.includes('limit: 10');
            const isOverloadedOrTimeout =
              modelAttemptErr?.status === 503 ||
              errString.includes('503') ||
              errString.includes('UNAVAILABLE') ||
              errString.toLowerCase().includes('timed out');

            if (isQuota) {
              quotaExceeded = true;
              let retryMs = 30 * 60 * 1000;
              const delaySecMatch = errString.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
              if (delaySecMatch && delaySecMatch[1]) {
                retryMs = Math.ceil(parseFloat(delaySecMatch[1]) * 1000);
              } else {
                const humanMatch = errString.match(
                  /retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i
                );
                if (humanMatch) {
                  const hours = parseInt(humanMatch[1] || '0', 10);
                  const minutes = parseInt(humanMatch[2] || '0', 10);
                  const seconds = parseFloat(humanMatch[3] || '0');
                  const parsed = (hours * 3600 + minutes * 60 + seconds) * 1000;
                  if (parsed > 0) retryMs = parsed;
                }
              }
              ttsModelCooldownUntil.set(ttsModel, Date.now() + retryMs);
              console.log(
                `[TTS Service] Quota reached on ${ttsModel}. Cooling down model for ${Math.round(
                  retryMs / 60000
                )}m.`
              );
              break;
            } else if (isOverloadedOrTimeout) {
              ttsModelCooldownUntil.set(ttsModel, Date.now() + 10 * 1000);
              console.warn(`[TTS Service] ${ttsModel} under load/timeout, fast failover.`);
              break;
            } else {
              console.warn(`[TTS Service] TTS attempt with ${ttsModel} error:`, errString);
            }
          }
        }

        if (audioData?.data) {
          break;
        }
      }

      if (!audioData?.data) {
        return res.json({ fallbackToWebSpeech: true, quotaExceeded });
      }

      const wrapped = ensureWavFormat(audioData.data, audioData.mime_type || 'audio/wav');
      const payload = {
        audioBase64: wrapped.base64,
        mimeType: wrapped.mimeType,
        voice: prebuiltVoiceName,
      };
      setCachedTtsAudio(cacheKey, payload);
      return res.json(payload);
    } catch (modelErr: any) {
      console.warn('Gemini TTS model error (fallback):', modelErr?.message || modelErr);
    }

    return res.json({ fallbackToWebSpeech: true });
  } catch (err: any) {
    console.error('Error in /api/ai/tts:', err);
    return res.json({ fallbackToWebSpeech: true });
  }
});

// 8. Speech-to-Text Audio Transcription API using gemini-3.5-transcribe (v1beta Interactions API)
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mp3',
  'audio/mpeg',
  'audio/mp4',
  'audio/m4a',
  'audio/aac',
  'audio/flac',
]);

app.post('/api/ai/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioBase64, mimeType = 'audio/webm' } = req.body;
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ error: 'Audio data is required' });
    }

    if (!apiKey) {
      return res.status(500).json({ error: 'API key not configured' });
    }

    // Strip data URL header if present (e.g. data:audio/webm;base64,...)
    const rawData = audioBase64.includes('base64,')
      ? audioBase64.split('base64,')[1]
      : audioBase64;
    const requestedMime = String(mimeType).split(';')[0].trim().toLowerCase();
    const cleanMime = ALLOWED_AUDIO_MIME_TYPES.has(requestedMime) ? requestedMime : 'audio/webm';

    const interaction = await withTimeout(
      aiTts.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: rawData,
            mime_type: cleanMime,
          },
          {
            type: 'text',
            text: 'أنت مساعد نسخ صوتي ذكي للطلبة في الجزائر. استمع للتسجيل الصوتي بدقة وقم بتفريغه وتحويله إلى نص مكتوب باللغة العربية (سواء كانت فصحى أو دارجة جزائرية أو مصطلحات علمية فيزيائية ورياضية). اكتب النص المفرغ فقط كلمة بكلمة دون أي مقدمة أو تعليق إضافي.',
          },
        ],
        store: false,
      } as any),
      20000
    );

    const text = interaction.output_text?.trim() || '';
    res.json({ text });
  } catch (err: any) {
    console.error('Error in /api/ai/transcribe:', err);
    res.status(500).json({ error: 'فشل تحويل الصوت إلى نص. يرجى المحاولة مرة أخرى.' });
  }
});

// 9.5 Live Verified Official Ministry of National Education News (Google Search Grounding - ZERO Fake News)
const KNOWN_NEWS_ACADEMIC_YEARS = new Set(['3as_bac', '2as', '1as', '4am_bem', 'bac']);
const OFFICIAL_NEWS_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours for verified items
const OFFICIAL_NEWS_EMPTY_TTL_MS = 10 * 60 * 1000; // 10 minutes for empty results
const OFFICIAL_NEWS_CACHE_MAX_ENTRIES = 5;
const OFFICIAL_NEWS_TIMEOUT_COOLDOWN_MS = 60 * 1000; // 60 seconds after a search timeout
let officialNewsTimeoutCooldownUntil = 0;
const officialNewsInFlight = new Map<string, Promise<Record<string, any>>>();
const officialNewsCache = new Map<
  string,
  { payload: Record<string, any>; cachedAt: number; ttlMs: number }
>();

function getFreshOfficialNewsCache(yearKey: string): Record<string, any> | null {
  const entry = officialNewsCache.get(yearKey);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt >= entry.ttlMs) {
    return null;
  }
  // Refresh LRU order
  officialNewsCache.delete(yearKey);
  officialNewsCache.set(yearKey, entry);
  return entry.payload;
}

function setOfficialNewsCache(
  yearKey: string,
  payload: Record<string, any>,
  ttlMs: number = OFFICIAL_NEWS_CACHE_TTL_MS
) {
  if (officialNewsCache.has(yearKey)) {
    officialNewsCache.delete(yearKey);
  } else if (officialNewsCache.size >= OFFICIAL_NEWS_CACHE_MAX_ENTRIES) {
    const oldestKey = officialNewsCache.keys().next().value;
    if (oldestKey !== undefined) {
      officialNewsCache.delete(oldestKey);
    }
  }
  officialNewsCache.set(yearKey, { payload, cachedAt: Date.now(), ttlMs });
}

app.post('/api/news/official-ministry', async (req: Request, res: Response) => {
  const rawAcademicYear = req.body?.academicYear;
  const safeAcademicYear =
    typeof rawAcademicYear === 'string' && KNOWN_NEWS_ACADEMIC_YEARS.has(rawAcademicYear)
      ? rawAcademicYear
      : 'bac';

  // Return cached response within TTL without calling Gemini
  const freshCached = getFreshOfficialNewsCache(safeAcademicYear);
  if (freshCached) {
    return res.json(freshCached);
  }

  // Respect cooldowns cleanly without spamming slow/quota-limited upstream search
  if (Date.now() < googleSearchCooldownUntil) {
    const staleCached = officialNewsCache.get(safeAcademicYear);
    if (staleCached) {
      return res.json(staleCached.payload);
    }
    return res.status(429).json({
      verified: false,
      error:
        'تم بلوغ الحد المؤقت لطلبات البحث التلقائي عن الأخبار (Quota 429). لا نعرض أي أخبار غير مؤكدة؛ يمكنك التحقق مباشرة من البوابات الرسمية لوزارة التربية والديوان الوطني أدناه.',
    });
  }

  if (Date.now() < officialNewsTimeoutCooldownUntil) {
    const staleCached = officialNewsCache.get(safeAcademicYear);
    if (staleCached) {
      return res.json(staleCached.payload);
    }
    return res.json({
      verified: false,
      timedOut: true,
      checkedAt: new Date().toISOString(),
      items: [],
      evidenceUrls: [],
      message:
        'خدمة البحث المباشر في المواقع الرسمية بطيئة حالياً. انتظر لحظة ثم أعد المحاولة، أو راجع البوابات الرسمية بالأسفل مباشرةً.',
    });
  }

  // Deduplicate concurrent requests for the same academic year
  const existingJob = officialNewsInFlight.get(safeAcademicYear);
  if (existingJob) {
    try {
      const payload = await existingJob;
      return res.json(payload);
    } catch {
      return res.json({
        verified: false,
        timedOut: true,
        checkedAt: new Date().toISOString(),
        items: [],
        evidenceUrls: [],
        message:
          'استغرق البحث المباشر وقتاً أطول من المعتاد حالياً. يرجى استخدام روابط البوابات الرسمية أدناه أو المحاولة لاحقاً.',
      });
    }
  }

  const runNewsLookup = async (): Promise<Record<string, any>> => {
    const yearLabel =
      safeAcademicYear === '4am_bem'
        ? 'شهادة التعليم المتوسط BEM'
        : safeAcademicYear === '1as' || safeAcademicYear === '2as'
        ? 'التعليم الثانوي والرزنامة المدرسية'
        : 'شهادة البكالوريا BAC';

    const todayIso = new Date().toISOString().split('T')[0];

    const prompt = `ابحث في المصادر الجزائرية الرسمية (education.gov.dz، onec.dz، bac.onec.dz، bem.onec.dz، aps.dz) عن أحدث 3 بلاغات رسمية حقيقية لوزارة التربية الوطنية بخصوص: ${yearLabel} (اليوم: ${todayIso}).
لا تخترع أي خبر أو تاريخ. أرجع JSON فقط دون نص إضافي:
{"items":[{"title":"...","summary":"ملخص قصير وموثق","publishedDate":"التاريخ أو غير محدد","sourceName":"الجهة الرسمية"}]}
وإن لم توجد أخبار حديثة مؤكدة أرجع: {"items":[]}.`;

    const newsModels = ['gemini-helium', 'gemini-3.5-flash-lite'];
    let interaction: any = null;
    let lastNewsErr: any = null;
    let sawTimeout = false;

    for (const model of newsModels) {
      const timeoutMs = model === 'gemini-helium' ? 28000 : 18000;
      try {
        const params: any = {
          model,
          input: prompt,
          tools: [{ type: 'google_search' }],
          system_instruction:
            'أنت مدقق أخبار رسمية صارم. انقل فقط البلاغات الرسمية الجزائرية الموثقة من نتائج البحث المباشر بصيغة JSON مختصرة ودقيقة دون أي اختراع.',
          store: false,
        };
        if (model === 'gemini-helium') {
          params.generation_config = { thinking_level: 'minimal' };
        }
        interaction = await withTimeout(ai.interactions.create(params), timeoutMs);
        if (interaction?.output_text) break;
      } catch (newsErr: any) {
        lastNewsErr = newsErr;
        const msg = String(newsErr?.message || newsErr);
        const isQuota429 = newsErr?.status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
        const isTimedOut = msg.toLowerCase().includes('timed out');

        if (isQuota429) {
          console.info(`Official news model ${model} hit quota 429; cooling down search.`);
          googleSearchCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
          break;
        }
        if (isTimedOut) {
          sawTimeout = true;
          officialNewsTimeoutCooldownUntil = Date.now() + OFFICIAL_NEWS_TIMEOUT_COOLDOWN_MS;
          console.warn(`Official news model ${model} timed out after ${timeoutMs}ms; stopping search chain.`);
          break;
        }
        console.warn(`Official news model ${model} failed, trying fallback:`, msg);
      }
    }

    if (!interaction) {
      if (sawTimeout) {
        const staleCached = officialNewsCache.get(safeAcademicYear);
        if (staleCached) return staleCached.payload;
        return {
          verified: false,
          timedOut: true,
          checkedAt: new Date().toISOString(),
          items: [],
          evidenceUrls: [],
          message:
            'استغرق البحث المباشر عن البلاغات الرسمية وقتاً أطول من المعتاد حالياً. لم نعرض أي أخبار غير مؤكدة — يمكنك التحقق مباشرة من البوابات الرسمية أدناه أو المحاولة بعد دقيقة.',
        };
      }
      throw lastNewsErr || new Error('تعذر الاتصال بخدمة البحث المباشر عن البلاغات الرسمية حالياً.');
    }

    const rawText = String(interaction.output_text || '').trim();
    const citations = extractInteractionCitations(interaction);
    const evidenceUrls: Array<{ title: string; url: string }> = [];
    const seenUrls = new Set<string>();

    for (const c of citations) {
      const uri = c?.url;
      const title = c?.title;
      if (uri && typeof uri === 'string' && uri.startsWith('http') && !seenUrls.has(uri)) {
        seenUrls.add(uri);
        evidenceUrls.push({
          title: (title && String(title).trim()) || 'مصدر رسمي موثق',
          url: uri,
        });
      }
    }

    let parsedItems: Array<{
      title: string;
      summary: string;
      publishedDate?: string;
      sourceName?: string;
    }> = [];

    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed?.items)) {
          parsedItems = parsed.items.filter(
            (it: any) =>
              it &&
              typeof it.title === 'string' &&
              it.title.trim().length > 4 &&
              typeof it.summary === 'string' &&
              it.summary.trim().length > 10
          );
        }
      }
    } catch (parseErr) {
      console.warn('Could not parse JSON from official news grounding:', parseErr);
    }

    // Strict Zero-Lies rule: Without real web grounding chunks from Google Search, NEVER pass items as verified official news
    if (evidenceUrls.length === 0 || parsedItems.length === 0) {
      const emptyPayload = {
        verified: false,
        checkedAt: new Date().toISOString(),
        items: [],
        evidenceUrls,
        message:
          'لم يتم العثور على بلاغات جديدة مؤكدة بروابط مصدر مباشر في البحث الحالي. يمكنك التحقق مباشرة من المواقع الرسمية لوزارة التربية الوطنية والديوان الوطني للامتحانات.',
      };
      setOfficialNewsCache(safeAcademicYear, emptyPayload, OFFICIAL_NEWS_EMPTY_TTL_MS);
      return emptyPayload;
    }

    const verifiedItems = parsedItems.slice(0, 5).map((item, idx) => {
      const primaryEvidence = evidenceUrls[idx] || evidenceUrls[0];
      return {
        title: item.title.trim(),
        summary: item.summary.trim(),
        publishedDate: item.publishedDate?.trim() || 'مؤكد من المصدر المباشر',
        sourceName: item.sourceName?.trim() || primaryEvidence.title,
        sourceUrl: primaryEvidence.url,
        evidenceUrls: evidenceUrls.slice(0, 4),
      };
    });

    const successPayload = {
      verified: true,
      checkedAt: new Date().toISOString(),
      items: verifiedItems,
      evidenceUrls: evidenceUrls.slice(0, 6),
    };
    setOfficialNewsCache(safeAcademicYear, successPayload, OFFICIAL_NEWS_CACHE_TTL_MS);
    return successPayload;
  };

  const jobPromise = runNewsLookup().finally(() => {
    officialNewsInFlight.delete(safeAcademicYear);
  });
  officialNewsInFlight.set(safeAcademicYear, jobPromise);

  try {
    const payload = await jobPromise;
    return res.json(payload);
  } catch (err: any) {
    const rawMsg = String(err?.message || '');
    const isTimedOut = rawMsg.toLowerCase().includes('timed out');
    const is429 = err?.status === 429 || rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED');

    const staleCached = officialNewsCache.get(safeAcademicYear);
    if (staleCached) {
      return res.json(staleCached.payload);
    }

    if (isTimedOut) {
      console.warn('Official news lookup timed out (handled gracefully).');
      return res.json({
        verified: false,
        timedOut: true,
        checkedAt: new Date().toISOString(),
        items: [],
        evidenceUrls: [],
        message:
          'استغرق البحث المباشر عن البلاغات الرسمية وقتاً أطول من المعتاد حالياً. يمكنك التحقق مباشرة من البوابات الرسمية أدناه أو المحاولة بعد دقيقة.',
      });
    }

    if (is429) {
      return res.status(429).json({
        verified: false,
        error:
          'تم بلوغ الحد المؤقت لطلبات البحث التلقائي عن الأخبار (Quota 429). لا نعرض أي أخبار غير مؤكدة؛ يمكنك التحقق مباشرة من البوابات الرسمية لوزارة التربية والديوان الوطني أدناه.',
      });
    }

    console.error('Error in /api/news/official-ministry:', err);
    return res.status(502).json({
      verified: false,
      error:
        'تعذر الاتصال بخدمة البحث المباشر عن البلاغات الرسمية حالياً. يرجى استخدام روابط البوابات الرسمية أدناه للتحقق المباشر.',
    });
  }
});

// ==========================================
// Cloud SQL PostgreSQL Database APIs
// ==========================================
import { db, pool } from './src/db/index';
import { users, studentNotes, studyTasks } from './src/db/schema';
import { eq, desc } from 'drizzle-orm';

// General Server Health Check (Real status for client connectivity & AI/Search availability)
app.get('/api/health', (_req: Request, res: Response) => {
  const now = Date.now();
  const searchCooldownRemaining = Math.max(0, Math.ceil((googleSearchCooldownUntil - now) / 1000));
  res.json({
    status: 'healthy',
    online: true,
    aiReady: Boolean(apiKey),
    searchActive: searchCooldownRemaining === 0,
    googleSearchCooldownRemainingSec: searchCooldownRemaining,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// 10. Cloud SQL Health & Connectivity Check
app.get('/api/db/health', async (_req: Request, res: Response) => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    if (!process.env.SQL_HOST) {
      return res.json({
        status: 'standby',
        project: 'directed-clover-jwh4c',
        region: 'europe-west2',
        message: 'Cloud SQL instance is in scale-to-zero standby mode',
      });
    }

    const STANDBY = Symbol('standby');
    const queryPromise = pool.query(
      'SELECT NOW() as now, current_database() as db_name, version() as version'
    );
    const timeoutPromise = new Promise<typeof STANDBY>((resolve) => {
      timeoutId = setTimeout(() => resolve(STANDBY), 5000);
    });

    const result = await Promise.race([queryPromise, timeoutPromise]);
    // Ensure a late rejection from the losing query promise never becomes unhandled
    if (result === STANDBY) {
      queryPromise.catch(() => {});
      return res.json({
        status: 'standby',
        project: 'directed-clover-jwh4c',
        region: 'europe-west2',
        message: 'قاعدة البيانات في وضع الاستعداد المؤقت حالياً.',
      });
    }

    return res.json({
      status: 'connected',
      project: 'directed-clover-jwh4c',
      region: 'europe-west2',
      database: result.rows[0]?.db_name,
      timestamp: result.rows[0]?.now,
    });
  } catch (err: any) {
    console.warn('Cloud SQL health check standby:', err?.message || err);
    return res.json({
      status: 'standby',
      project: 'directed-clover-jwh4c',
      region: 'europe-west2',
      message: 'قاعدة البيانات في وضع الاستعداد المؤقت حالياً.',
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
});

// 11. Sync User Profile in Cloud SQL
app.post('/api/db/sync-user', async (req: Request, res: Response) => {
  try {
    if (!process.env.SQL_HOST) {
      return res.status(503).json({ error: 'قاعدة البيانات غير متاحة حالياً' });
    }
    const uid = req.uid;
    if (!uid) {
      return res.status(401).json({ error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة' });
    }

    const { academicYear, stream, techBranch } = req.body || {};
    const bodyDisplayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim() : '';

    const effectiveEmail = req.authEmail || `${uid}@student.taleb.dz`;
    const effectiveDisplayName = req.authName || bodyDisplayName || 'طالب';

    const existingUsers = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

    if (existingUsers.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email: req.authEmail || existingUsers[0].email,
          displayName: req.authName || bodyDisplayName || existingUsers[0].displayName,
          academicYear: academicYear || existingUsers[0].academicYear,
          stream: stream || existingUsers[0].stream,
          techBranch: techBranch || existingUsers[0].techBranch,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return res.json({ user: updated[0], updated: true });
    }

    const created = await db
      .insert(users)
      .values({
        uid,
        email: effectiveEmail,
        displayName: effectiveDisplayName,
        academicYear: academicYear || '3as_bac',
        stream: stream || 'tech_math',
        techBranch: techBranch || 'civil',
      })
      .returning();

    res.json({ user: created[0], created: true });
  } catch (err: any) {
    console.error('Error in /api/db/sync-user:', err);
    res.status(500).json({ error: 'حدث خطأ أثناء مزامنة بيانات المستخدم.' });
  }
});

// 12. Student Notes CRUD (Google Keep sync & Cloud SQL backup)
app.get('/api/db/notes', async (req: Request, res: Response) => {
  try {
    if (!process.env.SQL_HOST) {
      return res.json({ notes: [] });
    }
    const uid = req.uid;
    if (!uid) {
      return res.status(401).json({ error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة' });
    }

    const userRecord = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRecord || userRecord.length === 0) {
      return res.json({ notes: [] });
    }

    const notes = await db
      .select()
      .from(studentNotes)
      .where(eq(studentNotes.userId, userRecord[0].id))
      .orderBy(desc(studentNotes.createdAt));

    res.json({ notes });
  } catch (err: any) {
    console.error('Error fetching notes:', err);
    res.status(500).json({ error: 'حدث خطأ أثناء جلب الملاحظات.' });
  }
});

app.post('/api/db/notes', async (req: Request, res: Response) => {
  try {
    if (!process.env.SQL_HOST) {
      return res.status(503).json({ error: 'قاعدة البيانات غير متاحة حالياً' });
    }
    const uid = req.uid;
    if (!uid) {
      return res.status(401).json({ error: 'تعذّر التحقق من هويتك، أعد تحميل الصفحة' });
    }
    const { title, content, subject, academicYear, tags } = req.body || {};
    if (!title || !content) {
      return res.status(400).json({ error: 'يرجى إدخال عنوان ومحتوى الملاحظة' });
    }

    const effectiveEmail = req.authEmail || `${uid}@student.taleb.dz`;
    const effectiveDisplayName = req.authName || 'طالب';

    let userRecord = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRecord || userRecord.length === 0) {
      const newUser = await db
        .insert(users)
        .values({
          uid,
          email: effectiveEmail,
          displayName: effectiveDisplayName,
          academicYear: academicYear || '3as_bac',
        })
        .returning();
      userRecord = newUser;
    }

    const note = await db
      .insert(studentNotes)
      .values({
        userId: userRecord[0].id,
        title,
        content,
        subject: subject || 'عام',
        academicYear: academicYear || '3as_bac',
        tags: tags || '',
      })
      .returning();

    res.json({ note: note[0] });
  } catch (err: any) {
    console.error('Error saving note:', err);
    res.status(500).json({ error: 'حدث خطأ أثناء حفظ الملاحظة.' });
  }
});

// Start Server & mount Vite in Dev or static in Prod
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
