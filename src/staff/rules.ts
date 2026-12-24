// G7 step 1: read-only assistant (attendance only). Pure rules and RPC wrappers; the database enforces every limit again. The words are the library's (`t`: the V6 screen's own).
import { staleCode } from '../auth/requestBudget';
import { shipped, type Words } from '../library';
export const MARKS = ['present', 'late', 'absent', 'excused'] as const;
export type Mark = (typeof MARKS)[number];
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string; code?: string } | null }> };
export type AssistantStatus = 'active' | 'expired' | 'removed';
export type AssistantRow = { id: string; email: string; granted_at: string; expires_at: string; revoked_at: string | null; status: AssistantStatus; batches: { id: string; name: string }[] };
export type AssistantClass = { id: string; batch_id: string; batch_name: string; starts_at: string; ends_at: string; room: string; status: string; attendance_revision: number };
export type Roster = { id: string; status: string; revision: number; context: string; students: { id: string; name: string; mark: Mark | null }[] };
type Fail = { ok: false; reason: string };
const fail = (reason: string): Fail => ({ ok: false, reason });
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x: unknown): x is string => typeof x === 'string';
export const statusLabel = (s: AssistantStatus, t: Words = shipped) => t(s === 'active' ? 'staff.status-active' : s === 'expired' ? 'staff.invite-expired' : 'staff.status-removed');
export async function removeAssistant(c: RpcLike | null | undefined, id: string, t: Words = shipped): Promise<{ ok: true } | Fail> {
  if (!c) return fail(t('shell.not-available-nothing-changed'));
  try { const r = await c.rpc('revoke_assistant', { target_assistant: id }); return r.error ? fail(t('staff.assistant-not-removed')) : { ok: true }; }
  catch { return fail(t('staff.assistant-not-removed-offline')); }
}
const rowOk = (r: unknown): r is AssistantRow => isObj(r) && str(r.id) && str(r.email) && str(r.granted_at) && str(r.expires_at) && (r.revoked_at === null || str(r.revoked_at)) && (r.status === 'active' || r.status === 'expired' || r.status === 'removed')
  && Array.isArray(r.batches) && r.batches.every(b => isObj(b) && str(b.id) && str(b.name));
export async function listAssistants(c: RpcLike | null | undefined, academy: string): Promise<{ ok: true; rows: AssistantRow[] } | Fail> {
  if (!c) return fail(shipped('shell.not-available'));
  try { const r = await c.rpc('list_assistants', { target_academy: academy }); if (r.error) return fail('Assistants could not be loaded.'); return { ok: true, rows: Array.isArray(r.data) ? r.data.filter(rowOk) : [] }; }
  catch { return fail('Assistants could not be loaded.'); }
}
export async function assistantClasses(c: RpcLike | null | undefined, now: Date): Promise<{ ok: true; rows: AssistantClass[] } | Fail> {
  if (!c) return fail(shipped('shell.not-available'));
  try {
    const r = await c.rpc('assistant_classes', { from_ts: new Date(now.getTime() - 3 * 86400000).toISOString(), to_ts: new Date(now.getTime() + 86400000).toISOString() });
    if (r.error) return fail(shipped('assistant.classes-failed'));
    const rows = Array.isArray(r.data) ? r.data.filter((x): x is AssistantClass => isObj(x) && str(x.id) && str(x.batch_id) && str(x.batch_name) && str(x.starts_at) && str(x.ends_at) && str(x.status) && typeof x.attendance_revision === 'number') : [];
    return { ok: true, rows: rows.map(x => ({ ...x, room: str(x.room) ? x.room : '' })) };
  } catch { return fail(shipped('assistant.classes-failed')); }
}
export async function assistantRoster(c: RpcLike | null | undefined, session: string, t: Words = shipped): Promise<{ ok: true; roster: Roster } | Fail> {
  if (!c) return fail(t('shell.not-available'));
  try {
    const r = await c.rpc('assistant_class_roster', { target_session: session }); if (r.error) return fail(t('assistant.class-not-opened'));
    const d = r.data; if (!isObj(d) || !str(d.id) || !str(d.status) || typeof d.revision !== 'number' || !str(d.context) || !Array.isArray(d.students)
      || !d.students.every(s => isObj(s) && str(s.id) && str(s.name) && (s.mark === null || MARKS.includes(s.mark as Mark)))) return fail(t('assistant.class-not-opened'));
    return { ok: true, roster: d as unknown as Roster };
  } catch { return fail(t('assistant.class-not-opened')); }
}
// D-15: only the coach corrects saved attendance, with a reason. An assistant may only save first marks.
export const isSaved = (r: Roster) => r.revision > 0 || r.students.some(x => x.mark !== null);
export const ALREADY_SAVED = shipped('assistant.already-saved');
export const markAll = (roster: Roster, mark: Mark): Record<string, Mark> => Object.fromEntries(roster.students.map(s => [s.id, mark]));
export async function assistantSave(c: RpcLike | null | undefined, roster: Roster, marks: Record<string, Mark>, t: Words = shipped): Promise<{ ok: true; revision: number } | Fail> {
  if (roster.status === 'cancelled') return fail(t('assistant.class-cancelled'));
  if (isSaved(roster)) return fail(t('assistant.already-saved'));
  if (roster.students.length < 1 || roster.students.some(s => !marks[s.id])) return fail(t('assistant.mark-every-student'));
  if (roster.students.some(s => !MARKS.includes(marks[s.id]))) return fail(t('assistant.choose-a-mark'));
  if (!c) return fail(t('shell.not-available-nothing-saved'));
  try {
    const r = await c.rpc('assistant_save_attendance', { target_session: roster.id, expected_revision: roster.revision, expected_context: roster.context, marks: roster.students.map(s => ({ student_id: s.id, status: marks[s.id] })) });
    if (r.error) {
      if (/already saved/i.test(r.error.message ?? '')) return fail(t('assistant.already-saved'));
      if (staleCode(r.error.code)) return fail(t('assistant.class-changed'));
      if (r.error.code === '42501') return fail(t('assistant.access-has-ended'));
      return fail(t('assistant.not-saved'));
    }
    return typeof r.data === 'number' ? { ok: true, revision: r.data } : fail(t('assistant.not-saved'));
  } catch { return fail(t('assistant.not-saved-offline')); }
}
export type Access = { academy_id: string; academy_name: string; expires_at: string; /** The academy's own. Left out when the database does not say. */ timezone?: string; batches: { id: string; name: string }[] };
export const DEFAULT_ZONE = 'Asia/Kolkata';
const knownZone = (z: unknown): z is string => { if (typeof z !== 'string' || !z) return false; try { new Intl.DateTimeFormat('en-IN', { timeZone: z }); return true; } catch { return false; } };
/** A class time as the academy writes it, whatever the phone is set to (QA-DEF-13348). */
export const classTime = (iso: string, timeZone = DEFAULT_ZONE) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone });
/** A day as the earlier staff cards write it, counted in the academy's time zone (QA-DEF-13523). */
export const staffDay = (iso: string, timeZone = DEFAULT_ZONE) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone });
// null = not an assistant; failure is kept apart so a network error is never mistaken for "not an assistant".
export async function assistantAccess(c: RpcLike | null | undefined): Promise<{ ok: true; access: Access | null } | Fail> {
  if (!c) return fail(shipped('shell.not-available'));
  try {
    const r = await c.rpc('assistant_my_access'); if (r.error) return fail('Your access could not be checked.');
    const d = r.data; if (d === null || d === undefined) return { ok: true, access: null };
    if (!isObj(d) || !str(d.academy_id) || !str(d.academy_name) || !str(d.expires_at) || !Array.isArray(d.batches)) return fail('Your access could not be checked.');
    return { ok: true, access: { academy_id: d.academy_id, academy_name: d.academy_name, expires_at: d.expires_at, ...(knownZone(d.timezone) ? { timezone: d.timezone } : {}), batches: d.batches.filter((b): b is { id: string; name: string } => isObj(b) && str(b.id) && str(b.name)) } };
  } catch { return fail('Your access could not be checked.'); }
}

// ---- Step 2: invite by link ----
export type InviteRow = { id: string; created_at: string; expires_at: string; valid_days: number; status: 'pending' | 'redeemed' | 'revoked' | 'expired'; batches: { id: string; name: string }[] };
export const inviteLink = (origin: string, token: string) => `${origin.replace(/\/+$/, '')}/?assistant_invite=${token}`;
export const parseInviteToken = (search: string): string | null => { const m = /(?:^|[?&])assistant_invite=([^&#]*)/.exec(search); return m && /^[0-9a-f]{64}$/.test(m[1]) ? m[1] : null; };
export async function createInvite(c: RpcLike | null | undefined, academy: string, i: { batches: string[]; days: number }, t: Words = shipped): Promise<{ ok: true; id: string; token: string; expires_at: string } | Fail> {
  if (i.batches.length < 1) return fail(t('staff.choose-a-batch')); if (i.batches.length > 50) return fail(t('staff.choose-fewer-batches'));
  if (!Number.isInteger(i.days) || i.days < 1 || i.days > 365) return fail(t('staff.choose-days'));
  if (!c) return fail(t('staff.nothing-created'));
  try {
    const r = await c.rpc('create_assistant_invite', { target_academy: academy, batch_ids: i.batches, valid_days: i.days });
    const d = r.data; if (r.error || !isObj(d) || !str(d.id) || !str(d.token) || !/^[0-9a-f]{64}$/.test(d.token) || !str(d.expires_at)) return fail(t('staff.link-not-created'));
    return { ok: true, id: d.id, token: d.token, expires_at: d.expires_at };
  } catch { return fail(t('staff.link-not-created-offline')); }
}
export async function listInvites(c: RpcLike | null | undefined, academy: string): Promise<{ ok: true; rows: InviteRow[] } | Fail> {
  if (!c) return fail(shipped('shell.not-available'));
  try {
    const r = await c.rpc('list_assistant_invites', { target_academy: academy }); if (r.error) return fail('Invites could not be loaded.');
    const okRow = (x: unknown): x is InviteRow => isObj(x) && str(x.id) && str(x.created_at) && str(x.expires_at) && typeof x.valid_days === 'number' && ['pending', 'redeemed', 'revoked', 'expired'].includes(x.status as string) && Array.isArray(x.batches) && x.batches.every(b => isObj(b) && str(b.id) && str(b.name));
    return { ok: true, rows: Array.isArray(r.data) ? r.data.filter(okRow) : [] };
  } catch { return fail('Invites could not be loaded.'); }
}
export async function revokeInvite(c: RpcLike | null | undefined, id: string, t: Words = shipped): Promise<{ ok: true } | Fail> {
  if (!c) return fail(t('shell.not-available-nothing-changed'));
  try { const r = await c.rpc('revoke_assistant_invite', { target_invite: id }); return r.error ? fail(t('staff.invite-not-cancelled')) : { ok: true }; } catch { return fail(t('staff.invite-not-cancelled-offline')); }
}
export async function redeemInvite(c: RpcLike | null | undefined, token: string, t: Words = shipped): Promise<{ ok: true; academy_name: string } | Fail> {
  const INVITE_FAILED = t('assistant.invite-cannot-be-used');
  if (!/^[0-9a-f]{64}$/.test(token) || !c) return fail(INVITE_FAILED);
  try { const r = await c.rpc('redeem_assistant_invite', { invite_token: token }); const d = r.data; return !r.error && isObj(d) && str(d.academy_name) ? { ok: true, academy_name: d.academy_name } : fail(INVITE_FAILED); } catch { return fail(INVITE_FAILED); }
}
