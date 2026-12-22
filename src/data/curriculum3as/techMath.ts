import { CurriculumSubject, StreamCurriculum, TechEngineeringBranch } from '../../types';
import { PHYSICS_3AS_COMMON_SUBJECT, SHARED_GENERAL_3AS_SCITECH_SUBJECTS } from './sharedSciTech';

const TECH_METHODS_3AS_SUBJECT: CurriculumSubject = {
  id: 'tech_3as_methods',
  name: 'تكنولوجيا — هندسة الطرائق',
  coefficient: 6,
  icon: 'FlaskConical',
  color: 'text-emerald-600 dark:text-emerald-400',
  bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
  units: [
    {
      id: '3as-tm-met-u1',
      unitNumber: 1,
      title: 'الوحدة 1: الفحوم الهيدروجينية والوظائف الأكسجينية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-met-l1',
          title: 'الألكانات، الألكينات، الألسينات، والفحوم العطرية (البنزن وتفاعلاته)',
          keyConcepts: [],
        },
        {
          id: '3as-tm-met-l2',
          title: 'الكحولات، الألدهيدات، الكيتونات، والأحماض الكربوكسيلية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-met-u2',
      unitNumber: 2,
      title: 'الوحدة 2: الإسترات والأمينات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-met-l3',
          title: 'الأسترة وإماهة الإستر، التصبن، والدهون والزيوت',
          keyConcepts: [],
        },
        {
          id: '3as-tm-met-l4',
          title: 'الأمينات والأميدات وتفاعلاتها',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-met-u3',
      unitNumber: 3,
      title: 'الوحدة 3: البوليميرات (اللدائن)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-met-l5',
          title: 'البلمرة بالضم والبلمرة بالتكاثف',
          keyConcepts: [],
        },
        {
          id: '3as-tm-met-l6',
          title: 'تصنيف البوليميرات وخصائصها واستعمالاتها الصناعية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-met-u4',
      unitNumber: 4,
      title: 'الوحدة 4: الكيمياء الحيوية (السكريات، الأحماض الأمينية والبروتينات، الليبيدات)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-met-l7',
          title: 'السكريات الأحادية والثنائية والمتعددة',
          keyConcepts: [],
        },
        {
          id: '3as-tm-met-l8',
          title: 'الأحماض الأمينية، الروابط الببتيدية، البروتينات، والإنزيمات',
          keyConcepts: [],
        },
        {
          id: '3as-tm-met-l9',
          title: 'الليبيدات والأحماض الدهنية وقرائنها (قرينة الحموضة، التصبن، اليود)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-met-u5',
      unitNumber: 5,
      title: 'الوحدة 5: الديناميكا الحرارية الكيميائية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-met-l10',
          title: 'المبدأ الأول للديناميكا الحرارية والعمل والحرارة والطاقة الداخلية',
          keyConcepts: [],
        },
        {
          id: '3as-tm-met-l11',
          title: 'الإنتالبي ΔH وقانون هس وطاقات الروابط',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-met-u6',
      unitNumber: 6,
      title: 'الوحدة 6: الحركية الكيميائية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-met-l12',
          title: 'سرعة التفاعل الكيميائي، العوامل الحركية، ورتبة التفاعل',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const TECH_MECHANICAL_3AS_SUBJECT: CurriculumSubject = {
  id: 'tech_3as_mechanical',
  name: 'تكنولوجيا — الهندسة الميكانيكية',
  coefficient: 6,
  icon: 'Cog',
  color: 'text-slate-600 dark:text-slate-300',
  bgLight: 'bg-slate-50 dark:bg-slate-900/40',
  units: [
    {
      id: '3as-tm-mec-u1',
      unitNumber: 1,
      title: 'الوحدة 1: التحليل الوظيفي والإنشائي للمنتجات التقنية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-mec-l1',
          title: 'دفتر الشروط الوظيفي، مخطط التفاعلات، ومخطط FAST',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-mec-u2',
      unitNumber: 2,
      title: 'الوحدة 2: نقل الحركة والوصلات الميكانيكية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-mec-l2',
          title: 'المتدحرجات، التوجيه بالدوران والانزلاق، المتسننات، البكرات والسيور، والسلاسل',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-mec-u3',
      unitNumber: 3,
      title: 'الوحدة 3: مقاومة المواد (RDM)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-mec-l3',
          title: 'المد والانضغاط البسيط، القص البسيط، الالتواء البسيط، والانحناء المستوي البسيط',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-mec-u4',
      unitNumber: 4,
      title: 'الوحدة 4: التحريك (علم السكون وعلم الحركة)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-mec-l4',
          title: 'توازن جسم صلب خاضع لقوى مستوية، والحركات المستقيمة والدائرية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-mec-u5',
      unitNumber: 5,
      title: 'الوحدة 5: تكنولوجيا وسائل الصنع والآليات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-mec-l5',
          title: 'تحضير الصنع (عقد المرحلة)، الآلات ذات التحكم الرقمي، والمنطق التوافقي والتعاقبي في الآليات',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const TECH_ELECTRICAL_3AS_SUBJECT: CurriculumSubject = {
  id: 'tech_3as_electrical',
  name: 'تكنولوجيا — الهندسة الكهربائية',
  coefficient: 6,
  icon: 'Zap',
  color: 'text-amber-600 dark:text-amber-400',
  bgLight: 'bg-amber-50 dark:bg-amber-950/40',
  units: [
    {
      id: '3as-tm-ele-u1',
      unitNumber: 1,
      title: 'الوحدة 1: المنطق التوافقي والتعاقبي',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-ele-l1',
          title: 'التبسيط الجبري وبجدول كارنو، القلابات (RS, JK, D)، العدادات، السجلات، والمؤجلات',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-ele-u2',
      unitNumber: 2,
      title: 'الوحدة 2: الوظائف الإلكترونية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-ele-l2',
          title: 'التقويم، الترشيح، التثبيت، التضخيم، والمقارنات',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-ele-u3',
      unitNumber: 3,
      title: 'الوحدة 3: المحولات والتيار المتناوب ثلاثي الطور',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-ele-l3',
          title: 'النظام ثلاثي الطور المتوازن، الاستطاعات، وتحسين معامل الاستطاعة',
          keyConcepts: [],
        },
        {
          id: '3as-tm-ele-l4',
          title: 'المحول أحادي الطور وثلاثي الطور',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-ele-u4',
      unitNumber: 4,
      title: 'الوحدة 4: الآلات الكهربائية الدوارة',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-ele-l5',
          title: 'المحرك اللاتزامني ثلاثي الطور، ومحرك التيار المستمر',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-ele-u5',
      unitNumber: 5,
      title: 'الوحدة 5: التحكم والبرمجة الآلية (GRAFCET)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-ele-l6',
          title: 'المتمن (GRAFCET) من وجهة نظر النظام والجزء المنفذ وجزء التحكم',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const TECH_CIVIL_3AS_SUBJECT: CurriculumSubject = {
  id: 'tech_3as_civil',
  name: 'تكنولوجيا — الهندسة المدنية',
  coefficient: 6,
  icon: 'Building2',
  color: 'text-orange-600 dark:text-orange-400',
  bgLight: 'bg-orange-50 dark:bg-orange-950/40',
  units: [
    {
      id: '3as-tm-civ-u1',
      unitNumber: 1,
      title: 'الوحدة 1: مقاومة المواد (RDM)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-civ-l1',
          title: 'المد والانضغاط البسيط، القص البسيط، والانحناء المستوي البسيط',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-civ-u2',
      unitNumber: 2,
      title: 'الوحدة 2: الخرسانة المسلحة (BAEL)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-civ-l2',
          title: 'خصائص الفولاذ والخرسانة، الشد البسيط، والانضغاط البسيط',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-civ-u3',
      unitNumber: 3,
      title: 'الوحدة 3: المنشآت العلوية والسفلية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-civ-l3',
          title: 'الأساسات، الأعمدة، الروافد، الأرضيات، الجدران، والسلالم',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-civ-u4',
      unitNumber: 4,
      title: 'الوحدة 4: الطوبوغرافيا وميكانيك التربة',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-civ-l4',
          title: 'التسوية المباشرة، حساب المساحات والحجوم، وخصائص التربة',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-civ-u5',
      unitNumber: 5,
      title: 'الوحدة 5: الطرق والجسور والسدود',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: '3as-tm-civ-l5',
          title: 'تصنيف الطرق والجسور ومبادئ إنشائها',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const MATH_3AS_TECH_SUBJECT: CurriculumSubject = {
  id: 'math',
  name: 'الرياضيات',
  coefficient: 6,
  icon: 'Calculator',
  color: 'text-indigo-600 dark:text-indigo-400',
  bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
  units: [
    {
      id: '3as-tm-m-u1',
      unitNumber: 1,
      title: 'المحور 1: الدوال العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l1',
          title: 'النهايات والاستمرارية، مبرهنة القيم المتوسطة، والاشتقاقية ودراسة الدوال',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u2',
      unitNumber: 2,
      title: 'المحور 2: الدوال الأسية واللوغاريتمية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l2',
          title: 'الدالة الأسية، الدالة اللوغاريتمية النيبرية، التزايد المقارن، والمعادلات التفاضلية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u3',
      unitNumber: 3,
      title: 'المحور 3: المتتاليات العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l3',
          title: 'الاستدلال بالتراجع، المتتاليات الرتيبة والمحدودة، المتقاربة، الحسابية والهندسية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u4',
      unitNumber: 4,
      title: 'المحور 4: الحساب التكاملي والدوال الأصلية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l4',
          title: 'الدوال الأصلية، التكامل، حساب المساحات والحجوم، والمكاملة بالتجزئة',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u5',
      unitNumber: 5,
      title: 'المحور 5: الأعداد والحساب',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l5',
          title: 'القسمة الإقليدية في Z، الموافقات في Z، التعداد، القاسم المشترك الأكبر PGCD، مبرهنتا بيزو وغوص، والأعداد الأولية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u6',
      unitNumber: 6,
      title: 'المحور 6: الاحتمالات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l6',
          title: 'الاحتمالات الشرطية، شجرة الاحتمالات، المتغير العشوائي، قانون برنولي وثنائي الحد، والتحليل التوفيقي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u7',
      unitNumber: 7,
      title: 'المحور 7: الأعداد المركبة والتحويلات النقطية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l7',
          title: 'الشكل الجبري والمثلثي والأسي، دستور موافر، حل المعادلات في C، الانسحاب، التحاكي، الدوران، والتشابه المباشر',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-m-u8',
      unitNumber: 8,
      title: 'المحور 8: الهندسة في الفضاء',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-m-l8',
          title: 'الجداء السلمي في الفضاء، المستقيمات والمستويات في الفضاء، المسافات، والتقاطعات',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const BRANCH_LABELS: Record<TechEngineeringBranch, string> = {
  methods: 'هندسة الطرائق',
  mechanical: 'هندسة ميكانيكية',
  electrical: 'هندسة كهربائية',
  civil: 'هندسة مدنية',
};

const BRANCH_SUBJECTS: Record<TechEngineeringBranch, CurriculumSubject> = {
  methods: TECH_METHODS_3AS_SUBJECT,
  mechanical: TECH_MECHANICAL_3AS_SUBJECT,
  electrical: TECH_ELECTRICAL_3AS_SUBJECT,
  civil: TECH_CIVIL_3AS_SUBJECT,
};

export function getTechMath3ASStream(branch: TechEngineeringBranch = 'civil'): StreamCurriculum {
  return {
    stream: 'tech_math',
    streamName: `بكالوريا — تقني رياضي (${BRANCH_LABELS[branch]})`,
    subjects: [
      BRANCH_SUBJECTS[branch] || TECH_CIVIL_3AS_SUBJECT,
      MATH_3AS_TECH_SUBJECT,
      PHYSICS_3AS_COMMON_SUBJECT,
      ...SHARED_GENERAL_3AS_SCITECH_SUBJECTS,
    ],
  };
}
