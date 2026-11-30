// G9 slice 2: visitor trial form on the public coach page. A visitor sends a request; the coach sees it and contacts the family.
export type VisitorRequest = { id: string; child_name: string; guardian_phone: string; note: string | null; status: 'new' | 'seen'; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const cleanPhone = (v: string): string | null => { const t = v.trim(), d = t.replace(/[^\d]/g, ''); if (/[^\d\s+()\-.]/.test(t)) return null; const p = (t.startsWith('+') ? '+' : '') + d; return d.length >= 10 && d.length <= 13 ? p : null; };
// Same idea as the database screening: no email, no second phone number, no link in free text.
const contactInText = (t: string) => /@|https?:|www\./i.test(t) || /\d(?:[^\d]{0,3}\d){9,}/.test(t);
export function checkVisitor(i: { child: string; phone: string; note: string }): string | null {
  const n = i.child.trim(); if (!n) return 'Enter the child\'s name.'; if ([...n].length > 80) return 'Keep the name to 80 characters or fewer.'; if (contactInText(n)) return 'Use the child\'s first name only.';
  if (!cleanPhone(i.phone)) return 'Enter a phone number the coach can call, 10 to 13 digits.';
  const t = i.note.trim(); if ([...t].length > 200) return 'Keep the note to 200 characters or fewer.'; if (contactInText(t)) return 'Remove emails, links and phone numbers from the note.'; return null;
}
const fail = (reason: string) => ({ ok: false as const, reason });
export async function submitVisitor(c: RpcLike | null | undefined, token: string, i: { child: string; phone: string; note: string }): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bad = checkVisitor(i); if (bad) return fail(bad); if (token.length !== 64) return fail('This page link is not valid.'); if (!c) return fail('Your request could not be sent. Please try again later.');
  try { const r = await c.rpc('submit_visitor_request', { p_token: token, child_in: i.child.trim(), phone_in: cleanPhone(i.phone), note_in: i.note.trim() }); return r.error || r.data !== true ? fail('Your request could not be sent. Please try again later.') : { ok: true }; }
  catch { return fail('Your request could not be sent. Please try again later.'); }
}
export async function markSeen(c: RpcLike | null | undefined, id: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('mark_visitor_request_seen', { target_request: id }); return r.error ? fail('Could not update it. It may already be marked.') : { ok: true }; } catch { return fail('Could not update it. Check the connection and try again.'); }
}
export const sortRequests = (rows: VisitorRequest[]) => [...rows].sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
