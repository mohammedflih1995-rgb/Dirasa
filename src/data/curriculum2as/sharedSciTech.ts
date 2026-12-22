import { CurriculumSubject } from '../../types';

export function withSubjectOverrides(
  subject: CurriculumSubject,
  overrides: Partial<Pick<CurriculumSubject, 'id' | 'name' | 'coefficient'>>
): CurriculumSubject {
  return {
    ...subject,
    ...overrides,
  };
}

export const MATH_2AS_COMMON_SUBJECT: CurriculumSubject = {
  id: '2as_scitech_math',
  name: 'الرياضيات',
  coefficient: 5,
  icon: 'Calculator',
  color: 'text-indigo-600 dark:text-indigo-400',
  bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
  units: [
    {
      id: '2as-st-m-u1',
      unitNumber: 1,
      title: 'المحور 1: الدوال العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-st-m-l1',
          title: 'عموميات على الدوال: العمليات على الدوال (مجموع، جداء، مقلوب، مركب دالتين)، اتجاه التغير، والتمثيل البياني انطلاقاً من دوال مرجعية',
          keyConcepts: [],
        },
        {
          id: '2as-st-m-l2',
          title: 'الدوال كثيرات الحدود: الدرجة الثانية والثالثة، الجذور، التحليل، وحل معادلات ومتراجحات من الدرجة الثانية (المميز Δ)',
          keyConcepts: [],
        },
        {
          id: '2as-st-m-l3',
          title: 'الاشتقاقية: العدد المشتق، التفسير الهندسي (معادلة المماس)، الدالة المشتقة، مشتقات الدوال المألوفة، تطبيقات الاشتقاقية في اتجاه التغير والقيم الحدية المحلية',
          keyConcepts: [],
        },
        {
          id: '2as-st-m-l4',
          title: 'النهايات: نهاية منتهية أو غير منتهية عند ما لا نهاية وعند عدد حقيقي، المستقيمات المقاربة (الأفقي، العمودي، المائل)، ودراسة شاملة لدوال كثيرة حدود وناطقة',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-st-m-u2',
      unitNumber: 2,
      title: 'المحور 2: المتتاليات العددية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-st-m-l5',
          title: 'مفهوم المتتالية، طرق التوليد (الحد العام، العلاقة التراجعية)، اتجاه التغير، التقارب',
          keyConcepts: [],
        },
        {
          id: '2as-st-m-l6',
          title: 'المتتاليات الحسابية والمتتاليات الهندسية (الحد العام، الوسط، مجموع حدود متتابعة)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-st-m-u3',
      unitNumber: 3,
      title: 'المحور 3: الزوايا الموجهة وحساب المثلثات',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: '2as-st-m-l7',
          title: 'الزوايا الموجهة لشعاعين، قيس زاوية موجهة، الدائرة المثلثية، دساتير الجمع والتحويل، وحل معادلات ومتراجحات مثلثية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-st-m-u4',
      unitNumber: 4,
      title: 'المحور 4: المرجح في المستوي والتحويلات النقطية',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: '2as-st-m-l8',
          title: 'مرجح نقطتين وثلاث نقط وأربع نقط (التجميعية، الإحداثيات، مجموعات النقط)',
          keyConcepts: [],
        },
        {
          id: '2as-st-m-l9',
          title: 'التحاكي (التعريف، الخواص، العبارة التحليلية)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-st-m-u5',
      unitNumber: 5,
      title: 'المحور 5: الجداء السلمي في المستوي وتطبيقاته',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-st-m-l10',
          title: 'التعريف والعبارة التحليلية، التعامد، معادلة مستقيم (شعاع ناظمي)، معادلة دائرة، وحساب الأطوال والزوايا (مبرهنة الكاشي ومبرهنة المتوسط)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-st-m-u6',
      unitNumber: 6,
      title: 'المحور 6: الاحتمالات والهندسة في الفضاء',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-st-m-l11',
          title: 'الاحتمالات: المتغير العشوائي، قانون الاحتمال، الأمل الرياضياتي، التباين والانحراف المعياري',
          keyConcepts: [],
        },
        {
          id: '2as-st-m-l12',
          title: 'الهندسة في الفضاء (مقررة لشعبتي الرياضيات والتقني الرياضي وتوسع في العلوم التجريبية): الأشعة في الفضاء، المستقيمات والمستويات، المقاطع المستوية للمجسمات',
          keyConcepts: [],
        },
      ],
    },
  ],
};

export const PHYSICS_2AS_COMMON_SUBJECT: CurriculumSubject = {
  id: '2as_scitech_phys',
  name: 'العلوم الفيزيائية',
  coefficient: 5,
  icon: 'Atom',
  color: 'text-purple-600 dark:text-purple-400',
  bgLight: 'bg-purple-50 dark:bg-purple-950/40',
  units: [
    {
      id: '2as-st-p-u1',
      unitNumber: 1,
      title: 'الوحدة 1: مقاربة كيفية لطاقة جملة وانحفاظها',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-st-p-l1', title: 'أشكال الطاقة وأنماط التحويل', keyConcepts: [] },
        { id: '2as-st-p-l2', title: 'السلسلة الوظيفية والسلسلة الطاقوية ومبدأ انحفاظ الطاقة', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u2',
      unitNumber: 2,
      title: 'الوحدة 2: العمل والطاقة الحركية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-st-p-l3', title: 'عمل قوة ثابتة في حركة انسحابية', keyConcepts: [] },
        { id: '2as-st-p-l4', title: 'الطاقة الحركية في الحركة الانسحابية والحركة الدورانية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u3',
      unitNumber: 3,
      title: 'الوحدة 3: الطاقة الكامنة',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-st-p-l5', title: 'الطاقة الكامنة الثقالية، المرونية، والفتلية', keyConcepts: [] },
        { id: '2as-st-p-l6', title: 'تطبيق مبدأ انحفاظ الطاقة في جمل ميكانيكية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u4',
      unitNumber: 4,
      title: 'الوحدة 4: تعيين كمية المادة عن طريق قياس الناقلية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-st-p-l7', title: 'الناقلية الكهربائية G والناقلية النوعية σ', keyConcepts: [] },
        { id: '2as-st-p-l8', title: 'الناقلية النوعية المولية الشاردية λ وتطبيقاتها', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u5',
      unitNumber: 5,
      title: 'الوحدة 5: تعيين كمية المادة عن طريق المعايرة',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-st-p-l9', title: 'المعايرة الحمضية-الأساسية ونقطة التكافؤ والكواشف الملونة', keyConcepts: [] },
        { id: '2as-st-p-l10', title: 'تفاعلات الأكسدة والإرجاع والمعايرة بالأكسدة-إرجاع', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u6',
      unitNumber: 6,
      title: 'الوحدة 6: مدخل إلى الكيمياء العضوية',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-st-p-l11', title: 'الفحوم الهيدروجينية (الألكانات، الألكينات، الألسينات، الفحوم العطرية)', keyConcepts: [] },
        { id: '2as-st-p-l12', title: 'الوظائف الأكسجينية (الكحولات، الألدهيدات، الكيتونات، الأحماض الكربوكسيلية)', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u7',
      unitNumber: 7,
      title: 'الوحدة 7: الطاقة الداخلية',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-st-p-l13', title: 'المركبة الحرارية للطاقة الداخلية والتحويل الحراري', keyConcepts: [] },
        { id: '2as-st-p-l14', title: 'فعل جول والتوازن الحراري', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u8',
      unitNumber: 8,
      title: 'الوحدة 8: الظواهر المغناطيسية والتيار الكهربائي',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-st-p-l15', title: 'الحقل المغناطيسي المتولد عن تيار كهربائي مستمر', keyConcepts: [] },
        { id: '2as-st-p-l16', title: 'فعل الحقل المغناطيسي على تيار كهربائي وقانون لابلاص', keyConcepts: [] },
      ],
    },
    {
      id: '2as-st-p-u9',
      unitNumber: 9,
      title: 'الوحدة 9: الظواهر الضوئية',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-st-p-l17', title: 'العدسات الرقيقة وأنواعها وخصائصها', keyConcepts: [] },
        { id: '2as-st-p-l18', title: 'تكوّن الصور الهندسية، العين، والأجهزة البصرية', keyConcepts: [] },
      ],
    },
  ],
};

export const SHARED_GENERAL_2AS_SCITECH_SUBJECTS: CurriculumSubject[] = [
  {
    id: '2as_st_arab',
    name: 'اللغة العربية وآدابها',
    coefficient: 2,
    icon: 'BookOpen',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: '2as-st-ar-u1',
        unitNumber: 1,
        title: 'الأدب في العصر العباسي (الشعر)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-ar-l1', title: 'التجديد في القصيدة العباسية، شعر الزهد والحكمة، ووصف الطبيعة', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-ar-u2',
        unitNumber: 2,
        title: 'الأدب في العصر العباسي (النثر)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-ar-l2', title: 'النثر العلمي والمتأدب، أدب الجاحظ، وفن المقامات', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-ar-u3',
        unitNumber: 3,
        title: 'الأدب في المغرب العربي والأندلس',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-ar-l3', title: 'وصف الطبيعة الأندلسية، فن الموشحات، ورثاء المدن والممالك', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-ar-u4',
        unitNumber: 4,
        title: 'البلاغة والعروض وقواعد اللغة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-ar-l4', title: 'علوم البلاغة (البيان، البديع، المعاني)، العروض والبحور الشعرية، وقواعد النحو والصرف', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_st_hg',
    name: 'التاريخ والجغرافيا',
    coefficient: 2,
    icon: 'Globe',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: '2as-st-hg-u1',
        unitNumber: 1,
        title: 'الحركة الاستعمارية الأوروبية في إفريقيا وآسيا',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-hg-l1', title: 'أسباب ودوافع الحركة الاستعمارية الأوروبية في القرن 19', keyConcepts: [] },
          { id: '2as-st-hg-l2', title: 'طرق وأساليب التغلغل الاستعماري والسياسة الاستعمارية', keyConcepts: [] },
          { id: '2as-st-hg-l3', title: 'الكفاح التحرري في إفريقيا وآسيا (نماذج مختارة)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-hg-u2',
        unitNumber: 2,
        title: 'الاستعمار الفرنسي في الجزائر والمقاومة الوطنية (1830-1954)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-hg-l4', title: 'أسباب ومراحل الاحتلال الفرنسي والسياسة الاستعمارية', keyConcepts: [] },
          { id: '2as-st-hg-l5', title: 'المقاومة الوطنية المسلحة (الأمير عبد القادر، أحمد باي، المقاومات الشعبية)', keyConcepts: [] },
          { id: '2as-st-hg-l6', title: 'المقاومة السياسية والحركة الوطنية (1919-1954)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-hg-u3',
        unitNumber: 3,
        title: 'المجال الجغرافي للجزائر',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-hg-l7', title: 'الموقع الجغرافي وأهميته الاستراتيجية', keyConcepts: [] },
          { id: '2as-st-hg-l8', title: 'التضاريس والمناخ والمجاري المائية والغطاء النباتي', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-hg-u4',
        unitNumber: 4,
        title: 'السكان والتنمية في الجزائر',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-hg-l9', title: 'النمو الديموغرافي وتوزيع السكان والمدن', keyConcepts: [] },
          { id: '2as-st-hg-l10', title: 'التنمية الاقتصادية في الجزائر (الفلاحة، الصناعة، التجارة والخدمات)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-hg-u5',
        unitNumber: 5,
        title: 'التكتلات الاقتصادية في العالم',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-hg-l11', title: 'الاتحاد الأوروبي (عوامل القوة، المعيقات، والمكانة الاقتصادية)', keyConcepts: [] },
          { id: '2as-st-hg-l12', title: 'التكتلات الاقتصادية في آسيا والمغرب العربي', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_st_isl',
    name: 'العلوم الإسلامية',
    coefficient: 2,
    icon: 'Compass',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: '2as-st-is-u1',
        unitNumber: 1,
        title: 'من هدي القرآن الكريم والحديث النبوي',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-is-l1', title: 'من علوم القرآن (المكي والمدني، أسباب النزول) وخصائص الشريعة الإسلامية', keyConcepts: [] },
          { id: '2as-st-is-l2', title: 'صلة الرحم والتكافل الاجتماعي في السنة النبوية', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-is-u2',
        unitNumber: 2,
        title: 'العقيدة الإسلامية ومقاصد الشريعة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-is-l3', title: 'الإيمان بالرسل والكتب السماوية', keyConcepts: [] },
          { id: '2as-st-is-l4', title: 'مقاصد الشريعة الإسلامية (الضروريات، الحاجيات، التحسينيات) وأحكام الصوم ومقاصده', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-is-u3',
        unitNumber: 3,
        title: 'المعاملات المالية الجائزة والمحرمة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-is-l5', title: 'أحكام البيع وشروطه والبيوع الجائزة', keyConcepts: [] },
          { id: '2as-st-is-l6', title: 'المعاملات المالية المحرمة (الربا، الغرر، الاحتكار) وأحكام الشركة', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-is-u4',
        unitNumber: 4,
        title: 'الأخلاق والآداب الإسلامية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-is-l7', title: 'العفة والحياء، حرية التعبير وضوابطها، وآداب الحوار والاختلاف', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_st_fr',
    name: 'اللغة الفرنسية',
    coefficient: 2,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: '2as-st-fr-u1',
        unitNumber: 1,
        title: 'Projet 1: Le discours objectivé (النص العلمي والتفسيري)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-fr-l1', title: 'Présenter un fait ou un phénomène scientifique', keyConcepts: [] },
          { id: '2as-st-fr-l2', title: 'Les procédés explicatifs et le présent de vérité générale', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-fr-u2',
        unitNumber: 2,
        title: 'Projet 2: Le plaidoyer et le réquisitoire (النص الحجاجي)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-fr-l3', title: 'Défendre une cause (plaidoyer) ou dénoncer un fait (réquisitoire)', keyConcepts: [] },
          { id: '2as-st-fr-l4', title: 'Les articulateurs logiques et les modalisateurs', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-fr-u3',
        unitNumber: 3,
        title: "Projet 3: La nouvelle d'anticipation / Le reportage touristique",
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-fr-l5', title: "Rédiger un récit d'anticipation", keyConcepts: [] },
          { id: '2as-st-fr-l6', title: 'Rédiger un reportage touristique pour valoriser une région', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_st_en',
    name: 'اللغة الإنجليزية',
    coefficient: 2,
    icon: 'Globe2',
    color: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/40',
    units: [
      {
        id: '2as-st-en-u1',
        unitNumber: 1,
        title: 'Unit 1: Signs of the Time (Lifestyles)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-en-l1', title: 'Comparing past and present lifestyles (used to, going to, modals)', keyConcepts: [] },
          { id: '2as-st-en-l2', title: 'Food habits, clothes, and daily routines', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-en-u2',
        unitNumber: 2,
        title: 'Unit 2: Make Peace (Peace & Conflict Resolution)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-en-l3', title: 'International organizations (UN, UNICEF) and human rights', keyConcepts: [] },
          { id: '2as-st-en-l4', title: 'Expressing ability, obligation, and criticism (can, must, should have)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-en-u3',
        unitNumber: 3,
        title: 'Unit 3: Waste Not, Want Not (Conservation & Environment)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-en-l5', title: 'Natural resources, renewable energy, and sustainable development', keyConcepts: [] },
          { id: '2as-st-en-l6', title: 'Passive voice with modals and describing processes', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-en-u4',
        unitNumber: 4,
        title: 'Unit 4: Budding Scientist (Science & Experiments)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-en-l7', title: 'Scientific experiments, hypotheses, and cause-effect relationships', keyConcepts: [] },
          { id: '2as-st-en-l8', title: 'Conditional sentences (Type 0, Type 1, Type 2)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-st-en-u5',
        unitNumber: 5,
        title: 'Unit 5: News and Tales (Disasters & Solidarity)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: '2as-st-en-l9', title: 'Natural disasters, safety measures, and community solidarity', keyConcepts: [] },
          { id: '2as-st-en-l10', title: 'Reported speech and past tenses', keyConcepts: [] },
        ],
      },
    ],
  },
];
