import { CurriculumSubject, StreamCurriculum, TechEngineeringBranch } from '../../types';
import {
  MATH_2AS_COMMON_SUBJECT,
  PHYSICS_2AS_COMMON_SUBJECT,
  SHARED_GENERAL_2AS_SCITECH_SUBJECTS,
  withSubjectOverrides,
} from './sharedSciTech';

const BRANCH_LABELS: Record<TechEngineeringBranch, string> = {
  civil: 'هندسة مدنية',
  mechanical: 'هندسة ميكانيكية',
  electrical: 'هندسة كهربائية',
  methods: 'هندسة طرائق',
};

const TECH_METHODS_2AS_VERBATIM: CurriculumSubject = {
  id: 'tech_methods_2as',
  name: 'تخصص هندسة الطرائق',
  coefficient: 6,
  icon: 'FlaskConical',
  color: 'text-emerald-600 dark:text-emerald-400',
  bgLight: 'bg-emerald-50 dark:bg-emerald-950/40',
  units: [
    {
      id: '2as-tm-met-u1',
      unitNumber: 1,
      title: 'الكيمياء العضوية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-tm-met-l1',
          title: 'الفحوم الهيدروجينية المشبعة وغير المشبعة والعطرية (تفاعلات الاستبدال، الضم، البلمرة، الأكسدة)',
          keyConcepts: [],
        },
        {
          id: '2as-tm-met-l2',
          title: 'المركبات العضوية الأكسجينية (الكحولات، الألدهيدات، الكيتونات، الأحماض الكربوكسيلية)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-tm-met-u2',
      unitNumber: 2,
      title: 'الكيمياء المعدنية والعامة',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-met-l3', title: 'المحاليل المائية والمعايرة الحمضية-الأساسية', keyConcepts: [] },
        { id: '2as-tm-met-l4', title: 'تفاعلات الأكسدة والإرجاع والقياسات والتحليل الكيميائي', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-met-u3',
      unitNumber: 3,
      title: 'العمليات الوحدوية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-met-l5', title: 'التقطير البسيط والتقطير التجزيئي', keyConcepts: [] },
        { id: '2as-tm-met-l6', title: 'الاستخلاص بالمذيبات والترشيح والتبلور', keyConcepts: [] },
        { id: '2as-tm-met-l7', title: 'موازين المادة وموازين الطاقة', keyConcepts: [] },
      ],
    },
  ],
};

const TECH_MECHANICAL_2AS_VERBATIM: CurriculumSubject = {
  id: 'tech_mechanical_2as',
  name: 'تخصص الهندسة الميكانيكية',
  coefficient: 6,
  icon: 'Cog',
  color: 'text-blue-600 dark:text-blue-400',
  bgLight: 'bg-blue-50 dark:bg-blue-950/40',
  units: [
    {
      id: '2as-tm-mec-u1',
      unitNumber: 1,
      title: 'التحليل الوظيفي والإنشائي للمنتجات التقنية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-mec-l1', title: 'دفتر الشروط الوظيفي، مخطط التفاعلات (الأخطبوط)، ومخطط FAST', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-mec-u2',
      unitNumber: 2,
      title: 'الرسم التقني والتعريف البياني',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-mec-l2', title: 'الإسقاط العمودي، القطاعات البسيطة والمنكسرة، التوافقات والأبعاد', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-mec-u3',
      unitNumber: 3,
      title: 'مقاومة المواد',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-mec-l3', title: 'المد والانضغاط البسيط، القص البسيط، والانحناء المستوي البسيط', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-mec-u4',
      unitNumber: 4,
      title: 'التحريك وعمليات التصنيع',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-mec-l4', title: 'علم السكون (توازن جسم صلب)، علم الحركة (المستقيمة والدائرية)، وعمليات التصنيع والآلات', keyConcepts: [] },
      ],
    },
  ],
};

const TECH_ELECTRICAL_2AS_VERBATIM: CurriculumSubject = {
  id: 'tech_electrical_2as',
  name: 'تخصص الهندسة الكهربائية',
  coefficient: 6,
  icon: 'Zap',
  color: 'text-yellow-600 dark:text-yellow-400',
  bgLight: 'bg-yellow-50 dark:bg-yellow-950/40',
  units: [
    {
      id: '2as-tm-ele-u1',
      unitNumber: 1,
      title: 'الدارات الكهربائية في التيار المستمر',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-ele-l1', title: 'قوانين كيرشوف، نظريتا تيفنان ونورتن، الاستطاعة والطاقة الكهربائية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-ele-u2',
      unitNumber: 2,
      title: 'الكهرومغناطيسية والتيار المتناوب الجيبي',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-ele-l2', title: 'الدارات المغناطيسية، التيار المتناوب أحادي الطور وثلاثي الطور', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-ele-u3',
      unitNumber: 3,
      title: 'المنطق التوافقي والتعاقبي',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-ele-l3', title: 'البوابات المنطقية، التبسيط الجبري وبجدول كارنو، القلابات، العدادات، والسجلات', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-ele-u4',
      unitNumber: 4,
      title: 'المحولات والآلات الكهربائية الدوارة',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-ele-l4', title: 'المحول أحادي الطور ومبادئ تشغيل الآلات الكهربائية الدوارة', keyConcepts: [] },
      ],
    },
  ],
};

const TECH_CIVIL_2AS_VERBATIM: CurriculumSubject = {
  id: 'tech_civil_2as',
  name: 'تخصص الهندسة المدنية',
  coefficient: 6,
  icon: 'Building2',
  color: 'text-amber-600 dark:text-amber-400',
  bgLight: 'bg-amber-50 dark:bg-amber-950/40',
  units: [
    {
      id: '2as-tm-civ-u1',
      unitNumber: 1,
      title: 'عموميات حول البناء ومواد البناء',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-tm-civ-l1',
          title: 'عناصر المنشأة (الأساسات، الجدران، الأرضيات، السطوح) ومواد البناء (الروابط الهيدروليكية، الخرسانة، الفولاذ)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-tm-civ-u2',
      unitNumber: 2,
      title: 'الطوبوغرافيا',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-civ-l2', title: 'قياس المسافات والزوايا والارتفاعات والتسوية المباشرة', keyConcepts: [] },
      ],
    },
    {
      id: '2as-tm-civ-u3',
      unitNumber: 3,
      title: 'الميكانيك المطبقة',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-tm-civ-l3', title: 'علم السكون، عزوم العطالة، ومقاومة المواد (المد، الانضغاط، القص)', keyConcepts: [] },
      ],
    },
  ],
};

export function getTechMath2ASStream(branch: TechEngineeringBranch = 'civil'): StreamCurriculum {
  const engineeringSubject =
    branch === 'methods'
      ? TECH_METHODS_2AS_VERBATIM
      : branch === 'mechanical'
      ? TECH_MECHANICAL_2AS_VERBATIM
      : branch === 'electrical'
      ? TECH_ELECTRICAL_2AS_VERBATIM
      : TECH_CIVIL_2AS_VERBATIM;

  return {
    stream: 'tech_math',
    streamName: `السنة الثانية ثانوي (2AS) — تقني رياضي (${BRANCH_LABELS[branch]})`,
    subjects: [
      engineeringSubject,
      withSubjectOverrides(MATH_2AS_COMMON_SUBJECT, { id: '2as_tm_math', coefficient: 6 }),
      withSubjectOverrides(PHYSICS_2AS_COMMON_SUBJECT, { id: '2as_tm_phys', coefficient: 6 }),
      ...SHARED_GENERAL_2AS_SCITECH_SUBJECTS,
    ],
  };
}
