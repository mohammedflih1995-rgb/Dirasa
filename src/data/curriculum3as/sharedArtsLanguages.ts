import { CurriculumSubject } from '../../types';
import { SHARED_GENERAL_3AS_SCITECH_SUBJECTS } from './sharedSciTech';

export function buildArabic3ASArtsSubject(idPrefix: string, coefficient: number): CurriculumSubject {
  return {
    id: 'arabic',
    name: 'اللغة العربية وآدابها',
    coefficient,
    icon: 'BookOpen',
    color: 'text-rose-600 dark:text-rose-400',
    bgLight: 'bg-rose-50 dark:bg-rose-950/40',
    units: [
      {
        id: `${idPrefix}-ar-u1`,
        unitNumber: 1,
        title: 'الوحدة 1: الأدب في عصر الضعف والانحطاط',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ar-l1`,
            title: 'الشعر التعليمي، المديح النبوي، والنثر العلمي المتأدب (ابن خلدون)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-ar-u2`,
        unitNumber: 2,
        title: 'الوحدة 2: الشعر العربي الحديث والمعاصر',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ar-l2`,
            title: 'مدرسة الإحياء والبعث وشعر المنفى، المدرسة الرومانسية والمهجر، الالتزام، القضية الفلسطينية، الثورة الجزائرية، وظاهرة الحزن والألم والرمز والأسطورة في الشعر الحر',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-ar-u3`,
        unitNumber: 3,
        title: 'الوحدة 3: النثر العربي الحديث',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ar-l3`,
            title: 'فن المقال بأنواعه، وفن القصة والمسرحية في الأدب العربي الحديث',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-ar-u4`,
        unitNumber: 4,
        title: 'الوحدة 4: البلاغة والعروض وقواعد اللغة (برنامج موسّع للشعب الأدبية)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ar-l4`,
            title: 'الإعراب اللفظي والتقديري، الجمل التي لها محل والتي لا محل لها، لو ولولا ولوما، إذا وإذ وحينئذ، التمييز والحال، البدل وعطف البيان، نونا التوكيد، والجموع',
            keyConcepts: [],
          },
          {
            id: `${idPrefix}-ar-l5`,
            title: 'المجاز العقلي والمرسل، الاستعارة، الكناية، والتقويم النقدي',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildPhilosophy3ASArtsSubject(idPrefix: string, coefficient: number): CurriculumSubject {
  return {
    id: 'philosophy',
    name: 'الفلسفة',
    coefficient,
    icon: 'Brain',
    color: 'text-purple-600 dark:text-purple-400',
    bgLight: 'bg-purple-50 dark:bg-purple-950/40',
    units: [
      {
        id: `${idPrefix}-ph-u1`,
        unitNumber: 1,
        title: 'الإشكالية 1: في إدراك العالم الخارجي',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ph-l1`,
            title: 'الإحساس والإدراك، اللغة والفكر، الشعور واللاشعور، الذاكرة والخيال، العادة والإرادة',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-ph-u2`,
        unitNumber: 2,
        title: 'الإشكالية 2: في الأخلاق الموضوعية والأخلاق النسبية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ph-l2`,
            title: 'الأخلاق بين النسبية والمطلق، الحقوق والواجبات والعدل، الأسرة والأنظمة الاقتصادية والسياسية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-ph-u3`,
        unitNumber: 3,
        title: 'الإشكالية 3: في فلسفة العلوم',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-ph-l3`,
            title: 'الحقيقة العلمية والحقيقة الفلسفية المطلقة، الرياضيات، العلوم التجريبية، والعلوم الإنسانية',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildEnglish3ASArtsSubject(idPrefix: string, coefficient: number): CurriculumSubject {
  return {
    id: 'english',
    name: 'اللغة الإنجليزية',
    coefficient,
    icon: 'Globe2',
    color: 'text-cyan-600 dark:text-cyan-400',
    bgLight: 'bg-cyan-50 dark:bg-cyan-950/40',
    units: [
      {
        id: `${idPrefix}-en-u1`,
        unitNumber: 1,
        title: 'Unit 1: Exploring the Past (Ancient Civilizations)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-en-l1`,
            title: 'Rise and fall of ancient civilizations (Past Simple, Past Perfect, used to, quantifiers)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-en-u2`,
        unitNumber: 2,
        title: 'Unit 2: Ill-Gotten Gains Never Prosper (Ethics in Business)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-en-l2`,
            title: 'Fighting fraud, corruption, and counterfeiting (providing that, wish, passive voice)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-en-u3`,
        unitNumber: 3,
        title: 'Unit 3: Schools: Different and Alike (Education in the World)',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-en-l3`,
            title: 'Educational systems, comparative education, and school life (conditional types, comparatives)',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-en-u4`,
        unitNumber: 4,
        title: 'Unit 4: We Are a Family! (Feelings, Emotions and Humour)',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${idPrefix}-en-l4`,
            title: 'Empathy, solidarity, human relationships, and emotions (modals, reported speech)',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildFrench3ASArtsSubject(
  idPrefix: string,
  coefficient: number,
  includeProjet4: boolean
): CurriculumSubject {
  const units = [
    {
      id: `${idPrefix}-fr-u1`,
      unitNumber: 1,
      title: 'Projet 1: Le texte historique (النص التاريخي)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: `${idPrefix}-fr-l1`,
          title: "Réaliser une recherche documentaire et faire une synthèse de l'information",
          keyConcepts: [],
        },
      ],
    },
    {
      id: `${idPrefix}-fr-u2`,
      unitNumber: 2,
      title: 'Projet 2: Le texte argumentatif (النص الحجاجي)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: `${idPrefix}-fr-l2`,
          title: "Organiser un débat d'idées et rédiger un compte rendu critique",
          keyConcepts: [],
        },
      ],
    },
    {
      id: `${idPrefix}-fr-u3`,
      unitNumber: 3,
      title: "Projet 3: L'appel (النداء)",
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: `${idPrefix}-fr-l3`,
          title: "Lancer un appel pour mobiliser autour d'une cause humanitaire",
          keyConcepts: [],
        },
      ],
    },
  ];

  if (includeProjet4) {
    units.push({
      id: `${idPrefix}-fr-u4`,
      unitNumber: 4,
      title: 'Projet 4: La nouvelle fantastique (القصة الخيالية)',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: `${idPrefix}-fr-l4`,
          title: 'Rédiger une nouvelle fantastique en exprimant son imaginaire',
          keyConcepts: [],
        },
      ],
    });
  }

  return {
    id: 'french',
    name: 'اللغة الفرنسية',
    coefficient,
    icon: 'Languages',
    color: 'text-blue-600 dark:text-blue-400',
    bgLight: 'bg-blue-50 dark:bg-blue-950/40',
    units,
  };
}

export function buildMath3ASArtsSubject(idPrefix: string, coefficient: number): CurriculumSubject {
  return {
    id: 'math',
    name: 'الرياضيات',
    coefficient,
    icon: 'Calculator',
    color: 'text-indigo-600 dark:text-indigo-400',
    bgLight: 'bg-indigo-50 dark:bg-indigo-950/40',
    units: [
      {
        id: `${idPrefix}-m-u1`,
        unitNumber: 1,
        title: 'المحور 1: القسمة الإقليدية والموافقات في Z',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-m-l1`,
            title: 'القسمة الإقليدية، الموافقات، وخواصها',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-m-u2`,
        unitNumber: 2,
        title: 'المحور 2: المتتاليات العددية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-m-l2`,
            title: 'الاستدلال بالتراجع، المتتاليات الحسابية والهندسية',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-m-u3`,
        unitNumber: 3,
        title: 'المحور 3: الدوال كثيرات الحدود والدوال التناظرية',
        description: '',
        isImportantInBac: true,
        lessons: [
          {
            id: `${idPrefix}-m-l3`,
            title: 'الاشتقاقية، اتجاه التغير، والتمثيل البياني',
            keyConcepts: [],
          },
        ],
      },
      {
        id: `${idPrefix}-m-u4`,
        unitNumber: 4,
        title: 'المحور 4: الاحتمالات',
        description: '',
        isImportantInBac: false,
        lessons: [
          {
            id: `${idPrefix}-m-l4`,
            title: 'التجارب العشوائية، الاحتمالات المتساوية، والمتغير العشوائي',
            keyConcepts: [],
          },
        ],
      },
    ],
  };
}

export function buildSharedHistoryGeo3ASArts(coefficient: number): CurriculumSubject {
  const base = SHARED_GENERAL_3AS_SCITECH_SUBJECTS.find((s) => s.id === 'history_geo')!;
  return { ...base, coefficient };
}

export function buildSharedIslamic3ASArts(coefficient: number): CurriculumSubject {
  const base = SHARED_GENERAL_3AS_SCITECH_SUBJECTS.find((s) => s.id === 'islamic')!;
  return { ...base, coefficient };
}
