import { CurriculumSubject, StreamCurriculum } from '../../types';
import { SHARED_GENERAL_3AS_SCITECH_SUBJECTS } from './sharedSciTech';

const SCIENCE_3AS_SCIENTIFIC_SUBJECT: CurriculumSubject = {
  id: 'science',
  name: 'علوم الطبيعة والحياة',
  coefficient: 6,
  icon: 'Dna',
  color: 'text-teal-600 dark:text-teal-400',
  bgLight: 'bg-teal-50 dark:bg-teal-950/40',
  units: [
    {
      id: '3as-sc-s-u1',
      unitNumber: 1,
      title: 'الوحدة 1: تركيب البروتين',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l1',
          title: 'مقر تركيب البروتين (النسخ في النواة والترجمة في الهيولى)',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l2',
          title: 'الشفرة الوراثية ومراحل الترجمة (الانطلاق، الاستطالة، النهاية)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u2',
      unitNumber: 2,
      title: 'الوحدة 2: العلاقة بين بنية ووظيفة البروتين',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l3',
          title: 'الأحماض الأمينية، سلوكها الأمفوتيري، وتشكيل الرابطة الببتيدية',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l4',
          title: 'مستويات البنية الفراغية للبروتين (الأولية، الثانوية، الثالثية، الرابعية) وعلاقتها بالتخصص الوظيفي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u3',
      unitNumber: 3,
      title: 'الوحدة 3: النشاط الإنزيمي للبروتينات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l5',
          title: 'مفهوم الإنزيم، التخصص المزدوج، وآلية عمله (الموقع الفعال والتكامل المحفز)',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l6',
          title: 'تأثير درجة الحرارة ودرجة الحموضة (pH) على النشاط الإنزيمي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u4',
      unitNumber: 4,
      title: 'الوحدة 4: دور البروتينات في الدفاع عن الذات (المناعة)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l7',
          title: 'الذات واللاذات (مؤشرات الزمر الدموية ABO و Rh، ونظام CMH)',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l8',
          title: 'الاستجابة المناعية ذات الوساطة الخلطية (الأجسام المضادة، اللمفاويات LB، التضخيم)',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l9',
          title: 'الاستجابة المناعية ذات الوساطة الخلوية (اللمفاويات LTc، التدمير الخلوي)',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l10',
          title: 'التعاون المناعي وفيروس فقدان المناعة المكتسبة (VIH)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u5',
      unitNumber: 5,
      title: 'الوحدة 5: دور البروتينات في الاتصال العصبي',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l11',
          title: 'كمون الراحة وكمون العمل ودور القنوات الفولطية ومضخة Na+/K+',
          keyConcepts: [],
        },
        {
          id: '3as-sc-s-l12',
          title: 'النقل المشبكي، المبلغات العصبية، والإدماج العصبي وتأثير المخدرات',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u6',
      unitNumber: 6,
      title: 'الوحدة 6: آليات تحويل الطاقة الضوئية إلى طاقة كيميائية كامنة (التركيب الضوئي)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l13',
          title: 'البنية فوق الخلوية للصانعة الخضراء، المرحلة الكيموضوئية، والمرحلة الكيموحيوية (حلقة كالفن)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u7',
      unitNumber: 7,
      title: 'الوحدة 7: آليات تحويل الطاقة الكيميائية الكامنة في الجزيئات العضوية إلى ATP (التنفس والتخمر)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-s-l14',
          title: 'التحلل السكري، حلقة كريبس، الفسفرة التأكسدية في الميتوكوندري، والتخمر الكحولي واللبني',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-s-u8',
      unitNumber: 8,
      title: 'الوحدة 8: التكتونية العامة (الجيولوجيا)',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: '3as-sc-s-l15',
          title: 'البنية الداخلية للكرة الأرضية، حركة الصفائح التكتونية، الظواهر المرتبطة بالبناء والغوص، والتشوهات الجيولوجية',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const PHYSICS_3AS_SCIENTIFIC_SUBJECT: CurriculumSubject = {
  id: 'physics',
  name: 'العلوم الفيزيائية',
  coefficient: 5,
  icon: 'Atom',
  color: 'text-purple-600 dark:text-purple-400',
  bgLight: 'bg-purple-50 dark:bg-purple-950/40',
  units: [
    {
      id: '3as-sc-p-u1',
      unitNumber: 1,
      title: 'الوحدة 1: المتابعة الزمنية لتحول كيميائي في وسط مائي',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-p-l1',
          title: 'طرق المتابعة (المعايرة، قياس الناقلية، قياس الضغط والحجم)، السرعة الحجمية، زمن نصف التفاعل t1/2، والعوامل الحركية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-p-u2',
      unitNumber: 2,
      title: 'الوحدة 2: تطور جملة ميكانيكية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-p-l2',
          title: 'حركة الكواكب والأقمار الاصطناعية (قوانين كيبلر)، السقوط الشاقولي الحقيقي والحر، وحركة القذيفة والمستوي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-p-u3',
      unitNumber: 3,
      title: 'الوحدة 3: دراسة ظواهر كهربائية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-p-l3',
          title: 'ثنائي القطب RC (الشحن والتفريغ وثابت الزمن τ) وثنائي القطب RL (تطور التيار وثابت الزمن τ)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-p-u4',
      unitNumber: 4,
      title: 'الوحدة 4: تطور جملة كيميائية نحو حالة التوازن',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-p-l4',
          title: 'الأحماض والأسس، الـ pH، ثابت الحموضة Ka و pKa، والمعايرة الـ pH-مترية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-p-u5',
      unitNumber: 5,
      title: 'الوحدة 5: التحولات النووية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-p-l5',
          title: 'النشاط الإشعاعي (α, β-, β+, γ)، قانون التناقص الإشعاعي، والانشطار والاندماج النووي وطاقة الربط',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-p-u6',
      unitNumber: 6,
      title: 'الوحدة 6: مراقبة تطور جملة كيميائية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-p-l6',
          title: 'تطور جملة كيميائية نحو التوازن وتفاعل الأسترة وإماهة الإستر',
          keyConcepts: [],
        },
      ],
    },
  ],
};

const MATH_3AS_SCIENTIFIC_SUBJECT: CurriculumSubject = {
  id: 'math',
  name: 'الرياضيات',
  coefficient: 5,
  icon: 'Calculator',
  color: 'text-indigo-600 dark:text-indigo-400',
  bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
  units: [
    {
      id: '3as-sc-m-u1',
      unitNumber: 1,
      title: 'المحور 1: الدوال العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l1',
          title: 'النهايات، الاستمرارية، مبرهنة القيم المتوسطة، والاشتقاقية ودراسة الدوال',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-m-u2',
      unitNumber: 2,
      title: 'المحور 2: الدوال الأسية واللوغاريتمية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l2',
          title: 'الدالة الأسية، الدالة اللوغاريتمية النيبرية، التزايد المقارن، والمعادلات التفاضلية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-m-u3',
      unitNumber: 3,
      title: 'المحور 3: المتتاليات العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l3',
          title: 'الاستدلال بالتراجع، المتتاليات الرتيبة والمحدودة، المتقاربة، الحسابية والهندسية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-m-u4',
      unitNumber: 4,
      title: 'المحور 4: الحساب التكاملي والدوال الأصلية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l4',
          title: 'الدوال الأصلية، التكامل، حساب المساحات والحجوم، والمكاملة بالتجزئة',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-m-u5',
      unitNumber: 5,
      title: 'المحور 5: الاحتمالات',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l5',
          title: 'الاحتمالات الشرطية، شجرة الاحتمالات، المتغير العشوائي، قانون برنولي وثنائي الحد، والتحليل التوفيقي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-m-u6',
      unitNumber: 6,
      title: 'المحور 6: الأعداد المركبة والتحويلات النقطية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l6',
          title: 'الشكل الجبري والمثلثي والأسي، دستور موافر، حل المعادلات في C، الانسحاب، التحاكي، الدوران، والتشابه المباشر',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-sc-m-u7',
      unitNumber: 7,
      title: 'المحور 7: الهندسة في الفضاء',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-sc-m-l7',
          title: 'الجداء السلمي في الفضاء، المستقيمات والمستويات في الفضاء، المسافات، والتقاطعات',
          keyConcepts: [],
        },
      ],
    },
  ],
};

export const SECONDARY_3AS_SCIENTIFIC_STREAM: StreamCurriculum = {
  stream: 'scientific',
  streamName: 'بكالوريا — علوم تجريبية',
  subjects: [
    SCIENCE_3AS_SCIENTIFIC_SUBJECT,
    PHYSICS_3AS_SCIENTIFIC_SUBJECT,
    MATH_3AS_SCIENTIFIC_SUBJECT,
    ...SHARED_GENERAL_3AS_SCITECH_SUBJECTS,
  ],
};
