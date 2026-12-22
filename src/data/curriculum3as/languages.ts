import { CurriculumSubject, StreamCurriculum } from '../../types';
import {
  buildArabic3ASArtsSubject,
  buildEnglish3ASArtsSubject,
  buildFrench3ASArtsSubject,
  buildMath3ASArtsSubject,
  buildPhilosophy3ASArtsSubject,
  buildSharedHistoryGeo3ASArts,
  buildSharedIslamic3ASArts,
} from './sharedArtsLanguages';

const THIRD_LANGUAGE_3AS_SUBJECT: CurriculumSubject = {
  id: 'third_language',
  name: 'اللغة الأجنبية الثالثة (إسبانية / ألمانية / إيطالية)',
  coefficient: 4,
  icon: 'Languages',
  color: 'text-fuchsia-600 dark:text-fuchsia-400',
  bgLight: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
  units: [
    {
      id: '3as-lang-l3-u1',
      unitNumber: 1,
      title: 'الوحدة 1: التراث والحضارات والتبادل الثقافي',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-lang-l3-l1',
          title: 'المعالم التاريخية، التقاليد، والتنوع الثقافي',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-lang-l3-u2',
      unitNumber: 2,
      title: 'الوحدة 2: التكنولوجيا ووسائل الإعلام الحديثة',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-lang-l3-l2',
          title: 'تطور الاتصال، الشبكات الاجتماعية، وتأثير التكنولوجيا',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '3as-lang-l3-u3',
      unitNumber: 3,
      title: 'الوحدة 3: البيئة والتنمية المستدامة والقيم الإنسانية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '3as-lang-l3-l3',
          title: 'حماية البيئة، التضامن الإنساني، وحقوق الإنسان',
          keyConcepts: [],
        },
      ],
    },
  ],
};

export const SECONDARY_3AS_LANGUAGES_STREAM: StreamCurriculum = {
  stream: 'languages',
  streamName: 'بكالوريا — لغات أجنبية',
  subjects: [
    buildArabic3ASArtsSubject('3as-lang', 5),
    buildFrench3ASArtsSubject('3as-lang', 5, true),
    buildEnglish3ASArtsSubject('3as-lang', 5),
    THIRD_LANGUAGE_3AS_SUBJECT,
    buildSharedHistoryGeo3ASArts(4),
    buildPhilosophy3ASArtsSubject('3as-lang', 2),
    buildSharedIslamic3ASArts(2),
    buildMath3ASArtsSubject('3as-lang', 2),
  ],
};
