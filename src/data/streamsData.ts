import { StreamInfo, TeacherPersona, ResourceFile, StreamType, AcademicYearInfo, AcademicYearType, TechEngineeringBranch, TechEngineeringBranchInfo } from '../types';
import { RESOURCE_FILES_EXPANSION } from './resourceFilesExpansion';

export const TECH_MATH_BRANCHES: Record<TechEngineeringBranch, TechEngineeringBranchInfo> = {
  civil: {
    id: 'civil',
    name: 'هندسة مدنية (Génie Civil)',
    shortName: 'هندسة مدنية',
    icon: 'Building2',
    description: 'علم السكون، الأنظمة المثلثية، التحريضات البسيطة (الشد والانضغاط والقص والانحناء)، الخرسانة المسلحة، ومواد البناء.',
    color: 'text-amber-600 dark:text-amber-400',
  },
  mechanical: {
    id: 'mechanical',
    name: 'هندسة ميكانيكية (Génie Mécanique)',
    shortName: 'هندسة ميكانيكية',
    icon: 'Cog',
    description: 'التحليل الوظيفي والإنشائي، الرسم التقني، آليات نقل الحركة والمسننات والمدحرجات، ومقاومة المواد RDM والتصنيع.',
    color: 'text-blue-600 dark:text-blue-400',
  },
  electrical: {
    id: 'electrical',
    name: 'هندسة كهربائية (Génie Electrique)',
    shortName: 'هندسة كهربائية',
    icon: 'Zap',
    description: 'المنطق التعاقبي والتركيبي، المعقبات والـ GRAFCET، العدادات والسجلات، المحركات، دارات التغذية، والمضخمات العملياتية.',
    color: 'text-yellow-600 dark:text-yellow-400',
  },
  methods: {
    id: 'methods',
    name: 'هندسة طرائق (Génie des Procédés)',
    shortName: 'هندسة طرائق',
    icon: 'FlaskConical',
    description: 'الكيمياء الحيوية (السكريات، الليبيدات، الأحماض الأمينية)، الكيمياء العضوية، الحركية الكيميائية، والديناميكا الحرارية والبترول.',
    color: 'text-emerald-600 dark:text-emerald-400',
  },
};

export const ACADEMIC_YEARS_LIST: AcademicYearInfo[] = [
  {
    id: '3as_bac',
    name: 'السنة الثالثة ثانوي (مقبل على البكالوريا BAC)',
    shortName: 'بكالوريا BAC (3 ثانوي)',
    badge: 'التركيز على المنهجية الرسمية للبكالوريا وسلالم التنقيط 18-20/20',
    description: 'مرحلة الحصاد الكبرى، حل التمارين والمقالات وفق معايير التصحيح الوزاري الرسمية.',
  },
  {
    id: '2as',
    name: 'السنة الثانية ثانوي (2AS)',
    shortName: 'الثانية ثانوي (2AS)',
    badge: 'تثبيت التخصص وبناء القاعدة العلمية والأدبية للبكالوريا',
    description: 'سنة بناء المفاهيم العميقة، التأسيس في الدوال، الكيمياء، الفيزياء، ومنهجية المقالات.',
  },
  {
    id: '1as',
    name: 'السنة الأولى ثانوي (1AS)',
    shortName: 'الأولى ثانوي (1AS)',
    badge: 'الجذع المشترك والتوجيه والتأقلم مع المرحلة الثانوية',
    description: 'تأقلم مع وتيرة الثانوي، تحسين المعدل، واختيار الشعبة المناسبة لطموحك المستقبلي.',
  },
  {
    id: '4am_bem',
    name: 'السنة الرابعة متوسط (شهادة التعليم المتوسط BEM)',
    shortName: 'شهادة BEM (4 متوسط)',
    badge: 'اجتياز الشهادة بامتياز والانتقال بقوة إلى الثانوي',
    description: 'مراجعة مبسطة وشاملة، ترسيخ أساسيات الحساب والهندسة وقواعد اللغة.',
  },
];

export const STREAMS_LIST: StreamInfo[] = [
  {
    id: 'scientific',
    name: 'شعبة علوم تجريبية',
    shortName: 'علوم تجريبية',
    badge: 'معاملات: علوم 6، رياضيات 5، فيزياء 5',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800',
    keySubjects: ['علوم الطبيعة والحياة', 'الرياضيات', 'العلوم الفيزيائية', 'اللغة العربية', 'الفلسفة'],
  },
  {
    id: 'math',
    name: 'شعبة الرياضيات',
    shortName: 'رياضيات',
    badge: 'معاملات: رياضيات 7، فيزياء 6',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800',
    keySubjects: ['الرياضيات', 'العلوم الفيزيائية', 'علوم الطبيعة والحياة', 'اللغة العربية', 'الفلسفة'],
  },
  {
    id: 'tech_math',
    name: 'شعبة تقني رياضي',
    shortName: 'تقني رياضي',
    badge: 'معاملات: تكنولوجيا 7، رياضيات 6، فيزياء 6',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800',
    keySubjects: ['التكنولوجيا والهندسة', 'الرياضيات', 'العلوم الفيزيائية', 'اللغة العربية', 'الفلسفة'],
  },
  {
    id: 'management',
    name: 'شعبة تسيير واقتصاد',
    shortName: 'تسيير واقتصاد',
    badge: 'معاملات: محاسبة 6، اقتصاد 5، رياضيات 5',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
    keySubjects: ['التسيير المحاسبي والمالي', 'الاقتصاد والمناجمنت', 'الرياضيات', 'التاريخ والجغرافيا', 'القانون'],
  },
  {
    id: 'literature',
    name: 'شعبة آداب وفلسفة',
    shortName: 'آداب وفلسفة',
    badge: 'معاملات: فلسفة 6، لغة عربية 6، تاريخ وجغرافيا 4',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800',
    keySubjects: ['الفلسفة والمنطق', 'اللغة العربية وآدابها', 'التاريخ والجغرافيا', 'العلوم الإسلامية', 'اللغات الأجنبية'],
  },
  {
    id: 'languages',
    name: 'شعبة لغات أجنبية',
    shortName: 'لغات أجنبية',
    badge: 'معاملات: لغة ثالثة 5، فرنسية 5، إنجليزية 5، عربية 5',
    color: 'text-violet-600 dark:text-violet-400',
    bgLight: 'bg-violet-50 dark:bg-violet-950/40 border-violet-200 dark:border-violet-800',
    keySubjects: ['اللغة الأجنبية الثالثة', 'اللغة الفرنسية', 'اللغة الإنجليزية', 'اللغة العربية وآدابها', 'الفلسفة'],
  },
  {
    id: 'middle_school',
    name: 'شهادة التعليم المتوسط (BEM)',
    shortName: 'التعليم المتوسط',
    badge: 'معاملات: عربية 5، رياضيات 4، فرنسية 3',
    color: 'text-teal-600 dark:text-teal-400',
    bgLight: 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800',
    keySubjects: ['اللغة العربية', 'الرياضيات', 'العلوم الفيزيائية', 'علوم الطبيعة والحياة', 'اللغة الفرنسية'],
  },
];

// ==========================================
// شعب السنة الأولى ثانوي (1AS) - جذعان مشتركان فقط رسمياً في الجزائر
// ==========================================
export const STREAMS_LIST_1AS: StreamInfo[] = [
  {
    id: 'scientific',
    name: 'جذع مشترك علوم وتكنولوجيا (علمي)',
    shortName: 'علوم وتكنولوجيا (علمي)',
    badge: 'معاملات: رياضيات 5، فيزياء 4، علوم 4، تكنولوجيا 2',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800',
    keySubjects: [
      'الرياضيات',
      'العلوم الفيزيائية',
      'علوم الطبيعة والحياة',
      'التكنولوجيا (مدخل للهندسة)',
      'اللغة العربية وآدابها',
      'التاريخ والجغرافيا',
      'العلوم الإسلامية',
      'اللغة الفرنسية',
      'اللغة الإنجليزية',
      'الإعلام الآلي',
    ],
  },
  {
    id: 'literature',
    name: 'جذع مشترك آداب (أدبي)',
    shortName: 'جذع مشترك آداب (أدبي)',
    badge: 'معاملات: لغة عربية 5، تاريخ وجغرافيا 3، فرنسية 3، إنجليزية 3',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800',
    keySubjects: [
      'اللغة العربية وآدابها',
      'التاريخ والجغرافيا',
      'اللغة الفرنسية',
      'اللغة الإنجليزية',
      'العلوم الإسلامية',
      'الرياضيات',
      'علوم الطبيعة والحياة',
      'العلوم الفيزيائية',
      'الإعلام الآلي',
    ],
  },
];

/**
 * Returns available streams strictly adapted to academic year:
 * - 1AS: Only 2 streams (علمي وأدبي)
 * - 4AM: Middle school
 * - 2AS/3AS: The 6 official secondary streams
 */
export function getStreamsForAcademicYear(year: AcademicYearType): StreamInfo[] {
  if (year === '1as') {
    return STREAMS_LIST_1AS;
  }
  if (year === '4am_bem') {
    return STREAMS_LIST.filter((s) => s.id === 'middle_school');
  }
  return STREAMS_LIST.filter((s) => s.id !== 'middle_school');
}

/**
 * Returns stream info accurately adapted to academic year
 */
export function getStreamInfoForYear(stream: StreamType, year: AcademicYearType): StreamInfo {
  if (year === '4am_bem') {
    return STREAMS_LIST.find((s) => s.id === 'middle_school') || STREAMS_LIST[0];
  }
  if (year === '1as') {
    if (stream === 'literature' || stream === 'languages') {
      return STREAMS_LIST_1AS[1];
    }
    return STREAMS_LIST_1AS[0];
  }
  return STREAMS_LIST.find((s) => s.id === stream) || STREAMS_LIST[0];
}

const STREAM_LABELS_MAP: Record<string, string> = {
  scientific: 'علوم تجريبية',
  management: 'تسيير واقتصاد',
  literary: 'آداب وفلسفة',
  literature: 'آداب وفلسفة',
  math: 'رياضيات',
  mathematics: 'رياضيات',
  technical: 'تقني رياضي',
  tech_math: 'تقني رياضي',
  'tech-math': 'تقني رياضي',
  'foreign languages': 'لغات أجنبية',
  foreign_languages: 'لغات أجنبية',
  'foreign-languages': 'لغات أجنبية',
  languages: 'لغات أجنبية',
  middle_school: 'التعليم المتوسط (BEM)',
  bem: 'التعليم المتوسط (BEM)',
};

/**
 * Converts stored stream keys (scientific, management, literary, math, technical, foreign languages, ...)
 * into their Arabic display names without modifying stored values.
 */
export function getStreamLabel(key?: string | null): string {
  const raw = String(key || '').trim();
  if (!raw) return 'عام';
  const normalized = raw.toLowerCase().replace(/\s+/g, ' ');
  return STREAM_LABELS_MAP[normalized] || raw;
}

export const TEACHER_PERSONAS: TeacherPersona[] = [
  {
    id: 'noureddine',
    name: 'الأستاذ نور الدين',
    subject: 'الرياضيات',
    title: 'عميد الرياضيات للبكالوريا في الجزائر',
    avatar: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=150&auto=format&fit=crop&q=80',
    tagline: '«لا تخف يا بني، الرياضيات فكرة وخطوة والعشرين نقطة في الجيب!»',
    streams: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    specialty: 'الدوال العددية، المتتاليات، الأعداد المركبة، الاحتمالات',
  },
  {
    id: 'cherifi',
    name: 'الأستاذ شريفي',
    subject: 'العلوم الفيزيائية',
    title: 'أستاذ الفيزياء والكيمياء القدير',
    avatar: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=150&auto=format&fit=crop&q=80',
    tagline: '«الفيزياء علم دقيق وجميل، انتبه للشروط الابتدائية والوحدات!»',
    streams: ['scientific', 'math', 'tech_math'],
    specialty: 'المتابعة الزمنية وسرعات التفاعل، الميكانيك وحركة الأقمار، الفيزياء النووية',
  },
  {
    id: 'benkhrif',
    name: 'الأستاذ بن خريف',
    subject: 'علوم الطبيعة والحياة',
    title: 'خبير منهجية المسعى العلمي والاستدلال البيولوجي',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    tagline: '«السر في العلوم هو كيفية استغلال الوثيقة بالتحليل والتفسير والاستنتاج.»',
    streams: ['scientific', 'math'],
    specialty: 'تركيب البروتين، المناعة، الاتصال العصبي، الجيولوجيا',
  },
  {
    id: 'saidani',
    name: 'الأستاذ خليل سعيداني',
    subject: 'الفلسفة والأدب العربي',
    title: 'أستاذ الفكر والبلاغة والمنهجية الفلسفية',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    tagline: '«الفلسفة منطق وحجة وإقناع، وليست مجرد حفظ أعمى.»',
    streams: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    specialty: 'المقالة الجدلية، الاستقصاء بالوضع، قواعد اللغة، البناء الفكري',
  },
  {
    id: 'bournane',
    name: 'الأستاذ بورنان / محمودي',
    subject: 'التاريخ والجغرافيا',
    title: 'رواد الحفظ الذكي والخرائط الذهنية',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    tagline: '«الخرائط والمصطلحات والتواريخ في جيبك بتقنيات الذاكرة البصرية.»',
    streams: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    specialty: 'الحرب الباردة، الثورة التحريرية، القوى الاقتصادية، توقيع الخرائط',
  },
  {
    id: 'boussaadi',
    name: 'الأستاذة نوال بوسعادي',
    subject: 'العلوم الإسلامية (الشريعة)',
    title: 'أستاذة التربية الإسلامية والأحكام والفوائد',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    tagline: '«افهم مقاصد الشريعة ومصادر التشريع تضمن 20/20 بكل سهولة.»',
    streams: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    specialty: 'العقيدة وأثرها، مقاصد الشريعة، الربا، الميراث، الصحة النفسية والجسدية',
  },
  {
    id: 'tech_engineer',
    name: 'أستاذ الهندسة والتكنولوجيا',
    subject: 'التكنولوجيا (هندسة ميكانيكية، مدنية، كهربائية، طرائق)',
    title: 'خبير التخصص لشعبة تقني رياضي',
    avatar: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=150&auto=format&fit=crop&q=80',
    tagline: '«الهندسة والتقني الرياضي فهم دقيق للرسوم الميكانيكية، العزوم والمقاومة، والعشرين مضمونة!»',
    streams: ['tech_math'],
    specialty: 'حساب الإجهادات، العزوم، الأنظمة المثلثية، دراسة المحركات والدارات، والكيمياء العضوية للطرائق',
  },
  {
    id: 'accounting_expert',
    name: 'أستاذ التسيير المالي والمحاسبي',
    subject: 'المحاسبة والاقتصاد والقانون',
    title: 'خبير شعبة تسيير واقتصاد',
    avatar: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=150&auto=format&fit=crop&q=80',
    tagline: '«المحاسبة لغة المال والأعمال، جدول الاهتلاك والتسويات والميزانية لعبتكم اليوم!»',
    streams: ['management'],
    specialty: 'أعمال نهاية السنة، الاهتلاكات، حساب النتائج، الميزانية الوظيفية، السياسات النقدية وقانون العمل',
  },
  {
    id: 'languages_expert',
    name: 'أستاذ اللغات الأجنبية',
    subject: 'اللغات الأجنبية (فرنسية، إنجليزية، إسبانية، ألمانية)',
    title: 'خبير منهجية اللغات والـ Compte Rendu',
    avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80',
    tagline: '«La maîtrise de la langue commence par la méthode du compte-rendu objectif et l\'analyse textuelle.»',
    streams: ['languages', 'literature', 'scientific', 'management', 'tech_math'],
    specialty: 'Le compte-rendu critique, Textes d\'histoire, Argumentation, Grammaire, Translation, Phrasing',
  },
];

export const RESOURCE_FILES: ResourceFile[] = [
  // 1. Scientific
  {
    id: 'res-sci-1',
    title: 'موضوع بكالوريا 2024 الرسمي شعبة علوم تجريبية + التصحيح النموذجي وسلم التنقيط الوزاري',
    stream: ['scientific'],
    subject: 'علوم الطبيعة والحياة',
    year: '2024',
    fileType: 'exam',
    size: '4.2 MB',
    downloadUrl: '#preview-safe',
    description: 'الموضوعان الأول والثاني في مادة العلوم مع تفصيل استغلال الوثائق وسلم التنقيط الكامل لجميع الأسئلة.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'التمرين الأول: استرجاع منظم للمكتسبات حول تركيب البروتين. التمرين الثاني: ممارسة الاستدلال العلمي حول تأثير المضادات الحيوية. التمرين الثالث: مسعى علمي كامل حول المناعة وطفرات مستقبلات الخلايا اللمفاوية.',
    fullContent: `### الموضوع الرسمي الأول - بكالوريا علوم الطبيعة والحياة:
1. **التمرين الأول (5 نقاط):**
يتطلب تركيب البروتين في الخلايا حقيقية النوى تدخلاً منسقاً بين عدة جزيئات وعضيات هيولية ونووية.
المطلوب: انطلاقاً من مكتسباتك، اكتب نصاً علمياً مهيكلاً (مقدمة، مشكل علمي، عرض، وخاتمة) توضح فيه الآليات الجزيئية لنقل المعلومة الوراثية وترجمتها إلى متتالية أحماض أمينية.

2. **التمرين الثاني (7 نقاط):**
دراسة تجريبية حول تأثير مركب الألفا-أمانيتين المستخلص من فطر سام على نشاط إنزيم ARN بوليميراز. أظهرت النتائج تثبيطاً انتقائياً للاستنساخ عند تراكيز منخفضة.
المطلوب: استغلال الوثائق 1 و 2 لتفسير آلية التأثير وتأكيد الفرضية المقترحة.

3. **التمرين الثالث - المسعى العلمي (8 نقاط):**
مرض فقدان المناعة الوراثي المرتبط بخلل في تمايز الخلايا اللمفاوية التائية والبائية. تقديم وثائق مجهرية وبيوكيميائية لاختبار صحة الفرضيات وتحديد موقع الخلل الوظيفي.`,
    modelSolutions: `### سلم التنقيط الوزاري الرسمي:
- التمرين 1: المقدمة والمشكل العلمي (1ن)، العرض بتفصيل الاستنساخ والترجمة (3.5ن)، الخاتمة (0.5ن).
- التمرين 2: تحليل منحنيات تثبيط الاستنساخ مع الدلالة (2.5ن)، التفسير والربط (3ن)، الاستنتاج والمصادقة على الفرضية (1.5ن).
- التمرين 3: استغلال متسلسل للوثائق 1، 2 و 3 مع التعليل والتأليف التركيبي النهائي (8ن كاملة).`,
    examTips: 'احرص على كتابة الاستنتاج بعد كل استغلال لوثيقة ولا تكتفِ بالوصف السطحي؛ اذكر الأرقام والمجالات بدقة.'
  },
  {
    id: 'res-sci-2',
    title: 'الملخص البلاتيني في مادة الرياضيات (جميع القوانين والبراهين من الصفر)',
    stream: ['scientific', 'math', 'tech_math'],
    subject: 'الرياضيات',
    year: '2027',
    fileType: 'pdf',
    size: '8.5 MB',
    downloadUrl: '#preview-safe',
    description: 'ملخص شامل لكل وحدات الرياضيات: الدوال العددية والأسية واللوغاريتمية، المتتاليات، والاحتمالات، مع أمثلة محلولة.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'حالات عدم التعيين وطرق إزالتها، مشتقات الدوال المركبة، البرهان بالتراجع، المتتاليات الحسابية والهندسية، شجرة الاحتمالات وقانون الاحتمال الشرطي.',
    fullContent: `### القوانين المعيارية للبكالوريا:
1. **الدوال الأسية واللوغاريتمية:**
- مشتقة المركب: $(e^{u(x)})' = u'(x) \\cdot e^{u(x)}$
- مشتقة اللوغاريتم: $(\\ln(u(x)))' = \\frac{u'(x)}{u(x)}$
- التزايد المقارن: $\\lim_{x \\to +\\infty} \\frac{e^x}{x^n} = +\\infty$ ، $\\lim_{x \\to +\\infty} \\frac{\\ln x}{x^n} = 0$

2. **المتتاليات العددية:**
- البرهان بالتراجع: 1. التحقق من الخاصية من أجل $n_0$. 2. فرض صحة $P(n)$ والبرهان على صحة $P(n+1)$.
- المجموع الحسابي: $S_n = \\frac{\\text{عدد الحدود}}{2} (u_0 + u_n)$
- المجموع الهندسي: $S_n = v_0 \\frac{1 - q^{\\text{عدد الحدود}}}{1 - q}$`,
    modelSolutions: 'أمثلة براهين نموذجية على التراجع، دراسة إشارة المشتقة وتعيين المستقيمات المقاربة الأفقية والمائلة.',
    examTips: 'تأطير النتيجة النهائية والتحقق من مجموعة التعريف يمنحك العلامة الكاملة دون تردد المصحح.'
  },
  {
    id: 'res-sci-3',
    title: 'سلسلة تمارين ومواضيع البكالوريا التجريبية للفيزياء والكيمياء مع الحل المفصل',
    stream: ['scientific', 'math', 'tech_math'],
    subject: 'العلوم الفيزيائية',
    year: '2024',
    fileType: 'solution',
    size: '6.1 MB',
    downloadUrl: '#preview-safe',
    description: 'تمارين نموذجية في المتابعة الزمنية والميكانيك والنووي والكهرباء مع طريقة صياغة الحل الكامل.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'المتابعة الزمنية بقياس الناقلية وحجم الغاز، دراسة حركة السقوط الشاقولي وقوانين نيوتن، دارات RC و RL وتفريغ المكثفة، والنشاط الإشعاعي وحساب طاقة الربط النووي.',
    fullContent: `### محاور المسائل النموذجية:
1. المتابعة الزمنية: إثبات عبارات سرعة التفاعل $v = \\frac{1}{V} \\frac{dx}{dt}$ وسرعة الاختفاء والتشكل، وزمن نصف التفاعل $t_{1/2}$.
2. الظواهر الكهربائية: إيجاد المعادلة التفاضلية لتوتر المكثفة $u_C(t)$ وحلها $u_C(t) = E(1 - e^{-t/\\tau})$.
3. الميكانيك: تطبيق القانون الثاني لنيوتن $\\sum \\vec{F} = m \\cdot \\vec{a}$ مع الإسقاط وتعيين السرعة الحدية $v_L$.`,
    modelSolutions: 'حلول نموذجية مع رسم المنحنيات البيانية، جداول التقدم، وحساب الثوابت $\\tau$ و $t_{1/2}$ بيانياً وحسابياً.',
    examTips: 'احرص دائماً على كتابة القانون الحرفي في سطر مستقل قبل التعويض بالأرقام وتأكد من التحويل للوحدات الدولية SI.'
  },

  // 2. Math & Tech Math
  {
    id: 'res-tech-1',
    title: 'حوليات البكالوريا الرسمية شعبة تقني رياضي (هندسة ميكانيكية ومدنية وكهربائية وطرائق) مع التصحيح',
    stream: ['tech_math'],
    subject: 'التكنولوجيا والهندسة',
    year: '2024',
    fileType: 'exam',
    size: '12.4 MB',
    downloadUrl: '#preview-safe',
    description: 'مواضيع التكنولوجيا لجميع الفروع التقنية مع الرسوم التقنية وحساب المقاومة والعزوم بالتفصيل.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'دراسة الأنظمة المثلثية وعلم السكون (مدنية)، نقل الحركة والمسننات ومقاومة المواد RDM (ميكانيك)، GRAFCET والمعقبات والقلابات (كهرباء)، والكيمياء العضوية والديناميكا الحرارية (طرائق).',
    fullContent: `### الفروع الأربعة للتكنولوجيا المقررة:
- **الهندسة المدنية:** عزل العقد، حساب الجهود الداخلية في القضبان، والتحريضات البسيطة (الشد والانضغاط).
- **الهندسة الميكانيكية:** الرسم التجميعي والتعريفي، دراسة السلسلة البعدية، وحساب استطاعة المحرك والمردود.
- **الهندسة الكهربائية:** جداول الحقيقة، تبسيط كارنو، مخططات تشغيل المحركات ثلاثية الطور ودارات التغذية.
- **هندسة الطرائق:** تسمية المركبات العضوية، تفاعلات الأسترة والبلمرة، وحساب حرارة التفاعل عبر قانون هس (Hess).`,
    modelSolutions: 'سلالم التنقيط الوزارية الرسمية التفصيلية المعتمدة في مراكز التصحيح.',
    examTips: 'نظافة الرسم التقني واستخدام الأدوات الهندسية بدقة يمنحانك نقاط التقدير الإضافية.'
  },
  {
    id: 'res-math-1',
    title: 'بنك مسائل الرياضيات لشعبة الرياضيات والتقني الرياضي (المواضيع المركبة والأعداد المركبة)',
    stream: ['math', 'tech_math'],
    subject: 'الرياضيات',
    year: '2027',
    fileType: 'pdf',
    size: '5.8 MB',
    downloadUrl: '#preview-safe',
    description: 'أقوى المسائل الشاملة لدراسة الدوال العددية والمجاميع المعقدة والقسمة في Z والأعداد الأولية.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'القسمة الإقليدية في Z والتوافقات، مبرهنة غوص وبيزو، حل المعادلات الديوفانتية، الأعداد المركبة والتحويلات النقطية (الدوران، التحاكي، التشابه المباشر).',
    fullContent: `### ملخص محاور الرياضيات لشعبتي الرياضيات والتقني رياضي:
1. **الحساب والتوافقات في Z:**
- خواص التوافقات: $a \\equiv b [n] \\iff n \\mid (a - b)$
- مبرهنة بيزو: $a$ و $b$ أوليان فيما بينهما $\\iff \\exists (u,v) \\in \\mathbb{Z}^2, au + bv = 1$
- مبرهنة غوص: إذا كان $a \\mid bc$ وكان $\\text{PGCD}(a,b) = 1$ فإن $a \\mid c$.

2. **الأعداد المركبة والهندسة المستوية:**
- الشكل الأسي والمثلثي: $z = r e^{i\\theta} = r(\\cos\\theta + i\\sin\\theta)$
- التشابه المباشر: $z' - \\omega = k e^{i\\theta}(z - \\omega)$ حيث $k$ النسبة و $\\theta$ الزاوية و $\\omega$ المركز.`,
    modelSolutions: 'حلول مفصلة لتمارين التوافقات في Z، وتطبيقات الأعداد المركبة في إثبات استقامة النقط وطبيعة المثلثات.',
    examTips: 'ركز على تبرير استخدام مبرهنة غوص بذكر شرط الأولية بين العددين.'
  },

  // 3. Management & Economics
  {
    id: 'res-manage-1',
    title: 'حقيبة التسيير المالي والمحاسبي الكاملة: ميزانيات، فوائض، واهتلاكات مع الحلول النموذجية',
    stream: ['management'],
    subject: 'التسيير المحاسبي والمالي',
    year: '2027',
    fileType: 'summary',
    size: '7.3 MB',
    downloadUrl: '#preview-safe',
    description: 'شرح مبسط لكل جداول المحاسبة العامة والتحليلية وأعمال نهاية السنة وحسابات النتائج.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'جدول الاهتلاك الخطي والمتناقص، قيود التسوية وخسائر القيمة للتثبيتات والمخزونات والزبائن، إعداد الميزانية الوظيفية وحساب مؤشرات التوازن المالي (FRNG, BFR, TN).',
    fullContent: `### القواعد الأساسية للمحاسبة وفق النظام SCF:
- قسط الاهتلاك الخطي: $A_n = \\frac{V_0}{N} = V_0 \\times t$
- خسارة القيمة: $PV = VNC - VNC_{\\text{قابل للتحصيل}}$
- الميزانية الوظيفية:
  * رأس المال العامل الصافي الإجمالي: $FRNG = \\text{الموارد الثابتة} - \\text{الاستخدامات الثابتة}$
  * احتياج رأس المال العامل: $BFR = \\text{أصول متداولة (دون الخزينة)} - \\text{خصوم متداولة (دون الخزينة)}$
  * الخزينة الصافية: $TN = FRNG - BFR = \\text{خزينة الأصول} - \\text{خزينة الخصوم}$`,
    modelSolutions: 'نماذج قيود يومية نموذجية للتسويات السنوية والميزانية الوظيفية.',
    examTips: 'رسم اليومية المحاسبية بالأعمدة والأسماء وأرقام الحسابات بوضوح يمنحك الدرجة الكاملة.'
  },
  {
    id: 'res-manage-2',
    title: 'ملخص مادة الاقتصاد والمناجمنت والقانون بصيغة PDF قابلة للطباعة والحفظ السريع',
    stream: ['management'],
    subject: 'الاقتصاد والقانون',
    year: '2027',
    fileType: 'pdf',
    size: '3.9 MB',
    downloadUrl: '#preview-safe',
    description: 'جداول مقارنة للنقود، التضخم، التجارة الخارجية، عقود العمل، والشركات التجارية.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'تعريف النقود ووظائفها والكتلة النقدية، أنواع التضخم وأسبابه وآثاره وطرق علاجه، منظمة التجارة العالمية، أركان عقد العمل وعقد البيع، وخصائص شركات المساهمة و SARL.',
    fullContent: `### ملخص الاقتصاد والمناجمنت والقانون:
1. **النقود والبنوك:** وظائف النقود (وسيط للمبادلة، مقياس للقيم، مستودع للقيمة)، دور البنك المركزي في السياسة النقدية.
2. **التجارة الخارجية:** أسباب قيامها، ميزان المدفوعات وهيكله، السياسات التجارية (الحمائية مقابل حرية التجارة).
3. **القانون:**
- عقد العمل: تعريفه، عناصره (الأجر، التبعية، العمل)، والتزامات العامل وصاحب العمل.
- شركة المساهمة: الحد الأدنى للشركاء (7) ورأس المال الاسمي والمسؤولية المحدودة بقيمة الأسهم.`,
    modelSolutions: 'إجابات نموذجية على أسئلة الفهم والمقارنة وجداول الفروقات.',
    examTips: 'احفظ النصوص القانونية والمصطلحات الاقتصادية بدقة ولا تعتمد على التعبير العام السطحي.'
  },

  // 4. Literature & Philosophy (Subject Accuracy Focused)
  {
    id: 'res-lit-1',
    title: 'موسوعة المقالات الفلسفية الجاهزة والمعدلة وزارياً لشعبة آداب وفلسفة (تحصيل 16+ مضمون)',
    stream: ['literature'],
    subject: 'الفلسفة',
    year: '2027',
    fileType: 'pdf',
    size: '9.2 MB',
    downloadUrl: '#preview-safe',
    description: 'جميع المقالات المقررة (الإحساس والإدراك، الذاكرة والخيال، اللغة والفكر، الشعور واللاشعور، العدالة والحق، الأسرة والدولة).',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'تحليل دقيق للإشكاليات الفلسفية بطريقة الجدل والاستقصاء بالوضع، مع استعراض أقوال الفلاسفة (ديكارت، كانط، برغسون، سارتر، أرسطو)، الحجج المنطقية، ونماذج التركيب الفلسفي.',
    fullContent: `### هيكل المقالة الفلسفية المعتمد رسمياً في التصحيح الوزاري:
1. **طرح المشكلة (المقدمة 4 نقاط):**
- التمهيد الوظيفي والمدخل التاريخي/المعرفي للموضوع.
- ضبط المفاهيم الفلسفية المحورية.
- إبراز العناد الفلسفي والمفارقة (صراع أطروحتين متناقضتين).
- صياغة الإشكال بدقة وبلغة فلسفية راقية تنتهي بعلامة استفهام.

2. **محاولة حل المشكلة (العرض 12 نقطة):**
- **الموقف الأول (الأطروحة):** عرض مسلمات الموقف، الفلاسفة المؤسسون، حجج منطقية وتجريبية واقعية.
- **نقد الموقف الأول:** إبراز نقاط الضعف والمآخذ دون هدم كلي للموقف.
- **الموقف الثاني (النقيض):** عرض الأطروحة البديلة مع أقوال فلاسفتها وأمثلتها الواقعية.
- **نقد الموقف الثاني:** نقد متزن ومؤسس.
- **التركيب / التجاوز / التغليب:** التوفيق بين الموقفين أو تغليب أحدهما أو تجاوزهما برأي شخصي مؤسس.

3. **حل المشكلة (الخاتمة 4 نقاط):**
- استنتاج نهائي متناسق يمثل مخرجاً معرفياً منسجماً مع مسار التحليل، وتأكيد تكامل الرؤى الفلسفية.`,
    modelSolutions: 'مقالات كاملة محلولة: هل الإدراك محكوم بالعوامل الذاتية أم الموضوعية؟ هل الذاكرة ذات طبيعة مادية بيولوجية أم نفسية روحية؟ هل لكل دال مدلول بالضرورة؟',
    examTips: 'تجنب تماماً التعبير العام أو الاستعجال؛ استشهد بأقوال الفلاسفة بدقة واستعمل أدوات الربط الفلسفي.'
  },
  {
    id: 'res-lit-2',
    title: 'الدليل الشامل في اللغة العربية: إعراب الجمل، البناء الفكري واللغوي، ومحسنات البديع',
    stream: ['literature', 'languages'],
    subject: 'اللغة العربية وآدابها',
    year: '2027',
    fileType: 'summary',
    size: '4.8 MB',
    downloadUrl: '#preview-safe',
    description: 'ملخص شامل لقواعد اللغة العربية المقررة مع نماذج نصوص شعرية ونثرية وحلولها النموذجية.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'قواعد إعراب الجمل التي لها محل والتي لا محل لها من الإعراب، إذا وإذ وإذن، التمييز والحال، الصور البيانية وبلاغتها (استعارة، كناية، مجاز)، وظواهر الشعر المعاصر (الالتزام، الرمز، الحزن والألم).',
    fullContent: `### القواعد الأساسية للبناء اللغوي والفكري:
1. **إعراب الجمل:**
- الجمل التي لها محل: خبرية، حالية، مفعولية، مضاف إليها، واقعة جواباً لشرط جازم مقترن بالفاء أو إذا الفجائية، تابعة لجملة لها محل.
- الجمل التي لا محل لها: ابتدائية، صلة موصول، استئنافية، تفسيرية، اعتراضية، جواب قسم، جواب شرط غير جازم.

2. **البناء الفكري وظواهر الأدب:**
- شعر الثورة الجزائرية وقضية فلسطين: ظاهرة الالتزام (تسخير الشاعر قلمه لقضايا أمته)، النبرة الحماسية، والبعد القومي والإنساني.
- شعر المنفى والمهجر: النزعة الإنسانية، التأملية، والرومانسية والشوق للوطن.`,
    modelSolutions: 'إعراب مفصل لجمل نموذجية وتفكيك بلاغة الصور البيانية وسر جمالها.',
    examTips: 'في بلاغة الاستعارة، اذكر دائماً: تشخيص المعنى أو تجسيده وتقويته في ذهن المتلقي.'
  },

  // 5. Foreign Languages
  {
    id: 'res-lang-1',
    title: 'حقيبة اللغات الأجنبية (الإنجليزية + الفرنسية + الإسبانية/الألمانية/الإيطالية) لبكالوريا 2027',
    stream: ['languages'],
    subject: 'اللغات الأجنبية',
    year: '2027',
    fileType: 'pdf',
    size: '11.0 MB',
    downloadUrl: '#preview-safe',
    description: 'منهجية كتابة التعبير الكتابي (Compte-rendu, Written expression) وتصريف الأفعال وقواعد النصوص.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'Le compte-rendu objectif et critique, visée communicative des textes d\'histoire et argumentatifs, BAC English units (Ethics in Business, Education, Astronomy), wishes, conditionals, passive voice.',
    fullContent: `### Guide Méthodologique Officiel:
1. **Français - Compte Rendu Objectif:**
- **Accroche:** Ce texte d'histoire intitulé "[Titre]", écrit par [Auteur], extrait de [Source], aborde [Thème] avec une visée informative/commémorative.
- **Résumé condensé:** Utilisation des verbes introducteurs d'opinion neutres (l'auteur montre, explique, souligne, affirme) sans pronoms de la 1ère personne (ni 'je' ni 'nous').

2. **English - Key Grammar & Writing:**
- Wish rules: Present wish (Wish + Past Simple), Past regret (Wish + Past Perfect).
- Passive voice: Object + be (same tense) + Past Participle.
- Connectors: Although/Even though (+ clause), In spite of/Despite (+ noun/V-ing).`,
    modelSolutions: 'Exemples rédigés de comptes-rendus complets notés 14/14 au baccalauréat.',
    examTips: 'Respecter le nombre de mots (environ le quart du texte) pour le compte-rendu.'
  },

  // 6. Common to all streams
  {
    id: 'res-common-hist',
    title: 'كتاب الخرائط والجداول الزمنية والمصطلحات المصورة للتاريخ والجغرافيا (جميع الشعب)',
    stream: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    subject: 'التاريخ والجغرافيا',
    year: '2027',
    fileType: 'summary',
    size: '14.5 MB',
    downloadUrl: '#preview-safe',
    description: 'خرائط ملونة عالية الدقة جاهزة للتوقيع، وجداول تواريخ وشخصيات الحرب الباردة والثورة الجزائرية.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'شخصيات الحرب الباردة والثورة، التواريخ المعلمية (1945-1991 و 1954-1962)، خرائط دول الأوبك، دول الثالوث الاقتصادي، ومضائق التجارة الدولية.',
    fullContent: `### خرائط وتواريخ التاريخ والجغرافيا:
1. **التواريخ المعلمية:**
- 24 أكتوبر 1945: تأسيس هيئة الأمم المتحدة.
- 12 مارس 1947: إعلان مبدأ ترومان.
- 1 نوفمبر 1954: اندلاع الثورة التحريرية الجزائرية.
- 20 أوت 1955: هجومات الشمال القسنطيني بقيادة زيغود يوسف.
- 20 أوت 1956: انعقاد مؤتمر الصومام وإعادة هيكلة الثورة.
- 19 مارس 1962: وقف إطلاق النار (عيد النصر).

2. **منهجية التوقيع على الخريطة الصماء:**
- وضع العنوان في الأعلى أو الأسفل (0.5ن).
- إنجاز المفتاح الرمزي أو اللوني الواضح (0.5ن).
- دقة التوقيع داخل الحدود السياسية المعتمدة (1 إلى 2ن).`,
    modelSolutions: 'جداول مصنفة للشخصيات مع الجنسية والمنصب وأهم عملين مقرريْن في البكالوريا.',
    examTips: 'في تعريف الشخصية، يكفي ذكر: الجنسية، المنصب، وأهم إنجازين مقرريْن في المنهاج لنيل العلامة الكاملة.'
  },
  {
    id: 'res-common-isl',
    title: 'ملخص الشريعة الإسلامية للأستاذة نوال بوسعادي وفق التدرج الجديد (جميع الشعب)',
    stream: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    subject: 'العلوم الإسلامية',
    year: '2027',
    fileType: 'pdf',
    size: '5.4 MB',
    downloadUrl: '#preview-safe',
    description: 'ملخص كل دروس العلوم الإسلامية مع أسئلة الفهم والاستنتاج وجداول الأحكام والفوائد.',
    verifiedOfficial: true,
    safeDownload: true,
    contentSnippet: 'العقيدة الإسلامية وأثرها، وسائل القرآن في تثبيت العقيدة، مقاصد الشريعة الضرورية والحاجية والتحسينية، مصادر التشريع (الإجماع، القياس، المصلحة المرسلة)، والربا والميراث.',
    fullContent: `### ملخص دروس العلوم الإسلامية المقررة:
1. **مقاصد الشريعة الإسلامية:**
- المقاصد الضرورية: حفظ الدين، النفس، العقل، النسل/العرض، والمال.
- المقاصد الحاجية: ما يرفع الحرج والمشقة عن المكلفين (كالرخص الشرعية).
- المقاصد التحسينية: الأخذ بمحاسن العادات ومكارم الأخلاق (كالطهارة وستر العورة).

2. **منهجية استخراج الأحكام والفوائد:**
- الأحكام التكليفية تبدأ بـ: وجوب، تحريم، استحباب، كراهة، جواز/إباحة.
- الفوائد تبدأ بـ: الحث على...، بيان فضل...، الدعوة إلى...، التوجيه إلى...`,
    modelSolutions: 'أمثلة عملية محلولة على مسائل الميراث وحساب أصحاب الفروض والعصبة وتطبيقات أنواع الربا.',
    examTips: 'لا تبدأ الفائدة بحكم تكليفي كـ "وجوب"، بل ابدأها دائماً بمصدر دال كـ "الحث على كذا" أو "بيان خطورة كذا".'
  },
  ...RESOURCE_FILES_EXPANSION,
];

