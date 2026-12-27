// Lane "parent": the V6 screens this lane has finished. The page a visitor opens from a link (V6-R-32) is PublicPage.tsx, opened without the shell (src/start/parts.ts). Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { Inbox } from './Inbox';
import { OwnAsk, OwnEnquire, OwnOpen } from './OwnPage';

export { countNewEnquiries } from './enquiries';
export const lane: LaneModule = { screens: { par_open: OwnOpen, par_faq: OwnAsk, par_enq: OwnEnquire, inbox: Inbox } };
