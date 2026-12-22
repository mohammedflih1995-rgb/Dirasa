import type { VideoLesson, StreamType, AcademicYearType } from '../types';

export interface SubjectMeta {
  id: string;
  name: string;
  color: string;
  bgLight: string;
}

export interface TeacherDirectoryEntry {
  id: string;
  teacherName: string;
  subject: string; // matches SUBJECTS_LIST.id
  subjectLabel: string;
  streams: StreamType[];
  academicYears: AcademicYearType[];
  specialty: string;
  suggestedTopics: string[];
  searchQueryBase: string;
}

export const SUBJECTS_LIST: SubjectMeta[] = [
  { id: 'math', name: 'الرياضيات', color: 'text-indigo-700 dark:text-indigo-300', bgLight: 'bg-indigo-50 dark:bg-indigo-950/40' },
  { id: 'physics', name: 'العلوم الفيزيائية', color: 'text-blue-700 dark:text-blue-300', bgLight: 'bg-blue-50 dark:bg-blue-950/40' },
  { id: 'science', name: 'علوم الطبيعة والحياة', color: 'text-emerald-700 dark:text-emerald-300', bgLight: 'bg-emerald-50 dark:bg-emerald-950/40' },
  { id: 'tech', name: 'التكنولوجيا والهندسة', color: 'text-cyan-700 dark:text-cyan-300', bgLight: 'bg-cyan-50 dark:bg-cyan-950/40' },
  { id: 'management', name: 'التسيير والاقتصاد والقانون', color: 'text-amber-700 dark:text-amber-300', bgLight: 'bg-amber-50 dark:bg-amber-950/40' },
  { id: 'arabic', name: 'اللغة العربية وآدابها', color: 'text-rose-700 dark:text-rose-300', bgLight: 'bg-rose-50 dark:bg-rose-950/40' },
  { id: 'philosophy', name: 'الفلسفة', color: 'text-violet-700 dark:text-violet-300', bgLight: 'bg-violet-50 dark:bg-violet-950/40' },
  { id: 'history_geo', name: 'التاريخ والجغرافيا', color: 'text-orange-700 dark:text-orange-300', bgLight: 'bg-orange-50 dark:bg-orange-950/40' },
  { id: 'islamic', name: 'العلوم الإسلامية', color: 'text-teal-700 dark:text-teal-300', bgLight: 'bg-teal-50 dark:bg-teal-950/40' },
  { id: 'foreign_lang', name: 'الفرنسية والإنجليزية', color: 'text-sky-700 dark:text-sky-300', bgLight: 'bg-sky-50 dark:bg-sky-950/40' },
];

const ALL_HS: StreamType[] = ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'];
const SCI_HS: StreamType[] = ['scientific', 'math', 'tech_math'];
const ALL_STREAMS: StreamType[] = [...ALL_HS, 'middle_school'];
const ALL_YEARS: AcademicYearType[] = ['3as_bac', '2as', '1as', '4am_bem'];

/**
 * Removed all hardcoded placeholder YouTube IDs.
 * Personal saved videos live in localStorage ('taleb_custom_videos').
 */
export const INITIAL_VIDEOS: VideoLesson[] = [];

export const YEAR_SEARCH_LABEL: Record<AcademicYearType, string> = {
  '3as_bac': 'بكالوريا 3 ثانوي الجزائر',
  '2as': '2 ثانوي الجزائر',
  '1as': '1 ثانوي الجزائر',
  '4am_bem': '4 متوسط بيام الجزائر',
};

export function buildYouTubeSearchUrl(query: string): string {
  const cleaned = query.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(cleaned)}`;
}

/**
 * Reliable teacher directory: opens direct, filtered YouTube search links
 * so students never hit broken/unavailable hardcoded video embeds.
 */
export const TEACHERS_DIRECTORY: TeacherDirectoryEntry[] = [
  // الرياضيات
  {
    id: 'td-math-noureddine',
    teacherName: 'الأستاذ نور الدين',
    subject: 'math',
    subjectLabel: 'الرياضيات',
    streams: ALL_HS,
    academicYears: ['3as_bac', '2as', '1as'],
    specialty: 'الدوال، المتتاليات، الاحتمالات، الأعداد المركبة والهندسة',
    suggestedTopics: ['الدوال الأسية واللوغاريتمية', 'المتتاليات العددية', 'الاحتمالات', 'القيمة المطلقة 1AS'],
    searchQueryBase: 'الأستاذ نور الدين رياضيات',
  },
  {
    id: 'td-math-mustafai',
    teacherName: 'الأستاذ عبد العزيز مصطفاي',
    subject: 'math',
    subjectLabel: 'الرياضيات',
    streams: SCI_HS,
    academicYears: ['3as_bac', '2as'],
    specialty: 'مواضيع البكالوريا النموذجية وتمارين التعمّق والمناطق الصعبة',
    suggestedTopics: ['الأعداد المركبة والتحويلات', 'الدوال الأصلية والتكامل', 'الأعداد والحساب والموافقات'],
    searchQueryBase: 'الأستاذ مصطفاي رياضيات',
  },
  {
    id: 'td-math-bem',
    teacherName: 'الأستاذ حمزة رياضيات (وأساتذة البيام)',
    subject: 'math',
    subjectLabel: 'الرياضيات',
    streams: ['middle_school'],
    academicYears: ['4am_bem'],
    specialty: 'القاسم المشترك الأكبر، النشر والتحليل، طاليس، المثلثات، والوضعيات الإدماجية',
    suggestedTopics: ['PGCD خوارزمية إقليدس', 'المتطابقات الشهيرة والتحليل', 'مبرهنة طاليس وفيثاغورس', 'الدالة الخطية والتآلفية'],
    searchQueryBase: 'رياضيات 4 متوسط بيام الجزائر',
  },

  // العلوم الفيزيائية
  {
    id: 'td-phys-zad',
    teacherName: 'الأستاذ شعلال / زاد العلوم',
    subject: 'physics',
    subjectLabel: 'العلوم الفيزيائية',
    streams: SCI_HS,
    academicYears: ['3as_bac', '2as', '1as'],
    specialty: 'الميكانيك، الكهرباء RC/RL، النووي، والأحماض والأسس',
    suggestedTopics: ['المتابعة الزمنية للتحول الكيميائي', 'الدارة RC و RL', 'الأحماض والأسس', 'السقوط الشاقولي والقذيفة'],
    searchQueryBase: 'الأستاذ شعلال فيزياء',
  },
  {
    id: 'td-phys-trid',
    teacherName: 'الأستاذ طواهرية / أساتذة الفيزياء للثانوي',
    subject: 'physics',
    subjectLabel: 'العلوم الفيزيائية',
    streams: SCI_HS,
    academicYears: ['3as_bac', '2as', '1as'],
    specialty: 'تمارين محلولة بالوحدات ومراجعة شاملة للفروض والامتحانات',
    suggestedTopics: ['الطاقة والعمل 2AS', 'الناقلية الكهربائية 2AS', 'مبدأ العطالة والانكسار 1AS', 'التفاعلات النووية'],
    searchQueryBase: 'فيزياء ثانوي الجزائر تمارين محلولة',
  },
  {
    id: 'td-phys-bem',
    teacherName: 'دروس الفيزياء للرابعة متوسط (BEM)',
    subject: 'physics',
    subjectLabel: 'العلوم الفيزيائية',
    streams: ['middle_school'],
    academicYears: ['4am_bem'],
    specialty: 'التيار المتناوب، الأمن الكهربائي، المحاليل الشاردية ودافعة أرخميدس',
    suggestedTopics: ['الأمن الكهربائي والتيار المتناوب', 'التفاعل بين حمض ومعدن', 'دافعة أرخميدس وتوازن جسم'],
    searchQueryBase: 'فيزياء 4 متوسط بيام الجزائر',
  },

  // علوم الطبيعة والحياة
  {
    id: 'td-sci-chaouch',
    teacherName: 'الأستاذ شاوش (علوم طبيعية)',
    subject: 'science',
    subjectLabel: 'علوم الطبيعة والحياة',
    streams: ['scientific', 'math'],
    academicYears: ['3as_bac', '2as', '1as'],
    specialty: 'منهجية التحليل والتفسير، تركيب البروتين، المناعة، والأعصاب',
    suggestedTopics: ['تركيب البروتين', 'النشاط الإنزيمي', 'المناعة الخلطية والخلوية', 'التنظيم الهرموني للتحلون'],
    searchQueryBase: 'الأستاذ شاوش علوم طبيعية',
  },
  {
    id: 'td-sci-katfi',
    teacherName: 'الأستاذة كتفي / مصطفى بدد',
    subject: 'science',
    subjectLabel: 'علوم الطبيعة والحياة',
    streams: ['scientific', 'math'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'حل تمارين المسعى العلمي والرسومات التخطيطية الوظيفية',
    suggestedTopics: ['النقل المشبكي', 'التركيب الضوئي', 'الانقسام المنصف والوراثة'],
    searchQueryBase: 'الأستاذة كتفي علوم طبيعية',
  },
  {
    id: 'td-sci-bem',
    teacherName: 'علوم الطبيعة والحياة للبيام (4AM)',
    subject: 'science',
    subjectLabel: 'علوم الطبيعة والحياة',
    streams: ['middle_school'],
    academicYears: ['4am_bem'],
    specialty: 'الهضم والزغابة المعوية، الاتصال العصبي، المناعة والوراثة',
    suggestedTopics: ['الهضم والامتصاص المعوي', 'القوس الانعكاسية', 'اللقاح والمصل والمناعة'],
    searchQueryBase: 'علوم طبيعية 4 متوسط بيام الجزائر',
  },

  // التكنولوجيا والهندسة (تقني رياضي)
  {
    id: 'td-tech-civil',
    teacherName: 'أساتذة الهندسة المدنية (تقني رياضي)',
    subject: 'tech',
    subjectLabel: 'التكنولوجيا (الهندسة المدنية)',
    streams: ['tech_math'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'علم السكون، الانحناء البسيط M/T/N، الخرسانة المسلحة، والطوبوغرافيا',
    suggestedTopics: ['الانحناء البسيط رسم M و T', 'الطوبوغرافيا والتسوية المباشرة', 'الخرسانة المسلحة BAEL'],
    searchQueryBase: 'هندسة مدنية تقني رياضي الجزائر',
  },
  {
    id: 'td-tech-mech',
    teacherName: 'أساتذة الهندسة الميكانيكية (تقني رياضي)',
    subject: 'tech',
    subjectLabel: 'التكنولوجيا (الهندسة الميكانيكية)',
    streams: ['tech_math'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'مقاومة المواد RDM، المسننات، نقل الاستطاعة، الرسم التجميعي والخراطة/التفريز',
    suggestedTopics: ['مقاومة المواد الالتواء والقص', 'نسبة التخفيض والمسننات', 'سلسلة الأبعاد وملف الصنع'],
    searchQueryBase: 'هندسة ميكانيكية تقني رياضي الجزائر',
  },
  {
    id: 'td-tech-elec',
    teacherName: 'أساتذة الهندسة الكهربائية (تقني رياضي)',
    subject: 'tech',
    subjectLabel: 'التكنولوجيا (الهندسة الكهربائية)',
    streams: ['tech_math'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'المنطق التعاقبي، القلابات والعدادات، المحرك اللاتزامني، و GRAFCET',
    suggestedTopics: ['العدادات والقلابات JK', 'المحرك اللاتزامني ثلاثي الطور', 'المتمن GRAFCET'],
    searchQueryBase: 'هندسة كهربائية تقني رياضي الجزائر',
  },
  {
    id: 'td-tech-proc',
    teacherName: 'أساتذة هندسة الطرائق (تقني رياضي)',
    subject: 'tech',
    subjectLabel: 'التكنولوجيا (هندسة الطرائق)',
    streams: ['tech_math'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'الأسترة، البوليميرات، الكيمياء الحيوية، الحركية والديناميكا الحرارية',
    suggestedTopics: ['الأسترة والتصبن والأمينات', 'الليبيدات وقرائن الحموضة', 'الديناميكا الحرارية وكيرشوف'],
    searchQueryBase: 'هندسة طرائق تقني رياضي الجزائر',
  },

  // التسيير والاقتصاد والقانون
  {
    id: 'td-mgmt-acc',
    teacherName: 'أساتذة التسيير المحاسبي والمالي',
    subject: 'management',
    subjectLabel: 'التسيير المحاسبي والمالي',
    streams: ['management'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'أعمال نهاية السنة، حساب النتائج، الميزانية الوظيفية، القروض والتكاليف',
    suggestedTopics: ['الاهتلاكات وخسائر القيمة', 'استهلاك القروض العادية', 'عتبة المردودية والتكاليف الكلية'],
    searchQueryBase: 'محاسبة تسيير واقتصاد الجزائر',
  },
  {
    id: 'td-mgmt-econ',
    teacherName: 'أساتذة الاقتصاد والمناجمنت والقانون',
    subject: 'management',
    subjectLabel: 'الاقتصاد والمناجمنت والقانون',
    streams: ['management'],
    academicYears: ['3as_bac', '2as'],
    specialty: 'التضخم، البطالة، التجارة الخارجية، الشركات التجارية وعقد العمل',
    suggestedTopics: ['التضخم والبطالة والسياسة النقدية', 'الشركات التجارية SPA و SARL', 'ميزان المدفوعات'],
    searchQueryBase: 'اقتصاد ومناجمنت وقانون الجزائر',
  },

  // اللغة العربية وآدابها
  {
    id: 'td-ar-hamash',
    teacherName: 'الأستاذ حيقون / بوبكر مبروك (عربية)',
    subject: 'arabic',
    subjectLabel: 'اللغة العربية وآدابها',
    streams: ALL_STREAMS,
    academicYears: ALL_YEARS,
    specialty: 'البناء الفكري، الإعراب التطبيقي، البلاغة، العروض والوضعيات الإدماجية',
    suggestedTopics: ['إعراب الجمل التي لها محل', 'إعراب إذا وإذ ولو ولولا', 'البلاغة والاستعارة والمجاز', 'مدرسة المهجر والالتزام'],
    searchQueryBase: 'الأستاذ حيقون لغة عربية',
  },

  // الفلسفة
  {
    id: 'td-ph-khalil',
    teacherName: 'الأستاذ خليل سعيداني (فلسفة)',
    subject: 'philosophy',
    subjectLabel: 'الفلسفة',
    streams: ALL_HS,
    academicYears: ['3as_bac', '2as'],
    specialty: 'منهجية الجدلية، الاستقصاء بالوضع، المقارنة وتحليل النص الفلسفي',
    suggestedTopics: ['منهجية المقالة الجدلية', 'المشكلة والإشكالية', 'الحتمية واللاحتمية', 'الشعور واللاشعور'],
    searchQueryBase: 'الأستاذ خليل سعيداني فلسفة',
  },

  // التاريخ والجغرافيا
  {
    id: 'td-hg-bounan',
    teacherName: 'الأستاذ بورنان (تاريخ وجغرافيا)',
    subject: 'history_geo',
    subjectLabel: 'التاريخ والجغرافيا',
    streams: ALL_STREAMS,
    academicYears: ALL_YEARS,
    specialty: 'الحرب الباردة، الثورة التحريرية، الخرائط والرسوم البيانية والتواريخ',
    suggestedTopics: ['الحرب الباردة والتعايش السلمي', 'الثورة التحريرية الجزائرية', 'التعليق على الجداول والمنحنيات', 'خرائط البكالوريا'],
    searchQueryBase: 'الأستاذ بورنان تاريخ وجغرافيا',
  },

  // العلوم الإسلامية
  {
    id: 'td-isl-bousaadi',
    teacherName: 'الأستاذة بوسعادي (علوم إسلامية)',
    subject: 'islamic',
    subjectLabel: 'العلوم الإسلامية',
    streams: ALL_STREAMS,
    academicYears: ALL_YEARS,
    specialty: 'العقيدة، المقاصد، الربا والمعاملات المالية، الميراث، ومصادر التشريع',
    suggestedTopics: ['مقاصد الشريعة الإسلامية', 'الربا والمعاملات المالية الجائزة', 'أحكام الميراث', 'مصادر التشريع 2AS'],
    searchQueryBase: 'الأستاذة بوسعادي علوم إسلامية',
  },

  // اللغات الأجنبية
  {
    id: 'td-fl-mansouri',
    teacherName: 'الأستاذ منصوري (فرنسية وإنجليزية)',
    subject: 'foreign_lang',
    subjectLabel: 'اللغة الفرنسية والإنجليزية',
    streams: ALL_STREAMS,
    academicYears: ALL_YEARS,
    specialty: 'Compte Rendu، القواعد الأساسية للبكالوريا والبيام، والفقرات النموذجية',
    suggestedTopics: ['Compte rendu objectif فرنسية', 'النص التاريخي والنداء', 'Wish و Passive إنجليزية', 'نطق ed و s النهائية'],
    searchQueryBase: 'الأستاذ منصوري لغة إنجليزية فرنسية الجزائر',
  },
  {
    id: 'td-fl-fr-nasseri',
    teacherName: 'الأستاذ ناصري / أساتذة اللغة الفرنسية',
    subject: 'foreign_lang',
    subjectLabel: 'اللغة الفرنسية',
    streams: ALL_STREAMS,
    academicYears: ALL_YEARS,
    specialty: 'منهجية النص التاريخي والحجاجي والنداء، القواعد، وتلخيص Compte Rendu',
    suggestedTopics: ['Texte historique bac', 'Texte argumentatif 2AS 1AS', 'Discours direct et indirect', 'Compte rendu critique'],
    searchQueryBase: 'الأستاذ ناصري فرنسية باك الجزائر',
  },
  {
    id: 'td-fl-en-bem-hs',
    teacherName: 'أساتذة اللغة الإنجليزية للبيام والثانوي',
    subject: 'foreign_lang',
    subjectLabel: 'اللغة الإنجليزية',
    streams: ALL_STREAMS,
    academicYears: ['4am_bem', '1as', '2as', '3as_bac'],
    specialty: 'الفقرات النموذجية، قواعد الأزمنة، الشرط، البناء للمجهول وحل مواضيع رسمية',
    suggestedTopics: ['Ethics in Business 3AS', 'Astronomy and Solar System', 'Passive voice & Conditionals', 'Written expression 4AM BEM'],
    searchQueryBase: 'إنجليزية الجزائر دروس وتمارين محلولة',
  },

  // إضافات لتغطية 4AM و1AS و2AS والشعب الأدبية والتقنية
  {
    id: 'td-math-zakaria-1as2as',
    teacherName: 'الأستاذ زكريا / عبد الباسط رياضيات (1AS · 2AS)',
    subject: 'math',
    subjectLabel: 'الرياضيات',
    streams: ALL_HS,
    academicYears: ['1as', '2as'],
    specialty: 'الحصر والقيمة المطلقة، الدوال المرجعية، المرجح، الاشتقاق والجداء السلمي',
    suggestedTopics: ['المجالات والقيمة المطلقة 1AS', 'الأشعة والهندسة التحليلية 1AS', 'المرجح في المستوي 2AS', 'الاشتقاقية والنهايات 2AS'],
    searchQueryBase: 'رياضيات أولى وثانية ثانوي الجزائر الأستاذ زكريا',
  },
  {
    id: 'td-math-lit-mgmt',
    teacherName: 'رياضيات الشعب الأدبية والتسيير (2AS · 3AS)',
    subject: 'math',
    subjectLabel: 'الرياضيات',
    streams: ['literature', 'languages', 'management'],
    academicYears: ['2as', '3as_bac'],
    specialty: 'الموافقات والقسمة الإقليدية، المتتاليات الحسابية والهندسية، ودراسة الدوال البسيطة',
    suggestedTopics: ['القسمة الإقليدية والموافقات آداب', 'المتتاليات الحسابية والهندسية', 'النسب المئوية والمؤشرات 2AS', 'دراسة دالة كثير حدود'],
    searchQueryBase: 'رياضيات آداب وفلسفة وتسيير الجزائر',
  },
  {
    id: 'td-phys-1as-2as',
    teacherName: 'الأستاذ عمراني / فيزياء 1AS و2AS',
    subject: 'physics',
    subjectLabel: 'العلوم الفيزيائية',
    streams: ['scientific', 'math', 'tech_math'],
    academicYears: ['1as', '2as'],
    specialty: 'بنية المادة، القوة والحركة، الطاقة الداخلية، المعايرة والظواهر المغناطيسية',
    suggestedTopics: ['بنية وهندسة أفراد كيميائية 1AS', 'المقاربة الكمية لتفاعل كيميائي', 'المعايرة اللونية والناقلية 2AS', 'الحقل المغناطيسي 2AS'],
    searchQueryBase: 'فيزياء أولى وثانية ثانوي الجزائر فروض واختبارات',
  },
  {
    id: 'td-sci-1as-2as',
    teacherName: 'علوم طبيعية 1AS و2AS (تمارين وملخصات)',
    subject: 'science',
    subjectLabel: 'علوم الطبيعة والحياة',
    streams: ['scientific', 'math'],
    academicYears: ['1as', '2as'],
    specialty: 'الكتلة الحيوية، الانقسام الخيطي، التنظيم العصبي والهرموني، والوحدة البنيوية للـ ADN',
    suggestedTopics: ['تحويل المادة وتدفق الطاقة 1AS', 'الانقسام الخيطي المتساوي 1AS', 'النشاط العصبي والهرموني 2AS', 'تركيب ADN والانقسام المنصف 2AS'],
    searchQueryBase: 'علوم طبيعية أولى وثانية ثانوي الجزائر',
  },
  {
    id: 'td-ar-bem',
    teacherName: 'اللغة العربية للرابعة متوسط (BEM)',
    subject: 'arabic',
    subjectLabel: 'اللغة العربية',
    streams: ['middle_school'],
    academicYears: ['4am_bem'],
    specialty: 'الإعراب التطبيقي، الممنوع من الصرف، البدل، التمييز، والوضعيات الإدماجية للبيام',
    suggestedTopics: ['عطف النسق والبدل 4AM', 'العدد والمعدود والممنوع من الصرف', 'إعراب الجمل 4 متوسط', 'منهجية الوضعية الإدماجية بيام'],
    searchQueryBase: 'لغة عربية 4 متوسط بيام الجزائر',
  },
  {
    id: 'td-ar-1as-2as',
    teacherName: 'الأستاذ مبروك / عربية 1AS و2AS (أدبي وعلمي)',
    subject: 'arabic',
    subjectLabel: 'اللغة العربية وآدابها',
    streams: ALL_HS,
    academicYears: ['1as', '2as'],
    specialty: 'العصر الجاهلي، صدر الإسلام، الأموي، العباسي، الأندلسي، والبلاغة والعروض',
    suggestedTopics: ['الأدب الجاهلي وصدر الإسلام 1AS', 'الشعر العباسي والأندلسي 2AS', 'علم البيان والبديع والمعاني', 'البحور الشعرية والتقطيع العروضي'],
    searchQueryBase: 'الأستاذ مبروك لغة عربية أولى وثانية ثانوي',
  },
  {
    id: 'td-ph-2as-mgmt',
    teacherName: 'الأستاذ هواري / فلسفة 2AS وتسيير وعلمي',
    subject: 'philosophy',
    subjectLabel: 'الفلسفة',
    streams: ALL_HS,
    academicYears: ['2as', '3as_bac'],
    specialty: 'مقدمات وخواتيم منهجية، الفلسفة اليونانية والحديثة، ومقالات الشعور والرياضيات',
    suggestedTopics: ['السؤال الفلسفي والمشكلة 2AS', 'الفلسفة اليونانية والإسلامية 2AS', 'الأصل في المفاهيم الرياضية', 'مقالة الشعور واللاشعور'],
    searchQueryBase: 'فلسفة ثانية وثالثة ثانوي الجزائر مقالات جاهزة',
  },
  {
    id: 'td-hg-bem',
    teacherName: 'تاريخ وجغرافيا 4 متوسط (BEM)',
    subject: 'history_geo',
    subjectLabel: 'التاريخ والجغرافيا',
    streams: ['middle_school'],
    academicYears: ['4am_bem'],
    specialty: 'دراسة الوثائق التاريخية، المقاومة والثورة الجزائرية، وتضاريس وموارد الجزائر',
    suggestedTopics: ['رسالة بولينياك وبيان أول نوفمبر', 'المقاومة الشعبية والوطنية 4AM', 'التضاريس والمناخ في الجزائر', 'المخاطر الكبرى والحلول 4AM'],
    searchQueryBase: 'تاريخ وجغرافيا 4 متوسط بيام الجزائر',
  },
  {
    id: 'td-hg-1as-2as',
    teacherName: 'تاريخ وجغرافيا 1AS و2AS (خرائط ووثائق)',
    subject: 'history_geo',
    subjectLabel: 'التاريخ والجغرافيا',
    streams: ALL_HS,
    academicYears: ['1as', '2as'],
    specialty: 'العالم الإسلامي، الاستعمار والتحرر، أدوات الجغرافيا والخرائط والرسوم البيانية',
    suggestedTopics: ['العالم الإسلامي مجاله وتطوره 1AS', 'الحركة الاستعمارية والتحرر 2AS', 'الأدوات الجغرافية والبيانات 1AS', 'منهجية التعليق على الوثائق'],
    searchQueryBase: 'تاريخ وجغرافيا أولى وثانية ثانوي الجزائر',
  },
  {
    id: 'td-isl-bem-1as',
    teacherName: 'التربية والعلوم الإسلامية (4AM · 1AS)',
    subject: 'islamic',
    subjectLabel: 'العلوم الإسلامية',
    streams: ALL_STREAMS,
    academicYears: ['4am_bem', '1as', '2as'],
    specialty: 'السور المقررة، الإيمان والعبادات، الحقوق، المعاملات، والعلم والإيمان',
    suggestedTopics: ['سورة النبأ وأحكام الحج والعمرة 4AM', 'القرآن الكريم والعلوم 1AS', 'العفو والتسامح وعزة النفس 1AS', 'مقاصد ومصادر التشريع 2AS'],
    searchQueryBase: 'تربية وعلوم إسلامية الجزائر دروس وملخصات',
  },
  {
    id: 'td-mgmt-2as',
    teacherName: 'محاسبة واقتصاد وقانون للسنة الثانية ثانوي (2AS)',
    subject: 'management',
    subjectLabel: 'التسيير والاقتصاد والقانون',
    streams: ['management'],
    academicYears: ['2as'],
    specialty: 'أساسيات SCF، القيد المزدوج، الفوترة والـ TVA، العمليات البنكية، والقانون التجاري',
    suggestedTopics: ['الميزانية الافتتاحية والقيد المزدوج 2AS', 'الرسم على القيمة المضافة TVA', 'الدورة المحاسبية والفوترة 2AS', 'مبادئ القانون التجاري 2AS'],
    searchQueryBase: 'محاسبة واقتصاد 2 ثانوي تسيير واقتصاد الجزائر',
  },
];
