// G6 kind check-in: the coach reviews and approves a short message that states a recorded fact and asks. Never a prediction, deadline or comparison.
import { localParts } from '../classes/model';
import { sayWhyNot } from '../shared/nameAnswers';
import { NAMES_ANOTHER_CHILD, namedAnother } from '../messages/rules';
import { flagged } from '../reports/monthlyReport';
export type Run = { count: number; dates: string[] };
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
const PREDICT = /\b(will|won'?t|'ll|going to|gonna|likely|probably|might|may|could|at risk|drop(ped|ping)? out|quit|leave|leaving|losing|lose|give up|giving up|withdraw\w*|falling|failing|soon|eventually)\b/i;
const clean = (t: string) => t.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/-/g, ' ');
export const MAX_CHECKIN = 1000;
export function recentAbsences(sessions: { id: string; starts_at: string; status: string }[], marks: { session_id: string; status: string }[], now: Date, tz = 'Asia/Kolkata'): Run {
  const m = new Map(marks.map(x => [x.session_id, x.status]));
  const past = sessions.filter(s => s.status !== 'cancelled' && Date.parse(s.starts_at) <= now.getTime()).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  const dates: string[] = [];
  for (const s of past) { if (m.get(s.id) !== 'absent') break; dates.push(localParts(s.starts_at, tz).date); }
  return { count: dates.length, dates: dates.reverse() };
}
export const draftCheckIn = (child: string, academy: string, run: Run) =>
  `${academy}\nHi, ${child} was marked absent for the last ${run.count} class${run.count === 1 ? '' : 'es'} (${run.dates.join(', ')}). Is everything okay? Please let us know if we can help.\n\n— Your coach`;
export function checkCheckIn(t: string, ignore = ''): string | null {
  const n = clean(t).trim(), body = ignore ? n.split(clean(ignore)).join(' ') : n; if (!n) return 'Write the check-in first.'; if (n.length > MAX_CHECKIN) return `Keep the check-in to ${MAX_CHECKIN} characters or fewer.`;
  if (PREDICT.test(body) || flagged(body)) return 'A check-in states what was recorded and asks how to help. Remove predictions, deadlines and comparisons.'; return null;
}
export async function sendCheckIn(c: RpcLike | null | undefined, link: string, text: string, ignore = ''): Promise<{ ok: true } | { ok: false; reason: string }> {
  const bad = checkCheckIn(text, ignore); if (bad) return { ok: false, reason: bad }; if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc('send_family_message', { target_link: link, body_in: text.trim() }); const why = r.error && await sayWhyNot(c as never, r.error, { link }, text.trim()); return r.error ? { ok: false, reason: why ? why : namedAnother(r.error) ? NAMES_ANOTHER_CHILD : 'Could not send the check-in. Nothing was sent.' } : { ok: true }; }
  catch { return { ok: false, reason: 'Could not send the check-in. Check the connection and try again.' }; }
}
