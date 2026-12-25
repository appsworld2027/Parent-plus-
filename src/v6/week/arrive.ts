// From "Save my classes" to saved classes: where the coach goes next (V6-R-54, 59), and which way each class came in (V6-R-57).
import type { WeekFrom } from '../coachType';
import { rememberWeekWay } from './came';
import { withoutRepeats } from './clash';
import { recordSetup, setupItems } from './setupRecord';
import type { Sitting } from './week';

/** `real`: the classes there are already, null when they could not be read. The first week goes straight on; else the coach sees it with the rest first. */
export function arrive({ week, real, found, way }: { week: readonly Sitting[]; real: readonly Sitting[] | null; found: readonly Sitting[]; way: WeekFrom }): { next: 'build' | 'b_review' | null; week: Sitting[] } {
  const more = withoutRepeats([...week, ...real ?? []], found).map(s => ({ ...s, way }));
  return { next: !more.length ? null : week.length || !real || real.length ? 'b_review' : 'build', week: more };
}
type Tell = { setup: typeof recordSetup; came: typeof rememberWeekWay };
/** In the background after the save. Never fails, and nobody waits for it. */
export async function recordWays({ user, academy, week, batches }: { user: string; academy: string; week: readonly Sitting[]; batches: () => Promise<{ id: string; name: string; archived_at: string | null }[]> }, { setup, came }: Tell = { setup: recordSetup, came: rememberWeekWay }): Promise<void> {
  try {
    const first = week.find(s => s.way)?.way; if (first) came(first);
    const saved = await batches(), ways = [...new Set(week.flatMap(s => s.way ?? []))];
    for (const way of ways) { const items = setupItems(week.filter(s => s.way === way), saved); if (items.length) await setup({ user, academy, way, items }); }
  } catch { /* the classes are saved; how they came in is only for our own learning */ }
}
