// Lane "today": the V6 screens this lane has finished. Add a screen here and the app shows it; see src/v6/shell/README.md.
import type { LaneModule } from '../shell/lane';
import { TodayScreen } from './TodayScreen';

export const lane: LaneModule = { screens: { today: TodayScreen } };
