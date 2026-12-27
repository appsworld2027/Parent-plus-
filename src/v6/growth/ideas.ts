// The three small steps of Expansion opportunities (V6-SCR-44) for this coach: V6's cards in V6's order, with what stands on them from the coach's own course, week and places. Pure: the same facts give the same steps.
import { agesOfClass, pickItem, type CoachTypeEntry, type CoachTypeId, type ExpertisePack, type JourneyStage, type PastIdea } from '../../curriculum';
import type { Room } from './records';
import { STEPS } from './steps';
import { ideaLine } from '../coachType/lines';

export type GrowthFacts = { coachId: string; /** YYYY-MM-DD */ date: string; /** Days with a class; 0 is Sunday. */ weekdays: readonly number[]; room: Room; history: readonly PastIdea[] };
export type GrowthStep = { step: (typeof STEPS)[number]['id']; /** What a tap saves. */ id: string; /** The course's words for this card. */ idea?: { title: string; text: string }; /** Places really free, when known. */ places?: number };

const DAYS: readonly [RegExp, readonly number[]][] = [[/\bweekends?\b/i, [0, 6]], [/\bsaturdays?\b/i, [6]], [/\bsundays?\b/i, [0]]];
/** An idea for a day the coach already teaches is no step to grow. */
const newDay = (words: string, weekdays: readonly number[]) => !DAYS.some(([said, days]) => said.test(words) && days.some(d => weekdays.includes(d)));

/** The course's idea for today: one for an age the coach teaches before one for another age; what the coach saved leads, what was put aside is gone. */
function ideaFor(pack: ExpertisePack | null, f: GrowthFacts) {
  if (!pack) return null;
  const words = (g: { title: string; text: string }) => `${g.title}. ${g.text}`, own = (pack.growthIdeas ?? []).filter(g => newDay(words(g), f.weekdays)), { bands } = f.room;
  const suits = own.filter(g => { const age = agesOfClass({ className: words(g) }); return !age || !bands.length || bands.includes(age); }), pick = (growthIdeas: typeof own) => pickItem({ ...pack, growthIdeas }, 'growthIdeas', { coachId: f.coachId, date: f.date, history: f.history }).item;
  return pick(suits) ?? pick(own);
}
export function stepsFor(pack: ExpertisePack | null, f: GrowthFacts): GrowthStep[] {
  const aside = new Set(f.history.filter(h => h.state === 'not_relevant').map(h => h.id)), idea = ideaFor(pack, f), { free } = f.room;
  return STEPS.flatMap(({ id: step }): GrowthStep[] => {
    if (step === 'growth.skills-workshop') return idea ? [{ step, id: idea.id, idea: { title: idea.title, text: idea.text } }] : [{ step, id: step }];
    if (aside.has(step) || (step === 'growth.weekend-batch' ? [0, 6].some(d => f.weekdays.includes(d)) : free === 0)) return [];
    return [{ step, id: step, ...(step === 'growth.trial-session' && free ? { places: free } : {}) }];
  });
}
/** One tip of the coach's course for today, in its own words; one that fits their stage and type, and their specialisation first. null: nothing to say. */
export function tipOf(pack: ExpertisePack | null, f: { coachId: string; date: string; stage: JourneyStage; coachType: CoachTypeId; specialisation?: string }): string | null { const tip = pack && pickItem(pack, 'tips', f).item; return tip ? `${tip.title}. ${tip.text}` : null; }
/** The tip of the day, on V6's one card: every other day one for this type of coach, else one of the course; whichever is missing gives way to the other. `course`: it is the course's, so a draft course says so below it. */
export function tipToday(pack: ExpertisePack | null, entry: CoachTypeEntry | null, f: Parameters<typeof tipOf>[1]): { text: string; course: boolean } | null {
  const line = ideaLine(entry, 'tips', { coachId: f.coachId, date: f.date, history: [] }), own = line && { text: `${line.title}. ${line.text}`, course: false }, said = tipOf(pack, f), course = said ? { text: said, course: true } : null;
  return Math.round(Date.parse(`${f.date}T00:00:00Z`) / 86_400_000) % 2 ? own ?? course : course ?? own;
}
