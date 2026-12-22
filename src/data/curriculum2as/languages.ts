import { CurriculumSubject, StreamCurriculum } from '../../types';
import {
  buildArabic2ASArtsSubject,
  buildEnglish2ASArtsSubject,
  buildFrench2ASArtsSubject,
  buildMath2ASArtsSubject,
  buildPhilosophy2ASArtsSubject,
  buildSharedHistoryGeo2AS,
  buildSharedIslamic2AS,
} from './sharedArtsLanguages';

const THIRD_LANGUAGE_2AS_SUBJECT: CurriculumSubject = {
  id: '2as_lang_l3',
  name: 'اللغة الأجنبية الثالثة (إسبانية / ألمانية / إيطالية)',
  coefficient: 4,
  icon: 'Languages',
  color: 'text-fuchsia-600 dark:text-fuchsia-400',
  bgLight: 'bg-fuchsia-50 dark:bg-fuchsia-950/40',
  units: [
    {
      id: '2as-lang-l3-u1',
      unitNumber: 1,
      title: 'الوحدة 1: التعريف بالنفس والعائلة والحياة اليومية',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-lang-l3-l1',
          title: 'التحية، تقديم النفس والعائلة، والأنشطة اليومية والمدرسية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-lang-l3-u2',
      unitNumber: 2,
      title: 'الوحدة 2: المدن والسياحة والثقافة',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-lang-l3-l2',
          title: 'وصف المدن والمعالم السياحية، السفر، والتقاليد الثقافية',
          keyConcepts: [],
        },
      ],
    },
    {
      id: '2as-lang-l3-u3',
      unitNumber: 3,
      title: 'الوحدة 3: المجتمع والبيئة والتكنولوجيا',
      description: '',
      isImportantInBac: true,
      lessons: [
        {
          id: '2as-lang-l3-l3',
          title: 'الحياة الاجتماعية، حماية البيئة، ووسائل الاتصال الحديثة',
          keyConcepts: [],
        },
      ],
    },
  ],
};

export const SECONDARY_2AS_LANGUAGES_STREAM: StreamCurriculum = {
  stream: 'languages',
  streamName: 'السنة الثانية ثانوي (2AS) — لغات أجنبية',
  subjects: [
    buildFrench2ASArtsSubject('2as_lang_fr', 5),
    buildEnglish2ASArtsSubject('2as_lang_en', 5, true),
    buildArabic2ASArtsSubject('2as_lang_arab', 4),
    THIRD_LANGUAGE_2AS_SUBJECT,
    buildPhilosophy2ASArtsSubject('2as_lang_phil', 2),
    buildSharedHistoryGeo2AS('2as_lang_hg', 2),
    buildSharedIslamic2AS('2as_lang_isl', 2),
    buildMath2ASArtsSubject('2as_lang_math', 2),
  ],
};
