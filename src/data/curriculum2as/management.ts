import { CurriculumSubject, StreamCurriculum } from '../../types';
import { SHARED_GENERAL_2AS_SCITECH_SUBJECTS, withSubjectOverrides } from './sharedSciTech';

const ACCOUNTING_2AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: '2as_mgt_acc',
  name: 'التسيير المحاسبي والمالي',
  coefficient: 5,
  icon: 'Calculator',
  color: 'text-emerald-600 dark:text-emerald-400',
  bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
  units: [
    {
      id: '2as-mgt-acc-u1',
      unitNumber: 1,
      title: 'الوحدة 1: المؤسسة والتسيير',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-acc-l1', title: 'تعريف المؤسسة الاقتصادية، تصنيفاتها، ووظائفها', keyConcepts: [] },
        { id: '2as-mgt-acc-l2', title: 'مفهوم التسيير ومراحله (التخطيط، التنظيم، التوجيه، الرقابة)', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-acc-u2',
      unitNumber: 2,
      title: 'الوحدة 2: التدفقات وإثباتها',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-acc-l3', title: 'التدفقات الاقتصادية (الحقيقية والمالية) وحسابات المؤسسة', keyConcepts: [] },
        { id: '2as-mgt-acc-l4', title: 'المستندات التجارية المثبتة للتدفقات (الفاتورة، الوصل، الشيك)', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-acc-u3',
      unitNumber: 3,
      title: 'الوحدة 3: التسجيل المحاسبي للتدفقات',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-acc-l5', title: 'مبدأ القيد المزدوج، اليومية، الدفتر الكبير، وميزان المراجعة', keyConcepts: [] },
        { id: '2as-mgt-acc-l6', title: 'النظام المحاسبي المالي (SCF) ومدونة الحسابات', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-acc-u4',
      unitNumber: 4,
      title: 'الوحدة 4: الميزانية والنتيجة',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-acc-l7', title: 'عناصر الأصول والخصوم وتحديد النتيجة الصافية للسنة المالية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-acc-u5',
      unitNumber: 5,
      title: 'الوحدة 5: عمليات الشراء والإنتاج والبيع',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-acc-l8', title: 'تسجيل فواتير الشراء والبيع، التخفيضات التجارية والمالية، والرسم على القيمة المضافة (TVA)', keyConcepts: [] },
        { id: '2as-mgt-acc-l9', title: 'الغلافات المتداولة والتالفة وتكلفة الإنتاج', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-acc-u6',
      unitNumber: 6,
      title: 'الوحدة 6: الخزينة وتدفقاتها',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-acc-l10', title: 'الصندوق، البنك، الحساب الجاري البريدي، والأوراق التجارية (الكمبيالة والسند لأمر)', keyConcepts: [] },
      ],
    },
  ],
};

const ECONOMICS_2AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: '2as_mgt_eco',
  name: 'الاقتصاد والمناجمنت',
  coefficient: 4,
  icon: 'TrendingUp',
  color: 'text-teal-600 dark:text-teal-400',
  bgLight: 'bg-teal-50 dark:bg-teal-950/40',
  units: [
    {
      id: '2as-mgt-eco-u1',
      unitNumber: 1,
      title: 'الوحدة 1: المبادئ الأساسية للاقتصاد',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-eco-l1', title: 'النشاط الاقتصادي، الحاجات، والخيرات الاقتصادية', keyConcepts: [] },
        { id: '2as-mgt-eco-l2', title: 'الأعوان الاقتصاديون والدورة الاقتصادية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-eco-u2',
      unitNumber: 2,
      title: 'الوحدة 2: الإنتاج والتوزيع',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-eco-l3', title: 'عوامل الإنتاج (العمل، رأس المال، الطبيعة)، الإنتاجية، وتوزيع الدخل', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-eco-u3',
      unitNumber: 3,
      title: 'الوحدة 3: النقود والبنوك',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-eco-l4', title: 'نشأة النقود، وظائفها، أشكالها، والكتلة النقدية', keyConcepts: [] },
        { id: '2as-mgt-eco-l5', title: 'النظام المصرفي، البنك المركزي، والبنوك التجارية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-eco-u4',
      unitNumber: 4,
      title: 'الوحدة 4: السوق والأسعار',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-eco-l6', title: 'مفهوم السوق، قانون العرض والطلب، وتوازن السوق', keyConcepts: [] },
      ],
    },
  ],
};

const LAW_2AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: '2as_mgt_law',
  name: 'القانون',
  coefficient: 2,
  icon: 'Scale',
  color: 'text-amber-600 dark:text-amber-400',
  bgLight: 'bg-amber-50 dark:bg-amber-950/40',
  units: [
    {
      id: '2as-mgt-law-u1',
      unitNumber: 1,
      title: 'الوحدة 1: مدخل للعلوم القانونية',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-mgt-law-l1', title: 'تعريف القاعدة القانونية، خصائصها، وأقسام القانون (العام والخاص)', keyConcepts: [] },
        { id: '2as-mgt-law-l2', title: 'مصادر القانون الجزائري (التشريع، الشريعة الإسلامية، العرف، مبادئ القانون الطبيعي)', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-law-u2',
      unitNumber: 2,
      title: 'الوحدة 2: التنظيم القضائي الجزائري',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-mgt-law-l3', title: 'مبادئ القضاء، القضاء العادي، والقضاء الإداري', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-law-u3',
      unitNumber: 3,
      title: 'الوحدة 3: أشخاص القانون',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-mgt-law-l4', title: 'الشخص الطبيعي (الاسم، الموطن، الحالة، الذمة المالية، الأهلية) والشخص المعنوي', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-law-u4',
      unitNumber: 4,
      title: 'الوحدة 4: القانون التجاري',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-law-l5', title: 'الأعمال التجارية، التاجر، والتزامات التاجر (القيد في السجل التجاري ومسك الدفاتر)', keyConcepts: [] },
      ],
    },
  ],
};

const MATH_2AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: '2as_mgt_math',
  name: 'الرياضيات',
  coefficient: 3,
  icon: 'Calculator',
  color: 'text-indigo-600 dark:text-indigo-400',
  bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
  units: [
    {
      id: '2as-mgt-m-u1',
      unitNumber: 1,
      title: 'المحور 1: النسب المئوية والمؤشرات',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-mgt-m-l1', title: 'التطور المطلق والنسبي، المعامل الضربي، والمؤشرات', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-m-u2',
      unitNumber: 2,
      title: 'المحور 2: الإحصاء',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-m-l2', title: 'السلاسل الإحصائية، التباين والانحراف المعياري، ومخططات العلبة', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-m-u3',
      unitNumber: 3,
      title: 'المحور 3: الاحتمالات',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-m-l3', title: 'المتغير العشوائي، قانون الاحتمال، الأمل الرياضياتي والتباين', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-m-u4',
      unitNumber: 4,
      title: 'المحور 4: الدوال العددية والاشتقاقية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-m-l4', title: 'عموميات على الدوال، الاشتقاقية، المماس، اتجاه التغير، والنهايات', keyConcepts: [] },
      ],
    },
    {
      id: '2as-mgt-m-u5',
      unitNumber: 5,
      title: 'المحور 5: المتتاليات العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-mgt-m-l5', title: 'المتتاليات الحسابية والهندسية ومجموع حدود متتابعة', keyConcepts: [] },
      ],
    },
  ],
};

export const SECONDARY_2AS_MANAGEMENT_STREAM: StreamCurriculum = {
  stream: 'management',
  streamName: 'السنة الثانية ثانوي (2AS) — تسيير واقتصاد',
  subjects: [
    ACCOUNTING_2AS_MANAGEMENT_SUBJECT,
    ECONOMICS_2AS_MANAGEMENT_SUBJECT,
    LAW_2AS_MANAGEMENT_SUBJECT,
    MATH_2AS_MANAGEMENT_SUBJECT,
    ...SHARED_GENERAL_2AS_SCITECH_SUBJECTS.map((sub) =>
      withSubjectOverrides(sub, { id: sub.id.replace('2as_st_', '2as_mgt_') })
    ),
  ],
};
