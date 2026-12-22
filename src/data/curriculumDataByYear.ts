import { StreamCurriculum, TechEngineeringBranch, CurriculumSubject } from '../types';

// ==========================================
// 1. السنة الثانية ثانوي (2AS) - التخصصات الأربعة للتقني رياضي
// ==========================================

// 1.1 هندسة مدنية (2AS)
export const TECH_CIVIL_2AS_SUBJECT: CurriculumSubject = {
  id: 'tech_civil_2as',
  name: 'التكنولوجيا: الهندسة المدنية (2AS)',
  coefficient: 6,
  icon: 'Building2',
  color: 'text-amber-600 dark:text-amber-400',
  bgLight: 'bg-amber-50 dark:bg-amber-950/40',
  units: [
    {
      id: 'tc2-u1',
      unitNumber: 1,
      title: 'مبادئ علم السكون (Statistique) وتوازن الأجسام الصلبة',
      description: 'مفهوم القوى، محصلة قوتين، عزم قوة بالنسبة لنقطة، ومبرهنة فارينيون وشروط التوازن السكوني.',
      isImportantInBac: false,
      lessons: [
        { id: 'tc2-l1', title: 'مفهوم القوة وشروط توازن نقطة مادية خاضعة لقوى مستوية', keyConcepts: ['إسقاط القوى على محورين متعامدين Ox و Oy', 'المحصلة R = 0'] },
        { id: 'tc2-l2', title: 'عزم قوة بالنسبة لنقطة ومزدوجة القوى ومبرهنة فارينيون', keyConcepts: ['M_O(F) = F * d', 'اتجاه الدوران الموجب والسالب'] },
      ],
    },
    {
      id: 'tc2-u2',
      unitNumber: 2,
      title: 'مواد البناء الأساسية وخواصها الميكانيكية',
      description: 'الخرسانة العادية، الإسمنت والرمل والحصى، الفولاذ وخصائص المرونة ومقاومة التفتت.',
      isImportantInBac: false,
      lessons: [
        { id: 'tc2-l3', title: 'مكونات الخرسانة العادية وعيارات الخلط ونسبة الماء E/C', keyConcepts: ['الإسمنت البورتلاندي', 'الرمل والركام', 'مقاومة الانضغاط'] },
        { id: 'tc2-l4', title: 'الفولاذ الإنشائي وأصنافه (FeE400 و FeE500) ومخطط الإجهاد-الانفعال', keyConcepts: ['حد المرونة Fe', 'معامل يونغ E = 200000 MPa'] },
      ],
    },
    {
      id: 'tc2-u3',
      unitNumber: 3,
      title: 'مبادئ الرسم المعماري والمدني وقراءة المخططات',
      description: 'المساقط الأفقية، مقاطع التوزيع، الواجهات الخارجية، وقواعد تمثيل السلالم والأبواب.',
      isImportantInBac: false,
      lessons: [
        { id: 'tc2-l5', title: 'قراءة المساقط الأفقية لمبنى سكني وتحديد المساحات الصافية', keyConcepts: ['سمك الجدران الفاصلة والحاملة', 'المقاييس المعمارية 1/50 و 1/100'] },
        { id: 'tc2-l6', title: 'المقاطع الشاقولية وتفاصيل السلالم والمناسيب', keyConcepts: ['خط القطع', 'العتبات والدرجات والنائمة والقائمة 2h + g = 64cm'] },
      ],
    },
    {
      id: 'tc2-u4',
      unitNumber: 4,
      title: 'الطبوغرافيا العامة وأجهزة التسوية الميدانية',
      description: 'النيفو البصري، القامة المترية، التسوية الهندسية المباشرة، وحساب فروق الارتفاع.',
      isImportantInBac: false,
      lessons: [
        { id: 'tc2-l7', title: 'جهاز النيفو والتسوية الهندسية المباشرة (Nivellement Direct)', keyConcepts: ['القراءة الخلفية AR والقراءة الأمامية AV', 'سطح التسوية المستوي'] },
        { id: 'tc2-l8', title: 'حساب مناسيب النقاط وفروق الارتفاع بين الوتدات', keyConcepts: ['Delta H = AR - AV', 'منسوب النقطة Z'] },
      ],
    },
  ],
};

// 1.2 هندسة ميكانيكية (2AS)
export const TECH_MECHANICAL_2AS_SUBJECT: CurriculumSubject = {
  id: 'tech_mechanical_2as',
  name: 'التكنولوجيا: الهندسة الميكانيكية (2AS)',
  coefficient: 6,
  icon: 'Cog',
  color: 'text-blue-600 dark:text-blue-400',
  bgLight: 'bg-blue-50 dark:bg-blue-950/40',
  units: [
    {
      id: 'tm2-u1',
      unitNumber: 1,
      title: 'قواعد الرسم التقني وقراءة المخططات الميكانيكية',
      description: 'الإسقاط العمودي المعتمد، القطاعات والمقاطع التخطيطية، والتفاوتات والأبعاد الوظيفية.',
      isImportantInBac: false,
      lessons: [
        { id: 'tm2-l1', title: 'الإسقاط العمودي وتوليد المساقط الأساسية الستة وتوزيعها', keyConcepts: ['المسقط الرأسي، الأفقي، والجانبي', 'خطوط الرسم المعيارية'] },
        { id: 'tm2-l2', title: 'القطاعات البسيطة والمستوية وخطوط التهtiers في المعادن', keyConcepts: ['القطاع البسيط A-A', 'المقاطع المنكسرة المدارة والمزاحة'] },
        { id: 'tm2-l3', title: 'التوافقات والتفاوتات الخطية لنظام الجوف والمحور ISO', keyConcepts: ['الخلوص الأعظمي والأدنى', 'التوافق بالخلوص، بالشد، والترددي'] },
      ],
    },
    {
      id: 'tm2-u2',
      unitNumber: 2,
      title: 'الوصلات الميكانيكية وآليات التثبيت والتوجيه',
      description: 'الوصلة الاندماجية، التثبيت بالبراغي والمسامير والخوابير، والتوجيه الدوراني بالمدحرجات.',
      isImportantInBac: false,
      lessons: [
        { id: 'tm2-l4', title: 'الوصلة الاندماجية القابلة للفك وغير القابلة للفك', keyConcepts: ['البراغي والصواميل والتثبيت بالخوابير الكروية والمستقيمة', 'اللحام والبرشام'] },
        { id: 'tm2-l5', title: 'الوصلة المتمفصلة والارتكازية والتوجيه الدوراني بالمدحرجات', keyConcepts: ['المدحرجات ذات الكريات ذات التلامس نصف قطري', 'حواجز التثبيت وسناد الكتف وحلقات المرونة Circlips'] },
      ],
    },
    {
      id: 'tm2-u3',
      unitNumber: 3,
      title: 'آليات نقل وتحويل الحركة الدورانية',
      description: 'نظام البكرات والسيور، المسننات الأسطوانية، والسلاسل وحساب نسب النقل والسرعات.',
      isImportantInBac: false,
      lessons: [
        { id: 'tm2-l6', title: 'نقل الحركة بالبكرات والسيور الملساء والمسننة وحساب نسبة السرعة', keyConcepts: ['قطر البكرة القائدة والمقادة D1 و D2', 'نسبة النقل r = N2/N1 = D1/D2'] },
        { id: 'tm2-l7', title: 'المسننات الأسطوانية ذات أسنان مستقيمة وحساب المميزات الهندسية', keyConcepts: ['الموديول m', 'عدد الأسنان Z', 'القطر الابتدائي d = m*Z', 'خطوة المسنن p = pi*m'] },
      ],
    },
    {
      id: 'tm2-u4',
      unitNumber: 4,
      title: 'مواد الصنع الميكانيكية وتقنيات التشغيل',
      description: 'المعادن الحديدية، الفولاذ والكربون، سبائك الألمنيوم، ومبادئ الخراطة والتفريز.',
      isImportantInBac: false,
      lessons: [
        { id: 'tm2-l8', title: 'تصنيف المواد الميكانيكية (فولاذ، حديد زهر Fonte، سبائك النحاس والألمنيوم)', keyConcepts: ['الرموز المعيارية للمواد (مثل C45, 35CrMo4)', 'المعاملات الحرارية'] },
        { id: 'tm2-l9', title: 'مبادئ التشغيل الميكانيكي بالخراطة والتفريز وسرعات القطع', keyConcepts: ['حركة القطع Mc وحركة التغذية Mf', 'سرعة القطع Vc وعدد الدورات N = (1000*Vc)/(pi*D)'] },
      ],
    },
  ],
};

// 1.3 هندسة كهربائية (2AS)
export const TECH_ELECTRICAL_2AS_SUBJECT: CurriculumSubject = {
  id: 'tech_electrical_2as',
  name: 'التكنولوجيا: الهندسة الكهربائية (2AS)',
  coefficient: 6,
  icon: 'Zap',
  color: 'text-yellow-600 dark:text-yellow-400',
  bgLight: 'bg-yellow-50 dark:bg-yellow-950/40',
  units: [
    {
      id: 'te2-u1',
      unitNumber: 1,
      title: 'التيار المتناوب الجيبي أحادي الطور والمقادير المميزة',
      description: 'الطور، التردد، الدور، القيمة اللحظية والفعالة، وتمثيل فرينل (Fresnel) للتوتر والتيار.',
      isImportantInBac: false,
      lessons: [
        { id: 'te2-l1', title: 'المقادير المميزة لإشارة جيبية متناوبة (T, f, U_max, U_eff)', keyConcepts: ['العلاقة U_eff = U_max / sqrt(2)', 'النبض omega = 2*pi*f', 'فرق الطور phi'] },
        { id: 'te2-l2', title: 'تمثيل فرينل (Fresnel) الشعاعي والجمع الشعاعي للتوترات', keyConcepts: ['الأشعة الدوارة', 'زاوية الطور بالنسبة للمرجع'] },
      ],
    },
    {
      id: 'te2-u2',
      unitNumber: 2,
      title: 'الدارات الكهربائية الخطية في التيار المتناوب الجيبي',
      description: 'سلوك المقاومة، المكثفة، والوشيعة، دارات R-L-C المتسلسلة، والممانعة الكلية Z.',
      isImportantInBac: false,
      lessons: [
        { id: 'te2-l3', title: 'سلوك المقاومة النقية R، الوشيعة النقية L، والمكثفة C', keyConcepts: ['المقاومة R', 'المفاعلة الحثية X_L = L*omega', 'المفاعلة السعوية X_C = 1/(C*omega)'] },
        { id: 'te2-l4', title: 'دارة RLC المتسلسلة والممانعة Z وظاهرة التجاوب الكهربائي', keyConcepts: ['الممانعة Z = sqrt(R^2 + (X_L - X_C)^2)', 'تردد التجاوب f0 = 1/(2*pi*sqrt(L*C))'] },
      ],
    },
    {
      id: 'te2-u3',
      unitNumber: 3,
      title: 'المقحل ثنائي القطب (Le Transistor Bipolaire)',
      description: 'بنية الترانزستور NPN و PNP، نظام التبديل ونظام التضخيم الخطي.',
      isImportantInBac: false,
      lessons: [
        { id: 'te2-l5', title: 'بنية الترانزستور ثنائي القطب ونظام التبديل كمفتاح إلكتروني', keyConcepts: ['التيار I_B و I_C و I_E', 'حالة الحظر Blocage وحالة التشبع Saturation'] },
        { id: 'te2-l6', title: 'الترانزستور في نظام التضخيم الخطي ونقطة التشغيل المستقرة Q', keyConcepts: ['معامل التضخيم beta = I_C / I_B', 'مستقيم الحمل السكوني'] },
      ],
    },
    {
      id: 'te2-u4',
      unitNumber: 4,
      title: 'المنطق التوافقي الأساسي والبوابات المنطقية',
      description: 'الجبر البولي، البوابات المنطقية الأساسية، وجداول الحقيقة وجداول كارنو لتبسيط الدوال.',
      isImportantInBac: false,
      lessons: [
        { id: 'te2-l7', title: 'المتغيرات الثنائية والعمليات المنطقية الأساسية (AND, OR, NOT, NAND, NOR)', keyConcepts: ['جداول الحقيقة', 'نظريات دي مورغان De Morgan'] },
        { id: 'te2-l8', title: 'تبسيط الدوال المنطقية جبرياً واستعمال جدول كارنو Karnaugh', keyConcepts: ['تجميع الواحدات في مربعات ومجموعات ثنائية ورباعية', 'المعادلات المبسطة'] },
      ],
    },
  ],
};

// 1.4 هندسة طرائق (2AS)
export const TECH_METHODS_2AS_SUBJECT: CurriculumSubject = {
  id: 'tech_methods_2as',
  name: 'التكنولوجيا: هندسة الطرائق (2AS)',
  coefficient: 6,
  icon: 'FlaskConical',
  color: 'text-emerald-600 dark:text-emerald-400',
  bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
  units: [
    {
      id: 'tme2-u1',
      unitNumber: 1,
      title: 'الكيمياء العضوية الأساسية وتسمية الفحوم الهيدروجينية',
      description: 'الألكانات، الألكينات، والألكاينات، الكحولات وتصنيفها، وتفاعلات الاحتراق والاستبدال والضم.',
      isImportantInBac: false,
      lessons: [
        { id: 'tme2-l1', title: 'الألكانات والألكينات والألكاينات وقواعد التسمية الدولية IUPAC', keyConcepts: ['الصيغ العامة CnH2n+2 و CnH2n و CnH2n-2', 'السلسلة الكربونية الرئيسية وفروع الألكيل'] },
        { id: 'tme2-l2', title: 'الكحولات وتصنيفها (أولية، ثانوية، ثالثية) وتفاعلات الأكسدة المقتصدة', keyConcepts: ['المجموعة الوظيفية الهيدروكسيل -OH', 'تفاعل الأكسدة بالمؤكسدات القوية KMnO4'] },
      ],
    },
    {
      id: 'tme2-u2',
      unitNumber: 2,
      title: 'المحاليل المائية والتحليل الحجمي الكيميائي',
      description: 'التراكيز المولية والكتلية، قانون التمديد، والمعايرة اللونية حمض-أساس.',
      isImportantInBac: false,
      lessons: [
        { id: 'tme2-l3', title: 'المحاليل المائية، التراكيز والكسر المولي وقانون التمديد', keyConcepts: ['C = n/V', 'Cm = m/V', 'معامل التمديد F = C1/C2 = V2/V1'] },
        { id: 'tme2-l4', title: 'المعايرة اللونية حمض-أساس وتحديد نقطة التكافؤ باستعمال الكواشف الملونة', keyConcepts: ['علاقة التكافؤ Ca*Va = Cb*Vb', 'مجال التغير اللوني للكاشف المناسب'] },
      ],
    },
    {
      id: 'tme2-u3',
      unitNumber: 3,
      title: 'التوازن الكيميائي والعوامل الحركية',
      description: 'مفهوم التفاعل العكوس والتام، كسر التفاعل، وثابت التوازن Kc، وتأثير درجة الحرارة والتركيز.',
      isImportantInBac: false,
      lessons: [
        { id: 'tme2-l5', title: 'التفاعلات التامة وغير التامة وثابت التوازن الكيميائي Kc', keyConcepts: ['كسر التفاعل Qr', 'حالة التوازن الديناميكي Qr,eq = K'] },
        { id: 'tme2-l6', title: 'تأثير العوامل الحركية (درجة الحرارة، التركيز، الوسيط الكيميائي)', keyConcepts: ['سرعة التفاعل', 'طاقة التنشيط وتصادم الجزيئات الفعال'] },
      ],
    },
    {
      id: 'tme2-u4',
      unitNumber: 4,
      title: 'الأمن والسلامة المخبرية والعمليات الصناعية الأساسية',
      description: 'رموز الخطر الكيميائي، تقنيات الفصل بالترشيح، التقطير البسيط، والاستخلاص بالسائل-سائل.',
      isImportantInBac: false,
      lessons: [
        { id: 'tme2-l7', title: 'قواعد الأمن والسلامة في المخابر الكيميائية وقراءة بطاقات البيانات للمواد', keyConcepts: ['رموز الخطر والسمية والقابلية للاشتعال', 'الإسعافات الأولية والتخلص من النفايات'] },
        { id: 'tme2-l8', title: 'تقنيات الفصل الفيزيائي: التقطير البسيط، الاستخلاص بمذيب، والبلورة', keyConcepts: ['درجة الغليان وقابلية الذوبان', 'أنبوب التبريد وحوجلة التقطير'] },
      ],
    },
  ],
};

// 1.5 مواد مشتركة للثانية ثانوي تقني رياضي (2AS)
export const TECH_MATH_COMMON_SUBJECTS_2AS: CurriculumSubject[] = [
  {
    id: 'math_2as',
    name: 'الرياضيات (2AS)',
    coefficient: 6,
    icon: 'Calculator',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: 'm2-u1',
        unitNumber: 1,
        title: 'كثيرات الحدود وعموميات الدوال والاشتقاقية',
        description: 'جذور كثير حدود، تحليل بالقسمة الإقليدية ومخطط هورنر، العدد المشتق ومعادلة المماس.',
        isImportantInBac: false,
        lessons: [
          { id: 'm2-l1', title: 'كثيرات الحدود من الدرجة الثانية والثالثة وتحليلها والجذور', keyConcepts: ['المميز دلتا Delta', 'القسمة الإقليدية وهورنر'] },
          { id: 'm2-l2', title: 'الاشتقاقية: العدد المشتق والتقريب التآلفي ومعادلة المماس للمنحني', keyConcepts: ['f\'(x0) = lim (f(x)-f(x0))/(x-x0)', 'y = f\'(x0)(x-x0) + f(x0)'] },
          { id: 'm2-l3', title: 'مشتقات الدوال المألوفة ودراسة اتجاه التغير ونقاط الانعطاف', keyConcepts: ['مشتقة الجداء والكسر والمقلوب', 'إشارة المشتقة f\'(x) وجدول التغيرات'] },
        ],
      },
      {
        id: 'm2-u2',
        unitNumber: 2,
        title: 'النهايات والسلوك التقاربي للمنحنيات البيانية',
        description: 'نهايات الدوال عند اللانهاية ونقاط الانعدام، المستقيمات المقاربة، وإزالة حالات عدم التعيين.',
        isImportantInBac: false,
        lessons: [
          { id: 'm2-l4', title: 'نهاية دالة عددية وحالات عدم التعيين الأربع وطرق إزالتها', keyConcepts: ['حالات عدم التعيين', 'إزالة عدم التعيين بالتحليل والمرافق والعدد المشتق'] },
          { id: 'm2-l5', title: 'المستقيم المقارب المائل، الأفقي والشاقولي ودراسة الوضع النسبي', keyConcepts: ['المستقيم y = ax + b مقارب مائل إذا كانت lim [f(x)-(ax+b)] = 0', 'إشارة الفرق'] },
        ],
      },
      {
        id: 'm2-u3',
        unitNumber: 3,
        title: 'المتتاليات العددية (الحسابية والهندسية)',
        description: 'توليد متتالية، اتجاه التغير، المتتاليات الحسابية والهندسية، وحساب المجاميع.',
        isImportantInBac: false,
        lessons: [
          { id: 'm2-l6', title: 'المتتالية الحسابية: الأساس، عبارة الحد العام والمجموع', keyConcepts: ['Un = U0 + n*r أو Un = Up + (n-p)*r', 'مجموع حدود متتابعة'] },
          { id: 'm2-l7', title: 'المتتالية الهندسية: الأساس، عبارة الحد العام ومجموع الحدود المتتابعة', keyConcepts: ['Vn = V0 * q^n', 'Sn = V0 * (1 - q^n)/(1 - q)'] },
        ],
      },
      {
        id: 'm2-u4',
        unitNumber: 4,
        title: 'الجداء السلمي في المستوي وتطبيقاته',
        description: 'التعريف الشعاعي والتحليلي للجداء السلمي، مبرهنة المتوسط، ومعادلة دائرة ومستقيم.',
        isImportantInBac: false,
        lessons: [
          { id: 'm2-l8', title: 'العبارة التحليلية للجداء السلمي في معلم متعامد ومتجانس', keyConcepts: ['u.v = x*x\' + y*y\'', 'شرط التعامد u.v = 0'] },
          { id: 'm2-l9', title: 'مبرهنة المتوسط وحساب الأطوال ومعادلة الدائرة في المستوي', keyConcepts: ['مبرهنة الكاشي Al-Kashi', 'معادلة الدائرة (x-a)^2 + (y-b)^2 = R^2'] },
        ],
      },
      {
        id: 'm2-u5',
        unitNumber: 5,
        title: 'الزوايا الموجهة وحساب المثلثات والتحويلات النقطية',
        description: 'الدائرة المثلثية، الزوايا الموجهة والقياس الرئيسي، والتحاكي والدوران والانسحاب.',
        isImportantInBac: false,
        lessons: [
          { id: 'm2-l10', title: 'الزوايا الموجهة وحساب المثلثات ودساتير الجمع والتحويل', keyConcepts: ['cos(a+b) و sin(a+b)', 'حل المعادلات المثلثية cos x = a'] },
          { id: 'm2-l11', title: 'التحويلات النقطية في المستوي (الانسحاب، التحاكي، الدوران)', keyConcepts: ['الخواص المميزة لكل تحويل', 'صورة نقطة ومستقيم ودائرة'] },
        ],
      },
    ],
  },
  {
    id: 'phys_2as',
    name: 'العلوم الفيزيائية والكيميائية (2AS)',
    coefficient: 5,
    icon: 'Atom',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: 'p2-u1',
        unitNumber: 1,
        title: 'مقاربة كيفية لطاقة جملة وانحفاظها والعمل الميكانيكي',
        description: 'أشكال الطاقة، أنماط التحويل، الحصيلة الطاقوية، ومعادلة انحفاظ الطاقة.',
        isImportantInBac: false,
        lessons: [
          { id: 'p2-l1', title: 'أشكال الطاقة وأنماط التحويل والحصيلة الطاقوية للجملة', keyConcepts: ['الطاقة الحركية Ec', 'الطاقة الكامنة Ep', 'التحويل الميكانيكي W والحراري Q'] },
          { id: 'p2-l2', title: 'عمل قوة ثابتة ومفهوم الاستطاعة المتوسطة واللحظية', keyConcepts: ['W(F) = F * AB * cos(alpha)', 'العمل المحرك والمقاوم'] },
        ],
      },
      {
        id: 'p2-u2',
        unitNumber: 2,
        title: 'العمل والطاقة الحركية (الحركة الانسحابية والدورانية)',
        description: 'مبرهنة الطاقة الحركية، عبارة الطاقة الحركية لجسم في حركة انسحابية أو دورانية.',
        isImportantInBac: false,
        lessons: [
          { id: 'p2-l3', title: 'الطاقة الحركية لجسم صلب في حركة انسحابية وتطبيق مبرهنة الطاقة', keyConcepts: ['Ec = (1/2)*m*v^2', 'Delta Ec = مجموع أعمال القوى الخارجية'] },
          { id: 'p2-l4', title: 'الطاقة الحركية لجسم صلب في حركة دورانية حول محور ثابت', keyConcepts: ['عزم العطالة J_Delta', 'Ec = (1/2)*J_Delta*omega^2'] },
        ],
      },
      {
        id: 'p2-u3',
        unitNumber: 3,
        title: 'الطاقة الكامنة (الثقالية والمرونية) والطاقة الداخلية',
        description: 'عمل قوة الثقل، الطاقة الكامنة الثقالية Epp، نابض مرن Epe، والتحويل الحراري Q.',
        isImportantInBac: false,
        lessons: [
          { id: 'p2-l5', title: 'الطاقة الكامنة الثقالية Epp وعمل قوة الثقل والطاقة الميكانيكية E', keyConcepts: ['Epp = m*g*z', 'انحفاظ الطاقة الميكانيكية E = Ec + Epp'] },
          { id: 'p2-l6', title: 'الطاقة الكامنة المرونية لنابض حلزوني Epe ومقدار الاستطالة', keyConcepts: ['Epe = (1/2)*k*x^2', 'ثابت مرونة النابض k'] },
          { id: 'p2-l7', title: 'الطاقة الداخلية والتحويل الحراري والسعة الحرارية الكتلية c', keyConcepts: ['Q = m*c*(T2 - T1)', 'المسعر الحراري والتوازن الحراري'] },
        ],
      },
      {
        id: 'p2-u4',
        unitNumber: 4,
        title: 'الناقلية والمحاليل الشاردية والمغناطيسية',
        description: 'قياس الناقلية الكهربائية G وقانون كولروش، والحقل المغناطيسي وقانون لابلاس.',
        isImportantInBac: false,
        lessons: [
          { id: 'p2-l8', title: 'قياس الناقلية G والناقلية النوعية sigma وقانون كولروش للمحاليل', keyConcepts: ['G = I/U = k*sigma', 'sigma = مجموع lambda_i * [X_i]'] },
          { id: 'p2-l9', title: 'الحقل المغناطيسي وتجربة أورستد وقوة لابلاس الكهرومغناطيسية', keyConcepts: ['شعاع الحقل المغناطيسي B', 'قوة لابلاس F = I * L * B * sin(theta)'] },
        ],
      },
    ],
  },
  {
    id: 'arab_2as',
    name: 'اللغة العربية وآدابها (2AS)',
    coefficient: 3,
    icon: 'BookOpen',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: 'ar2-u1',
        unitNumber: 1,
        title: 'الأدب في العصر العباسي الأول (عصر التجديد والازدهار)',
        description: 'شعر اللهو والمجون والرد عليه بالزهد (أبو نواس، أبو العتاهية)، وتطور الأغراض الشعرية.',
        isImportantInBac: false,
        lessons: [
          { id: 'ar2-l1', title: 'النزعة العقلية وشعر التجديد عند شعراء العصر العباسي', keyConcepts: ['أبو تمام، بشار بن برد، النزعة العقلية والمجاز'] },
          { id: 'ar2-l2', title: 'شعر الزهد والحكمة عند أبي العتاهية والدعوة إلى الإصلاح', keyConcepts: ['الزهد، التوبة، معاني الموعظة والتذكير'] },
        ],
      },
      {
        id: 'ar2-u2',
        unitNumber: 2,
        title: 'النثر العلمي والنثر الفني والحركة العلمية في الحضارة الإسلامية',
        description: 'رسائل الجاحظ، ابن المقفع، وكليلة ودمنة، وخصائص الأسلوب العلمي المتأدب.',
        isImportantInBac: false,
        lessons: [
          { id: 'ar2-l3', title: 'الجاحظ وخصائص النثر العلمي المتأدب وأسلوب الاستطراد', keyConcepts: ['كتاب الحيوان والبيان والتبيين', 'الدقة والمصطلح العلمي'] },
        ],
      },
    ],
  },
  {
    id: 'french_2as',
    name: 'اللغة الفرنسية (2AS)',
    coefficient: 2,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: 'fr2-u1',
        unitNumber: 1,
        title: 'Le discours d’un fait réel et l’explication scientifique',
        description: 'تقديم وشرح الظواهر العلمية، تقنيات التفسير (procédés explicatifs)، والترقيم الموضوعي.',
        isImportantInBac: false,
        lessons: [
          { id: 'fr2-l1', title: 'Les procédés explicatifs dans le texte vulgarisé', keyConcepts: ['Définition, Illustration, Reformulation', 'Neutralité de l’énonciateur'] },
        ],
      },
      {
        id: 'fr2-u2',
        unitNumber: 2,
        title: 'Le plaidoyer et le réquisitoire (النص الحجاجي والمرافعة)',
        description: 'أساليب الإقناع، الحجج المنطقية، ومواقف التأييد والمعارضة في القضايا الاجتماعية.',
        isImportantInBac: false,
        lessons: [
          { id: 'fr2-l2', title: 'La visée argumentative: Défendre ou dénoncer une cause', keyConcepts: ['Lexique appréciatif/dépréciatif', 'Arguments et contre-arguments'] },
        ],
      },
    ],
  },
  {
    id: 'english_2as',
    name: 'اللغة الإنجليزية (2AS)',
    coefficient: 2,
    icon: 'Languages',
    color: 'text-violet-600 dark:text-violet-400',
    bgLight: 'bg-violet-50 dark:bg-violet-950/40',
    units: [
      {
        id: 'en2-u1',
        unitNumber: 1,
        title: 'Signs of the Time & Technology Innovation',
        description: 'التطور التكنولوجي، الذكاء الاصطناعي، وسائل التواصل الحديثة وأثرها على الإنسان.',
        isImportantInBac: false,
        lessons: [
          { id: 'en2-l1', title: 'Technology and scientific progress vocabulary and passive voice', keyConcepts: ['Cause & Effect (Due to, Because of)', 'Present & Past Passive'] },
        ],
      },
      {
        id: 'en2-u2',
        unitNumber: 2,
        title: 'Make Peace & Conflict Resolution',
        description: 'حل النزاعات، المنظمات الإنسانية (UN, Red Crescent)، ونشر ثقافة التسامح.',
        isImportantInBac: false,
        lessons: [
          { id: 'en2-l2', title: 'Conditionals and modal verbs for deduction and advice', keyConcepts: ['Type 1 & Type 2 Conditionals', 'Should, Ought to, Must'] },
        ],
      },
    ],
  },
];

// ==========================================
// 2. السنة الأولى ثانوي (1AS) - جذع مشترك علوم وتكنولوجيا
// ==========================================
export const SECONDARY_1AS_SCI_TECH_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'math_1as',
    name: 'الرياضيات',
    coefficient: 5,
    icon: 'Calculator',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: 'm1-u1',
        unitNumber: 1,
        title: 'المحور 1: الأعداد والحساب',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l1', title: 'المجموعات الأساسية للأعداد (N, Z, D, Q, R)', keyConcepts: [] },
          { id: 'm1-l2', title: 'الأعداد الأولية والتحليل إلى جداء عوامل أولية (PGCD و PPCM)', keyConcepts: [] },
          { id: 'm1-l3', title: 'القوى الصحيحة والجذور التربيعية والتبسيط', keyConcepts: [] },
          { id: 'm1-l4', title: 'الكتابة العلمية والمدور ورتبة مقدار', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u2',
        unitNumber: 2,
        title: 'المحور 2: الترتيب، المجالات، والقيمة المطلقة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l5', title: 'المتباينات والترتيب في R والحصر', keyConcepts: [] },
          { id: 'm1-l6', title: 'المجالات وتقاطعها واتحادها', keyConcepts: [] },
          { id: 'm1-l7', title: 'القيمة المطلقة والمسافة وحل معادلات ومتراجحات تتضمن قيمة مطلقة', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u3',
        unitNumber: 3,
        title: 'المحور 3: عموميات على الدوال',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l8', title: 'مفهوم الدالة، مجموعة التعريف، التمثيل البياني، والسوابق والصور', keyConcepts: [] },
          { id: 'm1-l9', title: 'اتجاه تغير دالة، جدول التغيرات، والقيم الحدية', keyConcepts: [] },
          { id: 'm1-l10', title: 'شفعية دالة (الدالة الزوجية والدالة الفردية)', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u4',
        unitNumber: 4,
        title: 'المحور 4: الدوال المرجعية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l11', title: 'الدالة التآلفية والدالة مربع (x²)', keyConcepts: [] },
          { id: 'm1-l12', title: 'الدالة مقلوب (1/x) والدالة الجذر التربيعي (√x)', keyConcepts: [] },
          { id: 'm1-l13', title: 'الدوال المثلثية (cos x و sin x) والدائرة المثلثية', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u5',
        unitNumber: 5,
        title: 'المحور 5: العبارات الجبرية، المعادلات والمتراجحات',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l14', title: 'الشكل النموذجي لثلاثي الحدود من الدرجة الثانية', keyConcepts: [] },
          { id: 'm1-l15', title: 'حل المعادلات والمتراجحات من الدرجة الأولى والثانية جبرياً وبيانياً (جدول الإشارة)', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u6',
        unitNumber: 6,
        title: 'المحور 6: الحساب الشعاعي والهندسة التحليلية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l16', title: 'تساوي شعاعين، مجموع شعاعين، وضرب شعاع بعدد حقيقي', keyConcepts: [] },
          { id: 'm1-l17', title: 'الارتباط الخطي لشعاعين واستقامية ثلاث نقط وتوازي مستقيمين', keyConcepts: [] },
          { id: 'm1-l18', title: 'معادلة مستقيم، معامل التوجيه، وشعاع التوجيه', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u7',
        unitNumber: 7,
        title: 'المحور 7: الهندسة المستوية والهندسة في الفضاء',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l19', title: 'المثلثات المتقايسة والمثلثات المتشابهة والتحويلات النقطية', keyConcepts: [] },
          { id: 'm1-l20', title: 'الهندسة في الفضاء: المستقيمات والمستويات في الفضاء، التوازي والتعامد', keyConcepts: [] },
        ],
      },
      {
        id: 'm1-u8',
        unitNumber: 8,
        title: 'المحور 8: الإحصاء',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'm1-l21', title: 'السلاسل الإحصائية المستمرة (الفئات)، التكرارات، التواترات، المدرج التكراري، مؤشرات الموقع والتشتت (الوسط الحسابي، الوسيط، المنوال، المدى، الانحراف المعياري)', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'phys_1as',
    name: 'العلوم الفيزيائية والتكنولوجيا',
    coefficient: 4,
    icon: 'Atom',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: 'p1-u1',
        unitNumber: 1,
        title: 'المجال 1: المادة وتحولاتها',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'p1-l1', title: 'بنية وهندسة أفراد بعض الأنواع الكيميائية (نموذج الذرة، التوزيع الإلكتروني، النظائر، الجدول الدوري المبسط، تمثيل لويس، نموذج جيليسبي)', keyConcepts: [] },
          { id: 'p1-l2', title: 'القوى والحركات المستقيمة (مبدأ العطالة، خصائص شعاع السرعة وتغير السرعة في الحركات المستقيمة)', keyConcepts: [] },
          { id: 'p1-l3', title: 'القوى والحركات المنحنية (الحركة الدائرية المنتظمة وحركة القذيفة)', keyConcepts: [] },
        ],
      },
      {
        id: 'p1-u2',
        unitNumber: 2,
        title: 'المجال 2: الميكانيك',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'p1-l4', title: 'الحركة والقوة والمرجع (مبدأ الفعلين المتبادلين، التماسك في المادة وفي الفضاء)', keyConcepts: [] },
          { id: 'p1-l5', title: 'دافعة أرخميدس في السوائل والغازات', keyConcepts: [] },
        ],
      },
      {
        id: 'p1-u3',
        unitNumber: 3,
        title: 'المجال 3: الظواهر الضوئية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'p1-l6', title: 'انكسار الضوء وقوانين ديكارت، الانعكاس الكلي، وتبدد الضوء الأبيض عبر الموشور', keyConcepts: [] },
          { id: 'p1-l7', title: 'أطياف الإصدار وأطياف الامتصاص وتطبيقاتها الفلكية', keyConcepts: [] },
        ],
      },
      {
        id: 'p1-u4',
        unitNumber: 4,
        title: 'المجال 4: الكيمياء الكمية (المقاربة الكمية لتفاعل كيميائي)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'p1-l8', title: 'كمية المادة (المول، الكتلة المولية، الحجم المولي، التركيز المولي والكتلي، التمديد)', keyConcepts: [] },
          { id: 'p1-l9', title: 'جدول تقدم التفاعل الكيميائي، المتفاعل المحد، وحصيلة المادة', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'sci_1as',
    name: 'علوم الطبيعة والحياة',
    coefficient: 4,
    icon: 'Dna',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: 's1-u1',
        unitNumber: 1,
        title: 'المجال 1: استعمال المادة وتحويل الطاقة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 's1-l1', title: 'استعمال المادة وتحديد مصدرها (النمو والتجديد الخلوي، آليات النمو عند النبات والحيوان، مصدر المادة الضرورية للتركيب الحيوي)', keyConcepts: [] },
          { id: 's1-l2', title: 'تحويل الطاقة الكيميائية الكامنة في الأغذية (التنفس والتخمر)', keyConcepts: [] },
        ],
      },
      {
        id: 's1-u2',
        unitNumber: 2,
        title: 'المجال 2: تحويل المادة وتدفق الطاقة في نظام بيئي',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 's1-l3', title: 'دخول الطاقة الضوئية في العالم الحي (التركيب الضوئي، الثغور الورقية، اليخضور، أطياف الامتصاص)', keyConcepts: [] },
        ],
      },
      {
        id: 's1-u3',
        unitNumber: 3,
        title: 'المجال 3: تحسين إنتاج الكتلة الحيوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 's1-l4', title: 'تأثير العوامل الترابية والمناخية على إنتاج الكتلة الحيوية', keyConcepts: [] },
          { id: 's1-l5', title: 'العوامل الداخلية (الوراثية) وتحسين السلالات والتهجين والانتقاء والانتقال من التكاثر الجنسي إلى الخضري (الافتسال الدقيق، زراعة المرستيم)', keyConcepts: [] },
        ],
      },
      {
        id: 's1-u4',
        unitNumber: 4,
        title: 'المجال 4: وحدة العضوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 's1-l6', title: 'استجابة العضوية للجهد العضلي (التنسيق العصبي والهرموني، الوتيرة القلبية والتنفسية)', keyConcepts: [] },
          { id: 's1-l7', title: 'التحكم العصبي (البنية التشريحية للأعصاب، السيالة العصبية، المشبك)', keyConcepts: [] },
          { id: 's1-l8', title: 'التحكم الهرموني (مفهوم الهرمون والغدة الصماء، التنظيم الهرموني للدورة الجنسية عند الأنثى)', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'arab_1as',
    name: 'اللغة العربية وآدابها',
    coefficient: 3,
    icon: 'BookOpen',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: 'ar1-u1',
        unitNumber: 1,
        title: 'المحاور الأدبية (عصور الأدب)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'ar1-l1', title: 'الشعر الجاهلي (الفروسية، الكرم، وصف الطبيعة، الحماسة)', keyConcepts: [] },
          { id: 'ar1-l2', title: 'النثر في العصر الجاهلي (الأمثال والحكم، الوصايا)', keyConcepts: [] },
          { id: 'ar1-l3', title: 'الأدب في صدر الإسلام (تأثير القرآن الكريم في الشعر والنثر، الخطابة في صدر الإسلام)', keyConcepts: [] },
          { id: 'ar1-l4', title: 'الأدب في العصر الأموي (الشعر السياسي، الغزل، النقائض)', keyConcepts: [] },
        ],
      },
      {
        id: 'ar1-u2',
        unitNumber: 2,
        title: 'القواعد والبلاغة والعروض',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'ar1-l5', title: 'بناء الفعل الماضي والمضارع والأمر، رفع الفعل المضارع ونصبه وجزمه', keyConcepts: [] },
          { id: 'ar1-l6', title: 'المبتدأ والخبر، كان وأخواتها، إن وأخواتها، أفعال المقاربة والرجاء والشروع', keyConcepts: [] },
          { id: 'ar1-l7', title: 'المفعول لأجله، المفعول المطلق، الحال، التمييز، اسم الفاعل واسم المفعول', keyConcepts: [] },
          { id: 'ar1-l8', title: 'البلاغة: التشبيه وأركانه، الاستعارة المكنية والتصريحية، الكناية، الطباق والمقابلة والجناس والسجع', keyConcepts: [] },
          { id: 'ar1-l9', title: 'العروض: الكتابة العروضية والتفعيلات والبحور الأساسية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'hg_1as_sci',
    name: 'التاريخ والجغرافيا',
    coefficient: 2,
    icon: 'Globe',
    color: 'text-orange-600 dark:text-orange-400',
    bgLight: 'bg-orange-50 dark:bg-orange-950/40',
    units: [
      {
        id: 'hg1s-u1',
        unitNumber: 1,
        title: 'الوحدة 1 (تاريخ): العالم الإسلامي (1453م - 1914م)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hg1s-l1', title: 'المجال الجغرافي والسياسي والبنية الحضارية للعالم الإسلامي وعلاقاته الخارجية', keyConcepts: [] },
        ],
      },
      {
        id: 'hg1s-u2',
        unitNumber: 2,
        title: 'الوحدة 2 (تاريخ): الجزائر في العصر الحديث (1515م - 1830م)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hg1s-l2', title: 'نشأة الدولة الجزائرية الحديثة، التنظيم الإداري والعسكري، وعلاقاتها الخارجية', keyConcepts: [] },
        ],
      },
      {
        id: 'hg1s-u3',
        unitNumber: 3,
        title: 'الوحدة 3 (تاريخ): التحولات الكبرى في أوروبا (1453م - 1914م)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hg1s-l3', title: 'النهضة الأوروبية، الإصلاح الديني، الكشوفات الجغرافية، والثورة الصناعية', keyConcepts: [] },
        ],
      },
      {
        id: 'hg1s-u4',
        unitNumber: 4,
        title: 'الوحدة 4 (جغرافيا): أدوات الجغرافيا',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hg1s-l4', title: 'الخرائط، الإحداثيات، الأشكال البيانية، والجداول الإحصائية', keyConcepts: [] },
        ],
      },
      {
        id: 'hg1s-u5',
        unitNumber: 5,
        title: 'الوحدة 5 (جغرافيا): البيئات المتنوعة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hg1s-l5', title: 'البيئة الحارة، المعتدلة، والباردة وتأقلم الإنسان معها', keyConcepts: [] },
        ],
      },
      {
        id: 'hg1s-u6',
        unitNumber: 6,
        title: 'الوحدة 6 (جغرافيا): المخاطر الطبيعية الكبرى',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hg1s-l6', title: 'الزلازل، البراكين، الفيضانات، الجفاف والتصحر، وطرق الوقاية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'isl_1as_sci',
    name: 'العلوم الإسلامية',
    coefficient: 2,
    icon: 'Compass',
    color: 'text-emerald-700 dark:text-emerald-300',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/30',
    units: [
      {
        id: 'isl1s-u1',
        unitNumber: 1,
        title: 'من هدي القرآن الكريم والسنة النبوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'isl1s-l1', title: 'عناية الإسلام بالصحة الجسمية والنفسية، ومن دلائل قدرة الله', keyConcepts: [] },
          { id: 'isl1s-l2', title: 'المؤمن القوي والتنافس في الخير', keyConcepts: [] },
        ],
      },
      {
        id: 'isl1s-u2',
        unitNumber: 2,
        title: 'العقيدة والعبادات',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'isl1s-l3', title: 'التوحيد وأقسامه، وأحكام ومقاصد الطهارة والصلاة والزكاة والصيام', keyConcepts: [] },
        ],
      },
      {
        id: 'isl1s-u3',
        unitNumber: 3,
        title: 'السيرة النبوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'isl1s-l4', title: 'الدعوة في مكة، الهجرة وبناء الدولة في المدينة، ومن غزوات النبي', keyConcepts: [] },
        ],
      },
      {
        id: 'isl1s-u4',
        unitNumber: 4,
        title: 'المعاملات والأخلاق',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'isl1s-l5', title: 'بر الوالدين، الأمانة والصدق، والنهي عن الغش والربا', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'fr_1as_sci',
    name: 'اللغة الفرنسية',
    coefficient: 2,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: 'fr1s-u1',
        unitNumber: 1,
        title: "Projet 1: Réaliser une campagne d'information (Le texte explicatif)",
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'fr1s-l1', title: "Les procédés explicatifs, l'objectivité et le présent de vérité générale", keyConcepts: [] },
        ],
      },
      {
        id: 'fr1s-u2',
        unitNumber: 2,
        title: 'Projet 2: Rédiger une lettre ouverte à une autorité (Le texte argumentatif)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'fr1s-l2', title: 'Structure de la lettre ouverte, thèse, arguments et articulateurs logiques', keyConcepts: [] },
        ],
      },
      {
        id: 'fr1s-u3',
        unitNumber: 3,
        title: 'Projet 3: Écrire une petite biographie romancée / Fait divers',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'fr1s-l3', title: 'Les temps du récit (imparfait / passé simple / passé composé) et la structure du fait divers', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'en_1as_sci',
    name: 'اللغة الإنجليزية',
    coefficient: 2,
    icon: 'Globe',
    color: 'text-violet-600 dark:text-violet-400',
    bgLight: 'bg-violet-50 dark:bg-violet-950/40',
    units: [
      {
        id: 'en1s-u1',
        unitNumber: 1,
        title: 'Unit 1: Getting Through',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1s-l1', title: 'Intercultural exchanges, computing, and formal/informal letters & emails', keyConcepts: [] },
          { id: 'en1s-l2', title: 'Expressing frequency, obligation, and ability', keyConcepts: [] },
        ],
      },
      {
        id: 'en1s-u2',
        unitNumber: 2,
        title: 'Unit 2: Once Upon a Time',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1s-l3', title: 'Literary genres, storytelling, and book reviews (Past Simple & Past Continuous, relative pronouns)', keyConcepts: [] },
        ],
      },
      {
        id: 'en1s-u3',
        unitNumber: 3,
        title: 'Unit 3: Our Findings Show',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1s-l4', title: 'Conducting surveys, interpreting graphs, and reporting results (Reported Speech)', keyConcepts: [] },
        ],
      },
      {
        id: 'en1s-u4',
        unitNumber: 4,
        title: 'Unit 4: Eureka!',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1s-l5', title: 'Famous inventions, discoveries, and scientific progress (Prepositions, comparatives)', keyConcepts: [] },
        ],
      },
      {
        id: 'en1s-u5',
        unitNumber: 5,
        title: 'Unit 5: Back to Nature',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1s-l6', title: 'Pollution, climate change, and protecting the environment (Conditional types 0, 1, 2)', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'info_1as_sci',
    name: 'المعلوماتية',
    coefficient: 2,
    icon: 'Cpu',
    color: 'text-slate-600 dark:text-slate-300',
    bgLight: 'bg-slate-50 dark:bg-slate-900/40',
    units: [
      {
        id: 'inf1s-u1',
        unitNumber: 1,
        title: 'تجميع الحاسوب ومكوناته ونظام التشغيل',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'inf1s-l1', title: 'تجميع الحاسوب ومكوناته المادية والبرمجية ونظام التشغيل', keyConcepts: [] },
        ],
      },
      {
        id: 'inf1s-u2',
        unitNumber: 2,
        title: 'الشبكات المعلوماتية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'inf1s-l2a', title: 'مفهوم الشبكة المعلوماتية وتصنيفاتها (LAN, MAN, WAN)', keyConcepts: [] },
          { id: 'inf1s-l2b', title: 'مكونات الشبكة، وسائط النقل، وبروتوكول TCP/IP وعنوان IP', keyConcepts: [] },
          { id: 'inf1s-l2c', title: 'شبكة الإنترنت، خدماتها، وأمن المعلومات وحماية البيانات', keyConcepts: [] },
        ],
      },
      {
        id: 'inf1s-u3',
        unitNumber: 3,
        title: 'الخوارزميات والمخططات الانسيابية وأساسيات البرمجة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'inf1s-l3', title: 'الخوارزميات والمخططات الانسيابية (Organigrammes) وأساسيات البرمجة', keyConcepts: [] },
        ],
      },
      {
        id: 'inf1s-u4',
        unitNumber: 4,
        title: 'المكتبية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'inf1s-l4', title: 'معالج النصوص', keyConcepts: [] },
          { id: 'inf1s-l5', title: 'الجداول الإلكترونية', keyConcepts: [] },
          { id: 'inf1s-l6', title: 'العروض التقديمية', keyConcepts: [] },
        ],
      },
    ],
  },
];

// ==========================================
// 3. السنة الأولى ثانوي (1AS) - جذع مشترك آداب
// ==========================================
export const SECONDARY_1AS_LITERATURE_SUBJECTS: CurriculumSubject[] = [
  {
    id: 'arab_1as_lit',
    name: 'اللغة العربية وآدابها',
    coefficient: 5,
    icon: 'BookOpen',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: 'arl1-u1',
        unitNumber: 1,
        title: 'المحاور الأدبية (عصور الأدب)',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'arl1-l1',
            title: 'العصر الجاهلي: الشعر الجاهلي (الفروسية، الكرم، وصف الطبيعة، الحماسة، المعلقات) والنثر الجاهلي (الأمثال والحكم، الوصايا، الخطابة)',
            keyConcepts: [],
          },
          {
            id: 'arl1-l2',
            title: 'عصر صدر الإسلام: أثر القرآن الكريم والحديث الشريف في الشعر والنثر، شعر الدعوة والفتوحات، الخطابة في صدر الإسلام',
            keyConcepts: [],
          },
          {
            id: 'arl1-l3',
            title: 'العصر الأموي: الشعر السياسي، الغزل العذري والغزل الصريح، النقائض، الخطابة والرسائل الديوانية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'arl1-u2',
        unitNumber: 2,
        title: 'القواعد اللغوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'arl1-l4',
            title: 'بناء الفعل الماضي والمضارع والأمر، إعراب الفعل المضارع، المبتدأ والخبر، النواسخ (كان وأخواتها، إن وأخواتها، كاد وأخواتها)، المفاعيل، الحال، التمييز، المستثنى، المنادى، المشتقات والمصادر',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'arl1-u3',
        unitNumber: 3,
        title: 'البلاغة والعروض',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'arl1-l5',
            title: 'التشبيه، الاستعارة، الكناية، المجاز المرسل، المحسنات البديعية (الطباق، المقابلة، الجناس، السجع)، الخبر والإنشاء، الكتابة العروضية والتفعيلات والبحور الشعرية الأساسية',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'hist_1as_lit',
    name: 'التاريخ والجغرافيا',
    coefficient: 3,
    icon: 'Compass',
    color: 'text-amber-600 dark:text-amber-400',
    bgLight: 'bg-amber-50 dark:bg-amber-950/40',
    units: [
      {
        id: 'hl1-u1',
        unitNumber: 1,
        title: 'الوحدة 1 (تاريخ): العالم الإسلامي (1453م - 1914م)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hl1-l1', title: 'المجال الجغرافي والسياسي والبنية الحضارية للعالم الإسلامي وعلاقاته الخارجية', keyConcepts: [] },
        ],
      },
      {
        id: 'hl1-u2',
        unitNumber: 2,
        title: 'الوحدة 2 (تاريخ): الجزائر في العصر الحديث (1515م - 1830م)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hl1-l2', title: 'نشأة الدولة الجزائرية الحديثة، التنظيم الإداري والعسكري، وعلاقاتها الخارجية', keyConcepts: [] },
        ],
      },
      {
        id: 'hl1-u3',
        unitNumber: 3,
        title: 'الوحدة 3 (تاريخ): التحولات الكبرى في أوروبا (1453م - 1914م)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hl1-l3', title: 'النهضة الأوروبية، الإصلاح الديني، الكشوفات الجغرافية، والثورة الصناعية', keyConcepts: [] },
        ],
      },
      {
        id: 'hl1-u4',
        unitNumber: 4,
        title: 'الوحدة 4 (جغرافيا): أدوات الجغرافيا',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hl1-l4', title: 'الخرائط، الإحداثيات، الأشكال البيانية، والجداول الإحصائية', keyConcepts: [] },
        ],
      },
      {
        id: 'hl1-u5',
        unitNumber: 5,
        title: 'الوحدة 5 (جغرافيا): البيئات المتنوعة',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hl1-l5', title: 'البيئة الحارة، المعتدلة، والباردة وتأقلم الإنسان معها', keyConcepts: [] },
        ],
      },
      {
        id: 'hl1-u6',
        unitNumber: 6,
        title: 'الوحدة 6 (جغرافيا): المخاطر الطبيعية الكبرى',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'hl1-l6', title: 'الزلازل، البراكين، الفيضانات، الجفاف والتصحر، وطرق الوقاية', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'isl_1as_lit',
    name: 'العلوم الإسلامية',
    coefficient: 2,
    icon: 'GraduationCap',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: 'is1-u1',
        unitNumber: 1,
        title: 'من هدي القرآن الكريم والسنة النبوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'is1-l1', title: 'عناية الإسلام بالصحة الجسمية والنفسية، ومن دلائل قدرة الله', keyConcepts: [] },
          { id: 'is1-l2', title: 'المؤمن القوي والتنافس في الخير', keyConcepts: [] },
        ],
      },
      {
        id: 'is1-u2',
        unitNumber: 2,
        title: 'العقيدة والعبادات',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'is1-l3', title: 'التوحيد وأقسامه، وأحكام ومقاصد الطهارة والصلاة والزكاة والصيام', keyConcepts: [] },
        ],
      },
      {
        id: 'is1-u3',
        unitNumber: 3,
        title: 'السيرة النبوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'is1-l4', title: 'الدعوة في مكة، الهجرة وبناء الدولة في المدينة، ومن غزوات النبي', keyConcepts: [] },
        ],
      },
      {
        id: 'is1-u4',
        unitNumber: 4,
        title: 'المعاملات والأخلاق',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'is1-l5', title: 'بر الوالدين، الأمانة والصدق، والنهي عن الغش والربا', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'fr_1as_lit',
    name: 'اللغة الفرنسية',
    coefficient: 3,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: 'fr1-u1',
        unitNumber: 1,
        title: "Projet 1: Réaliser une campagne d'information (Le texte explicatif)",
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'fr1-l1', title: "Les procédés explicatifs, l'objectivité et le présent de vérité générale", keyConcepts: [] },
        ],
      },
      {
        id: 'fr1-u2',
        unitNumber: 2,
        title: 'Projet 2: Rédiger une lettre ouverte à une autorité (Le texte argumentatif)',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'fr1-l2', title: 'Structure de la lettre ouverte, thèse, arguments et articulateurs logiques', keyConcepts: [] },
        ],
      },
      {
        id: 'fr1-u3',
        unitNumber: 3,
        title: 'Projet 3: Écrire une petite biographie romancée / Fait divers',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'fr1-l3', title: 'Les temps du récit (imparfait / passé simple / passé composé) et la structure du fait divers', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'en_1as_lit',
    name: 'اللغة الإنجليزية',
    coefficient: 3,
    icon: 'Globe',
    color: 'text-violet-600 dark:text-violet-400',
    bgLight: 'bg-violet-50 dark:bg-violet-950/40',
    units: [
      {
        id: 'en1-u1',
        unitNumber: 1,
        title: 'Unit 1: Getting Through',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1-l1', title: 'Intercultural exchanges, computing, and formal/informal letters & emails', keyConcepts: [] },
          { id: 'en1-l2', title: 'Expressing frequency, obligation, and ability', keyConcepts: [] },
        ],
      },
      {
        id: 'en1-u2',
        unitNumber: 2,
        title: 'Unit 2: Once Upon a Time',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1-l3', title: 'Literary genres, storytelling, and book reviews (Past Simple & Past Continuous, relative pronouns)', keyConcepts: [] },
        ],
      },
      {
        id: 'en1-u3',
        unitNumber: 3,
        title: 'Unit 3: Our Findings Show',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1-l4', title: 'Conducting surveys, interpreting graphs, and reporting results (Reported Speech)', keyConcepts: [] },
        ],
      },
      {
        id: 'en1-u4',
        unitNumber: 4,
        title: 'Unit 4: Eureka!',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1-l5', title: 'Famous inventions, discoveries, and scientific progress (Prepositions, comparatives)', keyConcepts: [] },
        ],
      },
      {
        id: 'en1-u5',
        unitNumber: 5,
        title: 'Unit 5: Back to Nature',
        description: '',
        isImportantInBac: false,
        lessons: [
          { id: 'en1-l6', title: 'Pollution, climate change, and protecting the environment (Conditional types 0, 1, 2)', keyConcepts: [] },
        ],
      },
    ],
  },
  {
    id: 'math_1as_lit',
    name: 'الرياضيات (برنامج الآداب)',
    coefficient: 2,
    icon: 'Calculator',
    color: 'text-teal-600 dark:text-teal-400',
    bgLight: 'bg-teal-50 dark:bg-teal-950/40',
    units: [
      {
        id: 'ml1-u1',
        unitNumber: 1,
        title: 'المحور 1: الأعداد والحساب',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'ml1-l1',
            title: 'المجموعات الأساسية للأعداد، القواسم والمضاعفات، القوى الصحيحة والجذور التربيعية، الكتابة العلمية والمدور',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'ml1-u2',
        unitNumber: 2,
        title: 'المحور 2: الترتيب، المجالات، والقيمة المطلقة',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'ml1-l2',
            title: 'المتباينات والحصر في R، المجالات، القيمة المطلقة والمسافة',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'ml1-u3',
        unitNumber: 3,
        title: 'المحور 3: عموميات على الدوال والدوال المرجعية',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'ml1-l3',
            title: 'مفهوم الدالة، مجموعة التعريف، التمثيل البياني، جدول التغيرات، الشفعية، الدالة التآلفية، الدالة مربع، الدالة مقلوب',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'ml1-u4',
        unitNumber: 4,
        title: 'المحور 4: المعادلات والمتراجحات من الدرجة الأولى والثانية',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'ml1-l4',
            title: 'الحل الجبري والبياني',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'ml1-u5',
        unitNumber: 5,
        title: 'المحور 5: الإحصاء',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'ml1-l5',
            title: 'السلاسل الإحصائية، التكرارات والتواترات، التمثيلات البيانية، مؤشرات الموقع والتشتت',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'phys_1as_lit',
    name: 'العلوم الفيزيائية والتكنولوجيا (الثقافة العلمية - آداب)',
    coefficient: 2,
    icon: 'Atom',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: 'pl1-u1',
        unitNumber: 1,
        title: 'المجال 1: الماء والطبيعة',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'pl1-l1',
            title: 'الماء في الطبيعة، معالجة المياه، المحاليل المائية والتركيز',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'pl1-u2',
        unitNumber: 2,
        title: 'المجال 2: الضوء والرؤية',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'pl1-l2',
            title: 'انتشار الضوء، الانكسار، العين والرؤية، الألوان والأطياف',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'pl1-u3',
        unitNumber: 3,
        title: 'المجال 3: الإنسان والطاقة',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'pl1-l3',
            title: 'أشكال الطاقة، التحويلات الطاقوية، ترشيد استهلاك الطاقة',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
  {
    id: 'sci_1as_lit',
    name: 'علوم الطبيعة والحياة (الثقافة العلمية - آداب)',
    coefficient: 2,
    icon: 'Dna',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
    units: [
      {
        id: 'sl1-u1',
        unitNumber: 1,
        title: 'المجال 1: التغذية والصحة',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'sl1-l1',
            title: 'الأغذية والهضم، التوازن الغذائي وأمراض سوء التغذية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'sl1-u2',
        unitNumber: 2,
        title: 'المجال 2: التنسيق الوظيفي في العضوية',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'sl1-l2',
            title: 'التحكم العصبي، التحكم الهرموني وتنظيم الدورة الجنسية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: 'sl1-u3',
        unitNumber: 3,
        title: 'المجال 3: التكاثر والصحة الإنجابية',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: 'sl1-l3',
            title: 'الوقاية الصحية والوراثة',
            keyConcepts: [],
          },
        ],
      },
    ],
  },
];

