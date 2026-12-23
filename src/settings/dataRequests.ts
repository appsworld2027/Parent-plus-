// G6 settings: own-data file and tracked requests (ST-01, ST-02, ST-04). A request only records; nothing is exported by the server or deleted.
import { shipped, type Words } from '../library';
export const KINDS = ['export', 'closure'] as const;
export type Kind = (typeof KINDS)[number];
export type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
export const statusLabel = (s: string, t: Words = shipped) => t(s === 'received' ? 'yourdata.status-received' : s === 'verified' ? 'yourdata.status-verified' : 'yourdata.status-unknown');
// S-45: the server refuses a requester whose e-mail is not confirmed; say so plainly.
export const isUnconfirmed = (e: { message?: string } | null | undefined) => !!e?.message && /confirm your e-mail/i.test(e.message);
export function buildDataFile(academy: string, today: string, d: { students: unknown[]; enrolments: unknown[]; batches: unknown[] }) {
  return { name: `coach-plus-data-${today}.json`, content: JSON.stringify({ academy, exported_on: today, students: d.students, enrolments: d.enrolments, batches: d.batches }, null, 2) };
}
export async function requestAction(c: RpcLike | null | undefined, academy: string, kind: Kind, t: Words = shipped): Promise<{ ok: true; already: boolean } | { ok: false; reason: string }> {
  if (!KINDS.includes(kind)) return { ok: false, reason: 'Unknown request. Nothing was changed.' };
  if (!c) return { ok: false, reason: t('shell.not-available-nothing-changed') };
  try {
    const r = await c.rpc('request_account_action', { target_academy: academy, kind_in: kind });
    if (isUnconfirmed(r.error)) return { ok: false, reason: t('yourdata.confirm-e-mail-first') };
    if (r.error || !r.data || typeof r.data !== 'object') return { ok: false, reason: t('yourdata.request-failed') };
    return { ok: true, already: !!(r.data as { already?: boolean }).already };
  } catch { return { ok: false, reason: t('yourdata.request-failed-offline') }; }
}
