// Confirm my week, also when the coach goes back while it is written (F1 of the review of 975c411e5): no class added is lost, none removed is made, and what is told is true.
import type { SaveResult } from './save';
import { begin, certain, doubt, latest, setGrouped, settle, together, weekState } from './store';
import { weekCounts, type Sitting } from './week';

/** One stay on Building: Try again there asks for the same classes again (the same writes, so none twice). */
export type Visit = { asked?: Sitting[] };
type Save = (week: Sitting[], how: { go: () => boolean; begin: typeof begin }) => Promise<SaveResult>;
let last: Promise<unknown> = Promise.resolve();

/** `here`: false once the coach has gone back. Null when there is no week to save. A save that is still finishing goes first, so that this one knows what is left. */
export async function confirmWeek(visit: Visit, here: () => boolean, save: Save): Promise<SaveResult | null> {
  const before = last; let over = () => {}; last = new Promise<void>(ok => { over = ok; });
  try {
    await before;
    if (!visit.asked) { const s = weekState(), waits = together(together(s.unsure ? s.making : [], s.week), s.unfinished); visit.asked = waits.length ? waits : s.saved; }
    const asked = latest(visit.asked); if (!asked.length) return null;
    certain();
    const result = await save(asked, { go: here, begin }), whole = !result.failed && !result.stopped, all = together(weekState().untold, asked);
    settle(asked, result.real ?? [], result.partly, whole && here());
    const grouped = result.grouped ?? weekState().grouped; setGrouped(whole && here() ? undefined : grouped);
    return whole ? { ...result, ...weekCounts(all), ...(grouped ? { grouped } : {}) } : result;
  } catch (e) { doubt(); throw e; } finally { over(); }
}
