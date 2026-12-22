const fs = require('fs');
const path = require('path');

const curriculumCode = `import { StreamCurriculum, StreamType, TechEngineeringBranch, CurriculumSubject, AcademicYearType } from '../types';
import {
  TECH_CIVIL_2AS_SUBJECT,
  TECH_MECHANICAL_2AS_SUBJECT,
  TECH_ELECTRICAL_2AS_SUBJECT,
  TECH_METHODS_2AS_SUBJECT,
  TECH_MATH_COMMON_SUBJECTS_2AS,
  SECONDARY_1AS_SCI_TECH_SUBJECTS,
  SECONDARY_1AS_LITERATURE_SUBJECTS,
} from './curriculumDataByYear';

// =========================================================================
// OFFICIAL ALGERIAN BACCALAUREATE SYLLABUS - ALL STREAMS & SUBJECTS
// المنهاج الرسمي الكامل المعتمد لوزارة التربية الوطنية لبكالوريا الجزائر
// =========================================================================

// -------------------------------------------------------------------------
// 1. العلوم الإسلامية (Islamic Education) - مادة رسمية لجميع الشعب (معامل 2)
// -------------------------------------------------------------------------
export const BAC_ISLAMIC_SUBJECT = (coef = 2): CurriculumSubject => ({
  id: 'islamic',
  name: 'العلوم الإسلامية',
  coefficient: coef,
  icon: 'BookOpen',
  color: 'text-emerald-700 dark:text-emerald-400',
  bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
  units: [
    {
      id: 'isl-u1',
      unitNumber: 1,
      title: 'العقيدة الإسلامية وأثرها على الفرد والمجتمع',
      description: 'مفهوم العقيدة وأصولها التوحيدية، وآثارها: معرفة الإنسان لنفسه ومصيره، الطمأنينة، الاستقامة، وتحقيق الأخوة والتماسك.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l1', title: 'مفهوم العقيدة وأصولها وآثارها على النفس والسلوك', keyConcepts: ['التوحيد بأقسامه الثلاثة', 'آثار العقيدة على النفس والسلوك'] },
        { id: 'isl-l2', title: 'آثار العقيدة على المجتمع والتماسك الاجتماعي', keyConcepts: ['راحة البال والسكينة', 'الأخوة والتكافل والتعاون'] },
      ],
    },
    {
      id: 'isl-u2',
      unitNumber: 2,
      title: 'وسائل القرآن الكريم في تثبيت العقيدة الإسلامية',
      description: 'الأساليب القرآنية المعتمدة: التذكير بمراقبة الله، إثارة العقل والوجدان، رسم الصور المنفرة والمحببة، ومناقشة الانحرافات.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l3', title: 'التذكير بقدرة الله ومراقبته وإثارة العقل والوجدان', keyConcepts: ['التأمل في ملكوت السماوات والأرض', 'استشعار عظمة الخالق'] },
        { id: 'isl-l4', title: 'رسم الصور المحببة والمنفرة ومناقشة الانحرافات', keyConcepts: ['الحوار القرآني', 'دحض الشبهات بالدليل العقلي والشرعي'] },
      ],
    },
    {
      id: 'isl-u3',
      unitNumber: 3,
      title: 'الإسلام والرسالات السماوية (اليهودية والنصرانية)',
      description: 'وحدة الرسالات السماوية في المصدر والغاية، تعريف اليهودية ومصادرها وتحريفاتها، النصرانية ومصادرها وتحريفاتها، والإسلام الخاتم المهيمن.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l5', title: 'دين الأنبياء واحد ورسالة الإسلام الخاتمة المهيمنة', keyConcepts: ['الإسلام دين جميع الرسل', 'خصائص الرسالة المحمدية الخاتمة'] },
        { id: 'isl-l6', title: 'الرسالات السابقة والتحريفات العقائدية التي طرأت عليها', keyConcepts: ['التوراة والإنجيل والتحريف', 'عقائد التثليث والخطيئة والفداء'] },
      ],
    },
    {
      id: 'isl-u4',
      unitNumber: 4,
      title: 'العقل في القرآن الكريم وأهميته ومجالات إعماله',
      description: 'مفهوم العقل وتكريمه في القرآن، دوره في فهم النصوص وتدبر الكون، حدوده، ووجوب حفظه بتحريم المسكرات والمخدرات والخرافات.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l7', title: 'منزلة العقل ودوره في فهم الشريعة وتمحيص الأفكار', keyConcepts: ['التكليف مبني على العقل', 'حدود العقل في الغيبيات'] },
        { id: 'isl-l8', title: 'وجوب حماية العقل من التعطيل والمسكرات والأفكار الهدامة', keyConcepts: ['تحريم الخمر والمخدرات', 'النهي عن التقليد الأعمى والخرافة'] },
      ],
    },
    {
      id: 'isl-u5',
      unitNumber: 5,
      title: 'مقاصد الشريعة الإسلامية والكليات الخمس',
      description: 'تعريف المقاصد، أقسامها: الضروريات، الحاجيات، التحسينيات، الكليات الخمس (حفظ الدين، النفس، العقل، النسل، المال) وترتيبها.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l9', title: 'أقسام المقاصد: الضروريات، الحاجيات، والتحسينيات', keyConcepts: ['مراتب المقاصد', 'التكامل والترابط بين المقاصد'] },
        { id: 'isl-l10', title: 'الكليات الخمس وطرق حفظها وترتيبها عند التعارض', keyConcepts: ['حفظ الدين والنفس والعقل والعرض والمال', 'تقديم الأهم عند التعارض'] },
      ],
    },
    {
      id: 'isl-u6',
      unitNumber: 6,
      title: 'منهج الإسلام في محاربة الانحراف والجريمة',
      description: 'مفهوم الجريمة والانحراف، سبل الوقاية الإيمانية والأخلاقية، منظومة العقوبات: القصاص والديات، الحدود المقدرة، والتعزير.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l11', title: 'سبل الوقاية من الجريمة (تقوية الوازع الإيماني والأخلاق)', keyConcepts: ['الأمر بالمعروف والنهي عن المنكر', 'الرقابة الذاتية الإيمانية'] },
        { id: 'isl-l12', title: 'أنواع العقوبات: القصاص، الحدود المقدرة، والتعزير', keyConcepts: ['عقوبة القتل العمد', 'شروط تطبيق الحدود والدرء بالشبهات'] },
      ],
    },
    {
      id: 'isl-u7',
      unitNumber: 7,
      title: 'المساواة أمام أحكام الشريعة والشفاعة في الحدود',
      description: 'تحليل حديث المخزومية، مفهوم المساواة وسيادة الشريعة، خطورة المحاباة والوساطة في إسقاط الحدود على أمن المجتمع.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l13', title: 'تحليل حديث المخزومية ومبدأ سيادة الشريعة والعدالة المطلقة', keyConcepts: ['أيم الله لو أن فاطمة بنت محمد سرقت لقطعت يدها', 'تحريم الشفاعة في الحدود'] },
      ],
    },
    {
      id: 'isl-u8',
      unitNumber: 8,
      title: 'الصحة النفسية والجسدية في القرآن الكريم',
      description: 'مفهوم الصحة النفسية ووسائل تحقيقها، ومفهوم الصحة الجسدية (الوقاية، العلاج، والتيسير في العبادات والرخص الشرعية).',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l14', title: 'وسائل القرآن في بناء الصحة النفسية ونفي القلق', keyConcepts: ['ألا بذكر الله تطمئن القلوب', 'التفاؤل والرضا بالقضاء والقدر'] },
        { id: 'isl-l15', title: 'وسائل حفظ الصحة الجسدية والرخص الشرعية', keyConcepts: ['الطهارة والنظافة والوقاية', 'التداوي وإباحة الفطر والتيمم للمريض'] },
      ],
    },
    {
      id: 'isl-u9',
      unitNumber: 9,
      title: 'مصادر التشريع الإسلامي: الإجماع، القياس، والمصلحة المرسلة',
      description: 'تعريف الإجماع وحجيته، أركان القياس وشروطه، والمصلحة المرسلة وضوابطها كدليل على مرونة الشريعة الإسلامية.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l16', title: 'الإجماع: تعريفه، أركانه، حجيته وشروطه وأمثلته التطبيقية', keyConcepts: ['إجماع الصحابة على جمع القرآن وتدوينه'] },
        { id: 'isl-l17', title: 'القياس: أركانه الأربعة وشروطها والتطبيقات المعاصرة', keyConcepts: ['تحريم المخدرات قياساً على الخمر بعلة الإسكار'] },
        { id: 'isl-l18', title: 'المصلحة المرسلة: شروط العمل بها ومجالات تطبيقها المعاصرة', keyConcepts: ['قوانين المرور وتوثيق عقود الزواج بالسجلات'] },
      ],
    },
    {
      id: 'isl-u10',
      unitNumber: 10,
      title: 'القيم الإسلامية في القرآن الكريم وأثرها التربوي',
      description: 'القيم الفردية (الصدق، الحياء، الأمانة، العفو)، القيم الأسرية، القيم الاجتماعية (التكافل)، والقيم السياسية (الشورى والعدل).',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l19', title: 'القيم الفردية والأسرية ودورها في بناء الشخصية السوية', keyConcepts: ['الصدق والأمانة', 'بر الوالدين وحسن المعاشرة'] },
        { id: 'isl-l20', title: 'القيم الاجتماعية والسياسية والحكم الرشيد في الإسلام', keyConcepts: ['الشورى والعدل والمساواة في الحقوق والواجبات'] },
      ],
    },
    {
      id: 'isl-u11',
      unitNumber: 11,
      title: 'الوقف في الإسلام وأبعاده التنموية والحضارية',
      description: 'تعريف الوقف ومشروعيته، أركانه وشروطه، فضله وثوابه، ودوره الاقتصادي والاجتماعي والتعليمي في تمويل المرافق العامة.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l21', title: 'أحكام الوقف وآثاره الاقتصادية والتنموية والتعليمية', keyConcepts: ['حبس الأصل وتسبيل المنفعة', 'الأوقاف في بناء المدارس والمستشفيات'] },
      ],
    },
    {
      id: 'isl-u12',
      unitNumber: 12,
      title: 'مدخل إلى علم الميراث وأحكامه في الشريعة الإسلامية',
      description: 'مشروعية الميراث وحكمته، أركانه وشروطه، أسباب الإرث وموانعه، أصحاب الفروض والعصبات، وحكمة التفضيل ودحض الشبهات.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l22', title: 'أركان وشروط وأسباب وموانع الميراث في الفقه الإسلامي', keyConcepts: ['المورث والوارث والتركة', 'موانع الإرث: القتل العمد'] },
        { id: 'isl-l23', title: 'الوارثون بالفرض والتعصيب ومعايير التفاوت في الميراث', keyConcepts: ['الزوجان والوالدان والأبناء', 'معايير التفاوت في الميراث في الإسلام'] },
      ],
    },
    {
      id: 'isl-u13',
      unitNumber: 13,
      title: 'الربا والمعاملات المالية المعاصرة وقواعد الشريعة فيها',
      description: 'مفهوم الربا وحكمه ودليله، علة التحريم في الأصناف الستة، ربا الفضل وربا النسيئة، بيع الصرف، والقواعد البديلة كالمضاربة والمشاركة.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l24', title: 'أنواع الربا: ربا الفضل وربا النسيئة وعلة التحريم في الأصناف الستة', keyConcepts: ['الاتحاد في الجنس والعلة', 'التقابض الفوري والتماثل'] },
        { id: 'isl-l25', title: 'بيع الصرف وقواعد المعاملات المالية الحديثة والبدائل الشرعية', keyConcepts: ['تبادل العملات النقدية', 'المصارف التشاركية الإسلامية'] },
      ],
    },
    {
      id: 'isl-u14',
      unitNumber: 14,
      title: 'الحرية الشخصية ومدى ارتباطها بحقوق الآخرين',
      description: 'تحليل حديث السفينة النبوي، مفهوم الحرية وضوابطها في الإسلام، مسؤولية الفرد تجاه المجتمع، ومبدأ لا ضرر ولا ضرار.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l26', title: 'شرح حديث السفينة ومفهوم المسؤولية المجتمعية والحرية المسؤولة', keyConcepts: ['حرية الفرد تنتهي عندما تبدأ حرية الآخرين', 'الأمر بالمعروف'] },
      ],
    },
    {
      id: 'isl-u15',
      unitNumber: 15,
      title: 'أحكام الأسرة في الإسلام: النسب والتبني والكفالة',
      description: 'مفهوم النسب وأسبابه ووسائل إثباته ونفيه، تحريم التبني ومخاطره على الأنساب، ومشروعية الكفالة ورعاية الأيتام.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l27', title: 'النسب وأحكامه الشرعية ووسائل إثباته العلمية والشرعية', keyConcepts: ['الولد للفراش', 'حرمة التبني لحفظ الأنساب'] },
        { id: 'isl-l28', title: 'الكفالة ورعاية الأيتام كبديل إنساني وإسلامي للتبني', keyConcepts: ['أنا وكافل اليتيم في الجنة كهاتين', 'الوصية الواجبة'] },
      ],
    },
    {
      id: 'isl-u16',
      unitNumber: 16,
      title: 'العلاقات الاجتماعية بين المسلمين وغيرهم',
      description: 'أصل العلاقات الإنسانية: التعارف والتعايش السلمي، ضوابط وأسس معاملة غير المسلمين: البر والقسط والوفاء بالعهود، وحرية المعتقد.',
      isImportantInBac: true,
      lessons: [
        { id: 'isl-l29', title: 'أسس العلاقات الاجتماعية: التعارف، التعايش والبر والقسط', keyConcepts: ['لا ينهاكم الله عن الذين لم يقاتلوكم في الدين أن تبروهم وتقسطوا إليهم'] },
        { id: 'isl-l30', title: 'حقوق وواجبات غير المسلمين في المجتمع الإسلامي', keyConcepts: ['حرية المعتقد', 'حماية الأنفس والأموال والمعاملة الإنسانية'] },
      ],
    },
  ],
});

// -------------------------------------------------------------------------
// 2. التاريخ والجغرافيا (History & Geography) - مادة رسمية لجميع الشعب
// -------------------------------------------------------------------------
export const BAC_HISTORY_GEOGRAPHY_SUBJECT = (coef = 2): CurriculumSubject => ({
  id: 'history_geo',
  name: 'التاريخ والجغرافيا',
  coefficient: coef,
  icon: 'Compass',
  color: 'text-amber-700 dark:text-amber-400',
  bgLight: 'bg-amber-50 dark:bg-amber-950/40',
  units: [
    {
      id: 'hist-u1',
      unitNumber: 1,
      title: 'التاريخ 1: تطور العالم في ظل القطبية الثنائية (1945 - 1989)',
      description: 'معايير تشكل العالم، طبيعة الصراع بين المعسكرين الشرقي والغربي، الاستراتيجيات العسكرية والاقتصادية، الأزمات الدولية، التعايش السلمي، وسقوط الكتلة الشرقية.',
      isImportantInBac: true,
      lessons: [
        { id: 'hist-l1', title: 'بروز الصراع وتشكل العالم: معايير التشكل واستراتيجيات كل كتلة', keyConcepts: ['مبدأ ترومان، مشروع مارشال، حلف شمال الأطلسي OTAN', 'مبدأ جدانوف، الكومنفورم، الكوميكون، حلف وارسو'] },
        { id: 'hist-l2', title: 'الأزمات الدولية الكبرى في ظل الحرب الباردة', keyConcepts: ['أزمة برلين الأولى والثانية', 'أزمة كوريا 1950-1953', 'أزمة السويس 1956', 'أزمة الصواريخ في كوبا 1962'] },
        { id: 'hist-l3', title: 'مساعي الانفراج الدولي والتعايش السلمي ودور حركة عدم الانحياز', keyConcepts: ['مبادرة نيكيتا خروتشوف', 'مؤتمر باندونغ 1955 وبلجراد 1961', 'مؤتمر الجزائر 1973 والمطالبة بنظام اقتصادي عادل'] },
        { id: 'hist-l4', title: 'تفكك الكتلة الشرقية وانهيار الاتحاد السوفياتي والنظام الدولي الجديد', keyConcepts: ['سياسة البريسترويكا والغلاسنوست لميخائيل غورباتشوف', 'سقوط جدار برلين 1989', 'مؤتمر مالطا وإعلان الأحادية القطبية لبوش الأب'] },
      ],
    },
    {
      id: 'hist-u2',
      unitNumber: 2,
      title: 'التاريخ 2: الجزائر بين 1945 و 1989 (الثورة التحريرية الكبرى واسترجاع السيادة)',
      description: 'مجازر 8 ماي 1945، المنظمة الخاصة (OS)، أزمة حزب الشعب، اندلاع الثورة وبيان أول نوفمبر، هجمات الشمال القسنطيني ومؤتمر الصومام، استراتيجيات الاستعمار، والمفاوضات والاستقلال.',
      isImportantInBac: true,
      lessons: [
        { id: 'hist-l5', title: 'مجازر 8 ماي 1945 وإعادة بناء الحركة الوطنية وتأسيس المنظمة الخاصة (OS)', keyConcepts: ['اكتشاف المنظمة الخاصة 1950', 'أزمة حركة انتصار الحريات الديمقراطية بين المصاليين والمركزيين'] },
        { id: 'hist-l6', title: 'اندلاع ثورة أول نوفمبر 1954 واستراتيجية تنفيذ الثورة داخلياً وخارجياً', keyConcepts: ['بيان أول نوفمبر 1954', 'هجمات الشمال القسنطيني 20 أوت 1955 بقيادة زيغود يوسف', 'تدويل القضية في الأمم المتحدة'] },
        { id: 'hist-l7', title: 'مؤتمر الصومام 20 أوت 1956 وهيكلة الثورة عسكرياً وسياسياً', keyConcepts: ['المجلس الوطني للثورة CNRA ولجنة التنسيق والتنفيذ CCE', 'أولوية الداخل على الخارج والسياسي على العسكري'] },
        { id: 'hist-l8', title: 'استراتيجيات الاستعمار الفرنسي للقضاء على الثورة ورد فعل الشعب الجزائري', keyConcepts: ['مخطط شال وموريس والأسلاك الشائكة وحرب الإبادة', 'مشروع قسنطينة الإغرائي وديغول وسلم الشجعان', 'مظاهرات 11 ديسمبر 1960 ومظاهرات 17 أكتوبر 1961'] },
        { id: 'hist-l9', title: 'المفاوضات واتفاقيات إيفيان واسترجاع السيادة وبناء الدولة الجزائرية', keyConcepts: ['مفاوضات إيفيان الثانية مارس 1962', 'مؤتمر طرابلس واختياراته السياسية والاقتصادية والاجتماعية'] },
      ],
    },
    {
      id: 'hist-u3',
      unitNumber: 3,
      title: 'التاريخ 3: العالم الثالث بين تراجع الاستعمار واستمرارية حركات التحرر',
      description: 'تراجع الاستعمار وبروز حركات التحرر في آسيا وإفريقيا، الكفاح في الهند والهند الصينية ومصر، القضية الفلسطينية، والموقف الجزائري الثابت المساند للتحرر.',
      isImportantInBac: false,
      lessons: [
        { id: 'hist-l10', title: 'حركات التحرر في آسيا وإفريقيا (الهند، الهند الصينية، الثورة المصرية 1952)', keyConcepts: ['غاندي والعصيان المدني', 'معركة ديان بيان فو 1954 وجمال عبد الناصر'] },
        { id: 'hist-l11', title: 'القضية الفلسطينية والصراع العربي الإسرائيلي وموقف الجزائر الثابت', keyConcepts: ['وعد بلفور 1917 وقرار التقسيم 1947', 'الحروب العربية الإسرائيلية ومساندة الجزائر للحق الفلسطيني'] },
      ],
    },
    {
      id: 'geo-u1',
      unitNumber: 4,
      title: 'الجغرافيا 1: واقع الاقتصاد العالمي (التقدم والتخلف، وحركة رؤوس الأموال والطاقة)',
      description: 'إشكالية التقدم والتخلف وتحديد معايير ومؤشرات التصنيف، جغرافية المبادلات والتنقلات في العالم: أسواق البترول والغاز، تجارة الحبوب الغذائية، وحركة رؤوس الأموال والإعلام.',
      isImportantInBac: true,
      lessons: [
        { id: 'geo-l1', title: 'إشكالية التقدم والتخلف: المعايير الاقتصادية والاجتماعية والثقافية للتصنيف', keyConcepts: ['الناتج الداخلي الخام PIB ومؤشر التنمية البشرية IDH', 'خط الفصل بين دول الشمال المتقدم ودول الجنوب النامي'] },
        { id: 'geo-l2', title: 'حركة المبادلات والتنقلات في العالم: أسواق الطاقة (البترول والغاز الطبيعي)', keyConcepts: ['منظمة أوبك OPEC والشركات الكبرى', 'العوامل المتحكمة في أسعار المحروقات وأهميتها الجيوسياسية'] },
        { id: 'geo-l3', title: 'تجارة الحبوب (القمح والأرز) كسلاح أخضر وحركة رؤوس الأموال والإعلام', keyConcepts: ['السلاح الغذائي وضغوط الدول الكبرى', 'البورصات العالمية، صندوق النقد الدولي، والإعلام الاقتصادي'] },
      ],
    },
    {
      id: 'geo-u2',
      unitNumber: 5,
      title: 'الجغرافيا 2: القوى الاقتصادية الكبرى في العالم (الولايات المتحدة، الاتحاد الأوروبي، وشرق آسيا)',
      description: 'عوامل قوة الاقتصاد الأمريكي وأقاليمه الحيوية ومكانته العالمية، ظاهرة التكتل وقوة الاتحاد الأوروبي وإقليم الراين ومكانته التجارية، والعلاقة بين السكان والتنمية في شرق وجنوب شرق آسيا وقوة الصين واليابان.',
      isImportantInBac: true,
      lessons: [
        { id: 'geo-l4', title: 'القوة الاقتصادية للولايات المتحدة الأمريكية وتأثيرها على الاقتصاد العالمي', keyConcepts: ['العوامل الطبيعية والبشرية والتنظيمية', 'إقليم الشمال الشرقي وإقليم الجنوب والغرب الأمريكي', 'الدولار والشركات متعددة الجنسيات'] },
        { id: 'geo-l5', title: 'ظاهرة التكتل وأثرها في قوة الاتحاد الأوروبي ومكانته العالمية', keyConcepts: ['معاهدة روما وماستريخت', 'إقليم الراين والواجهة البحرية الشمالية', 'العملة الموحدة اليورو ومكانته في التجارة الدولية'] },
        { id: 'geo-l6', title: 'العلاقة بين السكان والتنمية في شرق وجنوب شرق آسيا (التنينات والنمور والصين)', keyConcepts: ['استثمار العنصر البشري والتأهيل العلمي', 'الصين واليابان وكوريا الجنوبية كأقطاب صناعية عالمية'] },
      ],
    },
    {
      id: 'geo-u3',
      unitNumber: 6,
      title: 'الجغرافيا 3: الاقتصاد والتنمية في دول الجنوب (الجزائر والبرازيل)',
      description: 'الاقتصاد الجزائري في العالم: الموارد، قطاع المحروقات والصناعة، التحديات واستراتيجيات التنويع، ونموذج التنمية في البرازيل والتباين الإقليمي بين المثلث الصناعي والأمازون.',
      isImportantInBac: true,
      lessons: [
        { id: 'geo-l7', title: 'الاقتصاد الجزائري في العالم: الإمكانيات، واقع التنمية، والآفاق المستقبلية', keyConcepts: ['الأمن الغذائي والطاقوي', 'تنويع الصادرات خارج المحروقات وجذب الاستثمارات'] },
        { id: 'geo-l8', title: 'التنمية في البرازيل: مؤشرات القوة الاقتصادية وظاهرة التباين الإقليمي والتحديات', keyConcepts: ['عملاق أمريكا اللاتينية والزراعة المتقدمة', 'المثلث الاقتصادي (ساو باولو، ريو، بيلو هوريزونتي) ومشاكل الأحياء القصديرية Favela'] },
      ],
    },
  ],
});

// -------------------------------------------------------------------------
// 3. اللغات الأجنبية: الفرنسية والإنجليزية (French & English)
// -------------------------------------------------------------------------
export const BAC_FRENCH_SUBJECT = (coef = 2): CurriculumSubject => ({
  id: 'french',
  name: 'اللغة الفرنسية (Français)',
  coefficient: coef,
  icon: 'Languages',
  color: 'text-blue-600 dark:text-blue-400',
  bgLight: 'bg-blue-50 dark:bg-blue-950/40',
  units: [
    {
      id: 'fr-u1',
      unitNumber: 1,
      title: "Le texte d'histoire et le témoignage historique (نص التاريخ والذاكرة)",
      description: 'النص التاريخي والشهادات الحية، علامات الذاتية والتجرد، نظام أزمنة السرد والماضي، ونموذج التقرير الموضوعي الشامل في البكالوريا (Compte rendu objectif).',
      isImportantInBac: true,
      lessons: [
        { id: 'fr-l1', title: "Le compte rendu objectif d'un texte d'histoire (المنهجية الرسمية)", keyConcepts: ['Accroche et référence textuelle', 'Idée générale et idées secondaires', 'Mots de transition et neutralité absolue'] },
        { id: 'fr-l2', title: "Les marques de subjectivité et la modalisation dans le texte historique", keyConcepts: ['Lexique mélioratif et dépréciatif', 'Verbes d\\'opinion et certitude', 'Visée communicative: informative, commémorative ou dénonciatrice'] },
        { id: 'fr-l3', title: "Le discours rapporté direct et indirect et les temps du récit", keyConcepts: ['Concordance des temps', 'Passé simple, imparfait et présent de narration'] },
      ],
    },
    {
      id: 'fr-u2',
      unitNumber: 2,
      title: "Le texte argumentatif et le débat d'idées (النص الحجاجي والمناظرة)",
      description: 'بنية النص الحجاجي، الدفاع عن أطروحة ودحض أخرى، الروابط المنطقية الحجاجية، ونموذج التقرير النقدي الرسمي (Compte rendu critique) للبكالوريا.',
      isImportantInBac: true,
      lessons: [
        { id: 'fr-l4', title: "La structure argumentative: Thèse, Arguments, Exemples, Réfutation", keyConcepts: ['Plan dialectique et plan inventaire', 'Connecteurs logiques d\\'opposition, cause, conséquence, concession'] },
        { id: 'fr-l5', title: "Le compte rendu critique: structure et paragraphe d'évaluation personnelle", keyConcepts: ['Partie informative', 'Partie critique avec jugement personnel motivé'] },
      ],
    },
    {
      id: 'fr-u3',
      unitNumber: 3,
      title: "L'appel et le texte exhortatif / incitatif (النداء والنص التحريضي)",
      description: 'بنية النداء الثلاثية: الوضعية السلبية (Constat négatif)، التحريض (Nécessité de changement)، والنداء المباشر (Appel)، وأفعال الأمر والالتزام.',
      isImportantInBac: true,
      lessons: [
        { id: 'fr-l6', title: "Structure en 3 étapes de l'appel et visée incitative / exhortative", keyConcepts: ['Situation insatisfaisante', 'Prise de conscience', 'Appel à l\\'action directe'] },
        { id: 'fr-l7', title: "Les verbes de modalité (falloir, devoir, pouvoir) et le mode impératif", keyConcepts: ['Obligation et exhortation', 'Pronoms d\\'interpellation (Nous, Vous)'] },
      ],
    },
  ],
});

export const BAC_ENGLISH_SUBJECT = (coef = 2): CurriculumSubject => ({
  id: 'english',
  name: 'اللغة الإنجليزية (English)',
  coefficient: coef,
  icon: 'Globe',
  color: 'text-violet-600 dark:text-violet-400',
  bgLight: 'bg-violet-50 dark:bg-violet-950/40',
  units: [
    {
      id: 'en-u1',
      unitNumber: 1,
      title: 'Ethics in Business (الأخلاقيات في المعاملات والأعمال ومكافحة الفساد)',
      description: 'محاربة الفساد والرشوة وتبييض الأموال والتقليد والتزوير، تشغيل الأطفال وقواعد النزاهة والشفافية وقواعد القرامر الأساسية في البكالوريا.',
      isImportantInBac: true,
      lessons: [
        { id: 'en-l1', title: 'Fighting Corruption, Bribery, Money Laundering, Fraud, and Counterfeiting', keyConcepts: ['Whistleblowing and transparency', 'Social responsibility and ethics in trade'] },
        { id: 'en-l2', title: 'Grammar: Expressing Wish and Regret (Wish, If only, It\\'s high time)', keyConcepts: ['Present wish: Past Simple', 'Past regret: Past Perfect', 'It\\'s high time + Past Simple'] },
        { id: 'en-l3', title: 'Passive Voice and Word Formation with Prefixes and Suffixes', keyConcepts: ['Active to passive transformations in all tenses', 'Negative prefixes: dis-, un-, il-, im-, in-, ir-'] },
      ],
    },
    {
      id: 'en-u2',
      unitNumber: 2,
      title: 'Safety First & Advertising (سلامة الغذاء والإشهار وسلوك المستهلك)',
      description: 'سلامة الأغذية والوجبات السريعة والسمنة والأغذية المعدلة جينياً، الإشهار التجاري وتأثيره على الأطفال، وحماية حقوق المستهلك.',
      isImportantInBac: true,
      lessons: [
        { id: 'en-l4', title: 'Food Safety, Junk Food, Organic Agriculture, and Consumer Protection', keyConcepts: ['Genetically modified food (GM food)', 'Deceptive advertising regulations'] },
        { id: 'en-l5', title: 'Grammar: Cause, Result and Concession (Because, So...that, Such...that, Although)', keyConcepts: ['So + adjective + that', 'Such + noun phrase + that', 'In spite of / Despite + V-ing/Noun'] },
      ],
    },
    {
      id: 'en-u3',
      unitNumber: 3,
      title: 'Astronomy and the Solar System (الفضاء والمجموعة الشمسية والكون)',
      description: 'المجموعة الشمسية والكواكب، الأقمار الاصطناعية، الجاذبية، استكشاف الفضاء، والتنبؤ بالطقس والكوارث الطبيعية.',
      isImportantInBac: true,
      lessons: [
        { id: 'en-l6', title: 'Planets, Gravitation, Satellites, and Scientific Space Exploration', keyConcepts: ['Solar system exploration', 'Space debris and astronomical research'] },
        { id: 'en-l7', title: 'Grammar: Conditionals (Type 0, 1, 2, 3) and Modals of Deduction', keyConcepts: ['Unless / If conditional rules', 'Must be, Can\\'t be, Might be'] },
      ],
    },
    {
      id: 'en-u4',
      unitNumber: 4,
      title: 'Feelings and Emotions & Education in the World (خاص بالأدب واللغات)',
      description: 'أنظمة التعليم المقارنة في الجزائر وبريطانيا وأمريكا، العواطف والمشاعر، ومنهجية كتابة المقال وفقرات البكالوريا الرسمية.',
      isImportantInBac: true,
      lessons: [
        { id: 'en-l8', title: 'Educational Systems Worldwide and Examination Systems', keyConcepts: ['Comprehensive education', 'Standardized testing and curriculum development'] },
        { id: 'en-l9', title: 'Written Expression Mastery: Topic Sentence, Supporting Ideas, Conclusion', keyConcepts: ['Paragraph coherence and linking words', 'Final -s, Final -ed pronunciation and syllable stress'] },
      ],
    },
  ],
});
`;

fs.writeFileSync(path.join(__dirname, 'curriculum_snippet1.txt'), curriculumCode);
console.log('Snippet 1 saved successfully');
