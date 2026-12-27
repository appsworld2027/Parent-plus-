// Screens V6 does not draw and the product needs (V6-XSC rows), in the V6 look. The shell opens one here when a V6 screen asks for the earlier screen of that name.
import { FeeRecords } from '../extra/FeeRecords';
import type { V6Screen } from '../shell/lane';
import type { EarlierScreen } from '../shell/routes';

export const MORE: Partial<Record<EarlierScreen, V6Screen>> = { Fees: FeeRecords };
/** Opened by a V6 screen itself, which passes who it is about and where Back goes. */
export { can } from './can';
export { SafetyNote } from './SafetyNote';
export { Families } from './Families';
export { Enrolment } from './Enrolment';
