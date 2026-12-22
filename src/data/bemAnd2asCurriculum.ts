import { CurriculumSubject } from '../types';

export const BEM_4AM_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'bem_math',
    name: 'الرياضيات',
    coefficient: 4,
    icon: 'Calculator',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: 'bem-math-u1',
        unitNumber: 1,
        title: 'المقطع 1: الأعداد الطبيعية والأعداد الناطقة والحساب على الجذور',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-math-l1', title: 'القاسم المشترك الأكبر لعددين طبيعيين (PGCD) وتطبيقاته', keyConcepts: [] },
          { id: 'bem-math-l2', title: 'الكسور غير القابلة للاختزال', keyConcepts: [] },
          { id: 'bem-math-l3', title: 'العمليات على الجذور التربيعية وتبسيط عبارات تتضمن جذوراً', keyConcepts: [] },
          { id: 'bem-math-l4', title: 'حل معادلات من الشكل x² = b', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u2',
        unitNumber: 2,
        title: 'المقطع 2: الحساب الحرفي، المعادلات والمتراجحات من الدرجة الأولى',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-math-l5', title: 'المتطابقات الشهيرة (النشر والتبسيط)', keyConcepts: [] },
          { id: 'bem-math-l6', title: 'التحليل إلى جداء عاملين', keyConcepts: [] },
          { id: 'bem-math-l7', title: 'حل معادلة جداء معدوم', keyConcepts: [] },
          { id: 'bem-math-l8', title: 'المتراجحات من الدرجة الأولى بمجهول واحد وتمثيل حلولها بيانياً', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u3',
        unitNumber: 3,
        title: 'المقطع 3: خاصية طالس والنسب المثلثية في المثلث القائم',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-math-l9', title: 'خاصية طالس والخاصية العكسية لطالس', keyConcepts: [] },
          { id: 'bem-math-l10', title: 'جيب وجيب تمام وظل زاوية حادة (sin, cos, tan) والعلاقات المثلثية', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u4',
        unitNumber: 4,
        title: 'المقطع 4: الأشعة والانسحاب والمعالم',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-math-l11', title: 'مفهوم الشعاع وتساوي شعاعين ومجموع شعاعين (علاقة شال ومتوازي الأضلاع)', keyConcepts: [] },
          { id: 'bem-math-l12', title: 'إحداثيتا شعاع، إحداثيتا منتصف قطعة، والمسافة بين نقطتين في معلم متعامد ومتجانس', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u5',
        unitNumber: 5,
        title: 'المقطع 5: الدوال (الدالة الخطية والدالة التآلفية)',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-math-l13', title: 'الدالة الخطية: التعيين، التمثيل البياني، والنسبة المئوية', keyConcepts: [] },
          { id: 'bem-math-l14', title: 'الدالة التآلفية: التعيين، التمثيل البياني، وتفسير معاملاتها', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u6',
        unitNumber: 6,
        title: 'المقطع 6: جملة معادلتين من الدرجة الأولى بمجهولين',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-math-l15', title: 'الحل الجبري (التعويض والجمع) والحل البياني وترييض مشكلات', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u7',
        unitNumber: 7,
        title: 'المقطع 7: الدوران، المضلعات المنتظمة، الزوايا في الدائرة، والهندسة في الفضاء',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-math-l16', title: 'الزاوية المحيطية والزاوية المركزية، الدوران والمضلعات المنتظمة', keyConcepts: [] },
          { id: 'bem-math-l17', title: 'الكرة والجلة، والمقاطع المستوية للمجسمات (المكعب، متوازي المستطيلات، الأسطوانة، المخروط، الهرم)', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-math-u8',
        unitNumber: 8,
        title: 'المقطع 8: الإحصاء',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-math-l18', title: 'السلاسل الإحصائية: التكرار المجمع، التواتر المجمع، الوسط الحسابي، الوسيط، والمدى', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_phys',
    name: 'العلوم الفيزيائية والتكنولوجيا',
    coefficient: 2,
    icon: 'Atom',
    color: 'text-purple-600 dark:text-purple-400',
    bgLight: 'bg-purple-50 dark:bg-purple-950/40',
    units: [
      {
        id: 'bem-ph-u1',
        unitNumber: 1,
        title: 'الميدان 1: الظواهر الكهربائية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-ph-l1', title: 'التكهرب والشحنة الكهربائية ونموذج الذرة', keyConcepts: [] },
          { id: 'bem-ph-l2', title: 'التيار الكهربائي المتناوب وخصائصه (التوتر الأعظمي، المنتج، الدور، التواتر)', keyConcepts: [] },
          { id: 'bem-ph-l3', title: 'الأمن الكهربائي (المأخذ الأرضي، المنصهرة، القاطع التفاضلي، قواعد الحماية)', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-ph-u2',
        unitNumber: 2,
        title: 'الميدان 2: المادة وتحولاتها',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-ph-l4', title: 'المحاليل الشاردية والنقل الكهربائي', keyConcepts: [] },
          { id: 'bem-ph-l5', title: 'التحليل الكهربائي البسيط', keyConcepts: [] },
          { id: 'bem-ph-l6', title: 'التفاعلات الكيميائية في المحاليل الشاردية (تفاعل حمض مع معدن، حمض مع ملح، معدن مع محلول ملحي)', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-ph-u3',
        unitNumber: 3,
        title: 'الميدان 3: الظواهر الميكانيكية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-ph-l7', title: 'المقاربة الأولية للقوة وتمثيلها', keyConcepts: [] },
          { id: 'bem-ph-l8', title: 'فعل الأرض في جملة ميكانيكية (الثقل)', keyConcepts: [] },
          { id: 'bem-ph-l9', title: 'توازن جسم صلب خاضع لـ قوتين ثم لـ 3 قوى غير متوازية', keyConcepts: [] },
          { id: 'bem-ph-l10', title: 'دافعة أرخميدس في السوائل وشروط الطفو', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-ph-u4',
        unitNumber: 4,
        title: 'الميدان 4: الظواهر الضوئية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-ph-l11', title: 'اختلاف أبعاد منظر الجسم حسب زاوية النظر', keyConcepts: [] },
          { id: 'bem-ph-l12', title: 'قوانين الانعكاس والمرآة المستوية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_sci',
    name: 'علوم الطبيعة والحياة',
    coefficient: 2,
    icon: 'Dna',
    color: 'text-teal-600 dark:text-teal-400',
    bgLight: 'bg-teal-50 dark:bg-teal-950/40',
    units: [
      {
        id: 'bem-sc-u1',
        unitNumber: 1,
        title: 'الميدان 1: التغذية عند الإنسان',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-sc-l1', title: 'تحول الأغذية خلال الهضم والإنزيمات', keyConcepts: [] },
          { id: 'bem-sc-l2', title: 'امتصاص المغذيات وطريقا الامتصاص (الدموي واللمفاوي)', keyConcepts: [] },
          { id: 'bem-sc-l3', title: 'نقل المغذيات في الجسم (مكونات الدم ودورها)', keyConcepts: [] },
          { id: 'bem-sc-l4', title: 'استعمال المغذيات والتنفس الخلوي والتخمر', keyConcepts: [] },
          { id: 'bem-sc-l5', title: 'التوازن الغذائي', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-sc-u2',
        unitNumber: 2,
        title: 'الميدان 2: التنسيق الوظيفي في العضوية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-sc-l6', title: 'الاتصال العصبي: المستقبلات الحسية، الرسالة العصبية، الحركة الإرادية واللاإرادية (المنعكس الفطري)', keyConcepts: [] },
          { id: 'bem-sc-l7', title: 'الاستجابة المناعية: الحواجز الطبيعية، الاستجابة المناعية اللانوعية والنوعية (الخلطية والخلوية)، الاعتلالات المناعية (الحساسية) واللقاحات والأمصال', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-sc-u3',
        unitNumber: 3,
        title: 'الميدان 3: انتقال الصفات الوراثية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-sc-l8', title: 'تشكل الأمشاج والصبغيات والنمط النووي', keyConcepts: [] },
          { id: 'bem-sc-l9', title: 'الإلقاح ونقل الصفات الوراثية والأمراض الوراثية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_arab',
    name: 'اللغة العربية',
    coefficient: 5,
    icon: 'BookOpen',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: 'bem-ar-u1',
        unitNumber: 1,
        title: 'المحاور الموضوعاتية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-ar-l1', title: 'قضايا اجتماعية', keyConcepts: [] },
          { id: 'bem-ar-l2', title: 'الإعلام والمجتمع', keyConcepts: [] },
          { id: 'bem-ar-l3', title: 'التضامن الإنساني', keyConcepts: [] },
          { id: 'bem-ar-l4', title: 'شعوب العالم', keyConcepts: [] },
          { id: 'bem-ar-l5', title: 'العلم والتقدم التكنولوجي', keyConcepts: [] },
          { id: 'bem-ar-l6', title: 'التلوث البيئي', keyConcepts: [] },
          { id: 'bem-ar-l7', title: 'الصناعات التقليدية', keyConcepts: [] },
          { id: 'bem-ar-l8', title: 'الهجرة الداخلية والخارجية', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-ar-u2',
        unitNumber: 2,
        title: 'القواعد اللغوية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-ar-l9', title: 'عطف النسق', keyConcepts: [] },
          { id: 'bem-ar-l10', title: 'عطف البيان', keyConcepts: [] },
          { id: 'bem-ar-l11', title: 'البدل', keyConcepts: [] },
          { id: 'bem-ar-l12', title: 'العدد وأحواله', keyConcepts: [] },
          { id: 'bem-ar-l13', title: 'الممنوع من الصرف', keyConcepts: [] },
          { id: 'bem-ar-l14', title: 'التوكيد', keyConcepts: [] },
          { id: 'bem-ar-l15', title: 'الاستثناء', keyConcepts: [] },
          { id: 'bem-ar-l16', title: 'الجملة البسيطة والجملة المركبة', keyConcepts: [] },
          { id: 'bem-ar-l17', title: 'الجملة الواقعة مفعولاً به، نعتاً، حالاً، مضافاً إليه، خبر مبتدأ، خبر ناسخ، وجواب شرط', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_hist',
    name: 'التاريخ والجغرافيا',
    coefficient: 3,
    icon: 'Globe',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: 'bem-hg-u1',
        unitNumber: 1,
        title: 'الوحدة 1 (تاريخ): الوثائق التاريخية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l1', title: 'دراسة وثيقة تاريخية (رسالة بولينياك 1830)', keyConcepts: [] },
          { id: 'bem-hg-l2', title: 'دراسة بيان أول نوفمبر 1954 ومواثيق الثورة', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-hg-u2',
        unitNumber: 2,
        title: 'الوحدة 2 (تاريخ): الاحتلال الفرنسي والمقاومة الوطنية (1830-1954)',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l3', title: 'الاحتلال الفرنسي للجزائر والمقاومة الشعبية المسلحة', keyConcepts: [] },
          { id: 'bem-hg-l4', title: 'الحركة الوطنية والمقاومة السياسية ومجازر 8 ماي 1945', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-hg-u3',
        unitNumber: 3,
        title: 'الوحدة 3 (تاريخ): الثورة التحريرية الكبرى (1954-1962)',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l5', title: 'اندلاع الثورة، هجومات الشمال القسنطيني، ومؤتمر الصومام', keyConcepts: [] },
          { id: 'bem-hg-l6', title: 'المخططات الاستعمارية، المفاوضات، واستعادة السيادة الوطنية', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-hg-u4',
        unitNumber: 4,
        title: 'الوحدة 4 (تاريخ): بؤر التوتر في العالم والقضية الفلسطينية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l7', title: 'القضية الفلسطينية وتطور الصراع العربي الإسرائيلي وحركات التحرر', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-hg-u5',
        unitNumber: 5,
        title: 'الوحدة 5 (جغرافيا): المجال الجغرافي للجزائر',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l8', title: 'الموقع الجغرافي وأهميته، التضاريس، المناخ، والغطاء النباتي', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-hg-u6',
        unitNumber: 6,
        title: 'الوحدة 6 (جغرافيا): السكان والتنمية في الجزائر',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l9', title: 'النمو الديموغرافي، توزيع السكان، والتنمية الاقتصادية (الفلاحة، الصناعة، الخدمات)', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-hg-u7',
        unitNumber: 7,
        title: 'الوحدة 7 (جغرافيا): المخاطر الكبرى في الجزائر',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-hg-l10', title: 'الزلازل، الفيضانات، التصحر، الجراد، وسبل الوقاية والتسيير', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_isl',
    name: 'التربية الإسلامية',
    coefficient: 2,
    icon: 'Compass',
    color: 'text-emerald-700 dark:text-emerald-300',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/30',
    units: [
      {
        id: 'bem-is-u1',
        unitNumber: 1,
        title: 'أسس العقيدة الإسلامية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-is-l1', title: 'الإيمان باليوم الآخر ومشاهده وأثره في سلوك الفرد', keyConcepts: [] },
          { id: 'bem-is-l2', title: 'الإيمان بالقضاء والقدر ومفهوم التوكل والأخذ بالأسباب', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-is-u2',
        unitNumber: 2,
        title: 'العبادات',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-is-l3', title: 'الحج: أحكامه، أركانه، واجباته، وحكمه ومقاصده', keyConcepts: [] },
          { id: 'bem-is-l4', title: 'العمرة: أحكامها وكيفيتها والفرق بينها وبين الحج', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-is-u3',
        unitNumber: 3,
        title: 'السيرة النبوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-is-l5', title: 'فتح مكة: أسبابه، أحداثه، ونتائجه', keyConcepts: [] },
          { id: 'bem-is-l6', title: 'حجة الوداع وخطبة النبي صلى الله عليه وسلم ووفاته', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-is-u4',
        unitNumber: 4,
        title: 'الأخلاق والآداب الإسلامية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-is-l7', title: 'صلة الرحم وحسن الجوار', keyConcepts: [] },
          { id: 'bem-is-l8', title: 'بر الوالدين والتحذير من عقوقهما، والكسب المشروع', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_civ',
    name: 'التربية المدنية',
    coefficient: 1,
    icon: 'Scale',
    color: 'text-sky-600 dark:text-sky-400',
    bgLight: 'bg-sky-50 dark:bg-sky-950/40',
    units: [
      {
        id: 'bem-cv-u1',
        unitNumber: 1,
        title: 'الحياة الجماعية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-cv-l1', title: 'الصلح والوساطة الاجتماعية', keyConcepts: [] },
          { id: 'bem-cv-l2', title: 'السلطة القضائية ومؤسسات القضاء', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-cv-u2',
        unitNumber: 2,
        title: 'الحياة المدنية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-cv-l3', title: 'حقوق الإنسان', keyConcepts: [] },
          { id: 'bem-cv-l4', title: 'المنظمات الإنسانية والإقليمية والدولية', keyConcepts: [] },
          { id: 'bem-cv-l5', title: 'النقابات والأحزاب السياسية', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-cv-u3',
        unitNumber: 3,
        title: 'الحياة الديمقراطية ومؤسسات الجمهورية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'bem-cv-l6', title: 'الدستور الجزائري', keyConcepts: [] },
          { id: 'bem-cv-l7', title: 'مؤسسات الدولة', keyConcepts: [] },
          { id: 'bem-cv-l8', title: 'الخدمة الوطنية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_fr',
    name: 'اللغة الفرنسية',
    coefficient: 3,
    icon: 'Languages',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: 'bem-fr-u1',
        unitNumber: 1,
        title: 'Projet 1: Argumenter pour défendre un point de vue (Patrimoine & Tourisme)',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-fr-l1', title: 'Structure du texte argumentatif (thèse, arguments, exemples)', keyConcepts: [] },
          { id: 'bem-fr-l2', title: "Les articulateurs logiques d'énumération et les verbes d'opinion", keyConcepts: [] },
        ],
      },
      {
        id: 'bem-fr-u2',
        unitNumber: 2,
        title: 'Projet 2: Rédiger un dialogue argumentatif / Sensibiliser à une cause (Vivre ensemble)',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-fr-l3', title: 'Le dialogue argumentatif et les rapports logiques (cause, conséquence, but)', keyConcepts: [] },
          { id: 'bem-fr-l4', title: "Le subjonctif présent et l'expression de l'opposition", keyConcepts: [] },
        ],
      },
      {
        id: 'bem-fr-u3',
        unitNumber: 3,
        title: "Projet 3: Produire un texte argumentatif sur l'environnement et l'écocitoyenneté",
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-fr-l5', title: "L'expression de la condition (si + présent / futur) et l'impératif", keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'bem_en',
    name: 'اللغة الإنجليزية',
    coefficient: 2,
    icon: 'Globe2',
    color: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/40',
    units: [
      {
        id: 'bem-en-u1',
        unitNumber: 1,
        title: 'Sequence 1: Me, Universal Landmarks and Outstanding Figures in History, Literature and Arts',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-en-l1', title: 'Describing famous landmarks and monuments (comparative & superlative, passive voice)', keyConcepts: [] },
          { id: 'bem-en-l2', title: 'Writing biographies of outstanding figures in history, literature, and arts', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-en-u2',
        unitNumber: 2,
        title: 'Sequence 2: Me, My Personality and Life Experiences',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-en-l3', title: 'Describing personality traits, childhood memories, and life experiences (Present Perfect, Past Simple, Past Continuous)', keyConcepts: [] },
          { id: 'bem-en-l4', title: 'Expressing similarities and differences (whereas, unlike, like)', keyConcepts: [] },
        ],
      },
      {
        id: 'bem-en-u3',
        unitNumber: 3,
        title: 'Sequence 3: Me, My Community and Citizenship',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: 'bem-en-l5', title: 'Citizenship, charity work, solidarity, and volunteering', keyConcepts: [] },
          { id: 'bem-en-l6', title: 'Expressing advice, obligation, and condition (imperative, conditional type 1)', keyConcepts: [] },
        ],
      },
    ],
  },
];

export const SECONDARY_2AS_SCIENTIFIC_SUBJECTS: CurriculumSubject[] = [
  {
    id: '2as_sci_sci',
    name: 'علوم الطبيعة والحياة (2AS)',
    coefficient: 6,
    icon: 'Dna',
    color: 'text-teal-600 dark:text-teal-400',
    bgLight: 'bg-teal-50 dark:bg-teal-950/40',
    units: [
      {
        id: '2as-sc-u1',
        unitNumber: 1,
        title: 'آليات التنظيم على مستوى العضوية (عصبي وهرموني)',
        description: 'المنعكس العضلي، المشابك، التنظيم الهرموني للتحلون (الأنسولين والغلوكاغون)، والتكامل العصبي-الهرموني.',
        isImportantInBac: true,
        lessons: [
          { id: '2as-sc-l1', title: 'المنعكس العضلي والنقل المشبكي والإدماج العصبي', keyConcepts: ['الكمون الغشائي، EPSP، IPSP'] },
          { id: '2as-sc-l2', title: 'تنظيم نسبة السكر في الدم (التحلون)', keyConcepts: ['الأنسولين والغلوكاغون', 'الحلقة الخلطية'] },
        ],
      },
      {
        id: '2as-sc-u2',
        unitNumber: 2,
        title: 'وحدة الكائنات الحية (الانقسام، ADN، والتنوع الظاهري)',
        description: 'الخلية حقيقية وبدائية النواة، الانقسام الخيطي المتساوي، التركيب الكيميائي للـ ADN، والنمط الظاهري والمورثي.',
        isImportantInBac: true,
        lessons: [
          { id: '2as-sc-l3', title: 'الانقسام الخيطي المتساوي وتضاعف الـ ADN', keyConcepts: ['بنية ADN', 'الطفرة الوراثية'] },
        ],
      },
    ],
  },
  {
    id: '2as_sci_math',
    name: 'الرياضيات (2AS)',
    coefficient: 5,
    icon: 'Calculator',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: '2as-ma-u1',
        unitNumber: 1,
        title: 'الدوال العددية، الاشتقاق، والنهايات',
        description: 'تركيب الدوال، العدد المشتق، قواعد الاشتقاق، النهايات والمستقيمات المقاربة، وتطبيقات على كثيرات الحدود والناطقة.',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ma-l1', title: 'الاشتقاقية واتجاه التغير ونقطة الانعطاف', keyConcepts: ['معادلة المماس', 'مبرهنة القيم المتوسطة تمهيداً'] },
          { id: '2as-ma-l2', title: 'النهايات والسلوك التقاربي للمنحنيات', keyConcepts: ['حالات عدم التعيين'] },
        ],
      },
      {
        id: '2as-ma-u2',
        unitNumber: 2,
        title: 'المتتاليات العددية، المرجح، والاحتمالات',
        description: 'المتتالية الحسابية والهندسية، المرجح في المستوي، الجداء السلمي، وقانون الاحتمال والأمل الرياضياتي.',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ma-l3', title: 'المتتاليات الحسابية والهندسية ومجموع الحدود', keyConcepts: ['الحد العام', 'الأساس', 'الوسط الحسابي والهندسي'] },
          { id: '2as-ma-l4', title: 'المرجح والجداء السلمي والزوايا الموجهة', keyConcepts: ['مجموعة النقط', 'تحويلات نقطية'] },
        ],
      },
    ],
  },
  {
    id: '2as_sci_phys',
    name: 'العلوم الفيزيائية (2AS)',
    coefficient: 5,
    icon: 'Atom',
    color: 'text-purple-600 dark:text-purple-400',
    bgLight: 'bg-purple-50 dark:bg-purple-950/40',
    units: [
      {
        id: '2as-ph-u1',
        unitNumber: 1,
        title: 'الطاقة والميكانيك (العمل، الطاقة الحركية والكامنة، الحفظ)',
        description: 'مقاربة كيفية لطاقة جملة، عمل قوة ثابتة، الطاقة الحركية، الطاقة الكامنة الثقالية والمرونية، والحصيلة الطاقوية.',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ph-l1', title: 'الحصيلة الطاقوية ومعادلة انحفاظ الطاقة', keyConcepts: ['W = F·AB·cosα', 'Ec = ½mv²', 'Epp = mgh'] },
        ],
      },
      {
        id: '2as-ph-u2',
        unitNumber: 2,
        title: 'الكيمياء (الناقلية، الأحماض والأسس، الأكسدة والإرجاع)',
        description: 'تعيين كمية المادة عن طريق الناقلية G و σ، تفاعلات حمض-أساس، تفاعلات أكسدة-إرجاع، والمعايرة اللونية.',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ph-l2', title: 'الناقلية الكهربائية σ = Σλ·C والمعايرة', keyConcepts: ['نقطة التكافؤ', 'ثنائيات Ox/Red'] },
        ],
      },
    ],
  },
];

export const SECONDARY_2AS_MATH_SUBJECTS: CurriculumSubject[] = [
  {
    ...SECONDARY_2AS_SCIENTIFIC_SUBJECTS[1],
    name: 'الرياضيات (2AS رياضي)',
    coefficient: 7,
  },
  {
    ...SECONDARY_2AS_SCIENTIFIC_SUBJECTS[2],
    name: 'العلوم الفيزيائية (2AS رياضي)',
    coefficient: 6,
  },
  {
    ...SECONDARY_2AS_SCIENTIFIC_SUBJECTS[0],
    name: 'علوم الطبيعة والحياة (2AS رياضي)',
    coefficient: 2,
  },
];

export const SECONDARY_2AS_MANAGEMENT_SUBJECTS: CurriculumSubject[] = [
  {
    id: '2as_mgt_acc',
    name: 'التسيير المالي والمحاسبي (2AS)',
    coefficient: 5,
    icon: 'Calculator',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: '2as-acc-u1',
        unitNumber: 1,
        title: 'مدخل للنظام المحاسبي المالي SCF والتسجيل باليومية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-acc-l1', title: 'الميزانية الافتتاحية', keyConcepts: ['الأصول = الخصوم + رؤوس الأموال'] },
          { id: '2as-acc-l2', title: 'الدفتر اليومي والترحيل لدفتر الأستاذ', keyConcepts: ['مدين = دائن'] },
        ],
      },
      {
        id: '2as-acc-u2',
        unitNumber: 2,
        title: 'عمليات الشراء والبيع والفوترة',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-acc-l3', title: 'الفوترة مع الرسم TVA والتخفيضات التجارية والمالية', keyConcepts: ['4456 و 4457'] },
          { id: '2as-acc-l4', title: 'ميزان المراجعة', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_mgt_econ',
    name: 'الاقتصاد والمناجمنت (2AS)',
    coefficient: 4,
    icon: 'TrendingUp',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: '2as-ec-u1',
        unitNumber: 1,
        title: 'المشكلة الاقتصادية وعوامل الإنتاج',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ec-l1', title: 'الحاجات والسلع والإنتاج والدخل الوطني', keyConcepts: ['القيمة المضافة', 'الدورة الاقتصادية'] },
        ],
      },
      {
        id: '2as-ec-u2',
        unitNumber: 2,
        title: 'السوق والمؤسسة الاقتصادية والتنظيم الإداري',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ec-l2', title: 'وظائف المؤسسة الاقتصادية والتنظيم الإداري', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_mgt_law',
    name: 'القانون (2AS)',
    coefficient: 2,
    icon: 'Scale',
    color: 'text-sky-600 dark:text-sky-400',
    bgLight: 'bg-sky-50 dark:bg-sky-950/40',
    units: [
      {
        id: '2as-lw-u1',
        unitNumber: 1,
        title: 'مبادئ القانون ومصادر القانون',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-lw-l1', title: 'القاعدة القانونية وخصائصها', keyConcepts: [] },
          { id: '2as-lw-l2', title: 'مصادر القانون والتقنين', keyConcepts: ['التشريع، الشريعة، العرف، مبادئ القانون الطبيعي'] },
        ],
      },
      {
        id: '2as-lw-u2',
        unitNumber: 2,
        title: 'الأشخاص في القانون',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-lw-l3', title: 'الشخص الطبيعي والشخص المعنوي', keyConcepts: [] },
        ],
      },
    ],
  },
];

export const SECONDARY_2AS_LITERATURE_SUBJECTS: CurriculumSubject[] = [
  {
    id: '2as_lit_arab',
    name: 'اللغة العربية وآدابها (2AS)',
    coefficient: 5,
    icon: 'BookOpen',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: '2as-ar-u1',
        unitNumber: 1,
        title: 'الأدب العباسي وشعر الزهد والحكمة',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ar-l1', title: 'ظاهرة الزهد والحكمة ونزعة التجديد في العصر العباسي', keyConcepts: ['الموازنة بين الشعر التقليدي والمجدد'] },
          { id: '2as-ar-l2', title: 'النثر العلمي والأدبي في العصر العباسي', keyConcepts: [] },
        ],
      },
      {
        id: '2as-ar-u2',
        unitNumber: 2,
        title: 'الأدب في المغرب العربي والأندلس',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-ar-l3', title: 'الأدب الأندلسي (وصف الطبيعة، الموشحات، رثاء المدن والممالك)', keyConcepts: [] },
          { id: '2as-ar-l4', title: 'القواعد البلاغية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_lit_phil',
    name: 'الفلسفة (2AS آداب وفلسفة)',
    coefficient: 5,
    icon: 'Brain',
    color: 'text-purple-600 dark:text-purple-400',
    bgLight: 'bg-purple-50 dark:bg-purple-950/40',
    units: [
      {
        id: '2as-pl-u1',
        unitNumber: 1,
        title: 'السؤال بين المشكلة والإشكالية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-pl-l1', title: 'التفكير الفلسفي بين الدهشة والشك والمساءلة', keyConcepts: ['المشكلة مقابل الإشكالية'] },
        ],
      },
      {
        id: '2as-pl-u2',
        unitNumber: 2,
        title: 'تاريخ الفكر الفلسفي ومنهجية المقال الفلسفي',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-pl-l2', title: 'الفلسفة اليونانية والإسلامية والحديثة والمعاصرة', keyConcepts: [] },
          { id: '2as-pl-l3', title: 'بناء خطوات المقال الفلسفي', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_lit_hg',
    name: 'التاريخ والجغرافيا (2AS)',
    coefficient: 4,
    icon: 'Globe',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: '2as-hg-u1',
        unitNumber: 1,
        title: 'التاريخ: الحركة الاستعمارية الأوروبية والمقاومة',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-hg-l1', title: 'الحركة الاستعمارية وأساليبها وانعكاساتها', keyConcepts: ['دوافع الاستعمار', 'السياسة الاستعمارية في الجزائر'] },
        ],
      },
      {
        id: '2as-hg-u2',
        unitNumber: 2,
        title: 'الجغرافيا: إقليم الجزائر الطبيعي والبشري',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-hg-l2', title: 'تنمية الموارد في الجزائر', keyConcepts: [] },
        ],
      },
    ],
  },
];

export const SECONDARY_2AS_LANGUAGES_SUBJECTS: CurriculumSubject[] = [
  {
    id: '2as_lng_en',
    name: 'اللغة الإنجليزية (2AS لغات)',
    coefficient: 4,
    icon: 'Globe2',
    color: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/40',
    units: [
      {
        id: '2as-en-u1',
        unitNumber: 1,
        title: 'Unit 1: Signs of the Time',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-en-l1', title: 'Abilities & Modals (can / able to)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-en-u2',
        unitNumber: 2,
        title: 'Unit 2: Make Peace',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-en-l2', title: 'Reported Speech, Modals (had better / should / must)', keyConcepts: [] },
        ],
      },
      {
        id: '2as-en-u3',
        unitNumber: 3,
        title: 'Unit 3: Waste Not Want Not',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-en-l3', title: 'Passive Voice & Environment / Renewable Energy', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: '2as_lng_fr',
    name: 'اللغة الفرنسية (2AS لغات)',
    coefficient: 4,
    icon: 'Languages',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: '2as-fr-u1',
        unitNumber: 1,
        title: 'Projet 1: Le discours objectivé',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-fr-l1', title: 'Rédiger un compte rendu objectif', keyConcepts: [] },
        ],
      },
      {
        id: '2as-fr-u2',
        unitNumber: 2,
        title: 'Projet 2: Le plaidoyer et le réquisitoire',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-fr-l2', title: 'Structurer un plaidoyer / réquisitoire', keyConcepts: ['les verbes d’opinion', 'les modalisateurs'] },
        ],
      },
    ],
  },
  {
    id: '2as_lng_3',
    name: 'اللغة الأجنبية الثالثة (2AS)',
    coefficient: 4,
    icon: 'Sparkles',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: '2as-l3-u1',
        unitNumber: 1,
        title: 'التواصل اليومي (إسبانية/ألمانية/إيطالية)',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-l3-l1', title: 'التعريف بالنفس والأسرة والحياة المدرسية', keyConcepts: [] },
        ],
      },
      {
        id: '2as-l3-u2',
        unitNumber: 2,
        title: 'القواعد الأساسية وبناء الفقرة التعريفية',
        description: '',
        isImportantInBac: true,
        lessons: [
          { id: '2as-l3-l2', title: 'تصريف الأفعال الشائعة والضمائر وأدوات التعريف', keyConcepts: [] },
        ],
      },
    ],
  },
];
