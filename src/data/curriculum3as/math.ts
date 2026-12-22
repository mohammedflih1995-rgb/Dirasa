import { CurriculumSubject, StreamCurriculum } from '../../types';
import { PHYSICS_3AS_COMMON_SUBJECT, SHARED_GENERAL_3AS_SCITECH_SUBJECTS } from './sharedSciTech';

const MATH_3AS_MATH_SUBJECT: CurriculumSubject = {
  id: 'math',
  name: 'الرياضيات',
  coefficient: 7,
  icon: 'Calculator',
  color: 'text-indigo-600 dark:text-indigo-400',
  bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
  units: [
    {
      id: '3as-ma-m-u1',
      unitNumber: 1,
      title: 'المحور 1: الدوال العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l1',
          title: 'النهايات، الاستمرارية، مبرهنة القيم المتوسطة، والاشتقاقية ودراسة الدوال المعمقة',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u2',
      unitNumber: 2,
      title: 'المحور 2: الدوال الأسية واللوغاريتمية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l2',
          title: 'الدالة الأسية، الدالة اللوغاريتمية النيبرية، التزايد المقارن، والمعادلات التفاضلية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u3',
      unitNumber: 3,
      title: 'المحور 3: المتتاليات العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l3',
          title: 'الاستدلال بالتراجع، المتتاليات الرتيبة والمحدودة، المتجاورة، الحسابية والهندسية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u4',
      unitNumber: 4,
      title: 'المحور 4: الحساب التكاملي والدوال الأصلية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l4',
          title: 'الدوال الأصلية، التكامل، حساب المساحات والحجوم، والمكاملة بالتجزئة',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u5',
      unitNumber: 5,
      title: 'المحور 5: الأعداد والحساب (محور أساسي موسّع لشعبة الرياضيات)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l5',
          title: 'القسمة الإقليدية في Z، الموافقات في Z، التعداد، القاسم المشترك الأكبر PGCD والمضاعف المشترك الأصغر PPCM، مبرهنتا بيزو وغوص، والأعداد الأولية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u6',
      unitNumber: 6,
      title: 'المحور 6: الاحتمالات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l6',
          title: 'الاحتمالات الشرطية، شجرة الاحتمالات، المتغير العشوائي، قانون برنولي وثنائي الحد، والتحليل التوفيقي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u7',
      unitNumber: 7,
      title: 'المحور 7: الأعداد المركبة والتحويلات النقطية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l7',
          title: 'الشكل الجبري والمثلثي والأسي، دستور موافر، حل المعادلات في C، الانسحاب، التحاكي، الدوران، والتشابه المباشر',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-ma-m-u8',
      unitNumber: 8,
      title: 'المحور 8: الهندسة في الفضاء',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-ma-m-l8',
          title: 'الجداء السلمي في الفضاء، المستقيمات والمستويات في الفضاء، المسافات، والتقاطعات',
          keyConcepts: [],
        },
      ],
    },
  ],
};

// Reuse shared 6 detailed Physics units with Math-stream deepening notes (vibrations & nuclear/esterification apps)
const PHYSICS_3AS_MATH_SUBJECT: CurriculumSubject = {
  ...PHYSICS_3AS_COMMON_SUBJECT,
  units: PHYSICS_3AS_COMMON_SUBJECT.units.map((u) => {
    if (u.unitNumber === 2) {
      return {
        ...u,
        id: '3as-ma-p-u2',
        lessons: [
          ...u.lessons,
          { id: '3as-ma-p-l-vib-m', title: 'الاهتزازات الميكانيكية', keyConcepts: [] },
        ],
      };
    }
    if (u.unitNumber === 3) {
      return {
        ...u,
        id: '3as-ma-p-u3',
        lessons: [
          ...u.lessons,
          { id: '3as-ma-p-l-vib-e', title: 'الاهتزازات الكهربائية', keyConcepts: [] },
        ],
      };
    }
    if (u.unitNumber === 5) {
      return {
        ...u,
        id: '3as-ma-p-u5',
        lessons: [
          ...u.lessons,
          { id: '3as-ma-p-l-nuc-app', title: 'تطبيقات التحولات النووية', keyConcepts: [] },
        ],
      };
    }
    if (u.unitNumber === 6) {
      return {
        ...u,
        id: '3as-ma-p-u6',
        lessons: [
          ...u.lessons,
          { id: '3as-ma-p-l-est-app', title: 'تطبيقات الأسترة وإماهة الإستر', keyConcepts: [] },
        ],
      };
    }
    return u;
  }),
};

const SCIENCE_3AS_MATH_SUBJECT: CurriculumSubject = {
  id: 'science',
  name: 'علوم الطبيعة والحياة',
  coefficient: 2,
  icon: 'Dna',
  color: 'text-teal-600 dark:text-teal-400',
  bgLight: 'bg-teal-50 dark:bg-teal-950/40',
  units: [
    {
      id: '3as-ma-s-u1',
      unitNumber: 1,
      title: 'الوحدة 1: تركيب البروتين',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '3as-ma-s-l1', title: 'النسخ، الترجمة، الشفرة الوراثية', keyConcepts: [] },
      ],
    },
    {
      id: '3as-ma-s-u2',
      unitNumber: 2,
      title: 'الوحدة 2: العلاقة بين بنية ووظيفة البروتين',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '3as-ma-s-l2', title: 'الأحماض الأمينية ومستويات البنية الفراغية', keyConcepts: [] },
      ],
    },
    {
      id: '3as-ma-s-u3',
      unitNumber: 3,
      title: 'الوحدة 3: النشاط الإنزيمي للبروتينات',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '3as-ma-s-l3', title: 'الموقع الفعال، التخصص المزدوج، تأثير الحرارة وpH', keyConcepts: [] },
      ],
    },
    {
      id: '3as-ma-s-u4',
      unitNumber: 4,
      title: 'الوحدة 4: دور البروتينات في الدفاع عن الذات',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '3as-ma-s-l4', title: 'الذات واللاذات، الاستجابة الخلطية والخلوية', keyConcepts: [] },
      ],
    },
    {
      id: '3as-ma-s-u5',
      unitNumber: 5,
      title: 'الوحدة 5: دور البروتينات في الاتصال العصبي',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '3as-ma-s-l5', title: 'كمون الراحة والعمل والنقل المشبكي', keyConcepts: [] },
      ],
    },
  ],
};

export const SECONDARY_3AS_MATH_STREAM: StreamCurriculum = {
  stream: 'math',
  streamName: 'بكالوريا — رياضيات',
  subjects: [
    MATH_3AS_MATH_SUBJECT,
    PHYSICS_3AS_MATH_SUBJECT,
    SCIENCE_3AS_MATH_SUBJECT,
    ...SHARED_GENERAL_3AS_SCITECH_SUBJECTS,
  ],
};
