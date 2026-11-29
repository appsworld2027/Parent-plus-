// Coach Plus item 7: trial requests and waitlist. Coach-private. Accepting records a decision only: no seat is held and no one is enrolled.
export type Decision = 'accepted' | 'declined' | 'waitlisted';
export type TrialRow = { id: string; batch_id: string; child_name: string; guardian_phone: string | null; note: string | null; status: 'requested' | Decision; decision_note: string | null; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export type TrialInput = { name: string; phone: string; note: string };
export function checkTrialInput(i: TrialInput): string | null {
  if (!i.name.trim()) return "Enter the child's name.";
  if (i.name.trim().length > 80) return 'Keep the name to 80 characters or fewer.';
  if (i.phone.trim().length > 30) return 'Phone is too long (30 characters at most).';
  if (i.note.trim().length > 300) return 'Keep the note to 300 characters or fewer.';
  return null;
}
// Position among waitlisted requests of the same batch, oldest first (1 = first in line). Null when not waitlisted.
export function waitlistPosition(rows: TrialRow[], id: string): number | null {
  const me = rows.find(r => r.id === id); if (!me || me.status !== 'waitlisted') return null;
  const line = rows.filter(r => r.batch_id === me.batch_id && r.status === 'waitlisted').sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
  return line.findIndex(r => r.id === id) + 1;
}
export function replyText(o: { academy: string; batch: string; child: string; decision: Decision; note: string; position: number | null }): string {
  const note = o.note.trim() ? `\n${o.note.trim()}` : '';
  if (o.decision === 'accepted') return `Hello from ${o.academy}. We would be glad to welcome ${o.child} to a trial class in ${o.batch}.${note}\nPlease reply to confirm. We do not hold a place until we have heard from you.`;
  if (o.decision === 'waitlisted') return `Hello from ${o.academy}. ${o.child} is number ${o.position ?? 1} on the waitlist for ${o.batch}.${note}\nWe will message you if a place opens. Being on the waitlist does not hold a place.`;
  return `Hello from ${o.academy}. Thank you for asking about ${o.batch}. We are not able to offer ${o.child} a trial there right now.${note}\nYou are welcome to ask again later.`;
}
const fail = (m: string) => ({ ok: false as const, reason: m });
export async function logTrial(c: RpcLike | null | undefined, batch: string, i: TrialInput): Promise<{ ok: true; id: string | null } | { ok: false; reason: string }> {
  const bad = checkTrialInput(i); if (bad) return fail(bad); if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('log_trial_request', { target_batch: batch, name_in: i.name.trim(), phone_in: i.phone.trim(), note_in: i.note.trim() }); if (r.error) return fail('Could not save the request. Try again.'); return { ok: true, id: typeof r.data === 'string' ? r.data : null }; }
  catch { return fail('Could not save the request. Check the connection and try again.'); }
}
export async function decideTrial(c: RpcLike | null | undefined, id: string, decision: Decision, note: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('decide_trial_request', { target_request: id, decision, note_in: note.trim() }); if (r.error) return fail('Could not save the decision. It may already be decided.'); return { ok: true }; }
  catch { return fail('Could not save the decision. Check the connection and try again.'); }
}
