import { StreamCurriculum } from '../../types';
import {
  buildArabic3ASArtsSubject,
  buildEnglish3ASArtsSubject,
  buildFrench3ASArtsSubject,
  buildMath3ASArtsSubject,
  buildPhilosophy3ASArtsSubject,
  buildSharedHistoryGeo3ASArts,
  buildSharedIslamic3ASArts,
} from './sharedArtsLanguages';

export const SECONDARY_3AS_LITERATURE_STREAM: StreamCurriculum = {
  stream: 'literature',
  streamName: 'بكالوريا — آداب وفلسفة',
  subjects: [
    buildArabic3ASArtsSubject('3as-lit', 6),
    buildPhilosophy3ASArtsSubject('3as-lit', 6),
    buildSharedHistoryGeo3ASArts(4),
    buildFrench3ASArtsSubject('3as-lit', 3, false),
    buildEnglish3ASArtsSubject('3as-lit', 3),
    buildSharedIslamic3ASArts(2),
    buildMath3ASArtsSubject('3as-lit', 2),
  ],
};
