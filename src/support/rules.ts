import { hasPhone } from './phoneRule';
// G8 support cases (coach-private) and the no-database "Report a problem" text. A case closes only with a recorded outcome.
export const CATEGORIES = ['fee', 'attendance', 'safety', 'conduct', 'other'] as const;
export const OUTCOMES = ['Resolved', 'Family informed', 'Referred on', 'No action needed'] as const;
export type Category = (typeof CATEGORIES)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type SupportCase = { id: string; category: Category; urgency: 'normal' | 'urgent'; summary: string; status: 'open' | 'closed'; outcome: Outcome | null; created_at: string };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
// QA-DEF-2507: the shared phone rule (src/support/phoneRule.ts, identical to the server's coach_private.text_has_phone, P102 #353).
export const PHONE_IN_SUMMARY = "Remove phone numbers from the summary. Contact details stay in the child's profile.";
const phoneInSummary = hasPhone;
export const checkSummary = (t: string): string | null => { const n = t.trim(); if (!n) return 'Describe the case in a few words.'; if ([...n].length > 300) return 'Keep the summary to 300 characters or fewer.'; if (phoneInSummary(n)) return PHONE_IN_SUMMARY; return null; };
export function sortOpen(rows: SupportCase[]): SupportCase[] {
  return rows.filter(r => r.status === 'open').sort((a, b) => (a.urgency === 'urgent' ? 0 : 1) - (b.urgency === 'urgent' ? 0 : 1) || Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id));
}
const fail = (reason: string) => ({ ok: false as const, reason });
// S-44 (D-K5-ALERT): an urgent case goes through open_support_case_v2, which answers { id, reference, alert: 'sent' | 'failed' }; a normal case keeps open_support_case (uuid). Anything but a confirmed 'sent' counts as not alerted (fail closed).
export const CALL_NOW = 'Call them now. In immediate danger, call 112.';
export const NOT_EMERGENCY = 'Not an emergency service. In immediate danger, call 112.';
// QA-DEF-2907 (v4 V.support): the note under "Open a case". States what the app does, promises nothing about response times (D-28 open).
export const SAFEGUARDING_NOTE = 'Safeguarding: if you think a child may be at risk of harm, open an urgent case and also tell the right person directly. If anyone is in immediate danger, call 112 first.';
// QA-DEF-2505: a request the browser or client cancelled (supabase-js returns it as an error object, fetch throws a DOMException).
export function isAbort(e: unknown): boolean {
  const x = (e && typeof e === 'object' ? e : {}) as { name?: unknown; message?: unknown; code?: unknown };
  return x.name === 'AbortError' || x.code === 20 || (typeof x.message === 'string' && /abort/i.test(x.message));
}
export type Opened = { ok: true; id: string | null; reference?: string; alert?: 'sent' | 'failed' };
export function parseOpened(data: unknown): Opened {
  if (typeof data === 'string') return { ok: true, id: data };
  const o = (data && typeof data === 'object' ? data : {}) as { id?: unknown; reference?: unknown; alert?: unknown };
  const r: Opened = { ok: true, id: typeof o.id === 'string' ? o.id : null };
  if (typeof o.reference === 'string' && o.reference.trim()) r.reference = o.reference.trim().slice(0, 40);
  if (o.alert === 'sent' || o.alert === 'failed') r.alert = o.alert;
  return r;
}
export async function alertCaseOwner(c: RpcLike | null | undefined, id: string | null): Promise<boolean> {
  if (!c || !id) return false;
  // Fail closed (G8 P96): only the server's { alert: 'sent' } (or a bare true) counts; null, undefined or any other answer is a failed alert.
  try { const r = await c.rpc('alert_case_owner', { target_case: id }); if (r.error) return false; const d = r.data as { alert?: unknown } | boolean | null | undefined; return d === true || (!!d && typeof d === 'object' && d.alert === 'sent'); } catch { return false; }
}
export async function openCase(c: RpcLike | null | undefined, academy: string, i: { category: Category; urgency: 'normal' | 'urgent'; summary: string }): Promise<Opened | { ok: false; reason: string }> {
  if (!CATEGORIES.includes(i.category)) return fail('Choose a category.'); if (i.urgency !== 'normal' && i.urgency !== 'urgent') return fail('Choose how urgent it is.');
  const bad = checkSummary(i.summary); if (bad) return fail(bad); if (!c) return fail('Not available right now. Nothing was saved.');
  try { const r = await c.rpc(i.urgency === 'urgent' ? 'open_support_case_v2' : 'open_support_case', { target_academy: academy, category_in: i.category, urgency_in: i.urgency, summary_in: i.summary.trim() }); if (r.error && String((r.error as { code?: unknown }).code) === '22023' && r.error.message === PHONE_IN_SUMMARY) return fail(PHONE_IN_SUMMARY); return r.error ? fail('Could not save the case. You may have 100 open already. Nothing was saved.') : parseOpened(r.data); }
  catch { return fail('Could not save the case. Check the connection and try again.'); }
}
export async function closeCase(c: RpcLike | null | undefined, id: string, outcome: Outcome): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!OUTCOMES.includes(outcome)) return fail('Choose an outcome to close this case.'); if (!c) return fail('Not available right now.');
  try { const r = await c.rpc('close_support_case', { target_case: id, outcome_in: outcome }); return r.error ? fail('Could not close the case. It may already be closed.') : { ok: true }; }
  catch { return fail('Could not close the case. Check the connection and try again.'); }
}
// "Report a problem": text only, nothing is stored. Personal contact details and keys are refused so they are never shared by accident.
export const cutChars = (s: string, n: number) => [...s].slice(0, n).join('');
// Phone-like: a run of 10 to 13 digits (any separators, even full-width digits) that starts like a phone number. Dates, times and amounts are not phones.
const phoneLike = (raw: string) => {
  const n = raw.normalize('NFKC').replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ').replace(/\b\d{1,2}:\d{2}\b/g, ' ');
  for (const m of n.matchAll(/\+?\d(?:[\s().,/_\u2010-\u2015-]{0,3}\d){9,}/g)) { const d = m[0].replace(/\D/g, ''); if (d.length >= 10 && d.length <= 13 && (m[0].startsWith('+') || /^(?:91|0)?[6-9]/.test(d) || /^0/.test(d))) return true; }
  return false;
};
export function checkProblemText(t: string): string | null {
  const n = t.trim(); if (!n) return 'Describe what went wrong.'; if ([...n].length > 500) return 'Keep it to 500 characters or fewer.';
  const w = n.normalize('NFKC');
  if (/[^\s@]+@[^\s@]+/.test(w) || /https?:|www\./i.test(w) || phoneLike(n)) return 'Remove emails and phone numbers before sharing.';
  if (/\beyJ[\w-]+\.[\w-]+\.[\w-]+/.test(w) || /\b(?:sk|pk|rk)_(?:live|test)_\w{8,}/i.test(w) || /\bsb_(?:secret|publishable)_\w{8,}/i.test(w) || /[A-Za-z0-9]{32,}/.test(w)) return 'Remove keys and tokens before sharing.';
  return null;
}
export const buildProblemReport = (note: string, build: string) => `Coach Plus problem report\nBuild: ${build}\n\n${note.trim()}`;
// S-43: the coach taps "Prepare report" and checks a scrubbed copy before anything is shared. Order: e-mails, tokens, phone numbers, names.
// Names known to the app (students, guardians) are replaced as whole words in any script, full name and each part of 3+ letters.
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu;
const TOKEN = /\beyJ[\w-]+\.[\w-]+\.[\w-]+|\b(?:sk|pk|rk)_(?:live|test)_\w{8,}|\bsb_(?:secret|publishable)_\w{8,}|[A-Za-z0-9_-]{32,}/gi;
// Dates and times are matched first so they are kept; any other run of 10 to 13 digits that starts like a phone number is replaced.
const DIGITS = /(\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}:\d{2}\b)|\+?\p{Nd}(?:[\s().,/_\u2010-\u2015-]{0,3}\p{Nd}){9,}/gu;
const looksLikePhone = (m: string) => {
  const d = m.normalize('NFKC').replace(/\P{Nd}/gu, ''); if (d.length < 10 || d.length > 13) return false;
  return m.startsWith('+') || /[^0-9]/.test(d) || /^(?:91|0)?[6-9]/.test(d) || /^0/.test(d);
};
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// NFKC folds fullwidth and other compatibility forms; Turkish dotless/dotted i are folded to plain i so lookalikes still match (G8 P96).
const fold = (x: string) => x.normalize('NFKC').replace(/\u0131/g, 'i').replace(/\u0130/g, 'I');
function nameTerms(names: string[]): string[] {
  const out = new Set<string>();
  for (const raw of names) {
    const full = fold(raw).trim().replace(/\s+/g, ' '); if (!full) continue; out.add(full);
    for (const part of full.split(' ')) if ([...part].length >= 3) out.add(part);
  }
  return [...out].sort((a, b) => [...b].length - [...a].length);
}
// One spelling for every letter the search below treats as the same (its "i" and "u" flags): checked for all of Unicode, 23 Dec 2026. Lower case first, so ẞ and ß meet.
const sameLetters = (x: string) => x.toLowerCase().toUpperCase();
export function scrubProblemText(text: string, names: string[]): string {
  let t = fold(text).replace(EMAIL, '[email]').replace(TOKEN, '[token]').replace(DIGITS, (m, keep) => (keep ? m : looksLikePhone(m) ? '[number]' : m));
  let seen = sameLetters(t);
  for (const n of nameTerms(names)) {
    if (!seen.includes(sameLetters(n.split(' ')[0]))) continue; // cannot match: with thousands of names a search for each froze the phone
    if (['name', 'email', 'number', 'token'].includes(n.toLowerCase())) continue; // placeholders stay stable
    t = t.replace(new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${esc(n).replace(/ /g, '\\s+')}(?![\\p{L}\\p{M}\\p{N}])`, 'giu'), '[name]');
    seen = sameLetters(t);
  }
  return t;
}
