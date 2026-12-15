import { SLUG_SHAPE } from '../coachpage/pageV2';
// G9 slice 2: visitor trial form on the public coach page. A visitor sends a request; the coach sees it and contacts the family.
export type VisitorRequest = { id: string; child_name: string; guardian_phone: string; note: string | null; status: 'new' | 'seen'; created_at: string;
  batch_id?: string | null; kind?: 'trial' | 'waitlist'; child_age?: number | null; parent_first_name?: string | null; trial_request_id?: string | null };
// QA-DEF-2407 (v4): a shared page lists the coach's batches as open or full; the visitor asks for a trial or joins a waitlist.
export type PageBatch = { id: string; name: string; seats: 'open' | 'full' };
export type VisitorKind = 'trial' | 'waitlist';
// A page ref is the unlisted 64-character token (V4) or, with V4+ on, the readable slug (D-V4P-03; the page client sends it to the by-ref functions).
export const validRef = (r: string) => r.length === 64 || SLUG_SHAPE.test(r);
// V4 stays token-only (the default); the V4+ form passes validRef.
export type RefCheck = (ref: string) => boolean;
const tokenOnly: RefCheck = r => r.length === 64;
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
export async function submitVisitor(c: RpcLike | null | undefined, token: string, i: { child: string; phone: string; note: string }, ok: RefCheck = tokenOnly): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bad = checkVisitor(i); if (bad) return fail(bad); if (!ok(token)) return fail('This page link is not valid.'); if (!c) return fail('Your request could not be sent. Please try again later.');
  try { const r = await c.rpc('submit_visitor_request', { p_token: token, child_in: i.child.trim(), phone_in: cleanPhone(i.phone), note_in: i.note.trim() }); return r.error || r.data !== true ? fail('Your request could not be sent. Please try again later.') : { ok: true }; }
  catch { return fail('Your request could not be sent. Please try again later.'); }
}
export async function markSeen(c: RpcLike | null | undefined, id: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('mark_visitor_request_seen', { target_request: id }); return r.error ? fail('Could not update it. It may already be marked.') : { ok: true }; } catch { return fail('Could not update it. Check the connection and try again.'); }
}
export const sortRequests = (rows: VisitorRequest[]) => [...rows].sort((a, b) => (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1) || Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
// v4 (QA-DEF-2407). Ages and parent first name are checked here and again inside the database.
export function checkVisitorV4(i: { child: string; age: string; parent: string; phone: string; note: string }): string | null {
  const c = i.child.trim(); if (!c) return 'Enter the child\'s name.';
  const a = i.age.trim(); if (!/^\d{1,2}$/.test(a) || Number(a) < 2 || Number(a) > 17) return 'Enter the child\'s age from 2 to 17.';
  const p = i.parent.trim(); if (!p) return 'Enter your first name.'; if ([...p].length > 40) return 'Keep your name to 40 characters or fewer.'; if (contactInText(p)) return 'Use your first name only.';
  return checkVisitor({ child: i.child, phone: i.phone, note: i.note });
}
export async function loadPageBatches(c: RpcLike | null | undefined, token: string, ok: RefCheck = tokenOnly): Promise<{ ok: boolean; batches: PageBatch[] }> {
  if (!c || !ok(token)) return { ok: false, batches: [] };
  try { const r = await c.rpc('get_shared_page_batches', { p_token: token }); if (r.error || !Array.isArray(r.data)) return { ok: false, batches: [] };
    return { ok: true, batches: (r.data as Record<string, unknown>[]).filter(b => b && typeof b.id === 'string' && typeof b.name === 'string' && (b.seats === 'open' || b.seats === 'full')).map(b => ({ id: b.id as string, name: b.name as string, seats: b.seats as PageBatch['seats'] })) }; }
  catch { return { ok: false, batches: [] }; }
}
export async function submitVisitorV4(c: RpcLike | null | undefined, token: string, i: { batch: string; kind: VisitorKind; child: string; age: string; parent: string; phone: string; note: string }, ok: RefCheck = tokenOnly): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bad = checkVisitorV4(i); if (bad) return fail(bad); if (!ok(token)) return fail('This page link is not valid.'); if (!c) return fail('Your request could not be sent. Please try again later.');
  try { const r = await c.rpc('submit_visitor_request_v2', { p_token: token, batch_in: i.batch, kind_in: i.kind, child_in: i.child.trim(), age_in: Number(i.age.trim()), parent_in: i.parent.trim(), phone_in: cleanPhone(i.phone), note_in: i.note.trim() });
    return r.error || r.data !== true ? fail('Your request could not be sent. Please try again later.') : { ok: true }; }
  catch { return fail('Your request could not be sent. Please try again later.'); }
}
export async function moveToTrials(c: RpcLike | null | undefined, id: string, batch: string | null): Promise<{ ok: true; trialId: string } | { ok: false; reason: string }> {
  if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('move_visitor_request_to_trials', { target_request: id, target_batch: batch });
    if (r.error) { const m = r.error.message ?? ''; return fail(/Already moved/.test(m) ? 'This request is already in Trial requests.' : /Choose a batch/.test(m) ? 'Choose a batch first.' : 'Could not move it. The batch may be archived. Try again.'); }
    return { ok: true, trialId: String(r.data) }; }
  catch { return fail('Could not move it. Check the connection and try again.'); }
}
// V4+ W3.8 (lane L10, additive): enquiry wiring for the public page (D-V4P-09). Consent line (10.09), preferred batch (10.10),
// inbox paging and counts (10.11). The anon path stays submit_visitor_request_v2 (insert only, rate limits unchanged).
export function checkEnquiryConsent(consented: boolean, coachName: string): string | null {
  return consented ? null : `Please agree to share these details with ${coachName.trim() || 'the coach'} only.`;
}
export function preferredPick(batches: PageBatch[], preferredId: string | null | undefined): { b: PageBatch; kind: VisitorKind } | null {
  const b = preferredId ? batches.find(x => x.id === preferredId) : undefined;
  return b ? { b, kind: b.seats === 'open' ? 'trial' : 'waitlist' } : null;
}
export const ENQUIRY_PAGE_SIZE = 25;
export function pageRequests(rows: VisitorRequest[], page: number): { rows: VisitorRequest[]; hasMore: boolean } {
  const sorted = sortRequests(rows), p = Math.max(0, Math.floor(page)), start = p * ENQUIRY_PAGE_SIZE;
  return { rows: sorted.slice(start, start + ENQUIRY_PAGE_SIZE), hasMore: sorted.length > start + ENQUIRY_PAGE_SIZE };
}
// Counts only, never who visited or asked (10.14).
export function inboxSummary(rows: VisitorRequest[], unanswered: number): { newRequests: number; unansweredQuestions: number; label: string } {
  const n = rows.filter(r => r.status === 'new').length, q = Math.max(0, Math.floor(unanswered || 0));
  const parts = [n ? `${n} new request${n === 1 ? '' : 's'}` : 'No new requests', ...(q ? [`${q} unanswered question${q === 1 ? '' : 's'}`] : [])];
  return { newRequests: n, unansweredQuestions: q, label: parts.join(' · ') };
}
// 10.09: the consent line names the coach. The name comes from the published page (anon get_shared_coach_page, the same record the
// guest page shows); any failure gives '' and the line says "the coach".
export async function loadPublishedCoachName(c: RpcLike | null | undefined, token: string, ok: RefCheck = tokenOnly): Promise<string> {
  if (!c || !ok(token)) return '';
  try { const r = await c.rpc('get_shared_coach_page', { p_token: token }); const n = (r.data as { coach_name?: unknown } | null)?.coach_name;
    return !r.error && typeof n === 'string' ? n.trim().slice(0, 80) : ''; } catch { return ''; }
}
// Parent engagement lane (10.10): a class time on the public page carries the batch name (or the redacted "Class group"). Tapping it
// preselects the published batch with that name; no match, a redacted label or two batches with the same name select nothing.
const norm = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase();
export function batchIdForLabel(batches: PageBatch[], label: string | null | undefined): string | undefined {
  const l = norm(label ?? ''); if (!l || l === 'class group') return undefined;
  const hit = batches.filter(b => norm(b.name) === l); return hit.length === 1 ? hit[0].id : undefined;
}
// 10.11 (provisional, D-PE-01): no question store exists (10.14: no visitor identity kept), so an unanswered question is a new request
// that has no batch but carries a note: the "Ask the coach" path. A count only; never the text.
export const unansweredQuestionCount = (rows: VisitorRequest[]): number => rows.filter(r => r.status === 'new' && !r.batch_id && (r.note ?? '').trim() !== '').length;
