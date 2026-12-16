// Small constructors so pack files read like content, not code.
import type { Activity, AgeBand, SessionTemplate, Stage } from '../types';

export const stage = (kind: Stage['kind'], title: string, weight: number, ...steps: string[]): Stage => ({ kind, title, weight, steps });

export function template(t: Omit<SessionTemplate, 'levels' | 'equipment'> & Partial<Pick<SessionTemplate, 'levels' | 'equipment'>>): SessionTemplate {
  return { levels: ['beginner'], equipment: [], ...t };
}

const SUPERVISED_WORDS = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;

export function activity(
  id: string, title: string, minutes: number, objective: string,
  preparation: string[], steps: string[], easier: string, harder: string,
  ageBands: AgeBand[], equipment: string[] = [], supervised = false,
): Activity {
  // A supervised activity always says so in its preparation (a reader never sees the flag): the coach stays close throughout.
  const prep = supervised && ![...preparation, ...steps].some(t => SUPERVISED_WORDS.test(t)) ? [...preparation, 'Coach stays close and watches every child throughout.'] : preparation;
  return { id, title, minutes, objective, preparation: prep, steps, easier, harder, ageBands, equipment, supervised };
}
