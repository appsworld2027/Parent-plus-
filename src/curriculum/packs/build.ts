// Small constructors so pack files read like content, not code.
import type { Activity, AgeBand, SessionTemplate, Stage } from '../types';

export const stage = (kind: Stage['kind'], title: string, weight: number, ...steps: string[]): Stage => ({ kind, title, weight, steps });

export function template(t: Omit<SessionTemplate, 'levels' | 'equipment'> & Partial<Pick<SessionTemplate, 'levels' | 'equipment'>>): SessionTemplate {
  return { levels: ['beginner'], equipment: [], ...t };
}

export function activity(
  id: string, title: string, minutes: number, objective: string,
  preparation: string[], steps: string[], easier: string, harder: string,
  ageBands: AgeBand[], equipment: string[] = [], supervised = false,
): Activity {
  return { id, title, minutes, objective, preparation, steps, easier, harder, ageBands, equipment, supervised };
}
