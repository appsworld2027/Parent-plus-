// 8.06: which classes can offer "Add from my roadmap" in the page editor. Only the latest APPROVED teaching-path version counts (parentView);
// a draft is never read. A failed device read for one class makes that class unavailable (null), never an error for the whole editor.
import { parentView, type TeachingPath } from '../teachingpath/path';

export type RoadmapEntry = { name: string; themes: string[] | null };
export async function roadmapForPage(batches: readonly { id: string; name: string; archived_at: string | null }[], load: (batchId: string) => Promise<TeachingPath>): Promise<RoadmapEntry[]> {
  return Promise.all(batches.filter(b => !b.archived_at).map(async b => {
    try { const names = (parentView(await load(b.id))?.stages ?? []).map(s => s.name.trim()).filter(Boolean); return { name: b.name, themes: names.length ? names : null }; }
    catch { return { name: b.name, themes: null }; }
  }));
}
