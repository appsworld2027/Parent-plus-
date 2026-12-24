// The coach type now has a folder of its own (src/v6/coachType). Here: which of V6's steps to grow fit the week.
import type { WeekClass } from '../coachType/typeOf';
import type { STEPS } from './steps';
export { coachTypeOf, whyCoachType, type TypeFacts, type WeekClass } from '../coachType/typeOf';

/** V6's three steps, without the one the coach already does. */
export const growthSteps = (week: readonly WeekClass[]): (typeof STEPS)[number]['id'][] => [...(week.some(c => c.day >= 5) ? [] : ['growth.weekend-batch' as const]), 'growth.skills-workshop', 'growth.trial-session'];
