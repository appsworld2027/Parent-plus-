// QA-DEF-13376: a coach is never asked for a specialisation. It is read from what they already call their classes.
import { classifyExpertise } from '../../curriculum/names';
import { SPECIALISATIONS } from '../../library';

/** The one most names point to, for this subject only; none when no name says. */
export function specialisationFrom(subject: string, names: readonly string[]): string | undefined {
  const count = new Map<string, number>();
  for (const name of names) {
    const id = classifyExpertise(name).specialisation;
    if (id && SPECIALISATIONS.some(s => s.id === id && s.subject === subject)) count.set(id, (count.get(id) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
}
