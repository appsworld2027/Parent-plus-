// G6 settings: data export (a file the coach keeps) and account closure request. Closure never deletes anything by itself.
export const EXPORT_TABLES = ['students', 'student_contacts', 'batches', 'enrolments', 'class_sessions', 'attendance', 'observations', 'feedback_facts'] as const;
// attendance has no id column: its key is (session_id, student_id). Stable order is needed for paging.
export const EXPORT_ORDER: Record<(typeof EXPORT_TABLES)[number], string[]> = { students: ['id'], student_contacts: ['id'], batches: ['id'], enrolments: ['id'], class_sessions: ['id'], attendance: ['session_id', 'student_id'], observations: ['id'], feedback_facts: ['observation_id'] };
/** feedback_facts is newer than some servers: there, a missing table holds nothing to export. Any other failure stops the export, so a file is never quietly incomplete. */
export async function readForExport<T>(table: (typeof EXPORT_TABLES)[number], read: () => Promise<T[]>): Promise<T[]> {
  try { return await read(); } catch (e) { if (table === 'feedback_facts' && ['42P01', 'PGRST205'].includes(String((e as { code?: unknown } | null)?.code))) return []; throw e; }
}
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export function buildExport(tables: Record<string, unknown[]>, academy: string, now: Date) {
  const day = now.toISOString().slice(0, 10), slug = academy.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'academy';
  const t: Record<string, unknown[]> = {}, counts: Record<string, number> = {};
  for (const k of EXPORT_TABLES) { t[k] = tables[k] ?? []; counts[k] = t[k].length; }
  return { filename: `${slug}-export-${day}.json`, json: JSON.stringify({ academy, exported_on: day, counts, tables: t }, null, 2) };
}
type Done = { ok: true } | { ok: false; reason: string };
async function call(c: RpcLike | null | undefined, fn: string, academy: string, msg: string): Promise<Done> {
  if (!c) return { ok: false, reason: 'Not available right now.' };
  try { const r = await c.rpc(fn, { target_academy: academy }); return r.error ? { ok: false, reason: /confirm your e-mail/i.test(r.error.message ?? '') ? 'Confirm your e-mail address first. Nothing was recorded.' : msg } : { ok: true }; } catch { return { ok: false, reason: `${msg} Check the connection.` }; }
}
export const requestClosure = (c: RpcLike | null | undefined, academy: string) => call(c, 'request_account_closure', academy, 'Could not record the closure request. Nothing was changed.');
export const cancelClosure = (c: RpcLike | null | undefined, academy: string) => call(c, 'cancel_account_closure', academy, 'Could not cancel the closure request.');
