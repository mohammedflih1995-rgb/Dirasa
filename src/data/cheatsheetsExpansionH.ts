import type { Cheatsheet } from './cheatsheetTypes';

/**
 * Cheatsheets Expansion H — Fills key missing official curriculum units for 4AM BEM & 1AS.
 */
export const CHEATSHEETS_EXPANSION_H: Cheatsheet[] = [
  // =========================================================================
  // 4AM BEM — استكمال المقاطع الرسمية
  // =========================================================================
  {
    id: 'exph-4am-math-pgcd-roots',
    title: 'الأعداد الطبيعية والناطقة، PGCD، والجذور التربيعية (4AM — المقطع 1)',
    subject: 'الرياضيات',
    unit: 'المقطع 1: الأعداد الطبيعية والأعداد الناطقة والحساب على الجذور',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/maths/',
    tags: ['4AM', 'بيام', 'PGCD', 'جذور تربيعية', 'رياضيات'],
    content: `### 1. القاسم المشترك الأكبر (PGCD) واختزال الكسور:
- **خوارزمية إقليدس (القسمات المتتالية):** $a = b \\cdot q + r$؛ نواصل القسمة حتى نحصل على الباقي $0$، فيكون **آخر باقٍ غير معدوم هو PGCD**.
- **العددان الأوليان فيما بينهما:** إذا كان $\\text{PGCD}(a;b) = 1$ فإن الكسر $\\frac{a}{b}$ غير قابل للاختزال.
- **مثال تطبيقي:** $\\text{PGCD}(108;72)$: $108 = 72\\times 1 + 36$ ، ثم $72 = 36\\times 2 + 0$ ← إذن $\\text{PGCD} = 36$ والكسر $\\frac{72}{108} = \\frac{2}{3}$.

---
### 2. قواعد الحساب على الجذور التربيعية:
| القاعدة | الصيغة الصحيحة | تنبيه |
| :--- | :--- | :--- |
| **الجداء** | $\\sqrt{a \\times b} = \\sqrt{a} \\times \\sqrt{b}$ | لأجل $a, b \\ge 0$ |
| **الحاصل** | $\\sqrt{\\frac{a}{b}} = \\frac{\\sqrt{a}}{\\sqrt{b}}$ | لأجل $a \\ge 0, b > 0$ |
| **المربع** | $\\sqrt{a^2} = a$ | إذا كان $a \\ge 0$ |
| **تنطيق المقام** | $\\frac{k}{\\sqrt{a}} = \\frac{k\\sqrt{a}}{a}$ | نضرب البسط والمقام في $\\sqrt{a}$ |

⚠️ فخ شائع: **إياك أن تكتب** $\\sqrt{a+b} = \\sqrt{a}+\\sqrt{b}$! هذه غلطة شهيرة جداً في البيام (مثلاً $\\sqrt{9+16}=5$ بينما $3+4=7$).

🧠 الخلاصة الذهبية: عند تبسيط عبارة على الشكل $a\\sqrt{b}$، ابحث دائماً عن **أكبر مربع كامل** (4، 9، 16، 25، 36، 49...) داخل الجذر.`,
  },
  {
    id: 'exph-4am-math-linear-systems',
    title: 'جملة معادلتين، المعادلات والمتراجحات، والدوال (4AM — المقاطع 2 و5 و6)',
    subject: 'الرياضيات',
    unit: 'المقطع 6: جملة معادلتين من الدرجة الأولى بمجهولين',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/maths/',
    tags: ['4AM', 'بيام', 'جملة معادلتين', 'دالة خطية', 'دالة تآلفية'],
    content: `### 1. طريقتا حل جملة معادلتين بمجهولين:
- **التعويض:** نعزل أحد المجهولين ($x$ أو $y$) من المعادلة الأولى ثم نعوّضه في الثانية.
- **الجمع (التأليف الخطي):** نضرب المعادلتين في معاملين مناسبين لجعل معاملي أحد المجهولين متعاكسين ثم نجمعهما.
- **التحقق الإجباري:** نعوّض الثنائية $(x; y)$ في **كلتا المعادلتين** للتأكد.

---
### 2. الدالة الخطية vs الدالة التآلفية (الوضعية الإدماجية):
| النوع | العبارة | التمثيل البياني |
| :--- | :--- | :--- |
| **خطية** | $f(x) = a x$ | مستقيم يمر بـ **المبدأ $O(0;0)$** |
| **تآلفية** | $g(x) = a x + b$ | مستقيم يمر بـ **$(0; b)$** ولا يمر بالمبدأ إذا $b \\ne 0$ |

- **معامل التوجيه $a$:** $a = \\frac{g(x_2) - g(x_1)}{x_2 - x_1}$.

⚠️ فخ شائع: في حل **المتراجحات**، إذا ضربت أو قسمت الطرفين على **عدد سالب** يجب **عكس اتجاه المتراجحة** ($<$ تصبح $>$ والعكس)!

🧠 الخلاصة الذهبية: في مسألة «قارن بين عرضين» بالبيام، **نقطة تقاطع المستقيمين** هي القيمة التي يتساوى عندها السعران تماماً.`,
  },
  {
    id: 'exph-4am-phys-mechanics-matter',
    title: 'المادة وتحولاتها والظواهر الميكانيكية (4AM — الميدانان 2 و3)',
    subject: 'العلوم الفيزيائية',
    unit: 'الميدان 3: الظواهر الميكانيكية',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/physics/',
    tags: ['4AM', 'بيام', 'دافعة أرخميدس', 'توازن جسم', 'معادلة شاردية'],
    content: `### 1. دافعة أرخميدس وتوازن جسم صلب:
- **شدة دافعة أرخميدس:**
$$F_A = \\rho_{\\text{سائل}} \\cdot V_{\\text{مغمور}} \\cdot g = P_{\\text{حقيقي}} - P_{\\text{ظاهري}}$$
- **حالات الطفو:** إذا $F_A = P$ (يطفو أو يبقى متوازناً داخل السائل)؛ إذا $F_A < P$ (يغوص).
- **شرط توازن جسم خاضع لقوتين:** لهما نفس الحامل، نفس الشدة، ومتعاكستان في الجهة ($\\vec{F}_1 + \\vec{F}_2 = \\vec{0}$).
- **شرط توازن جسم خاضع لثلاث قوى غير متوازية:** حواملها **متلاقية في نقطة واحدة** ومجموعها الشعاعي معدوم ($\\vec{F}_1 + \\vec{F}_2 + \\vec{F}_3 = \\vec{0}$).

---
### 2. المادة وتحولاتها (تفاعل حمض كلور الماء مع معدن):
$$\\text{Fe} + 2(\\text{H}^+ + \\text{Cl}^-) \\to (\\text{Fe}^{2+} + 2\\text{Cl}^-) + \\text{H}_2 \\uparrow$$
- **الكشف عن الشوارد:** غاز $H_2$ ← فرقعة عند تقريب عود ثقاب؛ شوارد $\\text{Fe}^{2+}$ ← راسب **أخضر** مع NaOH؛ شوارد $\\text{Cl}^-$ ← راسب **أبيض يسود بالضوء** مع نترات الفضة.

⚠️ فخ شائع: عند حساب دافعة أرخميدس، حوّل الحجم إلى **المتر المكعب ($\\text{m}^3$)** إذا كانت الكتلة الحجمية بـ $\\text{kg/m}^3$، أو إلى **الليتر ($\\text{L}$)** مع $\\text{kg/L}$!

🧠 الخلاصة الذهبية: احفظ **قانون انحفاظ الذرات والشحنات** لموازنة أي معادلة شاردية في البيام بثوانٍ.`,
  },
  {
    id: 'exph-4am-his-revolution',
    title: 'الثورة التحريرية الكبرى والمقاومة الوطنية (4AM — الوحدتان 2 و3)',
    subject: 'التاريخ والجغرافيا',
    unit: 'الوحدة 3 (تاريخ): الثورة التحريرية الكبرى (1954-1962)',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'all_in_one',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/his-geo/',
    tags: ['4AM', 'بيام', 'تاريخ', 'ثورة نوفمبر', 'مؤتمر الصومام', 'إيفيان'],
    content: `### 1. المراحل الأربع الكبرى للثورة التحريرية (1954–1962):
| المرحلة | الفترة الزمنية | أبرز الأحداث والمعالم |
| :--- | :--- | :--- |
| **الانطلاقة** | 1954 – 1956 | بيان أول نوفمبر، هجومات الشمال القسنطيني (20 أوت 1955)، مؤتمر باندونغ |
| **التنظيم والشمولية** | 1956 – 1958 | **مؤتمر الصومام** (20 أوت 1956)، تقسيم الجزائر إلى 6 ولايات، تأسيس GPRA |
| **الإبادة والمخططات** | 1958 – 1960 | مخطط شال وموريس، خطي شال وموريس المكهربين، مشروع قسنطينة، مظاهرات 11 ديسمبر 1960 |
| **التفاوض والاستقلال** | 1960 – 1962 | مفاوضات إيفيان، وقف إطلاق النار (**19 مارس 1962**)، الاستقلال (**05 جويلية 1962**) |

---
### 2. قرارات مؤتمر الصومام (20 أوت 1956):
- **السياسية:** مبدأ أولوية السياسي على العسكري، والداخل على الخارج، وتأسيس المجلس الوطني للثورة (CNRA) ولجنة التنسيق والتنفيذ (CCE).
- **العسكرية:** تنظيم جيش التحرير الوطني (ALN) بوضع الرتب العسكرية وتقسيم التراب إلى 6 ولايات تاريخية.

⚠️ فخ شائع: في البيام فرّق بين **18 مارس 1962** (توقيع اتفاقيات إيفيان) و**19 مارس 1962** (وقف إطلاق النار — عيد النصر) و**05 جويلية 1962** (الإعلان الرسمي عن الاستقلال)!

🧠 الخلاصة الذهبية: احفظ **قوة هجومات 20 أوت 1955**: فكت الحصار عن الأوراس وأكّدت **شعبية ووطنية الثورة** لدى الرأي العام العالمي.`,
  },
  {
    id: 'exph-4am-en-landmarks-citizen',
    title: 'Landmarks, Personality & Citizenship (4AM BEM — Sequences 1–3)',
    subject: 'اللغة الإنجليزية',
    unit: 'Sequence 1: Me, Universal Landmarks and Outstanding Figures in History, Literature and Arts',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/english/',
    tags: ['4AM', 'BEM', 'English', 'Landmarks', 'Citizenship', 'Biography'],
    content: `### 1. Sequence Topics & High-Frequency Vocabulary:
| Sequence | Theme | Key Words |
| :--- | :--- | :--- |
| **Seq 1** | Landmarks & Figures | *located in, built by, monument, heritage, writer, scientist, famous for* |
| **Seq 2** | Personality & Memories | *ambitious, patient, polite, childhood, dream job, overcome difficulties* |
| **Seq 3** | Community & Citizenship | *volunteer, charity, donate, respect, tolerance, help the needy* |

---
### 2. Core Grammar Transformations (Guaranteed in BEM):
- **Biography (Past Simple):** *Mouloud Feraoun **was born** in 1913. He **wrote** famous novels.*
- **Passive Voice (Past):** *Timgad **was founded** by the Romans in 100 AD.*
- **Imperative & Advice (Citizenship):** ***Respect** your neighbours! / You **should** help the poor.*
- **Equal & Unequal Comparisons:** *as tall as* | *not as old as* | *more impressive than*.

⚠️ فخ شائع: في الوضعية الإدماجية عن **شخصية مشهورة** استعمل **الماضي البسيط** (*was born, studied, died*)، ولا تستعمل المضارع عند الحديث عن شخص متوفى!

🧠 الخلاصة الذهبية: ابدأ فقرة الـ **Landmark** بثلاث جمل جاهزة: الموقع (*It is located in...*) ← البناء والتاريخ (*It was built in...*) ← القيمة والنصيحة (*It is a wonderful place that everyone should visit.*).`,
  },
  {
    id: 'exph-4am-fr-argumentatif-eco',
    title: 'النص الحجاجي، التراث والبيئة والمواطنة (4AM BEM — Projets 1 & 3)',
    subject: 'اللغة الفرنسية',
    unit: 'Projet 1: Argumenter pour défendre un point de vue (Patrimoine & Tourisme)',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['middle_school'],
    academicYears: ['4am_bem'],
    eddirasaUrl: 'https://eddirasa.com/ens-moy/4am/francais/',
    tags: ['4AM', 'BEM', 'Français', 'Argumentatif', 'Patrimoine', 'Environnement'],
    content: `### 1. Plan Modèle du Texte Argumentatif (Patrimoine / Environnement):
- **Introduction (Thèse) :** présenter le lieu ou le problème + exprimer son opinion (*À mon avis, l'Algérie possède un patrimoine exceptionnel qui mérite d'être protégé.*).
- **Développement :** **D'abord,** argument 1 + exemple. **Ensuite,** argument 2 + exemple. **Enfin,** argument 3.
- **Conclusion :** réaffirmer la thèse + invitation (*En conclusion, il faut tous agir pour préserver notre environnement.*).

---
### 2. Points de Langue Indispensables:
- **La Cause / La Conséquence :** *parce que / car / grâce à* vs *donc / alors / par conséquent*.
- **Le But :** *pour / afin de + infinitif* vs *pour que / afin que + subjonctif*.
- **Verbes d'opinion :** *penser que, croire que, estimer que, affirmer que*.

⚠️ فخ شائع: لا تخلط بين **grâce à** (سبب إيجابي: *grâce au recyclage*) و **à cause de** (سبب سلبي: *à cause de la pollution*)!

🧠 الخلاصة الذهبية: احفظ **5 كلمات مفتاحية لكل مشروع**: *patrimoine, tourisme, culture, visiter, protéger* (المشروع 1) و *pollution, recycler, déchets, nature, écocitoyen* (المشروع 3).`,
  },

  // =========================================================================
  // 1AS — استكمال المجالات والوحدات الرسمية
  // =========================================================================
  {
    id: 'exph-1as-math-functions-stats',
    title: 'عموميات على الدوال، المعادلات والمتراجحات، والإحصاء (1AS — المحاور 3 و5 و8)',
    subject: 'الرياضيات',
    unit: 'المحور 3: عموميات على الدوال',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/maths/',
    tags: ['1AS', 'دوال', 'شفعية', 'إحصاء', 'متراجحات', 'رياضيات'],
    content: `### 1. دراسة شفعية الدالة ومجموعة التعريف:
- **شفعية دالة $f$ (على مجال متناظر بالنسبة إلى 0):**
  - **زوجية:** $f(-x) = f(x)$ ← بيانها متناظر بالنسبة لمحور التراتيب.
  - **فردية:** $f(-x) = -f(x)$ ← بيانها متناظر بالنسبة لمبدأ المعلم $O$.
- **معدل التغيّر بين $x_1$ و $x_2$:** $T = \\frac{f(x_2) - f(x_1)}{x_2 - x_1}$ (إذا $T > 0$ متزايدة، إذا $T < 0$ متناقصة).

---
### 2. جدول إشارة الجداء والحاصل ومؤشرات الإحصاء:
- **إشارة $ax+b$:** تنعدم عند $-\\frac{b}{a}$؛ قبلها **عكس إشارة $a$** وبعدها **نفس إشارة $a$**.
- **الوسط الحسابي:** $\\bar{x} = \\frac{\\sum n_i x_i}{N}$ — **الوسيط (Médiane):** القيمة التي تقسم السلسلة المرتبة إلى نصفين متساويين. — **المنوال (Mode):** القيمة الأكثر تكراراً.

⚠️ فخ شائع: في دراسة الشفعية، تحقق **أولاً** من أن مجموعة التعريف **متناظرة بالنسبة إلى الصفر**؛ إذا لم تكن كذلك فالدالة **لا زوجية لا فردية** فوراً!

🧠 الخلاصة الذهبية: إتقان **جدول الإشارة** ومفهوم **مجموعة التعريف** في 1AS هو الأساس الذي تبنى عليه كل مسائل الدوال في 2AS و3AS.`,
  },
  {
    id: 'exph-1as-phys-optics-quant',
    title: 'الظواهر الضوئية والكيمياء الكمية (1AS — المجالان 3 و4)',
    subject: 'العلوم الفيزيائية',
    unit: 'المجال 4: الكيمياء الكمية (المقاربة الكمية لتفاعل كيميائي)',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['scientific'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/physics/',
    tags: ['1AS', 'كيمياء كمية', 'انكسار الضوء', 'غاز مثالي', 'كمية المادة'],
    content: `### 1. قوانين كمية المادة والتركيز والغاز المثالي:
$$n = \\frac{m}{M} = \\frac{V_g}{V_M} = C \\cdot V = \\frac{N}{N_A} \\quad , \\quad P \\cdot V = n \\cdot R \\cdot T$$
- **التحويلات الحاسمة:** $T(\\text{K}) = \\theta(^\\circ\\text{C}) + 273$ ، $1\\,\\text{m}^3 = 1000\\,\\text{L}$ ، $C_m = C \\cdot M$.
- **التمديد:** عند إضافة الماء المقطر تبقى **كمية المادة محفوظة**: $C_1 V_1 = C_2 V_2$.

---
### 2. الانعكاس الكلي وتبدد الضوء الأبيض (المجال 3):
- يحدث **الانعكاس الكلي** عند انتقال الضوء من وسط **أكبر قرينة** (ماء/زجاج) إلى **أقل قرينة** (هواء) عندما تفوق زاوية الورود **الزاوية الحدية $\\lambda$**:
$$\\sin(\\lambda) = \\frac{n_2}{n_1} \\quad (n_1 > n_2)$$
- الموشور يحلّل الضوء الأبيض إلى طيفه المرئي (الأحمر أقل انحرافاً، البنفسجي أكثر انحرافاً).

⚠️ فخ شائع: في قانون الغازات المثالية $PV = nRT$ (حيث $R = 8.314$)، يجب أن يكون الضغط بـ **الباسكال (Pa)** والحجم بـ **المتر المكعب ($\\text{m}^3$)** وليس بالليتر!

🧠 الخلاصة الذهبية: **جدول التقدم (تفاعل كيميائي)** الذي تتعلمه في 1AS يُعد الأداة رقم 1 في كيمياء البكالوريا — تمرّن على إيجاد **المتفاعل المحد** بقسمة $n_i$ على المعامل الستوكيومتري!`,
  },
  {
    id: 'exph-1as-info-algo-office',
    title: 'الخوارزميات، المخططات الانسيابية، مكونات الحاسوب والمكتبية (1AS)',
    subject: 'المعلوماتية',
    unit: 'الخوارزميات والمخططات الانسيابية وأساسيات البرمجة',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/',
    tags: ['1AS', 'معلوماتية', 'خوارزميات', 'مخطط انسيابي', 'مكونات الحاسوب'],
    content: `### 1. هيكل الخوارزمية الأساسية وأنواع البيانات:
- تتكوّن كل خوارزمية من: **العنوان (Algorithme)** ← **قسم التصريحات (Variables / Constantes)** ← **جسم الخوارزمية (Début ... Fin)**.
- **أنواع البيانات:** عدد صحيح (**Entier**)، حقيقي (**Réel**)، حرف/سلسلة (**Caractère / Chaîne**)، منطقي (**Booléen: Vrai/Faux**).
- **أشكال المخطط الانسيابي:** بيضوي (بداية/نهاية) | متوازي أضلاع (إدخال/إخراج) | مستطيل (عملية/إسناد) | معيّن (شرط/قرار).

---
### 2. بنية الحاسوب والمكتبية:
- **المعالج (CPU)** ينفّذ العمليات الحسابية والمنطقية؛ **RAM** ذاكرة حية مؤقتة سريعة؛ **القرص الصلب / SSD** تخزين دائم.
- في **Excel (المجدول):** كل صيغة تبدأ بـ \`=\` (مثل \`=SOMME(A1:A5)\` و \`=MOYENNE(A1:A5)\` و \`=SI(A1>=10;"ناجح";"راسب")\`).

⚠️ فخ شائع: في **التعليم الشرطي** لا تنسَ إغلاق \`Si ... Alors ... Sinon ... FinSi\`، وفرّق بين الإسناد \`←\` والمقارنة \`=\`!

🧠 الخلاصة الذهبية: قبل كتابة أي خوارزمية، حدّد دائماً ثلاث قوائم: **المدخلات (ما يعطى)، المعالجة (القوانين والشروط)، والمخرجات (ما يُطبَع)**. `,
  },
  {
    id: 'exph-1as-hisgeo-modern-env',
    title: 'التحولات الكبرى في أوروبا والجزائر الحديثة + البيئات والمخاطر (1AS)',
    subject: 'التاريخ والجغرافيا',
    unit: 'الوحدة 2 (تاريخ): الجزائر في العصر الحديث (1515م - 1830م)',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/his-geo/',
    tags: ['1AS', 'تاريخ', 'جغرافيا', 'الجزائر العثمانية', 'النهضة الأوروبية', 'بيئات'],
    content: `### 1. الجزائر في العصر الحديث (1515–1830م):
- **أهم المحطات:** الاستنجاد بالأخوين بربروس (عروج وخير الدين) ← انضمام الجزائر للدولة العثمانية (1518م) لصد الغزو الإسباني.
- **المراحل السياسية:** البايلربايات ← الباشوات ← الآغوات ← **الدايات (1671–1830م)** حيث تمتعت الجزائر باستقلال داخلي وسيادة بحرية قوية وعلاقات دبلوماسية مع أوروبا وأمريكا.

---
### 2. التحولات في أوروبا (1453–1914م) والبيئات الجغرافية:
- **النهضة الأوروبية:** حركة إحياء ثقافي وفكري انطلقت من إيطاليا، تبعتها **الكشوفات الجغرافية** و**الثورة الصناعية** (تطور الآلة البخارية وظهور التنافس الاستعماري).
- **البيئات الطبيعية الكبرى:** **الحارة** (استوائية/مدارية/صحراوية)، **المعتدلة** (متوسطية/محيطية/قارية)، **الباردة** (قطبية/جبلية).

⚠️ فخ شائع: في الامتحان، فرّق بين **الأسطول الجزائري** كقوة دفاع وحماية للبحر المتوسط (فرض رسوم أمنية دولية) وبين الدعاية الأوروبية المغرضة!

🧠 الخلاصة الذهبية: احفظ **التسلسل السببي** لتاريخ أوروبا الحديث: نهضة فكرية ← كشوفات جغرافية ← ثورة صناعية ← توسّع استعماري.`,
  },
  {
    id: 'exph-1as-en-fr-core',
    title: 'Getting Through, Back to Nature & Eureka (1AS English & French Units)',
    subject: 'اللغة الإنجليزية',
    unit: 'Unit 1: Getting Through',
    category: 'ملخصات الدروس الأساسية',
    summaryType: 'laws_definitions',
    stream: ['scientific', 'literature'],
    academicYears: ['1as'],
    eddirasaUrl: 'https://eddirasa.com/ens-sec/1as/english/',
    tags: ['1AS', 'English', 'Getting Through', 'Back to Nature', 'Eureka'],
    content: `### 1. Core Units & Key Expressions (1AS):
| Unit | Theme | Key Grammar Focus |
| :--- | :--- | :--- |
| **Getting Through** | Communication & Internet | *in order to / so as to*, frequency adverbs (*always, never*), email format |
| **Once Upon a Time** | Stories & Literature | Past Simple vs Past Continuous (*while / when*), relative pronouns (*who, which*) |
| **Eureka!** | Science & Inventions | *if* conditional type 0 & 1, describing shapes and functions |
| **Back to Nature** | Ecology & Climate | Cause/effect (*as a result, consequently*), passive voice basics |

---
### 2. High-Yield Grammar Examples:
- **Purpose:** *I use email **in order to** send messages quickly.* / *I study hard **so that** I can succeed.*
- **When vs While:** *I was reading **when** the phone rang.* / ***While** she was studying, her brother arrived.*

⚠️ فخ شائع: **in order to / so as to** يأتي بعدها **الفعل في المصدر (stem)** فقط، بينما **so that** تأتي بعدها **جملة كاملة (Subject + can/will + verb)**!

🧠 الخلاصة الذهبية: راجع شكل **الإيميل الرسمي/الودي** في الوحدة الأولى (*Subject, Greeting, Body, Closing*) لأنه يتكرر كثيراً في فروض الفصل الأول.`,
  },
];
