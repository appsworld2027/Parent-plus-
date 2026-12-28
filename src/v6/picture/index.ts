// A picture for a parent (V6.6-CHG-42): the sharing part of Record's check step, the pictures a coach shared, and the screen "What the parent sees". Lane G, P348.
import type { LaneModule } from '../shell/lane';
import { SharedScreen } from './SharedScreen';

export type { MomentForShare } from './model';
export { useShare, type Share, type ShareLine } from './useShare';
export { SharedImage, SharedPictures, SharedThumb, useShares } from './shares';
export const lane: LaneModule = { screens: { shr1: SharedScreen } };
