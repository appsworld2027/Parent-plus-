// Lane "picture" (lane G of V6.6): what the parent sees of a shared picture. Lane G owns this folder from here on and puts the real screen in the place of `Named`. Words: src/library/data/copy/lanes/picture.en.json.
import { Named } from '../shell/Named';
import type { LaneModule } from '../shell/lane';

export const lane: LaneModule = { screens: { shr1: Named } };
