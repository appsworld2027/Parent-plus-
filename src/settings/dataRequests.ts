// G6 settings: own-data file and tracked requests (ST-01, ST-02, ST-04). A request only records; nothing is exported by the server or deleted.
export const KINDS = ['export', 'closure'] as const;
export type Kind = (typeof KINDS)[number];
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const statusLabel = (s: string) => s === 'received' ? 'Received · awaiting verification' : s === 'verified' ? 'Verified' : 'Unknown';
// S-45: the server refuses a requester whose e-mail is not confirmed; say so plainly.
export const UNCONFIRMED = 'Confirm your e-mail address first. Nothing was recorded.';
export const isUnconfirmed = (e: { message?: string } | null | undefined) => !!e?.message && /confirm your e-mail/i.test(e.message);
export function buildDataFile(academy: string, today: string, d: { students: unknown[]; enrolments: unknown[]; batches: unknown[] }) {
  return { name: `coach-plus-data-${today}.json`, content: JSON.stringify({ academy, exported_on: today, students: d.students, enrolments: d.enrolments, batches: d.batches }, null, 2) };
}
export async function requestAction(c: RpcLike | null | undefined, academy: string, kind: Kind): Promise<{ ok: true; already: boolean } | { ok: false; reason: string }> {
  if (!KINDS.includes(kind)) return { ok: false, reason: 'Unknown request. Nothing was changed.' };
  if (!c) return { ok: false, reason: 'Not available right now. Nothing was changed.' };
  try {
    const r = await c.rpc('request_account_action', { target_academy: academy, kind_in: kind });
    if (isUnconfirmed(r.error)) return { ok: false, reason: UNCONFIRMED };
    if (r.error || !r.data || typeof r.data !== 'object') return { ok: false, reason: 'Could not record the request. Nothing was changed.' };
    return { ok: true, already: !!(r.data as { already?: boolean }).already };
  } catch { return { ok: false, reason: 'Could not record the request. Check the connection and try again. Nothing was changed.' }; }
}
