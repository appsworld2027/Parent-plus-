// Small constructors so pack files read like content, not code.
import type { Activity, AgeBand, ExpertisePack, ItemTags, PackCode, SessionTemplate, Stage } from '../types';

export type PackManifest = Pick<ExpertisePack, 'code' | 'label' | 'physical' | 'keywords' | 'specialisations' | 'held'>;
export const manifest = <C extends PackCode>(code: C, label: string, physical: boolean, keywords: string[], specialisations: Record<string, string[]> = {}) =>
  ({ code, label, physical, keywords, specialisations }) as PackManifest & { code: C };
/** Holds a course back, with the reason: `swimming: hold(m('swimming', …), 'A qualified swimming coach must read it first.')`. The pack spreads its manifest, so it says so too. Its loader line belongs in packs/held.ts: a held course is not shipped. */
export const hold = <T extends PackManifest>(m: T, reason: string): T => ({ ...m, held: reason });
/** Says who an item is for: `tag(activity(…), { specialisations: ['futsal'], placeTypes: ['court'] })`. */
export const tag = <T extends { tags?: ItemTags }>(item: T, tags: ItemTags): T => ({ ...item, tags: { ...item.tags, ...tags } });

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
