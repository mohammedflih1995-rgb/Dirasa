import type { Cheatsheet } from './cheatsheetTypes';

export const CHEATSHEETS_EXPANSION_B: Cheatsheet[] = [
  // =========================================================================
  // 4AM BEM — وحدات إضافية معمقة لكل مادة (رياضيات، فيزياء، علوم، مدنية)
  // =========================================================================
  {
    id: 'deep-4am-math-geo-functions',
    title: 'الرياضيات 4AM (وحدة 2): الأشعة، الانسحاب، المعالم، الدوران، والهندسة في الفضاء مع أمثلة محلولة',
    subject: 'الرياضيات',
    unit: 'الأشعة والمعالم والدوران (4AM)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/maths/',
    tags: ['بيام', '4AM', 'أشعة', 'معالم', 'مسافة', 'منتصف', 'انسحاب'],
    content: `# الرياضيات 4AM — الأشعة والمعالم والهندسة في الفضاء (مع أمثلة محلولة)

## 1. قوانين المعالم المتعامدة والمتجانسة (سؤال ثابت في BEM!)
- **مركبتا شعاع $\\overrightarrow{AB}$:** $(x_B - x_A \\; ; \\; y_B - y_A)$.
- **إحداثيتا منتصف القطعة $[AB]$:** $M\\left(\\frac{x_A + x_B}{2} \\; ; \\; \\frac{y_A + y_B}{2}\\right)$.
- **المسافة $AB$:** $AB = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}$.
- **شرط متوازي الأضلاع $ABCD$:** $\\overrightarrow{AB} = \\overrightarrow{DC}$ (نفس المركبتين!).

## 2. مثال محلول:
ليكن $A(1, 2)$ و $B(4, 6)$.
- $\\overrightarrow{AB}(4-1; 6-2) = (3; 4)$.
- الطول: $AB = \\sqrt{3^2 + 4^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5$.

## 3. الدالة التآلفية والإحصاء والفضاء
- **معامل توجيه تآلفية $g(x) = ax + b$:** $a = \\frac{g(x_1) - g(x_2)}{x_1 - x_2}$.
- **المتوسط الإحصائي:** $\\bar{x} = \\frac{\\sum n_i x_i}{N}$ | **المجسمات:** حجم الكرة $V = \\frac{4}{3}\\pi R^3$ ، مساحة سطحها $S = 4\\pi R^2$.`,
  },
  {
    id: 'deep-4am-phys-optics-mechanics',
    title: 'الفيزياء 4AM (وحدة 2): الظواهر الضوئية (المرآة، زاوية النظر) + الاحتكاك وتوازن 3 قوى',
    subject: 'العلوم الفيزيائية',
    unit: 'الظواهر الضوئية والميكانيك (4AM)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/physics/',
    tags: ['بيام', '4AM', 'ضوء', 'مرآة مستوية', 'قوانين الانعكاس', 'توازن'],
    content: `# الفيزياء 4AM — الظواهر الضوئية + توازن جسم صلب

## 1. قوانين الانعكاس والصورة في المرآة المستوية
- زاوية الورود تساوي زاوية الانعكاس: **$i = r$**.
- صورة جسم في مرآة مستوية: **افتراضية (وهمية)**، **معتدلة**، **معكوسة جانبياً**، وبُعدها عن المرآة يساوي بُعد الجسم عنها.
- **زاوية النظر $\\alpha$:** كلما اقترب الجسم من العين زادت زاوية النظر $\\alpha$ وظهر أكبر! ($\\tan\\alpha = \\frac{h}{d}$).

## 2. توازن جسم خاضع لثلاث قوى غير متوازية
- تتقاطع حوامل القوى الثلاث في **نقطة واحدة**.
- المجموع الشعاعي للقوى معدوم: **$\\vec{F}_1 + \\vec{F}_2 + \\vec{F}_3 = \\vec{0}$** (المضلع المغلق).
- في **حالة المستوي المائل بدون احتكاك:** القوى هي الثقل $\\vec{P}$، رد فعل السطح $\\vec{R}$، وقوة الشد $\\vec{T}$.`,
  },
  {
    id: 'deep-4am-civic-ed',
    title: 'التربية المدنية 4AM (بيام): القضاء الجزائري، حقوق الإنسان، الدستور، والنقابات والأحزاب',
    subject: 'التربية المدنية',
    unit: 'برنامج التربية المدنية 4AM كاملاً',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/civic/',
    tags: ['بيام', '4AM', 'تربية مدنية', 'قضاء', 'صلح', 'دستور', 'حقوق الإنسان'],
    content: `# ملخص التربية المدنية للبيام (4AM BEM)

## 1. الصلح والوساطة والقضاء الجزائري
- **الصلح والوساطة:** طرق ودية لحل النزاعات دون محكمة؛ توفر الوقت والمال وتحفظ المودة.
- **هرم القضاء العادي في الجزائر:**
  1. **المحكمة الابتدائية** (الدرجة الأولى).
  2. **المجلس القضائي** (الدرجة الثانية — الاستئناف).
  3. **المحكمة العليا** (تراقب تطبيق القانون فقط، ليست درجة ثالثة!).

## 2. حقوق الإنسان والدستور
- **الدستور:** القانون الأسمى في البلاد يحدد نظام الحكم والحقوق والواجبات.
- **أبرز الحقوق:** الحياة، التعليم، الصحة، حرية الرأي، والمساواة أمام القانون.
- **المنظمات المدنية:** **النقابة** (تدافع عن حقوق العمال المادية والمعنوية) و**الحزب السياسي** (يسعى للوصول للسلطة سلمياً وفق برنامج سياسي).`,
  },

  // =========================================================================
  // 2AS — وحدات إضافية لكل مادة (رياضيات، فيزياء، علوم، فلسفة 2AS، فرنسية 2AS)
  // =========================================================================
  {
    id: 'deep-2as-math-sequences-prob',
    title: 'الرياضيات 2AS (وحدة 2): المتتاليات العددية + المرجح + الاحتمالات البسيطة مع أمثلة محلولة',
    subject: 'الرياضيات',
    unit: 'المتتاليات والمرجح والاحتمالات (2AS)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    academicYears: ['2as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/2as/maths/',
    tags: ['2AS', 'متتاليات', 'مرجح', 'احتمالات', 'معادلة من الدرجة 2'],
    content: `# الرياضيات 2AS — المتتاليات والمرجح والاحتمالات

## 1. المتتاليات الحسابية والهندسية (تحضير مباشر لـ 3AS!)
- **حسابية:** $u_{n+1} = u_n + r$ | الحد العام: $u_n = u_0 + nr$ | المجموع: $S = \\frac{\\text{عدد الحدود}}{2}(u_{\\text{أول}} + u_{\\text{أخير}})$.
- **هندسية:** $v_{n+1} = v_n \\cdot q$ | الحد العام: $v_n = v_0 \\cdot q^n$ | المجموع: $S = v_{\\text{أول}} \\cdot \\frac{1 - q^k}{1 - q}$.

## 2. المرجح في المستوي ($\\alpha + \\beta \\neq 0$)
- **التعريف:** $\\alpha \\overrightarrow{GA} + \\beta \\overrightarrow{GB} = \\vec{0}$.
- **الإحداثيات:** $x_G = \\frac{\\alpha x_A + \\beta x_B}{\\alpha + \\beta}$ ، و $y_G = \\frac{\\alpha y_A + \\beta y_B}{\\alpha + \\beta}$.

## 3. حل معادلة الدرجة الثانية بالمميز $\\Delta = b^2 - 4ac$
- $\\Delta > 0$: حلان $x_{1,2} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}$ (خارج الجذرين **نفس** إشارة $a$، بينهما **عكس**).
- $\\Delta = 0$: حل مضاعف $x_0 = -\\frac{b}{2a}$ | $\\Delta < 0$: لا حلول في $\\mathbb{R}$.`,
  },
  {
    id: 'deep-2as-phys-optics-acids',
    title: 'الفيزياء والكيمياء 2AS (وحدة 2): العدسات المقربة، الأحماض والأسس، وتفاعلات الأكسدة والإرجاع',
    subject: 'العلوم الفيزيائية',
    unit: 'الضوء والأكسدة والإرجاع (2AS)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['scientific', 'math', 'tech_math'],
    academicYears: ['2as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/2as/physics/',
    tags: ['2AS', 'عدسات', 'أكسدة إرجاع', 'أحماض وأسس', 'معايرة'],
    content: `# الفيزياء والكيمياء 2AS — العدسات والأحماض والأسس والأكسدة والإرجاع

## 1. الأكسدة والإرجاع (أساس الوحدة 1 في 3AS!)
- **الأكسدة:** **فقدان** إلكترونات ($Red \\to Ox + ne^-$). **الإرجاع:** **اكتساب** إلكترونات ($Ox + ne^- \\to Red$).
- **خطوات موازنة معادلة نصفية في وسط حمضي:** (1) الذرات الأساسية ← (2) $O$ بإضافة $H_2O$ ← (3) $H$ بإضافة $H^+$ ← (4) الشحنات بإضافة $e^-$.

## 2. الأحماض والأسس (برونشتد)
- **الحمض:** فرد كيميائي قادر على **فقدان بروتون $H^+$**.
- **الأساس:** فرد كيميائي قادر على **اكتساب بروتون $H^+$**.
- **عند التكافؤ في المعايرة:** $n_a = n_b$ (بالنسبة للمعاملات الستوكيومترية).

## 3. العدسة المقربة (الرقيقة)
- **تقريب العدسة:** $C = \\frac{1}{f'}$ (بالكسر المقلوب — الوحدة: الكاسرة $\\delta$).
- **علاقة التلازم:** $\\frac{1}{\\overline{OA'}} - \\frac{1}{\\overline{OA}} = \\frac{1}{f'}$ | **التكبير:** $\\gamma = \\frac{\\overline{A'B'}}{\\overline{AB}} = \\frac{\\overline{OA'}}{\\overline{OA}}$.`,
  },
  {
    id: 'deep-2as-french-full',
    title: 'اللغة الفرنسية 2AS: Le Plaidoyer et le Réquisitoire (الهيكل، الحجج، والروابط المنطقية)',
    subject: 'اللغة الفرنسية',
    unit: 'Le texte argumentatif (2AS)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['scientific', 'math', 'tech_math', 'management', 'literature', 'languages'],
    academicYears: ['2as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/2as/francais/',
    tags: ['2AS', 'Français', 'Plaidoyer', 'Réquisitoire', 'Argumentatif'],
    content: `# Français 2AS — Le Plaidoyer & Le Réquisitoire

## 1. Différence essentielle
- **Le plaidoyer :** défendre une cause, une idée ou une personne (**lexique mélioratif** : *utile, bénéfique, essentiel, admirer*).
- **Le réquisitoire :** dénoncer et attaquer une injustice ou un défaut (**lexique péjoratif** : *nuisible, dangereux, condamner, déplorable*).

## 2. Connecteurs pour organiser ses arguments
- **Classer :** *D'abord, en premier lieu / Ensuite, de plus / Enfin, en dernier lieu.*
- **Opposer :** *Cependant, toutefois, néanmoins, en revanche.*
- **Conclure :** *Ainsi, donc, en somme, pour conclure.*`,
  },
  {
    id: 'deep-2as-philo-lit',
    title: 'الفلسفة 2AS (آداب ولغات): نشأة الفلسفة، الفلسفة اليونانية والإسلامية، والمنطق الصوري',
    subject: 'الفلسفة',
    unit: 'تاريخ الفلسفة والمنطق (2AS)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['literature', 'languages'],
    academicYears: ['2as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/2as/philo/',
    tags: ['2AS', 'فلسفة', 'منطق صوري', 'قياس أرسطي', 'فلسفة إسلامية'],
    content: `# ملخص الفلسفة للسنة الثانية ثانوي (آداب + لغات)

## 1. مبادئ المنطق الصوري الأرسطي (قواعد الفكر السليم)
- **مبدأ الهوية:** الشيء هو ذاته ($A = A$).
- **مبدأ عدم التناقض:** يستحيل أن يكون الشيء ونقيضه في آن واحد.
- **مبدأ الثالث المرفوع:** إما أن تكون القضية صادقة أو كاذبة، ولا وسط بينهما.

## 2. أثر الفلسفة الإسلامية في التوفيق بين الحكمة والشريعة
- **ابن رشد:** في كتابه *فصل المقال* أكد أن **"الحق لا يضاد الحق بل يوافقه ويشهد له"** — العقل والنقل طريقان لنفس الحقيقة.
- **الكندي والفارابي وابن سينا:** أسسوا الفلسفة الإسلامية وأضافوا للمنطق والطب والميتافيزيقا، وكان لهم دور حاسم في نقل العلوم إلى أوروبا.`,
  },

  // =========================================================================
  // 1AS — وحدات إضافية معمقة لكل مادة أساسية
  // =========================================================================
  {
    id: 'deep-1as-phys-mechanics-full',
    title: 'الفيزياء 1AS (وحدة 2): القوة والحركة والمرجع، مبدأ العطالة، والحركات المستقيمة والدائرية',
    subject: 'العلوم الفيزيائية',
    unit: 'الميكانيك والقوة والحركة (1AS)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/physics/',
    tags: ['1AS', 'مبدأ العطالة', 'سرعة لحظية', 'دفع', 'حركة دائرية'],
    content: `# الفيزياء 1AS — القوة والحركة ومبدأ العطالة

## 1. مبدأ العطالة (القانون الأول لنيوتن)
> يحافظ كل جسم على سكونه أو حركته المستقيمة المنتظمة ما لم تتدخل قوة خارجية تغير من حالته الحركية.

- **السرعة اللحظية:** $v_i = \\frac{M_{i-1} M_{i+1}}{2\\tau}$ (تحسب دائماً بالتحويل للسلم الحقيقي وبـ $m/s$!).
- **شعاع تغير السرعة:** $\\Delta \\vec{v}_i = \\vec{v}_{i+1} - \\vec{v}_{i-1}$ — **جهته هي نفس جهة القوة المؤثرة $\\vec{F}$!**
  - إذا $\\Delta \\vec{v}$ في جهة الحركة ← متسارعة. عكس جهة الحركة ← متباطئة. معدوم ← منتظمة.`,
  },
  {
    id: 'deep-1as-math-trig-geometry',
    title: 'الرياضيات 1AS (وحدة 2): الحساب المثلثي، الدائرة المثلثية، المستقيمات الخاصة، والهندسة التحليلية',
    subject: 'الرياضيات',
    unit: 'الدائرة المثلثية والهندسة (1AS)',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/maths/',
    tags: ['1AS', 'حساب مثلثي', 'دائرة مثلثية', 'cos و sin', 'معادلة مستقيم'],
    content: `# الرياضيات 1AS — الحساب المثلثي والدائرة المثلثية

## 1. القيم الشهيرة لـ $\\cos x$ و $\\sin x$ (احفظها للأبد!)
| الزاوية | $0$ | $\\frac{\\pi}{6}$ ($30^\\circ$) | $\\frac{\\pi}{4}$ ($45^\\circ$) | $\\frac{\\pi}{3}$ ($60^\\circ$) | $\\frac{\\pi}{2}$ ($90^\\circ$) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **$\\sin x$** | $0$ | $\\frac{1}{2}$ | $\\frac{\\sqrt{2}}{2}$ | $\\frac{\\sqrt{3}}{2}$ | $1$ |
| **$\\cos x$** | $1$ | $\\frac{\\sqrt{3}}{2}$ | $\\frac{\\sqrt{2}}{2}$ | $\\frac{1}{2}$ | $0$ |

- **العلاقة الأساسية:** $\\cos^2 x + \\sin^2 x = 1$ ، و $-1 \\le \\cos x \\le 1$ ، و $-1 \\le \\sin x \\le 1$.
- **التحويل:** $180^\\circ = \\pi\\,\\text{rad}$.`,
  },
  {
    id: 'deep-1as-english-full',
    title: 'اللغة الإنجليزية 1AS: Getting Through، Our Findings Show، Back to Nature + قواعد وفقرة جاهزة',
    subject: 'اللغة الإنجليزية',
    unit: 'أساسيات الإنجليزية 1AS',
    category: 'ملخص فيه كلشي',
    summaryType: 'all_in_one',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/english/',
    tags: ['1AS', 'English', 'Reported Speech', 'Conditional 1', 'Pollution'],
    content: `# 1AS Complete English Summary

## Core Grammar Rules
- **Present Simple vs Continuous:** habits/facts (*Water boils at 100°C*) vs actions happening now (*Students are revising now*).
- **Frequency Adverbs:** *always, usually, often, sometimes, never* (go **before** the main verb, **after** *to be*).
- **In order to / So as to (+ stem):** *We plant trees **in order to** protect nature.*
- **Reported Speech (Present):** *He says: "I love science."* $\\to$ *He says that he **loves** science.*`,
  },
];
