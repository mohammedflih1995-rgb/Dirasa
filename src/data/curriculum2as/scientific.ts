import { CurriculumSubject, StreamCurriculum } from '../../types';
import {
  MATH_2AS_COMMON_SUBJECT,
  PHYSICS_2AS_COMMON_SUBJECT,
  SHARED_GENERAL_2AS_SCITECH_SUBJECTS,
  withSubjectOverrides,
} from './sharedSciTech';

const SCIENCE_2AS_SCIENTIFIC_SUBJECT: CurriculumSubject = {
  id: '2as_sci_sci',
  name: 'علوم الطبيعة والحياة',
  coefficient: 6,
  icon: 'Dna',
  color: 'text-teal-600 dark:text-teal-400',
  bgLight: 'bg-teal-50 dark:bg-teal-950/40',
  units: [
    {
      id: '2as-sc-u1',
      unitNumber: 1,
      title: 'آليات التنظيم العصبي',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-sc-l1', title: 'المنعكس العضلي، النقل المشبكي، والإدماج العصبي', keyConcepts: [] },
      ],
    },
    {
      id: '2as-sc-u2',
      unitNumber: 2,
      title: 'آليات التنظيم الهرموني',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-sc-l2', title: 'تنظيم نسبة السكر في الدم (التحلون) ودور البنكرياس', keyConcepts: [] },
      ],
    },
    {
      id: '2as-sc-u3',
      unitNumber: 3,
      title: 'التنسيق العصبي الهرموني',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-sc-l3', title: 'المراقبة تحت السريرية النخامية للدورة الجنسية', keyConcepts: [] },
      ],
    },
    {
      id: '2as-sc-u4',
      unitNumber: 4,
      title: 'وحدة الكائنات الحية',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-sc-l4', title: 'الخلية وحدة بنيوية بالمجهر الضوئي والإلكتروني', keyConcepts: [] },
        { id: '2as-sc-l5', title: 'وحدة مكونات الدعامة الوراثية (ADN)', keyConcepts: [] },
      ],
    },
    {
      id: '2as-sc-u5',
      unitNumber: 5,
      title: 'أسس التنوع البيولوجي',
      description: '',
      isImportantInBac: true,
      lessons: [
        { id: '2as-sc-l6', title: 'الانقسام المنصف، الإلقاح، والطفرات والتنوع الوراثي', keyConcepts: [] },
      ],
    },
    {
      id: '2as-sc-u6',
      unitNumber: 6,
      title: 'الجغرافيا القديمة لمنطقة',
      description: '',
      isImportantInBac: false,
      lessons: [
        { id: '2as-sc-l7', title: 'التكتونية العامة، البنية الداخلية للكرة الأرضية، الصخور الرسوبية والمستحثات', keyConcepts: [] },
      ],
    },
  ],
};

// Unit 9 (الظواهر الضوئية) is exclusively for Math and Tech Math streams — excluded from Experimental Sciences
const PHYSICS_2AS_SCIENTIFIC_SUBJECT: CurriculumSubject = {
  ...withSubjectOverrides(PHYSICS_2AS_COMMON_SUBJECT, { id: '2as_sci_phys', coefficient: 5 }),
  units: PHYSICS_2AS_COMMON_SUBJECT.units.filter((u) => u.id !== '2as-st-p-u9'),
};

export const SECONDARY_2AS_SCIENTIFIC_STREAM: StreamCurriculum = {
  stream: 'scientific',
  streamName: 'السنة الثانية ثانوي (2AS) — علوم تجريبية',
  subjects: [
    SCIENCE_2AS_SCIENTIFIC_SUBJECT,
    withSubjectOverrides(MATH_2AS_COMMON_SUBJECT, { id: '2as_sci_math', coefficient: 5 }),
    PHYSICS_2AS_SCIENTIFIC_SUBJECT,
    ...SHARED_GENERAL_2AS_SCITECH_SUBJECTS,
  ],
};
