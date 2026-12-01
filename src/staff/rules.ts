// G7 step 1: read-only assistant (attendance only). Pure rules and RPC wrappers; the database enforces every limit again.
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
export const statusLabel = (s: AssistantStatus) => (s === 'active' ? 'Active' : s === 'expired' ? 'Expired' : 'Removed');
export function checkGrant(email: string, batches: string[], days: number): string | null {
  const e = email.trim(); if (!e) return 'Enter the assistant’s email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return 'Enter a valid email address.';
  if (batches.length < 1) return 'Choose at least one batch.'; if (batches.length > 50) return 'Choose up to 50 batches.';
  if (!Number.isInteger(days) || days < 1 || days > 365) return 'Choose 1 to 365 days.';
  return null;
}
export async function grantAssistant(c: RpcLike | null | undefined, academy: string, i: { email: string; batches: string[]; days: number }): Promise<{ ok: true; id: string | null } | Fail> {
  const bad = checkGrant(i.email, i.batches, i.days); if (bad) return fail(bad); if (!c) return fail('Not available right now. Nothing was changed.');
  try {
    const r = await c.rpc('grant_assistant', { target_academy: academy, assistant_email: i.email.trim(), batch_ids: i.batches, valid_days: i.days });
    return r.error ? fail('Could not add this assistant. Check the email belongs to a verified account, they are not already an assistant, and the batches are active. Nothing was changed.') : { ok: true, id: str(r.data) ? r.data : null };
  } catch { return fail('Could not add this assistant. Check the connection and try again. Nothing was changed.'); }
}
export async function removeAssistant(c: RpcLike | null | undefined, id: string): Promise<{ ok: true } | Fail> {
  if (!c) return fail('Not available right now. Nothing was changed.');
  try { const r = await c.rpc('revoke_assistant', { target_assistant: id }); return r.error ? fail('Could not remove this assistant. Nothing was changed.') : { ok: true }; }
  catch { return fail('Could not remove this assistant. Check the connection and try again.'); }
}
const rowOk = (r: unknown): r is AssistantRow => isObj(r) && str(r.id) && str(r.email) && str(r.granted_at) && str(r.expires_at) && (r.revoked_at === null || str(r.revoked_at)) && (r.status === 'active' || r.status === 'expired' || r.status === 'removed')
  && Array.isArray(r.batches) && r.batches.every(b => isObj(b) && str(b.id) && str(b.name));
export async function listAssistants(c: RpcLike | null | undefined, academy: string): Promise<{ ok: true; rows: AssistantRow[] } | Fail> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('list_assistants', { target_academy: academy }); if (r.error) return fail('Assistants could not be loaded.'); return { ok: true, rows: Array.isArray(r.data) ? r.data.filter(rowOk) : [] }; }
  catch { return fail('Assistants could not be loaded.'); }
}
export async function assistantClasses(c: RpcLike | null | undefined, now: Date): Promise<{ ok: true; rows: AssistantClass[] } | Fail> {
  if (!c) return fail('Not available right now.');
  try {
    const r = await c.rpc('assistant_classes', { from_ts: new Date(now.getTime() - 3 * 86400000).toISOString(), to_ts: new Date(now.getTime() + 86400000).toISOString() });
    if (r.error) return fail('Your classes could not be loaded.');
    const rows = Array.isArray(r.data) ? r.data.filter((x): x is AssistantClass => isObj(x) && str(x.id) && str(x.batch_id) && str(x.batch_name) && str(x.starts_at) && str(x.ends_at) && str(x.status) && typeof x.attendance_revision === 'number') : [];
    return { ok: true, rows: rows.map(x => ({ ...x, room: str(x.room) ? x.room : '' })) };
  } catch { return fail('Your classes could not be loaded.'); }
}
export async function assistantRoster(c: RpcLike | null | undefined, session: string): Promise<{ ok: true; roster: Roster } | Fail> {
  if (!c) return fail('Not available right now.');
  try {
    const r = await c.rpc('assistant_class_roster', { target_session: session }); if (r.error) return fail('This class could not be opened.');
    const d = r.data; if (!isObj(d) || !str(d.id) || !str(d.status) || typeof d.revision !== 'number' || !str(d.context) || !Array.isArray(d.students)
      || !d.students.every(s => isObj(s) && str(s.id) && str(s.name) && (s.mark === null || MARKS.includes(s.mark as Mark)))) return fail('This class could not be opened.');
    return { ok: true, roster: d as unknown as Roster };
  } catch { return fail('This class could not be opened.'); }
}
// D-15: only the coach corrects saved attendance, with a reason. An assistant may only save first marks.
export const isSaved = (r: Roster) => r.revision > 0 || r.students.some(x => x.mark !== null);
export const ALREADY_SAVED = 'Attendance is already saved. Ask the coach to correct it.';
export const markAll = (roster: Roster, mark: Mark): Record<string, Mark> => Object.fromEntries(roster.students.map(s => [s.id, mark]));
export async function assistantSave(c: RpcLike | null | undefined, roster: Roster, marks: Record<string, Mark>): Promise<{ ok: true; revision: number } | Fail> {
  if (roster.status === 'cancelled') return fail('This class is cancelled.');
  if (isSaved(roster)) return fail(ALREADY_SAVED);
  if (roster.students.length < 1 || roster.students.some(s => !marks[s.id])) return fail('Mark every student before saving.');
  if (roster.students.some(s => !MARKS.includes(marks[s.id]))) return fail('Choose present, late, absent or excused for each student.');
  if (!c) return fail('Not available right now. Nothing was saved.');
  try {
    const r = await c.rpc('assistant_save_attendance', { target_session: roster.id, expected_revision: roster.revision, expected_context: roster.context, marks: roster.students.map(s => ({ student_id: s.id, status: marks[s.id] })) });
    if (r.error) {
      if (/already saved/i.test(r.error.message ?? '')) return fail(ALREADY_SAVED);
      if (r.error.code === '40001') return fail('This class changed while you were marking. Reopen it and mark again. Nothing was saved.');
      if (r.error.code === '42501') return fail('Your access to this class has ended. Nothing was saved.');
      return fail('Attendance could not be saved. Nothing was saved.');
    }
    return typeof r.data === 'number' ? { ok: true, revision: r.data } : fail('Attendance could not be saved. Nothing was saved.');
  } catch { return fail('Attendance could not be saved. Check the connection and try again. Nothing was saved.'); }
}
export type Access = { academy_id: string; academy_name: string; expires_at: string; batches: { id: string; name: string }[] };
// null = not an assistant; failure is kept apart so a network error is never mistaken for "not an assistant".
export async function assistantAccess(c: RpcLike | null | undefined): Promise<{ ok: true; access: Access | null } | Fail> {
  if (!c) return fail('Not available right now.');
  try {
    const r = await c.rpc('assistant_my_access'); if (r.error) return fail('Your access could not be checked.');
    const d = r.data; if (d === null || d === undefined) return { ok: true, access: null };
    if (!isObj(d) || !str(d.academy_id) || !str(d.academy_name) || !str(d.expires_at) || !Array.isArray(d.batches)) return fail('Your access could not be checked.');
    return { ok: true, access: { academy_id: d.academy_id, academy_name: d.academy_name, expires_at: d.expires_at, batches: d.batches.filter((b): b is { id: string; name: string } => isObj(b) && str(b.id) && str(b.name)) } };
  } catch { return fail('Your access could not be checked.'); }
}

// ---- Step 2: invite by link ----
export type InviteRow = { id: string; created_at: string; expires_at: string; valid_days: number; status: 'pending' | 'redeemed' | 'revoked' | 'expired'; batches: { id: string; name: string }[] };
export const inviteLink = (origin: string, token: string) => `${origin.replace(/\/+$/, '')}/?assistant_invite=${token}`;
export const parseInviteToken = (search: string): string | null => { const m = /(?:^|[?&])assistant_invite=([^&#]*)/.exec(search); return m && /^[0-9a-f]{64}$/.test(m[1]) ? m[1] : null; };
export async function createInvite(c: RpcLike | null | undefined, academy: string, i: { batches: string[]; days: number }): Promise<{ ok: true; id: string; token: string; expires_at: string } | Fail> {
  if (i.batches.length < 1) return fail('Choose at least one batch.'); if (i.batches.length > 50) return fail('Choose up to 50 batches.');
  if (!Number.isInteger(i.days) || i.days < 1 || i.days > 365) return fail('Choose 1 to 365 days.');
  if (!c) return fail('Not available right now. Nothing was created.');
  try {
    const r = await c.rpc('create_assistant_invite', { target_academy: academy, batch_ids: i.batches, valid_days: i.days });
    const d = r.data; if (r.error || !isObj(d) || !str(d.id) || !str(d.token) || !/^[0-9a-f]{64}$/.test(d.token) || !str(d.expires_at)) return fail('The invite link could not be created. You may have 20 open invites already. Nothing was created.');
    return { ok: true, id: d.id, token: d.token, expires_at: d.expires_at };
  } catch { return fail('The invite link could not be created. Check the connection and try again.'); }
}
export async function listInvites(c: RpcLike | null | undefined, academy: string): Promise<{ ok: true; rows: InviteRow[] } | Fail> {
  if (!c) return fail('Not available right now.');
  try {
    const r = await c.rpc('list_assistant_invites', { target_academy: academy }); if (r.error) return fail('Invites could not be loaded.');
    const okRow = (x: unknown): x is InviteRow => isObj(x) && str(x.id) && str(x.created_at) && str(x.expires_at) && typeof x.valid_days === 'number' && ['pending', 'redeemed', 'revoked', 'expired'].includes(x.status as string) && Array.isArray(x.batches) && x.batches.every(b => isObj(b) && str(b.id) && str(b.name));
    return { ok: true, rows: Array.isArray(r.data) ? r.data.filter(okRow) : [] };
  } catch { return fail('Invites could not be loaded.'); }
}
export async function revokeInvite(c: RpcLike | null | undefined, id: string): Promise<{ ok: true } | Fail> {
  if (!c) return fail('Not available right now. Nothing was changed.');
  try { const r = await c.rpc('revoke_assistant_invite', { target_invite: id }); return r.error ? fail('Could not cancel this invite. Nothing was changed.') : { ok: true }; } catch { return fail('Could not cancel this invite. Check the connection and try again.'); }
}
export const INVITE_FAILED = 'This invite link cannot be used. It may have expired or been used already. Ask the academy owner for a new one.';
export async function redeemInvite(c: RpcLike | null | undefined, token: string): Promise<{ ok: true; academy_name: string } | Fail> {
  if (!/^[0-9a-f]{64}$/.test(token) || !c) return fail(INVITE_FAILED);
  try { const r = await c.rpc('redeem_assistant_invite', { invite_token: token }); const d = r.data; return !r.error && isObj(d) && str(d.academy_name) ? { ok: true, academy_name: d.academy_name } : fail(INVITE_FAILED); } catch { return fail(INVITE_FAILED); }
}
