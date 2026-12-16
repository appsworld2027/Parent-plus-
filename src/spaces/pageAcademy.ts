// FB16 S4e (D6, B3 to B6): the academy name on an Associate Coach's page, the 24 hour turn-off request and the owner-only flat number. Pure rules and RPC
// wrappers; the database (candidate 202612161050) decides and enforces every rule again. The name is added at read time from the link, never stored in
// the page snapshot, and an unanswered turn-off request removes the coach's details after 24 hours (fail-open for the coach); the page itself stays on.
export type TurnoffStatus = 'open' | 'accepted' | 'declined' | 'lapsed';
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const HOURS_24 = 24 * 60 * 60 * 1000;
/** Mirrors coach_private.turnoff_state: open turns lapsed at exactly 24 hours. */
export function turnoffStateAt(status: TurnoffStatus, requestedAt: string, at: Date): TurnoffStatus {
  const t = Date.parse(requestedAt);
  return status === 'open' && Number.isFinite(t) && at.getTime() >= t + HOURS_24 ? 'lapsed' : status;
}
/** Mirrors coach_private.page_academy: the name shows only for an active link, the owner's switch on, and no lapsed or accepted turn-off. */
export function academyNameForPage(i: { name: string; linkActive: boolean; showOnPage: boolean; requests: readonly { status: TurnoffStatus; requestedAt: string }[] }, at: Date): string | null {
  if (!i.linkActive || !i.showOnPage || !i.name) return null;
  return i.requests.some(r => { const s = turnoffStateAt(r.status, r.requestedAt, at); return s === 'lapsed' || s === 'accepted'; }) ? null : i.name;
}
/** Reads the one added key of the three page functions; anything else is "no academy". */
export function readPageAcademy(page: unknown): string | null {
  if (!page || typeof page !== 'object') return null;
  const a = (page as Record<string, unknown>).academy;
  return typeof a === 'string' && a.length > 0 ? a : null;
}
export const FLAT_MAX = 40; export const VENUE_PART_MAX = 100;
export function checkVenue(v: { society?: string; wing?: string; flat?: string }): string | null {
  if ((v.society ?? '').length > VENUE_PART_MAX || (v.wing ?? '').length > VENUE_PART_MAX) return 'Society and wing are up to 100 characters.';
  if (v.flat !== undefined && (v.flat.trim().length < 1 || v.flat.length > FLAT_MAX)) return 'The flat is 1 to 40 characters.';
  return null;
}
type Fail = { ok: false; reason: string };
const NOT_NOW = 'Not available right now. Nothing was changed.';
async function call<T>(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, ok: (d: unknown) => T | null, why: string): Promise<{ ok: true; value: T } | Fail> {
  if (!c) return { ok: false, reason: NOT_NOW };
  try { const r = await c.rpc(fn, args); const v = r.error ? null : ok(r.data); return v === null ? { ok: false, reason: why } : { ok: true, value: v }; } catch { return { ok: false, reason: NOT_NOW }; }
}
export const pageAcademyService = {
  setShow: (c: RpcLike | null | undefined, link: string, show: boolean) => call(c, 'set_show_academy', { target_link: link, show }, d => (typeof d === 'boolean' ? d : null), 'Could not change this. It may have been turned off by the coach. Nothing was changed.'),
  requestTurnoff: (c: RpcLike | null | undefined, link: string) => call(c, 'request_turnoff', { target_link: link }, d => (typeof d === 'string' && d ? d : null), 'Could not send your request. Nothing was changed.'),
  decideTurnoff: (c: RpcLike | null | undefined, request: string, accept: boolean) => call(c, 'decide_turnoff', { target_request: request, accept }, d => (d === 'accepted' || d === 'declined' ? d : null), 'Could not save your answer. It may have lapsed. Nothing was changed.'),
  /** POST RPC; a failed settlement never fails the caller (returns 0). */
  async settle(c: RpcLike | null | undefined, academy: string): Promise<number> {
    if (!c) return 0;
    try { const r = await c.rpc('settle_my_turnoffs', { target_academy: academy }); return r.error || typeof r.data !== 'number' || r.data < 0 ? 0 : r.data; } catch { return 0; }
  },
};
