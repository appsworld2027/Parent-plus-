// From "Save my classes" to saved classes: where the coach goes next (V6-R-54, 59), and which way each class came in (V6-R-57).
import type { WeekFrom } from '../coachType';
import { rememberWeekWay } from './came';
import { withoutRepeats } from './clash';
import type { Created } from './save';
import { recordSetup } from './setupRecord';
import type { Sitting } from './week';

/** `real`: the classes there are already, null when they could not be read. The first week goes straight on; else the coach sees it with the rest first. */
export function arrive({ week, real, found, way }: { week: readonly Sitting[]; real: readonly Sitting[] | null; found: readonly Sitting[]; way: WeekFrom }): { next: 'build' | 'b_review' | null; week: Sitting[] } {
  const more = withoutRepeats([...week, ...real ?? []], found).map(s => ({ ...s, way }));
  return { next: !more.length ? null : week.length || !real || real.length ? 'b_review' : 'build', week: more };
}
type Tell = { setup: typeof recordSetup; came: typeof rememberWeekWay };
/** In the background after the save, with what the save made and nothing else: a class the coach had already was not set up today. Never fails, and nobody waits for it. */
export async function recordWays({ user, academy, created = [] }: { user: string; academy: string; created?: readonly Created[] }, { setup, came }: Tell = { setup: recordSetup, came: rememberWeekWay }): Promise<void> {
  try {
    const ways = [...new Set(created.flatMap(s => s.way ?? []))]; if (ways.length) came(ways[0]);
    // Begun by an earlier save, perhaps days ago: a record of their own, or the server takes them for classes the coach had already and leaves them out (QA-DEF-14995).
    for (const way of ways) for (const late of [false, true]) { const items = created.filter(s => s.way === way && !!s.late === late).map(({ batch, day, start }) => ({ batch, day, start })); if (items.length) await setup({ user, academy, way, items }); }
  } catch { /* the classes are saved; how they came in is only for our own learning */ }
}
