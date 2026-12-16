// 8.06 (P166): which classes have an approved roadmap, for the page editor's "Add from my roadmap" buttons.
// Only the latest APPROVED version of a batch's teaching path counts (parentView); a draft or an unreadable path gives no themes.
import { loadPath, type KV } from '../teachingpath/store';
import { parentView } from '../teachingpath/path';
type BatchRow = { id: string; name: string; academy_id: string };
export type RoadmapClient = { from: (t: string) => { select: (c: string) => PromiseLike<{ data: BatchRow[] | null; error: unknown }> & { is: (c: string, v: null) => PromiseLike<{ data: BatchRow[] | null; error: unknown }> } } };
export async function loadApprovedRoadmaps(client: RoadmapClient, kv: KV): Promise<{ name: string; themes: string[] | null }[]> {
  const q = await client.from('batches').select('id,name,academy_id').is('archived_at', null);
  if (q.error || !q.data) return [];
  const out = await Promise.all(q.data.map(async b => {
    try { const v = parentView(await loadPath(kv, b.academy_id, b.id)); return { name: b.name, themes: v ? v.stages.map(x => x.name).filter(Boolean) : null }; } catch { return { name: b.name, themes: null }; }
  }));
  return out.filter(r => r.themes?.length);
}
