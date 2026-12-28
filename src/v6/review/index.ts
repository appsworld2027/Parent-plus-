// Lane "review" (lane E of V6.6): the class review sheet, Class history, Saved class review, Activity memory and My teaching. Lane E owns this folder from here on:
// put each real screen in the place of `Named`, and the real sheet in the place of the empty one. Words: src/library/data/copy/lanes/review.en.json.
import { ActivityMemory, ClassHistory, MyTeaching, SavedReview } from '../memory/screens';
import type { LaneModule } from '../shell/lane';

export { ReviewSheet } from './ReviewSheet';
export const lane: LaneModule = { screens: { chist: ClassHistory, crec: SavedReview, actm: ActivityMemory, teach: MyTeaching } };
