import type { Cheatsheet } from '../data/cheatsheetTypes';
import type {
  CurriculumLesson,
  CurriculumSubject,
  CurriculumUnit,
  StreamCurriculum,
} from '../types';

export interface CheatsheetAlignment {
  sheet: Cheatsheet;
  matchedSubject: CurriculumSubject | null;
  matchedUnit: CurriculumUnit | null;
  matchedLessons: CurriculumLesson[];
  isGeneralOrMethodology: boolean;
  confidence: number;
  unitDisplayLabel: string;
}

export interface AlignedUnitGroup {
  key: string;
  unit: CurriculumUnit | null;
  unitNumber: number;
  title: string;
  description: string;
  isGeneral: boolean;
  lessons: CurriculumLesson[];
  items: CheatsheetAlignment[];
}

export interface AlignedSubjectGroup {
  key: string;
  subjectName: string;
  officialSubject: CurriculumSubject | null;
  coefficient: number | null;
  totalCount: number;
  unitGroups: AlignedUnitGroup[];
}

const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

export function normalizeArabicText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ـ/g, '')
    .replace(/[^\p{L}\p{N}\s+]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'في', 'من', 'علي', 'الي', 'عن', 'مع', 'او', 'ثم', 'بين', 'عند', 'حول', 'قبل', 'بعد',
  'كل', 'جميع', 'بعض', 'غير', 'دون', 'نحو', 'حتي', 'كما', 'هذا', 'هذه', 'الذي', 'التي',
  'الوحده', 'وحده', 'الوحدات', 'الوحدتان', 'المحور', 'محور', 'المحاور', 'الدرس', 'دروس',
  'ملخص', 'تلخيص', 'شامل', 'كامل', 'كاملا', 'مراجعه', 'كلشي', 'فيه', 'افكار', 'درس',
  'برنامج', 'السنه', 'الثالثه', 'الثانيه', 'الاولي', 'الرابعه', 'ثانوي', 'متوسط',
  'بكالوريا', 'شعبه', 'الشعب', 'علمي', 'رياضي', 'تقني', 'ماده', 'الرياضيات', 'رياضيات',
  'الفيزياء', 'فيزياء', 'العلوم', 'علوم', 'الاسلاميه', 'العربيه', 'الفلسفه', 'فلسفه',
  'التاريخ', 'تاريخ', 'الجغرافيا', 'جغرافيا', 'الفرنسيه', 'الانجليزيه', 'المحاسبه',
  'محاسبه', 'دراسه', 'تطور', 'تحول', 'تحولات', 'اساسيات', 'قوانين', 'تعريفات', 'قواعد',
  '3as', '2as', '1as', '4am', 'bac', 'bem', 'full', 'all', 'ideas', 'unit',
]);

function extractTokens(text: string): string[] {
  const norm = normalizeArabicText(text);
  if (!norm) return [];
  return Array.from(
    new Set(
      norm
        .split(' ')
        .map((t) => (t.startsWith('ال') && t.length > 4 ? t.slice(2) : t))
        .filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !STOPWORDS.has(`ال${t}`) && !/^\d+$/.test(t))
    )
  );
}

/**
 * Explicit topic synonym hints mapping cheatsheet keywords -> unit keywords
 * (helps match Algerian curriculum terminology across different wordings).
 */
const TOPIC_SYNONYMS: Array<{ sheetHints: string[]; unitHints: string[] }> = [
  // Physics 3AS
  { sheetHints: ['نووي', 'نوويه', 'انشطار', 'اندماج', 'تناقص', 'اشعاعي', 'استون', 'بكريل'], unitHints: ['نوويه', 'تحولات'] },
  { sheetHints: ['ميكانيك', 'نيوتن', 'كبلر', 'اقمار', 'كواكب', 'قذيفه', 'سقوط', 'مستوي مائل', 'اهتزازات'], unitHints: ['ميكانيكيه', 'ميكانيك'] },
  { sheetHints: ['rc', 'rl', 'rlc', 'مكثفه', 'وشيعه', 'كهرباء', 'ثابت الزمن', 'دارة'], unitHints: ['كهربائيه', 'كهرباء'] },
  { sheetHints: ['احماض', 'اسس', 'ph', 'pka', 'معايره', 'توازن', 'تكافؤ', 'كاشف'], unitHints: ['توازن', 'حمض'] },
  { sheetHints: ['حركيه', 'سرعه', 'متابعه زمنيه', 'نصف التفاعل', 'تقدم'], unitHints: ['متابعه', 'زمنيه'] },
  { sheetHints: ['استره', 'اماهه', 'مردود', 'كلور الاسيل', 'مراقبه'], unitHints: ['مراقبه', 'استره', 'اماهه'] },
  // Math 3AS
  { sheetHints: ['اسيه', 'لوغاريتميه', 'تزايد مقارن', 'exp', 'ln', 'تفاضليه'], unitHints: ['اسيه', 'لوغاريتميه'] },
  { sheetHints: ['مشتقات', 'نهايات', 'استمراريه', 'قيم متوسطه', 'عدم تعيين', 'دوال عدديه'], unitHints: ['عدديه', 'نهايات', 'اشتقاقيه'] },
  { sheetHints: ['متتاليات', 'تراجع', 'حسابيه', 'هندسيه', 'متجاوره'], unitHints: ['متتاليات'] },
  { sheetHints: ['تكامل', 'اصليه', 'مكامله', 'مساحات', 'حجوم', 'alpes'], unitHints: ['تكاملي', 'اصليه'] },
  { sheetHints: ['احتمالات', 'توفيقات', 'ترتيبات', 'شجره', 'متغير عشوائي', 'ثنائي الحد'], unitHints: ['احتمالات'] },
  { sheetHints: ['مركبه', 'دي موافر', 'تحويلات نقطيه', 'تشابه', 'مجموعات نقط'], unitHints: ['مركبه', 'تحويلات'] },
  { sheetHints: ['فضاء', 'جداء سلمي', 'سطح كره', 'تمثيل وسيطي', 'مستوي'], unitHints: ['فضاء'] },
  { sheetHints: ['موافقات', 'بيزو', 'غوص', 'pgcd', 'ppcm', 'اوليه', 'تعداد', 'قسمه اقليديه'], unitHints: ['اعداد', 'حساب', 'موافقات'] },
  // Biology 3AS
  { sheetHints: ['تركيب بروتين', 'استنساخ', 'ترجمه', 'شفره وراثيه', 'arn'], unitHints: ['تركيب', 'بروتين'] },
  { sheetHints: ['بنيه ووظيفه', 'امفوتيري', 'رابطه ببتيديه', 'بنيه فراغيه', 'ثالثيه'], unitHints: ['بنيه', 'وظيفه'] },
  { sheetHints: ['انزيم', 'موقع فعال', 'تكامل محفز', 'تخصص مزدوج'], unitHints: ['انزيمي', 'انزيم'] },
  { sheetHints: ['مناعه', 'الذات', 'اللاذات', 'اجسام مضاده', 'لمفاويات', 'vih'], unitHints: ['دفاع', 'ذات', 'مناعه'] },
  { sheetHints: ['عصبي', 'مشبك', 'كمون عمل', 'كمون راحه', 'ppse', 'ppsi', 'كوكايين'], unitHints: ['عصبي', 'اتصال'] },
  { sheetHints: ['تركيب ضوئي', 'كالفن', 'كيموضوئيه', 'تيلاكوئيد', 'صانعه خضراء'], unitHints: ['ضوئيه', 'تركيب ضوئي'] },
  { sheetHints: ['تنفس', 'تخمر', 'ميتوكوندري', 'atp'], unitHints: ['كامنه', 'تنفس', 'تخمر'] },
  { sheetHints: ['تكتونيه', 'جيولوجيا', 'غوص', 'بناء جيولوجي'], unitHints: ['تكتونيه', 'جيولوجيا'] },
  // Accounting 3AS
  { sheetHints: ['اهتلاك', 'تثبيتات', 'تنازل', 'تسويات', 'مخزونات', 'زبائن', 'مؤونات', 'جرد'], unitHints: ['نهايه السنه', 'تسويات'] },
  { sheetHints: ['ميزانيه وظيفيه', 'حساب النتائج', 'حسابات النتائج', 'كشوف ماليه', 'مردوديه', 'frng', 'bfr', 'tn', 'caf'], unitHints: ['كشوف', 'تحليلها'] },
  { sheetHints: ['قروض', 'دفعات ثابته', 'استثمار', 'van', 'تمويل'], unitHints: ['تمويل', 'مشاريع', 'استثماريه'] },
  { sheetHints: ['تكاليف', 'عتبه المردوديه', 'هامش', 'تحليل استغلال'], unitHints: ['تكاليف'] },
  // History & Geography 3AS
  { sheetHints: ['حرب بارده', 'ثنائيه قطبيه', 'يالطا', 'مارشال', 'تعايش سلمي', 'كتله'], unitHints: ['ثنائيه', 'قطبيه', 'بارده'] },
  { sheetHints: ['ثوره تحريريه', 'الجزائر', 'صومام', 'ايفيان', 'حركات التحرر', '1945', '1954'], unitHints: ['جزائر', 'تحرر'] },
  { sheetHints: ['جغرافيا', 'قوي اقتصاديه', 'مبادلات', 'تقدم', 'تخلف', 'خرائط', 'رسوم'], unitHints: ['اقتصادي', 'مبادلات', 'تقدم', 'عالم'] },
  // Philosophy
  { sheetHints: ['لغه وفكر', 'دال', 'مدلول'], unitHints: ['لغه', 'فكر'] },
  { sheetHints: ['عاده واراده', 'ذاكره', 'ادراك', 'شعور', 'لاشعور'], unitHints: ['ادراك', 'ذاكره', 'شعور', 'عاده'] },
  { sheetHints: ['اخلاق', 'عداله', 'مجتمع', 'سياسه', 'واجب'], unitHints: ['اخلاق', 'حياه', 'سياسه', 'مجتمع'] },
  { sheetHints: ['رياضيات', 'تجربه', 'بيولوجيا', 'علوم انسانيه', 'فلسفه العلوم'], unitHints: ['علوم', 'علمي'] },
  // Islamic Studies
  { sheetHints: ['مقاصد', 'كليات خمس', 'ضروريات', 'حاجيات', 'تحسينيات'], unitHints: ['مقاصد'] },
  { sheetHints: ['ميراث', 'تركه', 'وارث', 'فرائض'], unitHints: ['ميراث'] },
  { sheetHints: ['ربا', 'معاملات', 'بيع', 'وقف'], unitHints: ['ربا', 'معاملات', 'وقف'] },
  { sheetHints: ['عقيده', 'تثبيت', 'قران'], unitHints: ['عقيده'] },
  // Arabic
  { sheetHints: ['ضعف', 'انحطاط', 'مديح نبوي', 'تعليمي'], unitHints: ['ضعف', 'انحطاط'] },
  { sheetHints: ['منفي', 'احياء وبعث', 'مهجر', 'التزام', 'فلسطينيه', 'ثوره', 'حزن', 'رمز'], unitHints: ['حديث', 'معاصر', 'منفي', 'التزام'] },
  { sheetHints: ['مقال', 'قصه', 'مسرحيه', 'نثر'], unitHints: ['نثر'] },
  { sheetHints: ['اعراب', 'بلاغه', 'صور بيانيه', 'عروض', 'اذ', 'اذا'], unitHints: ['قواعد', 'بلاغه', 'لغوي'] },
  // Tech Math
  { sheetHints: ['فحوم هيدروجينيه', 'كحولات', 'الدهيد', 'كيتون', 'اكسده', 'بنزن'], unitHints: ['فحوم', 'اكسجينيه'] },
  { sheetHints: ['استرات', 'تصبن', 'امينات', 'اميدات'], unitHints: ['استرات', 'امينات'] },
  { sheetHints: ['بوليمير', 'بلمره', 'لدائن'], unitHints: ['بوليميرات'] },
  { sheetHints: ['حيويه', 'سكريات', 'ليبيدات', 'احماض امينيه', 'قرينه'], unitHints: ['حيويه', 'سكريات'] },
  { sheetHints: ['حراريه', 'هس', 'انطالبي', 'انتروبي', 'غيبس'], unitHints: ['حراريه', 'ديناميكا'] },
  { sheetHints: ['مقاومه المواد', 'rdm', 'انحناء', 'قص', 'شد', 'انضغاط'], unitHints: ['مقاومه', 'انحناء'] },
  { sheetHints: ['خرسانه', 'طرق', 'طبوغرافيا'], unitHints: ['خرسانه', 'طرق', 'طبوغرافيا'] },
  { sheetHints: ['استطاعه', 'مسننات', 'نقل الحركه'], unitHints: ['استطاعه', 'حركه', 'مسننات'] },
  { sheetHints: ['grafcet', 'منطق تعاقبي', 'اليه', 'مضخمات'], unitHints: ['تعاقبي', 'اليه', 'غرافست'] },
  { sheetHints: ['محركات', 'ثلاثيه الطور', 'لاتزامني'], unitHints: ['محرك', 'طور'] },
  // Languages (FR / EN)
  { sheetHints: ['histoire', 'تاريخي', 'projet 1', 'compte rendu'], unitHints: ['projet 1', 'histoire', 'تاريخي'] },
  { sheetHints: ['argumentatif', 'debat', 'projet 2'], unitHints: ['projet 2', 'argumentatif', 'debat'] },
  { sheetHints: ['appel', 'exhortatif', 'projet 3'], unitHints: ['projet 3', 'appel', 'exhortatif'] },
  { sheetHints: ['ethics', 'business', 'corruption', 'fraud'], unitHints: ['ethics', 'business'] },
  { sheetHints: ['safety', 'advertising', 'food'], unitHints: ['safety', 'advertising'] },
  { sheetHints: ['astronomy', 'solar', 'space'], unitHints: ['astronomy', 'solar'] },
  { sheetHints: ['education', 'feelings', 'school'], unitHints: ['education', 'feelings'] },
];

export function doesCheatsheetMatchTechBranch(
  sheet: Cheatsheet,
  branch: 'civil' | 'mechanical' | 'electrical' | 'methods'
): boolean {
  const normSubj = normalizeArabicText(sheet.subject);
  if (!normSubj.includes(normalizeArabicText('تكنولوجيا'))) return true;
  const hasCivil = normSubj.includes(normalizeArabicText('مدنية'));
  const hasMech = normSubj.includes(normalizeArabicText('ميكانيكية'));
  const hasElec = normSubj.includes(normalizeArabicText('كهربائية'));
  const hasMethods = normSubj.includes(normalizeArabicText('طرائق'));
  if (!hasCivil && !hasMech && !hasElec && !hasMethods) {
    return true;
  }
  if (hasCivil) return branch === 'civil';
  if (hasMech) return branch === 'mechanical';
  if (hasElec) return branch === 'electrical';
  if (hasMethods) return branch === 'methods';
  return true;
}

export function matchSubjectToCurriculum(
  sheetSubject: string,
  curriculum: StreamCurriculum | null,
  sheetUnitOrTitle?: string
): CurriculumSubject | null {
  if (!curriculum) return null;
  const normSheet = normalizeArabicText(sheetSubject);

  // Skip cross-subject review sheets
  if (normSheet.includes('متعدده المواد') || normSheet.includes('مراجعه شامله')) {
    return null;
  }

  // Handle Law vs Economics when cheatsheet subject combines both
  if (normSheet.includes('اقتصاد') && normSheet.includes('قانون')) {
    const contextNorm = normalizeArabicText(sheetUnitOrTitle || '');
    const isLawOnly =
      (contextNorm.includes('قانون') || contextNorm.includes('شركات') || contextNorm.includes('عقود') || contextNorm.includes('عمل')) &&
      !contextNorm.includes('اقتصاد') &&
      !contextNorm.includes('مناجمنت');
    if (isLawOnly) {
      const lawSubj = curriculum.subjects.find((s) => normalizeArabicText(s.name).includes('قانون'));
      if (lawSubj) return lawSubj;
    }
    const econSubj = curriculum.subjects.find((s) => {
      const n = normalizeArabicText(s.name);
      return n.includes('اقتصاد') || n.includes('مناجمنت');
    });
    if (econSubj) return econSubj;
  }

  // Direct exact or normalized inclusion
  for (const subj of curriculum.subjects) {
    const normCur = normalizeArabicText(subj.name);
    if (normCur === normSheet) return subj;
  }

  // Explicit alias rules
  const subjectRules: Array<{ sheetMatch: string[]; curMatch: string[] }> = [
    {
      sheetMatch: ['هندسة مدنية', 'الهندسة المدنية'],
      curMatch: ['مدنية'],
    },
    {
      sheetMatch: ['هندسة ميكانيكية', 'الهندسة الميكانيكية'],
      curMatch: ['ميكانيكية'],
    },
    {
      sheetMatch: ['هندسة كهربائية', 'الهندسة الكهربائية'],
      curMatch: ['كهربائية'],
    },
    {
      sheetMatch: ['هندسة الطرائق'],
      curMatch: ['طرائق'],
    },
    {
      sheetMatch: ['التكنولوجيا (تقني رياضي)', 'تقني رياضي'],
      curMatch: ['تكنولوجيا', 'هندسة'],
    },
    {
      sheetMatch: ['الاقتصاد والمناجمنت والقانون', 'الاقتصاد والمناجمنت'],
      curMatch: ['اقتصاد', 'مناجمنت', 'قانون'],
    },
    {
      sheetMatch: ['التسيير المحاسبي والمالي'],
      curMatch: ['محاسبي', 'تسيير'],
    },
    {
      sheetMatch: ['العلوم الفيزيائية', 'الفيزياء'],
      curMatch: ['فيزيائية', 'فيزياء'],
    },
    {
      sheetMatch: ['علوم الطبيعة والحياة', 'العلوم الطبيعية'],
      curMatch: ['طبيعة', 'طبيعية', 'حياة'],
    },
    {
      sheetMatch: ['العلوم الإسلامية', 'التربية الإسلامية'],
      curMatch: ['إسلامية', 'شريعة'],
    },
    {
      sheetMatch: ['اللغة العربية'],
      curMatch: ['عربية'],
    },
    {
      sheetMatch: ['اللغة الفرنسية'],
      curMatch: ['فرنسية'],
    },
    {
      sheetMatch: ['اللغة الإنجليزية'],
      curMatch: ['إنجليزية'],
    },
    {
      sheetMatch: ['التاريخ والجغرافيا'],
      curMatch: ['تاريخ', 'جغرافيا'],
    },
    {
      sheetMatch: ['التربية المدنية'],
      curMatch: ['مدنية'],
    },
    {
      sheetMatch: ['الفلسفة'],
      curMatch: ['فلسفة'],
    },
    {
      sheetMatch: ['الرياضيات'],
      curMatch: ['رياضيات'],
    },
  ];

  // Handle engineering specialization sheets strictly so civil sheets don't show up under mechanical
  if (normSheet.includes(normalizeArabicText('تكنولوجيا')) && sheetSubject.includes('(')) {
    const isCivil = normSheet.includes(normalizeArabicText('مدنية'));
    const isMech = normSheet.includes(normalizeArabicText('ميكانيكية'));
    const isElec = normSheet.includes(normalizeArabicText('كهربائية'));
    const isMethods = normSheet.includes(normalizeArabicText('طرائق'));
    const techSubj = curriculum.subjects.find((s) => {
      const n = normalizeArabicText(s.name);
      return n.includes(normalizeArabicText('تكنولوجيا')) || n.includes(normalizeArabicText('هندسة'));
    });
    if (techSubj) {
      const tn = normalizeArabicText(techSubj.name);
      if (isCivil) return tn.includes(normalizeArabicText('مدنية')) ? techSubj : null;
      if (isMech) return tn.includes(normalizeArabicText('ميكانيكية')) ? techSubj : null;
      if (isElec) return tn.includes(normalizeArabicText('كهربائية')) ? techSubj : null;
      if (isMethods) return tn.includes(normalizeArabicText('طرائق')) ? techSubj : null;
      if (tn.includes(normalizeArabicText('تكنولوجيا'))) return techSubj;
    }
    return null;
  }

  for (const rule of subjectRules) {
    if (rule.sheetMatch.some((m) => normSheet.includes(normalizeArabicText(m)))) {
      const found = curriculum.subjects.find((s) => {
        const n = normalizeArabicText(s.name);
        return rule.curMatch.some((cm) => n.includes(normalizeArabicText(cm)));
      });
      if (found) return found;
    }
  }

  // Generic token overlap fallback
  const sheetTokens = new Set(extractTokens(sheetSubject));
  if (sheetTokens.size === 0) return null;
  for (const subj of curriculum.subjects) {
    const subTokens = extractTokens(subj.name);
    if (subTokens.some((t) => sheetTokens.has(t))) return subj;
  }

  return null;
}

function isWholeProgramOrMethodology(sheet: Cheatsheet): boolean {
  const unitNorm = normalizeArabicText(sheet.unit || '');
  const titleNorm = normalizeArabicText(sheet.title || '');
  const combined = `${unitNorm} ${titleNorm}`;

  const wholeProgramPatterns = [
    'جميع الوحدات',
    'كل الوحدات',
    'كل وحدات',
    'برنامج',
    'كاملا',
    'مراجعه الفروع الاربعه',
    'مراجعه شامله للامتحان',
    'مراجعه شامله لامتحان',
    'المشاريع الثلاثه',
    'المحاور الاربعه الكبري',
    'متعدده المواد',
  ];

  if (wholeProgramPatterns.some((p) => unitNorm.includes(p))) return true;

  // Pure methodology sheets (unless attached to a specific single unit)
  if (
    (sheet.summaryType === 'methodology' || unitNorm.includes(normalizeArabicText('منهجية'))) &&
    !unitNorm.includes(normalizeArabicText('الوحدة ')) &&
    !unitNorm.includes(normalizeArabicText('المحور ')) &&
    !combined.includes(normalizeArabicText('حرب باردة')) &&
    !combined.includes(normalizeArabicText('ثورة تحريرية')) &&
    !combined.includes(normalizeArabicText('حساب'))
  ) {
    return true;
  }

  // Explicit multi-unit combined titles (e.g. "الوحدة 1 و2", "الوحدات 6 و7 و8", "الحرب الباردة + الثورة")
  if (
    (unitNorm.includes(' + ') || sheet.unit?.includes('+')) &&
    !unitNorm.includes(normalizeArabicText('تحويلات'))
  ) {
    return true;
  }
  if (/وحده\s*\d+\s*و\s*\d+/.test(unitNorm) || /وحدات\s*\d+/.test(unitNorm) || /وحدتان\s*\d+/.test(unitNorm)) {
    return true;
  }

  return false;
}

function cleanUnitDisplayLabel(unit: CurriculumUnit): string {
  const raw = (unit.title || '').trim();
  if (/^(الوحدة|المحور|المجال|المقطع|المشروع|Unit|Projet)\s*\d+/i.test(raw)) {
    return raw;
  }
  return `الوحدة ${unit.unitNumber}: ${raw}`;
}

export function alignCheatsheetToCurriculum(
  sheet: Cheatsheet,
  curriculum: StreamCurriculum | null
): CheatsheetAlignment {
  const matchedSubject = matchSubjectToCurriculum(
    sheet.subject,
    curriculum,
    `${sheet.unit || ''} ${sheet.title || ''}`
  );

  if (!matchedSubject || matchedSubject.units.length === 0) {
    return {
      sheet,
      matchedSubject,
      matchedUnit: null,
      matchedLessons: [],
      isGeneralOrMethodology: isWholeProgramOrMethodology(sheet),
      confidence: 0,
      unitDisplayLabel: sheet.unit || 'ملخص عام',
    };
  }

  if (isWholeProgramOrMethodology(sheet)) {
    return {
      sheet,
      matchedSubject,
      matchedUnit: null,
      matchedLessons: [],
      isGeneralOrMethodology: true,
      confidence: 1,
      unitDisplayLabel: sheet.unit || 'مراجعة شاملة ومنهجية المادة',
    };
  }

  const unitNorm = normalizeArabicText(sheet.unit || '');
  const titleNorm = normalizeArabicText(sheet.title || '');
  const tagsNorm = normalizeArabicText((sheet.tags || []).join(' '));
  const sheetAllNorm = `${unitNorm} ${titleNorm} ${tagsNorm}`;

  const unitFieldTokens = new Set(extractTokens(sheet.unit || ''));
  const titleTokens = new Set(extractTokens(sheet.title || ''));
  const tagTokens = new Set(extractTokens((sheet.tags || []).join(' ')));

  let bestUnit: CurriculumUnit | null = null;
  let bestScore = 0;

  for (const unit of matchedSubject.units) {
    const uTitleNorm = normalizeArabicText(unit.title);
    const uDescNorm = normalizeArabicText(unit.description || '');
    const uLessonsNorm = normalizeArabicText(
      unit.lessons.map((l) => `${l.title} ${(l.keyConcepts || []).join(' ')}`).join(' ')
    );
    const uAllNorm = `${uTitleNorm} ${uDescNorm} ${uLessonsNorm}`;

    const uTitleTokens = extractTokens(unit.title);
    const uOtherTokens = extractTokens(`${unit.description || ''} ${unit.lessons.map((l) => `${l.title} ${(l.keyConcepts || []).join(' ')}`).join(' ')}`);

    let score = 0;

    // 1. Token overlaps weighted by source strength
    for (const tok of uTitleTokens) {
      if (unitFieldTokens.has(tok)) score += 6;
      else if (titleTokens.has(tok)) score += 4;
      else if (tagTokens.has(tok)) score += 3;
    }
    for (const tok of uOtherTokens) {
      if (unitFieldTokens.has(tok)) score += 2.5;
      else if (titleTokens.has(tok)) score += 1.5;
      else if (tagTokens.has(tok)) score += 1.2;
    }

    // 2. Explicit Algerian curriculum synonym boosts
    for (const syn of TOPIC_SYNONYMS) {
      const sheetHit = syn.sheetHints.some((h) => sheetAllNorm.includes(normalizeArabicText(h)));
      if (!sheetHit) continue;
      const unitHit = syn.unitHints.some((h) => uAllNorm.includes(normalizeArabicText(h)));
      if (unitHit) {
        const strongSheetHit = syn.sheetHints.some((h) => unitNorm.includes(normalizeArabicText(h)));
        score += strongSheetHit ? 10 : 5;
      }
    }

    // 3. Direct substring bonus on unit title (ignoring prefix like "الوحدة X:")
    const strippedUTitle = uTitleNorm.replace(/^(الوحده|المحور|المجال|المقطع)\s*\d+\s*/, '').trim();
    if (strippedUTitle.length >= 4 && unitNorm.includes(strippedUTitle)) {
      score += 12;
    }

    if (score > bestScore) {
      bestScore = score;
      bestUnit = unit;
    }
  }

  // Require minimum confidence threshold so unrelated sheets fall cleanly to general section
  if (!bestUnit || bestScore < 4) {
    return {
      sheet,
      matchedSubject,
      matchedUnit: null,
      matchedLessons: [],
      isGeneralOrMethodology: true,
      confidence: 0,
      unitDisplayLabel: sheet.unit || 'مراجعة شاملة ومنهجية المادة',
    };
  }

  // Find specific matched lessons inside the matched unit
  const scoredLessons = bestUnit.lessons.map((lesson) => {
    const lTokens = extractTokens(`${lesson.title} ${(lesson.keyConcepts || []).join(' ')}`);
    let lScore = 0;
    for (const tok of lTokens) {
      if (unitFieldTokens.has(tok)) lScore += 3;
      else if (titleTokens.has(tok)) lScore += 2;
      else if (tagTokens.has(tok)) lScore += 1.5;
    }
    return { lesson, score: lScore };
  });

  const matchingLessons = scoredLessons
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.lesson);

  const matchedLessons =
    matchingLessons.length > 0 ? matchingLessons.slice(0, 4) : bestUnit.lessons.slice(0, 4);

  return {
    sheet,
    matchedSubject,
    matchedUnit: bestUnit,
    matchedLessons,
    isGeneralOrMethodology: false,
    confidence: bestScore,
    unitDisplayLabel: cleanUnitDisplayLabel(bestUnit),
  };
}

export function groupCheatsheetsByCurriculum(
  sheets: Cheatsheet[],
  curriculum: StreamCurriculum | null
): AlignedSubjectGroup[] {
  const subjectMap = new Map<
    string,
    {
      officialSubject: CurriculumSubject | null;
      subjectName: string;
      items: CheatsheetAlignment[];
    }
  >();

  for (const sheet of sheets) {
    const alignment = alignCheatsheetToCurriculum(sheet, curriculum);
    const key = alignment.matchedSubject
      ? `official:${alignment.matchedSubject.id}`
      : `raw:${sheet.subject}`;
    const displayName = alignment.matchedSubject ? alignment.matchedSubject.name : sheet.subject;

    const existing = subjectMap.get(key);
    if (existing) {
      existing.items.push(alignment);
    } else {
      subjectMap.set(key, {
        officialSubject: alignment.matchedSubject,
        subjectName: displayName,
        items: [alignment],
      });
    }
  }

  // Order subjects according to the official curriculum order (unmatched/cross-subject at end)
  const officialOrder = new Map<string, number>();
  curriculum?.subjects.forEach((s, idx) => officialOrder.set(`official:${s.id}`, idx));

  const orderedEntries = Array.from(subjectMap.entries()).sort(([keyA], [keyB]) => {
    const orderA = officialOrder.has(keyA) ? officialOrder.get(keyA)! : 999;
    const orderB = officialOrder.has(keyB) ? officialOrder.get(keyB)! : 999;
    return orderA - orderB;
  });

  return orderedEntries.map(([key, bucket]) => {
    const unitBuckets = new Map<string, AlignedUnitGroup>();

    for (const item of bucket.items) {
      if (item.matchedUnit && !item.isGeneralOrMethodology) {
        const uKey = item.matchedUnit.id;
        const existingUnit = unitBuckets.get(uKey);
        if (existingUnit) {
          existingUnit.items.push(item);
        } else {
          unitBuckets.set(uKey, {
            key: uKey,
            unit: item.matchedUnit,
            unitNumber: item.matchedUnit.unitNumber,
            title: cleanUnitDisplayLabel(item.matchedUnit),
            description: item.matchedUnit.description,
            isGeneral: false,
            lessons: item.matchedUnit.lessons,
            items: [item],
          });
        }
      } else {
        const genKey = `${key}:general`;
        const existingGen = unitBuckets.get(genKey);
        if (existingGen) {
          existingGen.items.push(item);
        } else {
          unitBuckets.set(genKey, {
            key: genKey,
            unit: null,
            unitNumber: 999,
            title: 'مراجعة شاملة ومنهجية المادة',
            description: 'ملخصات جامعة لعدة وحدات أو أدلة منهجية عامة للمادة',
            isGeneral: true,
            lessons: [],
            items: [item],
          });
        }
      }
    }

    // Sort units strictly by official unitNumber ascending, general/methodology last
    const unitGroups = Array.from(unitBuckets.values()).sort(
      (a, b) => a.unitNumber - b.unitNumber
    );

    return {
      key,
      subjectName: bucket.subjectName,
      officialSubject: bucket.officialSubject,
      coefficient: bucket.officialSubject?.coefficient ?? null,
      totalCount: bucket.items.length,
      unitGroups,
    };
  });
}
