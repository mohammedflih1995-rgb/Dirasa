import { CurriculumSubject } from '../../types';
import { SHARED_GENERAL_2AS_SCITECH_SUBJECTS, withSubjectOverrides } from './sharedSciTech';

export function buildArabic2ASArtsSubject(id: string, coefficient: number): CurriculumSubject {
  return {
    id,
    name: 'اللغة العربية وآدابها',
    coefficient,
    icon: 'BookOpen',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: `${id}-u1`,
        unitNumber: 1,
        title: 'الوحدة 1: النزعة العقلية والتجديد في الشعر العباسي',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l1`,
            title: 'التجديد في أغراض القصيدة العباسية (أبو تمام، المتنبي، المعري)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u2`,
        unitNumber: 2,
        title: 'الوحدة 2: النثر العلمي والمتأدب في العصر العباسي',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l2`,
            title: 'أدب الجاحظ، ابن خلدون، والقزويني وخصائص النثر العباسي',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u3`,
        unitNumber: 3,
        title: 'الوحدة 3: الشعر الاجتماعي والزهد في العصر العباسي',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${id}-l3`,
            title: 'شعر الزهد والحكمة والإصلاح الاجتماعي (أبو العتاهية، ابن الرومي)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u4`,
        unitNumber: 4,
        title: 'الوحدة 4: الأدب في الأندلس والمغرب العربي',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l4`,
            title: 'وصف الطبيعة الأندلسية، فن الموشحات، ورثاء المدن والممالك',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u5`,
        unitNumber: 5,
        title: 'الوحدة 5: البلاغة والعروض وقواعد النحو والصرف',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l5`,
            title: 'التشبيه التمثيلي والضمني، الاستعارة، الكناية، البحور الشعرية، وقواعد النحو والصرف',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildPhilosophy2ASArtsSubject(id: string, coefficient: number): CurriculumSubject {
  return {
    id,
    name: 'الفلسفة',
    coefficient,
    icon: 'Brain',
    color: 'text-purple-600 dark:text-purple-400',
    bgLight: 'bg-purple-50 dark:bg-purple-950/40',
    units: [
      {
        id: `${id}-u1`,
        unitNumber: 1,
        title: 'الإشكالية 1: السؤال بين المشكلة والإشكالية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l1`,
            title: 'المشكلة العلمية والإشكالية الفلسفية وأهمية التفكير الفلسفي',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u2`,
        unitNumber: 2,
        title: 'الإشكالية 2: الفكر بين المبدأ والواقع',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l2`,
            title: 'انطباق الفكر مع نفسه (المنطق الصوري وأرسطو)',
            keyConcepts: [],
          },
          {
            id: `${id}-l3`,
            title: 'انطباق الفكر مع الواقع (الاستقراء والتجربة العلمية)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u3`,
        unitNumber: 3,
        title: 'الإشكالية 3: العلاقات بين الناس',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l4`,
            title: 'الشعور بالأنا والشعور بالغير، الحرية والمسؤولية، والعنف والتسامح',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u4`,
        unitNumber: 4,
        title: 'الإشكالية 4: مذاهب فلسفية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l5`,
            title: 'المذهب العقلاني والمذهب التجريبي',
            keyConcepts: [],
          },
          {
            id: `${id}-l6`,
            title: 'المذهب البراغماتي والمذهب الوجودي',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildEnglish2ASArtsSubject(
  id: string,
  coefficient: number,
  includeUnit6: boolean
): CurriculumSubject {
  const units = [
    {
      id: `${id}-u1`,
      unitNumber: 1,
      title: 'Unit 1: Signs of the Time (Lifestyles)',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: `${id}-l1`,
          title: 'Comparing past and present lifestyles (used to, going to, modals)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: `${id}-u2`,
      unitNumber: 2,
      title: 'Unit 2: Make Peace (Peace & Conflict Resolution)',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: `${id}-l2`,
          title: 'International organizations (UN, UNICEF) and human rights',
          keyConcepts: [],
        },
      ],
    },
    {
      id: `${id}-u3`,
      unitNumber: 3,
      title: 'Unit 3: Waste Not, Want Not (Conservation & Environment)',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: `${id}-l3`,
          title: 'Natural resources, renewable energy, and sustainable development',
          keyConcepts: [],
        },
      ],
    },
    {
      id: `${id}-u4`,
      unitNumber: 4,
      title: 'Unit 4: Budding Scientist (Science & Experiments)',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: `${id}-l4`,
          title: 'Scientific experiments, hypotheses, and conditional sentences (Types 0, 1, 2)',
          keyConcepts: [],
        },
      ],
    },
    {
      id: `${id}-u5`,
      unitNumber: 5,
      title: 'Unit 5: News and Tales (Literature & Media)',
      description: '',
      isImportantInBac: false,
      lessons: [
        {
          id: `${id}-l5`,
          title: 'Literary texts, storytelling, disasters, and reported speech',
          keyConcepts: [],
        },
      ],
    },
  ];

  if (includeUnit6) {
    units.push({
      id: `${id}-u6`,
      unitNumber: 6,
      title: 'Unit 6: No Man is an Island',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: `${id}-l6`,
          title: 'Humanitarian aid, charity work, and community solidarity',
          keyConcepts: [],
        },
      ],
    });
  }

  return {
    id,
    name: 'اللغة الإنجليزية',
    coefficient,
    icon: 'Globe2',
    color: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/40',
    units,
  };
}

export function buildFrench2ASArtsSubject(id: string, coefficient: number): CurriculumSubject {
  return {
    id,
    name: 'اللغة الفرنسية',
    coefficient,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units: [
      {
        id: `${id}-u1`,
        unitNumber: 1,
        title: 'Projet 1: Le discours objectivé (النص العلمي والتفسيري)',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${id}-l1`,
            title: 'Présenter un fait ou un phénomène scientifique et les procédés explicatifs',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u2`,
        unitNumber: 2,
        title: 'Projet 2: Le plaidoyer et le réquisitoire (النص الحجاجي)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l2`,
            title: 'Défendre une cause (plaidoyer) ou dénoncer un fait (réquisitoire)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u3`,
        unitNumber: 3,
        title: "Projet 3: La nouvelle d'anticipation / Le fait divers / Le reportage touristique",
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${id}-l3`,
            title: "Rédiger un récit d'anticipation, un fait divers ou un reportage touristique",
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildMath2ASArtsSubject(id: string, coefficient: number): CurriculumSubject {
  return {
    id,
    name: 'الرياضيات',
    coefficient,
    icon: 'Calculator',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: `${id}-u1`,
        unitNumber: 1,
        title: 'المحور 1: النسب المئوية والمؤشرات',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${id}-l1`,
            title: 'التطور المطلق والنسبي، المعامل الضربي، والمؤشرات',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u2`,
        unitNumber: 2,
        title: 'المحور 2: الإحصاء والاحتمالات',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${id}-l2`,
            title: 'مؤشرات التشتت، مخططات العلبة، وحساب الاحتمالات البسيطة',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u3`,
        unitNumber: 3,
        title: 'المحور 3: المتتاليات العددية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l3`,
            title: 'المتتاليات الحسابية والهندسية والحد العام ومجموع الحدود',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${id}-u4`,
        unitNumber: 4,
        title: 'المحور 4: الدوال العددية كثيرات الحدود والاشتقاقية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${id}-l4`,
            title: 'دوال الدرجة الثانية والثالثة، العدد المشتق، المماس، واتجاه التغير',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildSharedHistoryGeo2AS(id: string, coefficient: number): CurriculumSubject {
  const base = SHARED_GENERAL_2AS_SCITECH_SUBJECTS.find((s) => s.id === '2as_st_hg')!;
  return withSubjectOverrides(base, { id, coefficient });
}

export function buildSharedIslamic2AS(id: string, coefficient: number): CurriculumSubject {
  const base = SHARED_GENERAL_2AS_SCITECH_SUBJECTS.find((s) => s.id === '2as_st_isl')!;
  return withSubjectOverrides(base, { id, coefficient });
}
