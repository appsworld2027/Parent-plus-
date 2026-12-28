// Lane "record" (lane D of V6.6): Record anything, Recordings and one recording. The pieces the class review uses too are in parts.tsx.
import { Named } from '../shell/Named';
import type { LaneModule } from '../shell/lane';
import { RecordSheet } from './RecordSheet';

export { RecordSheet };
export const lane: LaneModule = { screens: { recs: Named, rec1: Named } };
