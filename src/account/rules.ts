// G6 settings: data export (a file the coach keeps) and account closure request. Closure never deletes anything by itself.
import { CLASS_REVIEW_EXPORT } from '../contracts/classReview';
const CLASS_REVIEW_TABLES = Object.keys(CLASS_REVIEW_EXPORT) as (keyof typeof CLASS_REVIEW_EXPORT)[];
/** The tables of V6.6 come last. Row security leaves out what the caller may not read: an owner's file holds the staff's class notes, never their My teaching or Recordings. */
export const EXPORT_TABLES = ['students', 'student_contacts', 'batches', 'enrolments', 'class_sessions', 'attendance', 'observations', 'feedback_facts', ...CLASS_REVIEW_TABLES] as const;
// attendance has no id column: its key is (session_id, student_id). Stable order is needed for paging.
export const EXPORT_ORDER: Record<(typeof EXPORT_TABLES)[number], readonly string[]> = { students: ['id'], student_contacts: ['id'], batches: ['id'], enrolments: ['id'], class_sessions: ['id'], attendance: ['session_id', 'student_id'], observations: ['id'], feedback_facts: ['observation_id'], ...CLASS_REVIEW_EXPORT };
/** Newer than some servers. */
const NEWER: readonly string[] = ['feedback_facts', ...CLASS_REVIEW_TABLES];
/** On a server that does not have a newer table yet it holds nothing to export. Any other failure stops the export, so a file is never quietly incomplete. */
export async function readForExport<T>(table: (typeof EXPORT_TABLES)[number], read: () => Promise<T[]>): Promise<T[]> {
  try { return await read(); } catch (e) { if (NEWER.includes(table) && ['42P01', 'PGRST205'].includes(String((e as { code?: unknown } | null)?.code))) return []; throw e; }
}
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export function buildExport(tables: Record<string, unknown[]>, academy: string, now: Date) {
  const day = now.toISOString().slice(0, 10), slug = academy.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'academy';
  const t: Record<string, unknown[]> = {}, counts: Record<string, number> = {};
  // A table of V6.6 stands in the file only when it holds something: before V6.6 the file is the one it always was.
  for (const k of EXPORT_TABLES) if (!CLASS_REVIEW_TABLES.includes(k as never) || tables[k]?.length) { t[k] = tables[k] ?? []; counts[k] = t[k].length; }
  return { filename: `${slug}-export-${day}.json`, json: JSON.stringify({ academy, exported_on: day, counts, tables: t }, null, 2) };
}
type Done = { ok: true } | { ok: false; reason: string };
async function call(c: RpcLike | null | undefined, fn: string, academy: string, msg: string): Promise<Done> {
  if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc(fn, { target_academy: academy }); return r.error ? { ok: false, reason: /confirm your e-mail/i.test(r.error.message ?? '') ? 'Confirm your e-mail address first. Nothing was recorded.' : msg } : { ok: true }; } catch { return { ok: false, reason: `${msg} Check the connection.` }; }
}
export const requestClosure = (c: RpcLike | null | undefined, academy: string) => call(c, 'request_account_closure', academy, 'Could not record the closure request. Nothing was changed.');
export const cancelClosure = (c: RpcLike | null | undefined, academy: string) => call(c, 'cancel_account_closure', academy, 'Could not cancel the closure request.');
