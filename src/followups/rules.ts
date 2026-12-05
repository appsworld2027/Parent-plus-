// G5a follow-up queue (coach-private). An item closes only with a recorded outcome.
export const OUTCOMES = ['Paid, recorded', 'Parent replied', 'Done', 'No longer needed'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export type Kind = 'fee' | 'trial' | 'makeup' | 'parent' | 'other';
export type Followup = { id: string; title: string; kind: Kind; student_id: string | null; due_on: string | null; status: 'open' | 'closed'; outcome: Outcome | null; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const checkTitle = (t: string): string | null => { const n = t.trim(); if (!n) return 'Enter what you need to follow up.'; if (n.length > 120) return 'Keep the title to 120 characters or fewer.'; return null; };
const validDate = (d: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const t = Date.parse(`${d}T12:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d; };
export const isOverdue = (f: Followup, today: string) => f.status === 'open' && !!f.due_on && f.due_on < today;
export function sortOpen(rows: Followup[], today: string): Followup[] {
  const rank = (f: Followup) => isOverdue(f, today) ? 0 : f.due_on ? 1 : 2;
  return rows.filter(r => r.status === 'open').sort((a, b) => rank(a) - rank(b) || (a.due_on ?? '').localeCompare(b.due_on ?? '') || Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
}
const fail = (reason: string) => ({ ok: false as const, reason });
export async function addFollowup(c: RpcLike | null | undefined, academy: string, i: { title: string; kind: Kind; student: string | null; due: string | null }): Promise<{ ok: true; id: string | null } | { ok: false; reason: string }> {
  const bad = checkTitle(i.title); if (bad) return fail(bad); if (i.due && !validDate(i.due)) return fail('Enter the due date as YYYY-MM-DD.'); if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('add_followup', { target_academy: academy, title_in: i.title.trim(), kind_in: i.kind, student_in: i.student, due_in: i.due || null }); return r.error ? fail('Could not save the follow-up. You may have 200 open already.') : { ok: true, id: typeof r.data === 'string' ? r.data : null }; }
  catch { return fail('Could not save the follow-up. Check the connection and try again.'); }
}
export async function closeFollowup(c: RpcLike | null | undefined, id: string, outcome: Outcome): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!OUTCOMES.includes(outcome)) return fail('Choose an outcome to close this follow-up.'); if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('close_followup', { target_followup: id, outcome_in: outcome }); return r.error ? fail(/balance remains/i.test(r.error.message ?? '') ? 'The invoice still has a balance. Record the receipt first.' : 'Could not close the follow-up. It may already be closed.') : { ok: true }; }
  catch { return fail('Could not close the follow-up. Check the connection and try again.'); }
}
