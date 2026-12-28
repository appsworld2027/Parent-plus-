// The only place that knows the lanes. Today comes with the shell; every other lane is a part of its own that is fetched when one of its screens is opened, and behind the coach's back
// once Today stands (QA-DEF-1101). What a lane asks before the first screen (`start`) is small and never waits for its screens.
import { appConfig } from '../../config';
import { later } from '../../start/Later';
import type { Part } from '../../start/part';
import { part, withLetters } from '../../start/parts';
import { invitedStart } from '../invited/start';
import { startRoute } from '../look/service';
import { lane as today } from '../today';
import { start as weekStart } from '../week/start';
import { Arriving } from './Arriving';
import { SheetArriving } from './SheetArriving';
import type { LaneModule, V6Screen } from './lane';
import type { RecordSheetProps, ReviewSheetProps } from './sheets';
import { ROUTES, ROUTE_NAMES, type EarlierScreen, type Lane, type RouteName } from './routes';

const EXTRA = part('v6-extra', withLetters(() => import('../more')));
const FAR = {
  classes: part('v6-classes', withLetters(() => import('../classes'))), students: part('v6-students', withLetters(() => import('../students'))), week: part('v6-week', withLetters(() => import('../week'))), growth: part('v6-growth', withLetters(() => import('../growth'))),
  identity: part('v6-identity', withLetters(() => import('../identity'))), look: part('v6-look', withLetters(() => import('../look'))), parent: part('v6-parent', withLetters(() => import('../parent'))), invited: part('v6-invited', withLetters(() => import('../invited'))),
  record: part('v6-record', withLetters(() => import('../record'))), review: part('v6-review', withLetters(() => import('../review'))), picture: part('v6-picture', withLetters(() => import('../picture'))),
} satisfies Partial<Record<Lane, Part<{ lane: LaneModule }>>>;
/** In the order a coach is likely to need them. */
export const SHELL_PARTS: readonly Part[] = [FAR.classes, FAR.students, FAR.record, FAR.review, FAR.week, FAR.growth, FAR.identity, EXTRA, FAR.look, FAR.parent, FAR.picture, FAR.invited];

const far = (lane: keyof typeof FAR): LaneModule['screens'] => Object.fromEntries(ROUTE_NAMES.filter(r => ROUTES[r].lane === lane).map(r => [r, later(FAR[lane] as Part<{ lane: LaneModule }>, m => m.lane.screens[r]!, Arriving)]));
export const lanes: Record<Lane, LaneModule> = {
  today, classes: { screens: far('classes') }, students: { screens: far('students') }, growth: { screens: far('growth') }, identity: { screens: far('identity') }, parent: { screens: far('parent') },
  record: { screens: far('record') }, review: { screens: far('review') }, picture: { screens: far('picture') },
  week: { screens: far('week'), start: weekStart }, invited: { screens: far('invited'), start: async () => invitedStart() }, look: { screens: far('look'), start: async () => startRoute(appConfig.environment, globalThis.location?.search) },
};
/** Lanes that may ask for a first screen, in the order they are asked. */
export const START_ORDER: readonly Lane[] = ['invited', 'week', 'look'];
export function screenFor(route: RouteName, from: Record<Lane, LaneModule> = lanes): V6Screen | null {
  const owner = ROUTES[route].lane;
  return owner === 'setup' ? null : from[owner].screens[route] ?? null;
}
/** Screens V6 does not draw and the product needs, opened under the name of the earlier one (src/v6/more). */
export const more: Partial<Record<EarlierScreen, V6Screen>> = { Fees: later(EXTRA, m => m.MORE.Fees!, Arriving) };
/** The two sheets that open over any screen (sheets.ts). */
export const RecordSheet = later<Awaited<ReturnType<typeof FAR.record.load>>, RecordSheetProps>(FAR.record, m => m.RecordSheet, SheetArriving);
export const ReviewSheet = later<Awaited<ReturnType<typeof FAR.review.load>>, ReviewSheetProps>(FAR.review, m => m.ReviewSheet, SheetArriving);
