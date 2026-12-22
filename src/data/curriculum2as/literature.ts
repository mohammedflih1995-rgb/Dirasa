import { StreamCurriculum } from '../../types';
import {
  buildArabic2ASArtsSubject,
  buildEnglish2ASArtsSubject,
  buildFrench2ASArtsSubject,
  buildMath2ASArtsSubject,
  buildPhilosophy2ASArtsSubject,
  buildSharedHistoryGeo2AS,
  buildSharedIslamic2AS,
} from './sharedArtsLanguages';

export const SECONDARY_2AS_LITERATURE_STREAM: StreamCurriculum = {
  stream: 'literature',
  streamName: 'السنة الثانية ثانوي (2AS) — آداب وفلسفة',
  subjects: [
    buildArabic2ASArtsSubject('2as_lit_arab', 5),
    buildPhilosophy2ASArtsSubject('2as_lit_phil', 5),
    buildSharedHistoryGeo2AS('2as_lit_hg', 3),
    buildFrench2ASArtsSubject('2as_lit_fr', 3),
    buildEnglish2ASArtsSubject('2as_lit_en', 3, false),
    buildSharedIslamic2AS('2as_lit_isl', 2),
    buildMath2ASArtsSubject('2as_lit_math', 2),
  ],
};
