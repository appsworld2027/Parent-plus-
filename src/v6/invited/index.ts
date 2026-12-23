// Lane "invited": the V6 screens this lane has finished. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { ShellScreen } from './ShellScreen';
import { invitedStart } from './start';

export { InvitedFlow } from './InvitedFlow';
export { VERIFY_BY_CODE } from './flow';

export const lane: LaneModule = {
  screens: { a_invite: ShellScreen, a_verify: ShellScreen, a_role: ShellScreen, a_profile: ShellScreen, a_assigned: ShellScreen },
  start: async () => invitedStart(),
};
