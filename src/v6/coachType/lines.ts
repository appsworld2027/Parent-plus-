// The words a coach type puts into V6's own places. Which line is the picker's choice (src/curriculum/pick.ts); here is only whether it may stand there and what it opens. Pure.
import { pickCoachLine, type CoachTypeEntry, type CoachTypeLine, type JourneyStage, type PackCode, type PastIdea } from '../../curriculum/lessons';
import { ROUTES, type RouteName } from '../shell/routes';

/** What this coach may open, and what there is to open. */
export type Can = { /** The academy's owner. */ owns: boolean; /** Sees the business: growth, page, kit. */ grows: boolean; hasClasses: boolean; /** The class to open: the one that just ended, else the next one. */ session: string | null };
export type NextStep = { id: string; title: string; text: string; to: RouteName; params: Record<string, string> };

/** The database refuses these to everyone but the owner; the others are the business's. */
const OWNERS: readonly string[] = ['addstudents', 'b_schedule', 'roadmap', 'share'], BUSINESS: readonly string[] = ['page', 'kit', 'card', 'qr', 'wa', 'brochure', 'creative', 'glance', 'sim', 'growth', 'opps', 'observe', 'fees', 'inbox'];
const OF_CLASS: readonly string[] = ['class', 'plan', 'prep', 'attendance', 'classes'], NEEDS_ONE: readonly string[] = ['class', 'prep', 'attendance'];
const none = { coachId: '', date: '' };

/** null: V6's own words stay. */
export function nextStep(entry: CoachTypeEntry | null, stage: number, can: Can): NextStep | null {
  if (!entry) return null;
  const { item, matched } = pickCoachLine(entry, 'nextActions', { ...none, stage: stage as JourneyStage });
  // The picker would rather give a line of another stage than nothing; on Today that line would be wrong.
  if (!item?.goTo || !matched.includes('stage') || !Object.hasOwn(ROUTES, item.goTo)) return null;
  const to = item.goTo as RouteName;
  if ((!can.owns && OWNERS.includes(to)) || (!can.grows && BUSINESS.includes(to)) || (!can.hasClasses && OF_CLASS.includes(to))) return null;
  if (to === 'attendance' && can.grows && !can.owns) return null; // an administrator: the database takes attendance from the owner and the class's coach only (QA-DEF-13318)
  const { id, title, text } = item;
  if (!can.session && NEEDS_ONE.includes(to)) return { id, title, text, to: 'classes', params: {} };
  return { id, title, text, to, params: can.session && to !== 'classes' && OF_CLASS.includes(to) ? { session: can.session } : {} };
}
/** What stands in a place that is still empty: a line for this stage first, else the place's own. */
export const emptyLine = (entry: CoachTypeEntry | null, place: string, stage: number): CoachTypeLine | null => (entry ? pickCoachLine(entry, 'emptyStates', { ...none, stage: stage as JourneyStage }, { place }).item : null);
/** Growth ideas on V6's own doors of Growth: the idea of the day stands under the door it is about. The independent coach is the one V6 draws, so there V6's words stay; an idea without a door there stays unsaid. */
const DOOR: Record<string, GrowthDoor> = { observe: 'observe', sim: 'sim', opps: 'opps', kit: 'kit', page: 'kit', card: 'kit', creative: 'kit', share: 'kit' };
export type GrowthDoor = 'observe' | 'sim' | 'opps' | 'kit';
const hasDoor = (l: CoachTypeLine) => !!l.goTo && Object.hasOwn(DOOR, l.goTo);
export const hasDoorIdea = (entry: CoachTypeEntry | null): boolean => !!entry && entry.coachType !== 'independent' && entry.growthIdeas.some(hasDoor);
export function doorIdea(entry: CoachTypeEntry | null, about: { coachId: string; date: string; history: readonly PastIdea[] | null }): { door: GrowthDoor; text: string } | null {
  if (!hasDoorIdea(entry)) return null;
  const line = ideaLine({ ...entry!, growthIdeas: entry!.growthIdeas.filter(hasDoor) }, 'growthIdeas', about); return line && { door: DOOR[line.goTo!], text: `${line.title}. ${line.text}` };
}
/** One tip or growth idea for today. The coach's past must be known first: what was put aside does not return (V6-R-38). */
export const ideaLine = (entry: CoachTypeEntry | null, list: 'tips' | 'growthIdeas', about: { coachId: string; date: string; /** null while it is being read. */ history: readonly PastIdea[] | null; stage?: JourneyStage; subject?: PackCode }): CoachTypeLine | null =>
  (entry && about.history ? pickCoachLine(entry, list, { ...about, history: about.history }).item : null);
