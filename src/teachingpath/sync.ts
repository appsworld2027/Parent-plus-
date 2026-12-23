import type { Stage, TeachingPath } from './path';
// B3: share an approved version with the database (coach side) and read it back (parent side). Drafts are never sent.
export type RpcClient = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type ShareResult = { ok: true; version: number | null } | { ok: false; reason: string };
/** Why the server did not take a plan. A child's name in it (202612231970) is something the coach can put right, so it is said; it never says the name. */
export const notShared = (error: { message?: string } | null): string => error?.message?.startsWith('The plan names a child') ? 'The plan names a child. Every family reads it. Take the name out, then share it again.' : 'Could not share with parents yet.';
// Never throws: any failure leaves the version unshared so the coach can retry; the device copy stays the source of truth.
export async function sharePath(client: RpcClient | null | undefined, p: TeachingPath): Promise<ShareResult> {
  const latest = p.versions[p.versions.length - 1];
  if (!latest) return { ok: false, reason: 'There is no approved version to share.' };
  if (latest.shared) return { ok: true, version: latest.version };
  if (!client) return { ok: false, reason: 'Sharing is not available right now.' };
  try {
    const r = await client.rpc('publish_teaching_path', { target_batch: p.batchId, new_stages: latest.stages });
    if (r.error) return { ok: false, reason: notShared(r.error) };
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

// DEF-A2: what the server holds for this batch (coach side). A failed read is an error, never "nothing shared".
export type ServerPath = { version: number; stages: Stage[]; approved_at: string };
export async function loadCoachPath(client: RpcClient | null | undefined, batch: string): Promise<ServerPath | null> {
  if (!client) throw new Error('Server unavailable');
  const r = await client.rpc('get_coach_teaching_path', { target_batch: batch });
  if (r.error) throw new Error('Could not read the shared teaching path');
  const row = Array.isArray(r.data) ? r.data[0] : null;
  return row ? row as ServerPath : null;
}
const sig = (a: Stage[]) => JSON.stringify(a.map(g => [g.name, g.when, g.acts, g.signs]));
// Merge the server copy into the device copy without ever overwriting the coach's own work: an empty device is filled, a matching version is marked shared, a different server version is only reported.
export function reconcileServer(local: TeachingPath, server: ServerPath | null): { path: TeachingPath; changed: boolean; other: ServerPath | null } {
  if (!server) return { path: local, changed: false, other: null };
  if (!local.versions.length) return { path: { ...local, versions: [{ version: server.version, stages: server.stages, approvedAt: server.approved_at, shared: true }] }, changed: true, other: null };
  const i = local.versions.findIndex(v => sig(v.stages) === sig(server.stages));
  if (i < 0) return { path: local, changed: false, other: server };
  if (local.versions[i].shared) return { path: local, changed: false, other: null };
  return { path: { ...local, versions: local.versions.map((v, k) => k === i ? { ...v, shared: true } : v) }, changed: true, other: null };
}

// #17/#20 (QA-DEF-3706/5304): server-side Teaching Path drafts (coach/owner only, never parent-readable).
export type ServerDraft = { batch_id: string; academy_id: string; stages: Stage[]; source: string; updated_at: string };
export async function loadCoachDraft(client: RpcClient | null | undefined, batch: string): Promise<ServerDraft | null> {
  if (!client) return null;
  try {
    const r = await client.rpc('get_teaching_path_draft', { target_batch: batch });
    if (r.error) return null;
    const row = Array.isArray(r.data) ? r.data[0] : null;
    return row && Array.isArray((row as ServerDraft).stages) ? row as ServerDraft : null;
  } catch { return null; }
}
export async function saveCoachDraft(client: RpcClient | null | undefined, batch: string, stages: Stage[], source: string): Promise<boolean> {
  if (!client) return false;
  try {
    const r = await client.rpc('save_teaching_path_draft', { target_batch: batch, draft_stages: stages, draft_source: source });
    return !r.error;
  } catch { return false; }
}
export async function clearCoachDraft(client: RpcClient | null | undefined, batch: string): Promise<boolean> {
  if (!client) return false;
  try {
    const r = await client.rpc('clear_teaching_path_draft', { target_batch: batch });
    return !r.error;
  } catch { return false; }
}
