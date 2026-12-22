import { CurriculumSubject, StreamCurriculum } from '../../types';
import { SHARED_GENERAL_3AS_SCITECH_SUBJECTS } from './sharedSciTech';

const ACCOUNTING_3AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: 'management_acc',
  name: 'التسيير المحاسبي والمالي',
  coefficient: 6,
  icon: 'Calculator',
  color: 'text-emerald-600 dark:text-emerald-400',
  bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
  units: [
    {
      id: '3as-mgt-acc-u1',
      unitNumber: 1,
      title: 'الوحدة 1: أعمال نهاية السنة (التسويات)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-acc-l1',
          title: 'الاهتلاكات ونقص قيمة التثبيتات، التنازل عن التثبيتات، وتدهور قيم المخزونات',
          keyConcepts: [],
        },
        {
          id: '3as-mgt-acc-l2',
          title: 'تسوية الزبائن المشكوك فيهم، المؤونات للأخطار والأعباء، وتسوية الأعباء والمنتوجات',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-acc-u2',
      unitNumber: 2,
      title: 'الوحدة 2: إعداد الكشوف المالية وتحليلها',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-acc-l3',
          title: 'إعداد حساب النتائج والميزانية الختامية',
          keyConcepts: [],
        },
        {
          id: '3as-mgt-acc-l4',
          title: 'تحليل الميزانية الوظيفية (رأس المال العامل FRNG، احتياجات رأس المال العامل BFR، الخزينة الصافية TN)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-acc-u3',
      unitNumber: 3,
      title: 'الوحدة 3: التمويل والاختيار بين المشاريع الاستثمارية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-acc-l5',
          title: 'القروض العادية المسددة على دفعات ثابتة، واختيار المشاريع الاستثمارية (القيمة الحالية الصافية VAN)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-acc-u4',
      unitNumber: 4,
      title: 'الوحدة 4: حساب وتحليل التكاليف الكلية (المحاسبة التحليلية)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-acc-l6',
          title: 'تكلفة الشراء، تكلفة الإنتاج، سعر التكلفة، والنتيجة التحليلية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-acc-u5',
      unitNumber: 5,
      title: 'الوحدة 5: التكاليف الجزئية (التكاليف المتغيرة والهامش على التكلفة المتغيرة)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-acc-l7',
          title: 'عتبة المردودية (نقطة التعادل) وتاريخ تحقيقها',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const ECONOMICS_3AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: 'economics',
  name: 'الاقتصاد والمناجمنت',
  coefficient: 5,
  icon: 'TrendingUp',
  color: 'text-teal-600 dark:text-teal-400',
  bgLight: 'bg-teal-50 dark:bg-teal-950/40',
  units: [
    {
      id: '3as-mgt-eco-u1',
      unitNumber: 1,
      title: 'الوحدة 1: المبادلات والتنقلات في العالم',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-eco-l1',
          title: 'التجارة الخارجية، ميزان المدفوعات، وسعر الصرف',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-eco-u2',
      unitNumber: 2,
      title: 'الوحدة 2: النقود والقروض والتضخم',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-eco-l2',
          title: 'الكتلة النقدية، السياسة النقدية، التضخم (أسبابه، آثاره، وسائل معالجته)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-eco-u3',
      unitNumber: 3,
      title: 'الوحدة 3: البطالة',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-eco-l3',
          title: 'مفهوم البطالة، أنواعها، أسبابها، آثارها، وإجراءات التخفيف منها',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-eco-u4',
      unitNumber: 4,
      title: 'الوحدة 4: المناجمنت (القيادة، الاتصال، الرقابة)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-eco-l4',
          title: 'أساليب القيادة، عملية الاتصال، ووظيفة الرقابة في المؤسسة',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const LAW_3AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: 'law',
  name: 'القانون',
  coefficient: 2,
  icon: 'Scale',
  color: 'text-amber-600 dark:text-amber-400',
  bgLight: 'bg-amber-50 dark:bg-amber-950/40',
  units: [
    {
      id: '3as-mgt-law-u1',
      unitNumber: 1,
      title: 'الوحدة 1: العقود والشركات التجارية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-law-l1',
          title: 'عقد البيع، عقد الشركة (شركة التضامن، شركة ذات المسؤولية المحدودة SARL، شركة المساهمة SPA)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-law-u2',
      unitNumber: 2,
      title: 'الوحدة 2: علاقات العمل الفردية والجماعية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-law-l2',
          title: 'عقد العمل، تنظيم العمل، المنازعات الفردية والجماعية للعمل (الإضراب)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-law-u3',
      unitNumber: 3,
      title: 'الوحدة 3: المالية العامة والميزانية والضرائب',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-law-l3',
          title: 'النفقات العامة، الإيرادات العامة، الميزانية العامة للدولة، والضرائب والرسوم',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const MATH_3AS_MANAGEMENT_SUBJECT: CurriculumSubject = {
  id: 'math',
  name: 'الرياضيات',
  coefficient: 5,
  icon: 'Calculator',
  color: 'text-indigo-600 dark:text-indigo-400',
  bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
  units: [
    {
      id: '3as-mgt-m-u1',
      unitNumber: 1,
      title: 'المحور 1: المتتاليات العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-m-l1',
          title: 'الاستدلال بالتراجع، المتتاليات الحسابية والهندسية، والتقارب',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-m-u2',
      unitNumber: 2,
      title: 'المحور 2: الدوال العددية والأسية واللوغاريتمية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-m-l2',
          title: 'النهايات، الاشتقاقية، دراسة الدوال، والدوال الأصلية والتكامل',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-mgt-m-u3',
      unitNumber: 3,
      title: 'المحور 3: الإحصاء والاحتمالات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-mgt-m-l3',
          title: 'السلاسل الإحصائية ذات متغيرين والتعديل الخطي، والاحتمالات الشرطية والمتغير العشوائي',
          keyConcepts: [],
        },
      ],
    },
  ],
};

// Reuse shared Bac general subjects with History & Geography set to coefficient 4
const SHARED_FOR_MANAGEMENT: CurriculumSubject[] = SHARED_GENERAL_3AS_SCITECH_SUBJECTS.map((sub) =>
  sub.id === 'history_geo' ? { ...sub, coefficient: 4 } : sub
);

const ORDERED_SHARED_FOR_MANAGEMENT: CurriculumSubject[] = [
  ...SHARED_FOR_MANAGEMENT.filter((s) => s.id === 'history_geo'),
  ...SHARED_FOR_MANAGEMENT.filter((s) => s.id !== 'history_geo'),
];

export const SECONDARY_3AS_MANAGEMENT_STREAM: StreamCurriculum = {
  stream: 'management',
  streamName: 'بكالوريا — تسيير واقتصاد',
  subjects: [
    ACCOUNTING_3AS_MANAGEMENT_SUBJECT,
    ECONOMICS_3AS_MANAGEMENT_SUBJECT,
    MATH_3AS_MANAGEMENT_SUBJECT,
    LAW_3AS_MANAGEMENT_SUBJECT,
    ...ORDERED_SHARED_FOR_MANAGEMENT,
  ],
};
