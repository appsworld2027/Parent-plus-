import type { Stage, TeachingPath } from './path';
// B3: share an approved version with the database (coach side) and read it back (parent side). Drafts are never sent.
export type RpcClient = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type ShareResult = { ok: true; version: number | null } | { ok: false; reason: string };
// Never throws: any failure leaves the version unshared so the coach can retry; the device copy stays the source of truth.
export async function sharePath(client: RpcClient | null | undefined, p: TeachingPath): Promise<ShareResult> {
  const latest = p.versions[p.versions.length - 1];
  if (!latest) return { ok: false, reason: 'There is no approved version to share.' };
  if (latest.shared) return { ok: true, version: latest.version };
  if (!client) return { ok: false, reason: 'Sharing is not available right now.' };
  try {
    const r = await client.rpc('publish_teaching_path', { target_batch: p.batchId, new_stages: latest.stages });
    if (r.error) return { ok: false, reason: 'Could not share with parents yet.' };
    return { ok: true, version: typeof r.data === 'number' ? r.data : null };
  } catch { return { ok: false, reason: 'Could not share with parents yet.' }; }
}
export type ParentPath = { batch_id: string; child_id: string; batch_name: string; version: number; stages: Stage[]; approved_at: string };
export async function loadParentPaths(client: RpcClient | null | undefined): Promise<ParentPath[]> {
  if (!client) return [];
  const r = await client.rpc('get_parent_teaching_paths');
  if (r.error) throw new Error('Could not load how your coach teaches');
  return (r.data ?? []) as ParentPath[];
}
export const pathsForChild = (rows: ParentPath[], childId: string) => rows.filter(r => r.child_id === childId);
