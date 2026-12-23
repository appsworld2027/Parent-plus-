// V6-SCR-01: the eight Welcome slides, by library id. A coach character, then an app screen, in turn (V6-R-49).
import type { AppTextKey } from '../library';
export const SLIDE_MS = 4500, ENTER_MS = 576, HOLD_MS = 4104, EXIT_MS = 4608;
export type Slide = { picture: string; screen: boolean; lead: AppTextKey; accent: AppTextKey; line: AppTextKey };
export const SLIDES: readonly Slide[] = [
  { picture: 'character/drawing-female', screen: false, lead: 'common.teach', accent: 'common.we-ll-do-the-rest', line: 'common.tell-us-when-you-teach-everything-else-follo' },
  { picture: 'screen/today', screen: true, lead: 'common.your-schedule', accent: 'common.sorted', line: 'common.classes-plans-and-what-s-next-on-one-home-sc' },
  { picture: 'character/phonetics-female', screen: false, lead: 'common.your-week', accent: 'common.becomes-classes', line: 'common.say-it-snap-it-or-type-it-we-build-your-clas' },
  { picture: 'screen/attendance', screen: true, lead: 'common.attendance', accent: 'common.in-one-tap', line: 'common.mark-the-class-and-track-every-student' },
  { picture: 'character/gymnastics-male', screen: false, lead: 'common.a-page-parents', accent: 'common.trust', line: 'common.share-one-link-or-qr-families-see-your-class' },
  { picture: 'screen/feedback', screen: true, lead: 'common.one-click', accent: 'common.feedback-2', line: 'common.tap-speak-or-type-parents-hear-only-what-you' },
  { picture: 'character/football-male', screen: false, lead: 'common.grow-with', accent: 'common.confidence', line: 'common.feedback-ideas-and-a-clear-view-of-your-coac' },
  { picture: 'screen/fees', screen: true, lead: 'common.fees', accent: 'common.tracked', line: 'common.see-who-has-paid-and-who-is-due-parents-pay' },
];
/** When slide i comes in, rests and leaves, on one shared clock that loops. The last slide leaves as the loop restarts. */
export function slideTimes(i: number, count = SLIDES.length): [number, number, number, number] {
  const start = i * SLIDE_MS, end = count * SLIDE_MS;
  return [start, start + ENTER_MS, start + HOLD_MS, Math.min(start + EXIT_MS, end)];
}
