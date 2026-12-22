import { CurriculumSubject } from '../../types';

export const SHARED_GENERAL_3AS_SCITECH_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'arabic',
    name: 'اللغة العربية وآدابها',
    coefficient: 3,
    icon: 'BookOpen',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: '3as-st-ar-u1',
        unitNumber: 1,
        title: 'الوحدة 1: الأدب في عصر الضعف والانحطاط',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ar-l1',
            title: 'الشعر التعليمي، المديح النبوي، والنثر العلمي المتأدب',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-ar-u2',
        unitNumber: 2,
        title: 'الوحدة 2: الأدب الحديث (الشعر)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ar-l2',
            title: 'شعر المنفى، شعر المهجر، الالتزام، القضية الفلسطينية، الثورة الجزائرية، والشعر الحر',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-ar-u3',
        unitNumber: 3,
        title: 'الوحدة 3: النثر الحديث',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ar-l3',
            title: 'فن المقال بأنواعه (السياسي، الاجتماعي، النقدي)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-ar-u4',
        unitNumber: 4,
        title: 'الوحدة 4: البلاغة والعروض وقواعد اللغة',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ar-l4',
            title: 'الإعراب اللفظي والتقديري، الجمل التي لها محل والتي لا محل لها من الإعراب، لو ولولا ولوما، إذا وإذ وحينئذ',
            keyConcepts: [],
          },
          {
            id: '3as-st-ar-l5',
            title: 'المجاز العقلي والمرسل، الاستعارة، والكناية',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'history_geo',
    name: 'التاريخ والجغرافيا',
    coefficient: 2,
    icon: 'Globe',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: '3as-st-hg-u1',
        unitNumber: 1,
        title: 'الوحدة 1 (تاريخ): تطور العالم في ظل الثنائية القطبية (1945-1989)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-hg-l1',
            title: 'بروز الصراع وتشكل العالم، الأزمات الدولية، التعايش السلمي، وسقوط الاتحاد السوفيتي',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-hg-u2',
        unitNumber: 2,
        title: 'الوحدة 2 (تاريخ): الجزائر ما بين 1945-1989',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-hg-l2',
            title: 'العمل المسلح ورد فعل الاستعمار، استعادة السيادة الوطنية، وبناء الدولة الجزائرية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-hg-u3',
        unitNumber: 3,
        title: 'الوحدة 3 (تاريخ): تطور العالم الثالث ما بين 1945-1989',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-hg-l3',
            title: 'حركات التحرر في إفريقيا وآسيا والقضية الفلسطينية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-hg-u4',
        unitNumber: 4,
        title: 'الوحدة 4 (جغرافيا): واقع الاقتصاد العالمي',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-hg-l4',
            title: 'إشكالية التقدم والتخلف، والمبادلات والتنقلات في العالم',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-hg-u5',
        unitNumber: 5,
        title: 'الوحدة 5 (جغرافيا): القوى الاقتصادية الكبرى في العالم',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-hg-l5',
            title: 'الولايات المتحدة الأمريكية، الاتحاد الأوروبي، ومنطقة شرق وجنوب شرق آسيا',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-hg-u6',
        unitNumber: 6,
        title: 'الوحدة 6 (جغرافيا): الاقتصاد والتنمية في دول الجنوب',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-hg-l6',
            title: 'الجزائر، الهند، والبرازيل',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'islamic',
    name: 'العلوم الإسلامية',
    coefficient: 2,
    icon: 'Compass',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: '3as-st-is-u1',
        unitNumber: 1,
        title: 'الوحدة 1: العقيدة الإسلامية ومقاصدها',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-is-l1',
            title: 'العقيدة الإسلامية وأثرها على الفرد والمجتمع، وسائل القرآن الكريم في تثبيت العقيدة، والإسلام والرسالات السماوية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-is-u2',
        unitNumber: 2,
        title: 'الوحدة 2: العقل ومقاصد الشريعة',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-is-l2',
            title: 'العقل في القرآن الكريم، ومقاصد الشريعة الإسلامية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-is-u3',
        unitNumber: 3,
        title: 'الوحدة 3: القيم والحقوق في الإسلام',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-is-l3',
            title: 'منهج الإسلام في محاربة الانحراف والجريمة، المساواة أمام أحكام الشريعة، الصحة النفسية والجسمية، والقيم في القرآن الكريم',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-is-u4',
        unitNumber: 4,
        title: 'الوحدة 4: مصادر التشريع والمعاملات المالية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-is-l4',
            title: 'من مصادر التشريع (الإجماع، القياس، المصالح المرسلة)، الوقف في الإسلام، الربا وأحكامه، والمعاملات المالية الجائزة',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-is-u5',
        unitNumber: 5,
        title: 'الوحدة 5: من أحكام الأسرة والحقوق الاجتماعية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-is-l5',
            title: 'من أحكام الأسرة (النسب، التبني، الكفالة)، الحرية الشخصية وعلاقتها بحقوق الآخرين، وتحليل وثيقة خطبة حجة الوداع',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'philosophy',
    name: 'الفلسفة',
    coefficient: 2,
    icon: 'Brain',
    color: 'text-purple-600 dark:text-purple-400',
    bgLight: 'bg-purple-50 dark:bg-purple-950/40',
    units: [
      {
        id: '3as-st-ph-u1',
        unitNumber: 1,
        title: 'الإشكالية 1: السؤال بين المشكلة والإشكالية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ph-l1',
            title: 'المشكلة العلمية والإشكالية الفلسفية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-ph-u2',
        unitNumber: 2,
        title: 'الإشكالية 2: الفلسفة والعلوم',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ph-l2',
            title: 'فلسفة الرياضيات، العلوم التجريبية، العلوم البيولوجية، والعلوم الإنسانية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-ph-u3',
        unitNumber: 3,
        title: 'الإشكالية 3: الحياة بين التنافر والتجاذب',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-ph-l3',
            title: 'الشعور بالأنا والشعور بالغير، الحرية والمسؤولية، العنف والتسامح',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'french',
    name: 'اللغة الفرنسية',
    coefficient: 2,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: '3as-st-fr-u1',
        unitNumber: 1,
        title: 'Projet 1: Le texte historique (النص التاريخي)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-fr-l1',
            title: "Réaliser une recherche documentaire et faire une synthèse de l'information",
            keyConcepts: [],
          },
          {
            id: '3as-st-fr-l2',
            title: "Les indices de l'objectivité et les temps du récit historique",
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-fr-u2',
        unitNumber: 2,
        title: 'Projet 2: Le texte argumentatif (النص الحجاجي)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-fr-l3',
            title: "Organiser un débat d'idées et rédiger un compte rendu critique",
            keyConcepts: [],
          },
          {
            id: '3as-st-fr-l4',
            title: 'La concession, la réfutation et les modalisateurs',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-fr-u3',
        unitNumber: 3,
        title: "Projet 3: L'appel (النداء)",
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-fr-l5',
            title: "Lancer un appel pour mobiliser autour d'une cause humanitaire",
            keyConcepts: [],
          },
          {
            id: '3as-st-fr-l6',
            title: "Les verbes performatifs, de modalité et l'impératif",
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'english',
    name: 'اللغة الإنجليزية',
    coefficient: 2,
    icon: 'Globe2',
    color: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/40',
    units: [
      {
        id: '3as-st-en-u1',
        unitNumber: 1,
        title: 'Unit 1: Exploring the Past (Ancient Civilizations)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-en-l1',
            title: 'Rise and fall of ancient civilizations (Past Simple, Past Perfect, used to, quantifiers)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-en-u2',
        unitNumber: 2,
        title: 'Unit 2: Ill-Gotten Gains Never Prosper (Ethics in Business)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-en-l2',
            title: 'Fighting fraud, corruption, and counterfeiting (providing that, wish, passive voice)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-en-u3',
        unitNumber: 3,
        title: 'Unit 3: Safety First (Advertising, Consumers and Safety)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: '3as-st-en-l3',
            title: 'Food safety, advertising impact, and consumer rights (modals, cause and effect)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: '3as-st-en-u4',
        unitNumber: 4,
        title: 'Unit 4: Are We Alone? (Astronomy and the Solar System)',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: '3as-st-en-l4',
            title: 'Space exploration, satellites, and the solar system (comparatives, conditional types)',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
];

export const PHYSICS_3AS_COMMON_SUBJECT: CurriculumSubject = {
  id: 'physics',
  name: 'العلوم الفيزيائية',
  coefficient: 6,
  icon: 'Atom',
  color: 'text-purple-600 dark:text-purple-400',
  bgLight: 'bg-purple-50 dark:bg-purple-950/40',
  units: [
    {
      id: '3as-tm-p-u1',
      unitNumber: 1,
      title: 'الوحدة 1: المتابعة الزمنية لتحول كيميائي في وسط مائي',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-p-l1',
          title: 'المدة الزمنية للتحول، طرق المتابعة (المعايرة، قياس الناقلية، قياس الضغط والحجم)',
          keyConcepts: [],
        },
        {
          id: '3as-tm-p-l2',
          title: 'السرعة الحجمية للتفاعل، زمن نصف التفاعل t1/2، والعوامل الحركية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-p-u2',
      unitNumber: 2,
      title: 'الوحدة 2: تطور جملة ميكانيكية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-p-l3',
          title: 'حركة الكواكب والأقمار الاصطناعية (قوانين كيبلر، قانون الجذب العام)',
          keyConcepts: [],
        },
        {
          id: '3as-tm-p-l4',
          title: 'السقوط الشاقولي الحقيقي والحر في الهواء، وحركة القذيفة والمستوي المائل والأفقي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-p-u3',
      unitNumber: 3,
      title: 'الوحدة 3: دراسة ظواهر كهربائية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-p-l5',
          title: 'ثنائي القطب RC (الشحن والتفريغ، ثابت الزمن τ، الطاقة المخزنة)',
          keyConcepts: [],
        },
        {
          id: '3as-tm-p-l6',
          title: 'ثنائي القطب RL (تطور التيار، ثابت الزمن τ، الطاقة المخزنة)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-p-u4',
      unitNumber: 4,
      title: 'الوحدة 4: تطور جملة كيميائية نحو حالة التوازن',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-p-l7',
          title: 'الأحماض والأسس، الـ pH، ثابت الحموضة Ka و pKa، والمعايرة الـ pH-مترية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-p-u5',
      unitNumber: 5,
      title: 'الوحدة 5: التحولات النووية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-p-l8',
          title: 'النشاط الإشعاعي (α, β-, β+, γ)، قانون التناقص الإشعاعي، والانشطار والاندماج النووي وطاقة الربط',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-tm-p-u6',
      unitNumber: 6,
      title: 'الوحدة 6: مراقبة تطور جملة كيميائية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-tm-p-l9',
          title: 'تطور جملة كيميائية نحو التوازن، الأسترة وإماهة الإستر، ومردود التفاعل والتحكم فيه',
          keyConcepts: [],
        },
      ],
    },
  ],
};
