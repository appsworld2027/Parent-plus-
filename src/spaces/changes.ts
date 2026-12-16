// FB16 S4c (D8, A5 #4): changes a coach proposes to academy data (class name, room, seats; child name and age; guardian phone) wait for the
// owner and auto-approve after 24 hours. Pure rules, the coach's overlay and RPC wrappers; the database (candidate 202612161030) decides and
// enforces every rule again. The 24 hours are by time, not by a job: this mirrors coach_private.change_status. The list call is a POST RPC
// (it settles due changes first); a failed settlement never fails the read.
export type ChangeEntity = 'batch' | 'student' | 'guardian_phone';
export type ChangeAction = 'update' | 'create';
export type ChangeStatus = 'pending' | 'approved' | 'rejected' | 'superseded' | 'withdrawn';
export type Change = { id: string; entity: ChangeEntity; entityId: string | null; action: ChangeAction; patch: Record<string, unknown>; status: ChangeStatus; createdAt: string; dueAt: string | null; exempt: boolean; mine: boolean; proposerName: string };
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const STATUSES: readonly string[] = ['pending', 'approved', 'rejected', 'superseded', 'withdrawn'];
const HOURS_24 = 24 * 60 * 60 * 1000;

export function changeStatusAt(status: ChangeStatus, createdAt: string, exempt: boolean, at: Date): ChangeStatus {
  const t = Date.parse(createdAt);
  return status === 'pending' && !exempt && Number.isFinite(t) && at.getTime() >= t + HOURS_24 ? 'approved' : status;
}
const intIn = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const strIn = (v: unknown, lo: number, hi: number) => typeof v === 'string' && v.trim().length >= lo && v.length <= hi;
/** Mirrors coach_private.fb16_patch_ok. Returns a message, or null when fine. */
export function checkPatch(entity: ChangeEntity, action: ChangeAction, p: Record<string, unknown>): string | null {
  const keys = Object.keys(p); if (keys.length === 0) return 'Change at least one thing.';
  const allowed = entity === 'batch' ? ['name', 'room', 'capacity'] : entity === 'student' ? ['name', 'age_years'] : entity === 'guardian_phone' ? ['phone'] : null;
  if (!allowed || (entity === 'student' || entity === 'guardian_phone') && action !== 'update') return 'This cannot be changed here.';
  if (keys.some(k => !allowed.includes(k))) return 'This cannot be changed here.';
  if (action === 'create' && !('name' in p)) return 'Enter a name.';
  if ('name' in p && !strIn(p.name, 1, 100)) return 'Enter a name of up to 100 characters.';
  if ('room' in p && !(typeof p.room === 'string' && p.room.length <= 100)) return 'The room is too long.';
  if ('capacity' in p && !intIn(p.capacity, 1, 500)) return 'Seats are 1 to 500.';
  if ('age_years' in p && !intIn(p.age_years, 0, 120)) return 'Age is 0 to 120.';
  if ('phone' in p && !(typeof p.phone === 'string' && p.phone.length >= 5 && p.phone.length <= 30)) return 'Enter a valid phone number.';
  return null;
}
export function parseChanges(data: unknown): Change[] {
  if (!Array.isArray(data)) return [];
  const out: Change[] = [];
  for (const r of data) {
    if (!isObj(r) || !text(r.id) || !['batch', 'student', 'guardian_phone'].includes(String(r.entity)) || !['update', 'create'].includes(String(r.action)) || !STATUSES.includes(String(r.status)) || !isObj(r.patch) || !text(r.created_at)) continue;
    out.push({ id: r.id, entity: r.entity as ChangeEntity, entityId: text(r.entity_id) ? r.entity_id : null, action: r.action as ChangeAction, patch: r.patch, status: r.status as ChangeStatus, createdAt: r.created_at,
      dueAt: text(r.due_at) ? r.due_at : null, exempt: r.exempt === true, mine: r.mine === true, proposerName: typeof r.proposer_name === 'string' ? r.proposer_name : '' });
  }
  return out;
}
/** The coach sees their own open updates laid over the base rows (D8: "applies at once for the coach's own use"). Returns copies; never mutates. */
export function applyOverlay<T extends { id: string }>(base: readonly T[], entity: ChangeEntity, changes: readonly Change[]): (T & { pendingChange?: string })[] {
  return base.map(row => {
    const c = changes.find(x => x.mine && x.status === 'pending' && x.action === 'update' && x.entity === entity && x.entityId === row.id);
    return c ? { ...row, ...c.patch, pendingChange: c.id } : { ...row };
  });
}
type Fail = { ok: false; reason: string };
const NOT_NOW = 'Not available right now. Nothing was changed.';
export const changesService = {
  async list(c: RpcLike | null | undefined, academy: string): Promise<Change[]> {
    if (!c) return [];
    try { const r = await c.rpc('list_pending_changes', { target_academy: academy }); return r.error ? [] : parseChanges(r.data); } catch { return []; }
  },
  async propose(c: RpcLike | null | undefined, i: { academy: string; entity: ChangeEntity; entityId: string | null; action: ChangeAction; patch: Record<string, unknown> }): Promise<{ ok: true; id: string } | Fail> {
    const bad = checkPatch(i.entity, i.action, i.patch); if (bad) return { ok: false, reason: bad }; if (!c) return { ok: false, reason: NOT_NOW };
    try {
      const r = await c.rpc('propose_change', { target_academy: i.academy, entity_in: i.entity, entity_id_in: i.entityId, action_in: i.action, patch_in: i.patch });
      return r.error || !text(r.data) ? { ok: false, reason: 'Could not send this change. Check it is one of your classes. Nothing was changed.' } : { ok: true, id: r.data };
    } catch { return { ok: false, reason: NOT_NOW }; }
  },
  async decide(c: RpcLike | null | undefined, change: string, approve: boolean): Promise<{ ok: true; result: 'approved' | 'rejected' | 'superseded' | 'withdrawn' } | Fail> {
    if (!c) return { ok: false, reason: NOT_NOW };
    try {
      const r = await c.rpc('decide_change', { target_change: change, approve });
      return r.error || !(r.data === 'approved' || r.data === 'rejected' || r.data === 'superseded' || r.data === 'withdrawn') ? { ok: false, reason: 'Could not save your answer. Nothing was changed.' } : { ok: true, result: r.data };
    } catch { return { ok: false, reason: NOT_NOW }; }
  },
};
