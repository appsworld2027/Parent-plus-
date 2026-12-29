// Lane "record" (lane D of V6.6): Record anything, Recordings and one recording. The pieces the class review uses too are in parts.tsx.
import type { LaneModule } from '../shell/lane';
import { RecordSheet } from './RecordSheet';
import { OneRecording, Recordings } from './recordings';

export { RecordSheet };
export const lane: LaneModule = { screens: { recs: Recordings, rec1: OneRecording } };
