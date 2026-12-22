import { CurriculumSubject, StreamCurriculum } from '../../types';
import {
  MATH_2AS_COMMON_SUBJECT,
  PHYSICS_2AS_COMMON_SUBJECT,
  SHARED_GENERAL_2AS_SCITECH_SUBJECTS,
  withSubjectOverrides,
} from './sharedSciTech';

const SCIENCE_2AS_MATH_SUBJECT: CurriculumSubject = {
  id: '2as_math_sci',
  name: 'علوم الطبيعة والحياة',
  coefficient: 2,
  icon: 'Dna',
  color: 'text-teal-600 dark:text-teal-400',
  bgLight: 'bg-teal-50 dark:bg-teal-950/40',
  units: [
    {
      id: '2as-m-sc-u1',
      unitNumber: 1,
      title: 'التنظيم العصبي والهرموني',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-m-sc-l1', title: 'المنعكس العضلي، النقل المشبكي، وتنظيم التحلون', keyConcepts: [] },
      ],
    },
    {
      id: '2as-m-sc-u2',
      unitNumber: 2,
      title: 'الخلية وADN',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-m-sc-l2', title: 'الخلية وحدة بنيوية ووحدة مكونات الدعامة الوراثية (ADN)', keyConcepts: [] },
      ],
    },
    {
      id: '2as-m-sc-u3',
      unitNumber: 3,
      title: 'التنوع البيولوجي',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-m-sc-l3', title: 'الانقسام المنصف، الإلقاح، والطفرات والتنوع الوراثي', keyConcepts: [] },
      ],
    },
  ],
};

export const SECONDARY_2AS_MATH_STREAM: StreamCurriculum = {
  stream: 'math',
  streamName: 'السنة الثانية ثانوي (2AS) — رياضيات',
  subjects: [
    withSubjectOverrides(MATH_2AS_COMMON_SUBJECT, { id: '2as_math_math', coefficient: 7 }),
    withSubjectOverrides(PHYSICS_2AS_COMMON_SUBJECT, { id: '2as_math_phys', coefficient: 6 }),
    SCIENCE_2AS_MATH_SUBJECT,
    ...SHARED_GENERAL_2AS_SCITECH_SUBJECTS,
  ],
};
