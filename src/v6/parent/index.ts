// Lane "parent": the V6 screens this lane has finished. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { Inbox } from './Inbox';
import { OwnAsk, OwnEnquire, OwnOpen } from './OwnPage';
import { PublicPage } from './PublicPage';

export { countNewEnquiries } from './enquiries';
export const lane: LaneModule = { screens: { par_open: OwnOpen, par_faq: OwnAsk, par_enq: OwnEnquire, inbox: Inbox }, publicPage: PublicPage };
