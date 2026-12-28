// How long the app waits for one request before giving up, so a disconnected screen can recover.
// QA-DEF-2701: voice-draft gets 45 s because the server may spend up to 40 s transcribing (contract S-24).
// R6 B (P114): money writes get 30 s so a slow connection can finish them. Each one is safe to send again with the same
// request id or reason (the fee screens keep the exact pending request), so a longer wait never risks a double charge.
import { APP_WAITS_MS } from '../contracts/reviewAi';
export const FEE_WRITE_BUDGET_MS = 30_000;
const FEE_WRITES = new Set(['void_fee_invoice', 'collect_student_fee', 'create_fee_invoice', 'record_manual_fee_payment', 'reverse_manual_fee_payment',
  'issue_fee_credit_note', 'confirm_upi_claim', 'claim_fee_paid', 'dismiss_fee_claim', 'apply_due_fee_plans']);
export function requestBudgetMs(url: string): number {
  const rpc = /\/rest\/v1\/rpc\/([a-z_]+)(?:\?|$)/.exec(url)?.[1];
  if (rpc && FEE_WRITES.has(rpc)) return FEE_WRITE_BUDGET_MS;
  if (url.endsWith('/functions/v1/scan-roster')) return 65_000;
  if (/\/functions\/v1\/(?:voice-draft|week-voice)$/.test(url)) return 45_000; // both may transcribe for up to 40 s
  const review = /\/functions\/v1\/(review-words|review-sort|moment-notes)$/.exec(url)?.[1]; // V6.6: the screens themselves give up at the time of the contract
  if (review) return (review === 'review-sort' ? APP_WAITS_MS.sortLong /* the most the contract allows; the review itself gives up after 15 seconds */ : review === 'review-words' ? APP_WAITS_MS.words : APP_WAITS_MS.moment) + 1_000;
  if (url.endsWith('/functions/v1/week-read')) return 25_000; // src/v6/week/reading.ts gives up by itself after 20 s
  if (url.includes('/storage/v1/object/parentplus-class-media/')) return 90_000;
  return 15_000;
}

/** Somebody else changed it meanwhile. PostgREST answers P0409 with HTTP 500, which `staleStateReply` below does not touch, so a screen hears either code (P267). */
export const staleCode = (code: unknown) => code === 'P0409' || code === '40001';
// QA-DEF-6323: stale-state guards raise P0409 on the server (PostgREST retried 40001 until a 504). An answer with 400 is handed on as the 40001 screens already understand.
export function staleStateReply(url: string, body: ArrayBuffer): Response | null {
  if (!/\/rest\/v1\/rpc\//.test(url)) return null;
  try {
    const e = JSON.parse(new TextDecoder().decode(body)) as { code?: unknown };
    if (e && e.code === 'P0409') return new Response(JSON.stringify({ ...e, code: '40001' }), { status: 409, headers: { 'content-type': 'application/json' } });
  } catch { /* not JSON: leave the answer as it is */ }
  return null;
}
type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
const noBody = new Set([101, 103, 204, 205, 304]);
// QA-DEF-4101: the budget covers the whole answer. The body is read inside the budget and handed back as a
// buffered Response, so a reply whose headers arrive but whose body stalls is aborted instead of hanging forever.
// Caller aborts are still honoured; `observe` sees every answer (used for the session-ended signal, QA-DEF-3801).
export function boundedFetch(base: FetchLike, budget: (url: string) => number = requestBudgetMs, observe?: (url: string, status: number) => void): FetchLike {
  return async (input, init) => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (init?.signal?.aborted) controller.abort();
    init?.signal?.addEventListener('abort', abort);
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const timer = setTimeout(abort, budget(url));
    try {
      const response = await base(input, { ...init, signal: controller.signal });
      observe?.(url, response.status);
      const body = noBody.has(response.status) ? null : await response.arrayBuffer();
      const stale = body && response.status === 400 ? staleStateReply(url, body) : null;
      if (stale) return stale;
      return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
    } finally { clearTimeout(timer); init?.signal?.removeEventListener('abort', abort); }
  };
}
