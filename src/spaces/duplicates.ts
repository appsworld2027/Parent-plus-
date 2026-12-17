// FB16 S4d (A5 #5, D7): duplicate hints, class claims ("possibly yours") and merges. Pure rules and RPC wrappers; the database (candidate 202612161040)
// decides and enforces every rule again. Hints are only hints: nothing here merges by itself, and a claim is always an explicit act by academy id, never by name.
export type DuplicateHint = { kind: 'within' | 'claim'; a: string | null; b: string; aName: string; bName: string; claimId: string | null; score: number };
export type PossibleClaim = { claimId: string; name: string; venue: string; seats: number | null; schedule: string[] };
type RpcLike = { rpc: (name: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const STOP = new Set(['class', 'classes', 'batch', 'batches', 'the', 'a', 'an', 'and', 'for', 'of', 'with', 'session', 'sessions', 'group']);
export const HINT_MIN_SCORE = 3;

/** Mirrors coach_private.fb16_norm: lower case, punctuation and stop-words removed. */
export function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter(w => w && !STOP.has(w)).join(' ');
}
/** Mirrors coach_private.fb16_dup_score: name +2, same weekday and start within 15 minutes +2, same room +1, same teacher +1. */
export function duplicateScore(a: { name: string; room: string; teacher: string }, b: { name: string; room: string; teacher: string }, sameTime: boolean): number {
  const eq = (x: string, y: string) => { const n = normalizeName(x); return n !== '' && n === normalizeName(y); };
  return (eq(a.name, b.name) ? 2 : 0) + (sameTime ? 2 : 0) + (eq(a.room, b.room) ? 1 : 0) + (eq(a.teacher, b.teacher) ? 1 : 0);
}
export function parseHints(data: unknown): DuplicateHint[] {
  if (!Array.isArray(data)) return [];
  const out: DuplicateHint[] = [];
  for (const r of data) {
    if (!isObj(r) || !['within', 'claim'].includes(String(r.kind)) || !text(r.b) || typeof r.score !== 'number' || r.score < HINT_MIN_SCORE) continue;
    if (r.kind === 'within' && !text(r.a)) continue;
    if (r.kind === 'claim' && !text(r.claim_id)) continue;
    out.push({ kind: r.kind as 'within' | 'claim', a: text(r.a) ? r.a : null, b: r.b, aName: typeof r.a_name === 'string' ? r.a_name : '', bName: typeof r.b_name === 'string' ? r.b_name : '', claimId: text(r.claim_id) ? r.claim_id : null, score: r.score });
  }
  return out;
}
export function parseClaims(data: unknown): PossibleClaim[] {
  if (!Array.isArray(data)) return [];
  const out: PossibleClaim[] = [];
  for (const r of data) {
    if (!isObj(r) || !text(r.claim_id) || !text(r.name)) continue;
    out.push({ claimId: r.claim_id, name: r.name, venue: typeof r.venue === 'string' ? r.venue : '', seats: typeof r.seats === 'number' ? r.seats : null,
      schedule: Array.isArray(r.schedule) ? r.schedule.filter((x): x is string => typeof x === 'string') : [] });
  }
  return out;
}
type Fail = { ok: false; reason: string };
const NOT_NOW = 'Not available right now. Nothing was changed.';
async function call<T>(c: RpcLike | null | undefined, fn: string, args: Record<string, unknown>, ok: (d: unknown) => T | null, why: string): Promise<{ ok: true; value: T } | Fail> {
  if (!c) return { ok: false, reason: NOT_NOW };
  try { const r = await c.rpc(fn, args); const v = r.error ? null : ok(r.data); return v === null ? { ok: false, reason: why } : { ok: true, value: v }; } catch { return { ok: false, reason: NOT_NOW }; }
}
export const duplicatesService = {
  async hints(c: RpcLike | null | undefined, academy: string): Promise<DuplicateHint[]> {
    if (!c) return [];
    try { const r = await c.rpc('duplicate_hints', { target_academy: academy }); return r.error ? [] : parseHints(r.data); } catch { return []; }
  },
  async possibleClaims(c: RpcLike | null | undefined, academy: string): Promise<PossibleClaim[]> {
    if (!c) return [];
    try { const r = await c.rpc('possible_claims', { target_academy: academy }); return r.error ? [] : parseClaims(r.data); } catch { return []; }
  },
  claim: (c: RpcLike | null | undefined, batch: string, academy: string) => call(c, 'claim_class', { target_batch: batch, target_academy: academy }, d => (text(d) ? d : null), 'Could not tag this class. Link to the academy first. Nothing was changed.'),
  decideClaim: (c: RpcLike | null | undefined, claim: string, confirm: boolean) => call(c, 'decide_claim', { target_claim: claim, confirm }, d => (d === 'confirmed' || d === 'dismissed' ? d : null), 'Could not save your answer. Nothing was changed.'),
  merge: (c: RpcLike | null | undefined, keep: string, drop: string, claim: string | null) => call(c, 'merge_batches', { keep_batch: keep, drop_batch: drop, claim }, d => (text(d) ? d : null), 'Could not merge these classes. Nothing was changed.'),
  confirmMerge: (c: RpcLike | null | undefined, merge: string) => call(c, 'confirm_merge', { target_merge: merge }, d => (d === 'applied' ? d : null), 'Could not confirm this merge. Nothing was changed.'),
};
