import type { FlashcardItem } from './flashcardsData';

const BEM: ('middle_school')[] = ['middle_school'];
const ALL_1AS: ('scientific' | 'literature')[] = ['scientific', 'literature'];
const SCI_2AS: ('scientific' | 'math' | 'tech_math')[] = ['scientific', 'math', 'tech_math'];
const ALL_2AS: ('scientific' | 'math' | 'tech_math' | 'management' | 'literature' | 'languages')[] = [
  'scientific',
  'math',
  'tech_math',
  'management',
  'literature',
  'languages',
];

export const FLASHCARDS_EXPANSION_F: FlashcardItem[] = [
  // =========================================================================
  // 4AM BEM — 16 بطاقة
  // =========================================================================
  { id: 'fcf-4am-1', subject: 'الرياضيات', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'شرطا خاصية طالس العكسية لإثبات التوازي؟', back: 'تساوي نسبتين $\\frac{AM}{AB} = \\frac{AN}{AC}$ + **ترتيب النقط** على المستقيمين المتقاطعين.' },
  { id: 'fcf-4am-2', subject: 'الرياضيات', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'العلاقة بين الزاوية المركزية والمحيطية لنفس القوس؟', back: 'الزاوية المركزية = **ضعف** الزاوية المحيطية، والمحيطيتان لنفس القوس متقايستان.' },
  { id: 'fcf-4am-3', subject: 'الرياضيات', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'قانون حجم الهرم والمخروط الدوراني؟', back: '$V = \\frac{1}{3} \\times B \\times h$ (ثلث مساحة القاعدة × الارتفاع).' },
  { id: 'fcf-4am-4', subject: 'الرياضيات', category: 'terms', academicYears: ['4am_bem'], stream: BEM, front: 'ما هو مدى سلسلة إحصائية؟', back: 'أكبر قيمة ناقص أصغر قيمة ($x_{\\max} - x_{\\min}$).' },
  { id: 'fcf-4am-5', subject: 'العلوم الفيزيائية', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'كيف نكشف عن شوارد $Cl^-$ و$Cu^{2+}$ و$Fe^{2+}$؟', back: '$Cl^-$ بـ $AgNO_3$ (راسب أبيض يسود) · $Cu^{2+}$ بـ $NaOH$ (أزرق) · $Fe^{2+}$ بـ $NaOH$ (أخضر).' },
  { id: 'fcf-4am-6', subject: 'العلوم الفيزيائية', category: 'terms', academicYears: ['4am_bem'], stream: BEM, front: 'ألوان أسلاك التوصيل المنزلي الثلاثة؟', back: 'الطور: أحمر/بني · الحيادي: أزرق · الأرضي: أخضر وأصفر.' },
  { id: 'fcf-4am-7', subject: 'علوم الطبيعة والحياة', category: 'terms', academicYears: ['4am_bem'], stream: BEM, front: 'الفرق بين اللقاح والمصل في سطر واحد؟', back: 'اللقاح **وقائي** (مناعة نشطة بطيئة ودائمة)، والمصل **علاجي** (أجسام مضادة جاهزة سريعة ومؤقتة).' },
  { id: 'fcf-4am-8', subject: 'علوم الطبيعة والحياة', category: 'terms', academicYears: ['4am_bem'], stream: BEM, front: 'مقر امتصاص المغذيات وطرقهما؟', back: 'الزغابة المعوية: طريق دموي (غلوكوز/أحماض أمينية/ماء/أملاح) وطريق لمفاوي (أحماض دسمة/غليسيرول).' },
  { id: 'fcf-4am-9', subject: 'التاريخ والجغرافيا', category: 'dates', academicYears: ['4am_bem'], stream: BEM, front: 'ما تاريخ رسالة بولينياك ووعد بلفور وبيان أول نوفمبر؟', back: 'بولينياك: 12 ماي 1830 · وعد بلفور: 2 نوفمبر 1917 · البيان: 1 نوفمبر 1954.' },
  { id: 'fcf-4am-10', subject: 'التاريخ والجغرافيا', category: 'dates', academicYears: ['4am_bem'], stream: BEM, front: 'ما نتائج مجازر 08 ماي 1945؟', back: 'إثبات عقم النضال السياسي وحتمية الكفاح المسلح (تأسيس المنظمة الخاصة OS سنة 1947).' },
  { id: 'fcf-4am-11', subject: 'التاريخ والجغرافيا', category: 'terms', academicYears: ['4am_bem'], stream: BEM, front: 'لماذا يتركز أكثر من 60% من سكان الجزائر في الشمال؟', back: 'بسبب اعتدال المناخ، وفرة السهول الخصبة، ومناصب الشغل والمرافق.' },
  { id: 'fcf-4am-12', subject: 'اللغة العربية', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'قاعدة إعراب الجمل بعد النكرات والمعارف؟', back: 'بعد **النكرات صفات (نعت)** · بعد **المعارف أحوال** · بعد **قال مقول القول**.' },
  { id: 'fcf-4am-13', subject: 'اللغة العربية', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'علامة جر الاسم الممنوع من الصرف؟', back: 'يُجرّ بـ **الفتحة نيابة عن الكسرة** ولا ينوّن (ما لم يُعرّف بـ أل أو يُضف).' },
  { id: 'fcf-4am-14', subject: 'التربية المدنية', category: 'terms', academicYears: ['4am_bem'], stream: BEM, front: 'الفرق بين المحكمة العليا ومجلس الدولة؟', back: 'المحكمة العليا أعلى هيئة في **القضاء العادي**، ومجلس الدولة أعلى هيئة في **القضاء الإداري**.' },
  { id: 'fcf-4am-15', subject: 'اللغة الفرنسية', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'روابط الغاية (Le but) في الفرنسية؟', back: '*pour / afin de* (+ مصدر) · *pour que / afin que* (+ subjonctif).' },
  { id: 'fcf-4am-16', subject: 'اللغة الإنجليزية', category: 'laws', academicYears: ['4am_bem'], stream: BEM, front: 'قاعدة الشرط النوع الأول (Conditional Type 1)؟', back: '*If + Present Simple, Subject + will + stem*.' },

  // =========================================================================
  // 1AS (علمي وأدبي) — 16 بطاقة
  // =========================================================================
  { id: 'fcf-1as-1', subject: 'الرياضيات', category: 'laws', academicYears: ['1as'], stream: ['scientific'], front: 'حالات المميز $\\Delta = b^2 - 4ac$؟', back: '$\\Delta > 0$: حلان · $\\Delta = 0$: حل مضاعف $-b/2a$ · $\\Delta < 0$: لا حلول (نفس إشارة $a$).' },
  { id: 'fcf-1as-2', subject: 'الرياضيات', category: 'laws', academicYears: ['1as'], stream: ['scientific'], front: 'شرط الارتباط الخطي لشعاعين $\\vec{u}(x,y)$ و$\\vec{v}(x\',y\')$؟', back: '$xy\' - x\'y = 0$ (المحدد معدوم).' },
  { id: 'fcf-1as-3', subject: 'الرياضيات', category: 'laws', academicYears: ['1as'], stream: ALL_1AS, front: 'علاقة الانحراف المعياري بالتباين؟', back: '$\\sigma = \\sqrt{V}$ حيث $V = \\frac{\\sum n_i(x_i-\\bar{x})^2}{N}$.' },
  { id: 'fcf-1as-4', subject: 'الرياضيات', category: 'terms', academicYears: ['1as'], stream: ALL_1AS, front: 'قيم مخطط العلبة الإحصائي الخمس؟', back: '$(\\text{Min},\\ Q_1,\\ \\text{Médiane},\\ Q_3,\\ \\text{Max})$.' },
  { id: 'fcf-1as-5', subject: 'العلوم الفيزيائية', category: 'laws', academicYears: ['1as'], stream: ['scientific'], front: 'قانونا ديكارت لانكسار الضوء؟', back: 'الشعاع المنكسر في مستوي الورود + $n_1 \\sin i_1 = n_2 \\sin i_2$.' },
  { id: 'fcf-1as-6', subject: 'العلوم الفيزيائية', category: 'laws', academicYears: ['1as'], stream: ['scientific'], front: 'كيف نحدد السطر والعمود من التوزيع الإلكتروني؟', back: 'عدد الطبقات = **السطر** · إلكترونات الطبقة الخارجية = **العمود**.' },
  { id: 'fcf-1as-7', subject: 'علوم الطبيعة والحياة', category: 'terms', academicYears: ['1as'], stream: ['scientific'], front: 'ما هو قانون العامل المحدد في التركيب الضوئي؟', back: 'العامل **الأقل توفراً** هو الذي يحدد ويحد من إنتاج الكتلة الحيوية.' },
  { id: 'fcf-1as-8', subject: 'علوم الطبيعة والحياة', category: 'terms', academicYears: ['1as'], stream: ['scientific'], front: 'الفرق بين الأوعية الخشبية واللحائية؟', back: 'الخشب ينقل النسغ الناقص (ماء + أملاح)، واللحاء ينقل النسغ الكامل (عضوي).' },
  { id: 'fcf-1as-9', subject: 'اللغة العربية وآدابها', category: 'dates', academicYears: ['1as'], stream: ALL_1AS, front: 'أهم أغراض العصر الأموي الأدبية؟', back: 'الشعر السياسي، شعر النقائض (جرير/الفرزدق/الأخطل)، والغزل العذري والصريح.' },
  { id: 'fcf-1as-10', subject: 'اللغة العربية وآدابها', category: 'laws', academicYears: ['1as'], stream: ALL_1AS, front: 'متى يُبنى الفعل المضارع؟', back: 'على **السكون** مع نون النسوة، وعلى **الفتح** مع نوني التوكيد.' },
  { id: 'fcf-1as-11', subject: 'العلوم الإسلامية', category: 'terms', academicYears: ['1as'], stream: ALL_1AS, front: 'الفرق بين الحكم الشرعي والفائدة التربوية؟', back: 'الحكم: وجوب/تحريم/استحباب... الفائدة: بيان/الحث على/التحذير من...' },
  { id: 'fcf-1as-12', subject: 'العلوم الإسلامية', category: 'dates', academicYears: ['1as'], stream: ALL_1AS, front: 'ما أهمية صحيفة المدينة؟', back: 'أول دستور مدني نظّم العيش المشترك وحقوق وواجبات المسلمين وغيرهم في المدينة.' },
  { id: 'fcf-1as-13', subject: 'التاريخ والجغرافيا', category: 'dates', academicYears: ['1as'], stream: ALL_1AS, front: 'دلالة سنتي 1453م و1518م؟', back: '1453: فتح القسطنطينية · 1518: انضمام الجزائر للدولة العثمانية.' },
  { id: 'fcf-1as-14', subject: 'التاريخ والجغرافيا', category: 'laws', academicYears: ['1as'], stream: ALL_1AS, front: 'في مقياس 1/100000 كم يساوي 1 سم على الواقع؟', back: 'يساوي $100000\\,\\text{cm} = 1\\,\\text{km}$ في الواقع.' },
  { id: 'fcf-1as-15', subject: 'اللغة الفرنسية', category: 'terms', academicYears: ['1as'], stream: ALL_1AS, front: 'ما هو الزمن السائد في النص العلمي التفسيري؟', back: '*Le présent de vérité générale* (المضارع العام).' },
  { id: 'fcf-1as-16', subject: 'اللغة الإنجليزية', category: 'laws', academicYears: ['1as'], stream: ALL_1AS, front: 'الفرق بين *so that* و *in order to*؟', back: '*so that + جملة كاملة* · *in order to / so as to + فعل في المصدر*.' },

  // =========================================================================
  // 2AS (علمي + تسيير + آداب) — 16 بطاقة
  // =========================================================================
  { id: 'fcf-2as-1', subject: 'الرياضيات', category: 'laws', academicYears: ['2as'], stream: SCI_2AS, front: 'إحداثيا مرجح الجملة $\\{(A,\\alpha),(B,\\beta)\\}$؟', back: '$x_G = \\frac{\\alpha x_A + \\beta x_B}{\\alpha+\\beta}$ بشرط $\\alpha+\\beta \\ne 0$.' },
  { id: 'fcf-2as-2', subject: 'الرياضيات', category: 'laws', academicYears: ['2as'], stream: SCI_2AS, front: 'مبرهنة الكاشي في المثلث $ABC$؟', back: '$a^2 = b^2 + c^2 - 2bc\\cos\\hat{A}$.' },
  { id: 'fcf-2as-3', subject: 'العلوم الفيزيائية', category: 'laws', academicYears: ['2as'], stream: SCI_2AS, front: 'فخ الوحدة في قانون كولروش $\\sigma = \\sum \\lambda_i [X_i]$؟', back: 'يجب تحويل $[X_i]$ من `mol/L` إلى `mol/m³` بالضرب في **$10^3$**.' },
  { id: 'fcf-2as-4', subject: 'العلوم الفيزيائية', category: 'laws', academicYears: ['2as'], stream: SCI_2AS, front: 'عبارة الطاقة الكامنة المرونية والثقالية؟', back: '$E_{pe} = \\frac{1}{2} k x^2$ و $E_{pp} = m g h$.' },
  { id: 'fcf-2as-5', subject: 'علوم الطبيعة والحياة', category: 'terms', academicYears: ['2as'], stream: ['scientific'], front: 'دور هرموني الأنسولين والغلوكاغون؟', back: 'الأنسولين (خلايا $\\beta$) **يخفض** التحلون · الغلوكاغون (خلايا $\\alpha$) **يرفع** التحلون.' },
  { id: 'fcf-2as-6', subject: 'علوم الطبيعة والحياة', category: 'terms', academicYears: ['2as'], stream: ['scientific'], front: 'آليتا التنوع الوراثي أثناء الانقسام المنصف؟', back: 'الاختلاط داخل الصبغي (العبور) + الاختلاط بين الصبغي (التوزع العشوائي).' },
  { id: 'fcf-2as-7', subject: 'التسيير المحاسبي والمالي', category: 'laws', academicYears: ['2as'], stream: ['management'], front: 'ما هو مبدأ القيد المزدوج في المحاسبة؟', back: 'كل عملية تسجَّل في حساب مدين (استخدام) ودائن (مصدر) **بنفس المبلغ الإجمالي**.' },
  { id: 'fcf-2as-8', subject: 'التسيير المحاسبي والمالي', category: 'terms', academicYears: ['2as'], stream: ['management'], front: 'علاقة النتيجة بصنفي الحسابات 6 و7؟', back: 'النتيجة = حسابات **7 (المنتوجات)** $-$ حسابات **6 (الأعباء)**.' },
  { id: 'fcf-2as-9', subject: 'التسيير المحاسبي والمالي', category: 'laws', academicYears: ['2as'], stream: ['management'], front: 'على أي أساس تُحسب الـ TVA في الفاتورة؟', back: 'تُحسب على **الصافي المالي** (بعد طرح التخفيضات التجارية والخصم المالي).' },
  { id: 'fcf-2as-10', subject: 'الاقتصاد والمناجمنت والقانون', category: 'terms', academicYears: ['2as'], stream: ['management'], front: 'وظائف النقود الأربع الأساسية؟', back: 'وسيط للتبادل · مقياس للقيمة · مخزن للقيمة · أداة للمدفوعات الآجلة.' },
  { id: 'fcf-2as-11', subject: 'الاقتصاد والمناجمنت والقانون', category: 'terms', academicYears: ['2as'], stream: ['management'], front: 'هرم التنظيم القضائي الإداري في الجزائر؟', back: 'المحكمة الإدارية ← المحكمة الإدارية للاستئناف ← **مجلس الدولة**.' },
  { id: 'fcf-2as-12', subject: 'الفلسفة', category: 'terms', academicYears: ['2as'], stream: ['literature'], front: 'أبرز فرق بين المنطق الصوري والمادي؟', back: 'الصوري (أرسطو): اتفاق الفكر مع ذاته · المادي: اتفاق الفكر مع الواقع بالتجربة.' },
  { id: 'fcf-2as-13', subject: 'الفلسفة', category: 'terms', academicYears: ['2as'], stream: ['literature'], front: 'ممثلو المذاهب العقلاني والتجريبي والبراغماتي؟', back: 'عقلاني: ديكارت · تجريبي: لوك وهيوم · براغماتي: ويليام جيمس.' },
  { id: 'fcf-2as-14', subject: 'اللغة العربية وآدابها', category: 'dates', academicYears: ['2as'], stream: ALL_2AS, front: 'أبرز تيارين متضادين في العصر العباسي؟', back: 'تيار اللهو والمجون (أبو نواس) مقابل تيار **الزهد** (أبو العتاهية).' },
  { id: 'fcf-2as-15', subject: 'اللغة الفرنسية', category: 'terms', academicYears: ['2as'], stream: ALL_2AS, front: 'ما هو *la reformulation* في النص العلمي؟', back: 'إعادة صياغة الفكرة بعبارات أبسط عبر *c\'est-à-dire, autrement dit*.' },
  { id: 'fcf-2as-16', subject: 'اللغة الإنجليزية', category: 'laws', academicYears: ['2as'], stream: ALL_2AS, front: 'متى نستعمل *used to + stem*؟', back: 'للتعبير عن **عادة في الماضي** لم تعد موجودة في الحاضر.' },
];
