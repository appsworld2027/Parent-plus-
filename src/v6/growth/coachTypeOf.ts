// Which of the 13 coach types (01-PRODUCT-SPEC section 2) a coach is, from facts the app already has; never asked (V6-R-36). Pure.
// Two types are never given: "assistant", because someone who only takes attendance must not read a coach's words, and "existing timetable", because nothing records how the week came in.
import type { CoachTypeId, JourneyStage } from '../../curriculum';
import type { CoachKind } from './kind';
import type { STEPS } from './steps';

/** One weekly class: 0 is Monday; `from` is "16:30". */
export type WeekClass = { day: number; from: string; minutes: number; batch: string; place: string };
export type TypeFacts = { /** From the role, or as the owner corrected it (kind.ts). */ kind: CoachKind; stage: JourneyStage; students: number; week: readonly WeekClass[] };

const FULL_WEEK = 18 * 60, MANY = 4, FEW_DAYS = 3, EVENING = '17:00';
const weekend = (c: WeekClass) => c.day >= 5;
export function coachTypeOf({ kind, stage, students, week }: TypeFacts): CoachTypeId {
  if (kind === 'academy_admin') return 'academy_admin'; if (kind === 'academy_coach') return 'invited';
  if (stage === 12) return 'returning'; if (kind !== 'independent') return kind; if (!students) return 'new_no_students';
  if (new Set(week.map(c => c.place.trim().toLowerCase()).filter(Boolean)).size > 1) return 'multi_location';
  if (week.reduce((n, c) => n + c.minutes, 0) >= FULL_WEEK) return 'full_time';
  if (new Set(week.map(c => c.batch)).size >= MANY) return 'multi_batch';
  // Beside a day job: a few days, all at the weekend or in the evening.
  if (week.length && new Set(week.map(c => c.day)).size <= FEW_DAYS && week.every(c => weekend(c) || c.from >= EVENING)) return 'part_time';
  return 'independent';
}
/** V6's three steps, without the one the coach already does. */
export const growthSteps = (week: readonly WeekClass[]): (typeof STEPS)[number]['id'][] => [...(week.some(weekend) ? [] : ['growth.weekend-batch' as const]), 'growth.skills-workshop', 'growth.trial-session'];
