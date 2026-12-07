// QA-DEF-2201: a single dropped or aborted request (no database code, network-shaped message) is retried once
// before the workspace shows "Let's reconnect". Database, permission and auth errors are never retried.
export function isTransientFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  const message = 'message' in error ? String((error as { message?: unknown }).message ?? '') : '';
  return !code && /fetch|network|abort/i.test(message);
}
// A request that failed only after a long wait (our own 15-second deadline in client.ts) is not retried:
// the person has already waited, and the sign-in contract (SI-06) shows M11 at 15 seconds, not 30.
const SLOW_FAILURE_MS = 10_000;
export async function retryOnceIfTransient<T extends { error: unknown }>(run: () => PromiseLike<T>, wait: () => Promise<void> = () => new Promise(r => setTimeout(r, 800)), now: () => number = () => Date.now()): Promise<T> {
  const started = now();
  const first = await run();
  if (!isTransientFailure(first.error) || now() - started >= SLOW_FAILURE_MS) return first;
  await wait();
  return run();
}

// R6 C and G (P114): the academy load after sign-in. retryOnceIfTransient skips the retry after a slow failure (SI-06 is about
// the sign-in request itself), so one stuck academy request became "Your workspace could not be loaded". Here the first try gets
// a short budget and is aborted; one retry then runs with the full shared 15 s budget (requestBudget.ts). Worst case is about
// 6 + 0.8 + 15 s. Only network-shaped failures (no database code) are retried; a refusal is returned at once (fail closed).
export const ACADEMY_FIRST_TRY_MS = 6_000;
export async function retryAfterShortFirstTry<T extends { error: unknown }>(run: (signal?: AbortSignal) => PromiseLike<T>, firstTryMs: number = ACADEMY_FIRST_TRY_MS, wait: () => Promise<void> = () => new Promise(r => setTimeout(r, 800))): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cut = new Promise<T>(resolve => { timer = setTimeout(() => { controller.abort(); resolve({ data: null, error: { message: 'AbortError: first try ran out of time', code: '' } } as unknown as T); }, firstTryMs); });
  let first: T;
  try { first = await Promise.race([Promise.resolve(run(controller.signal)), cut]); }
  finally { clearTimeout(timer); }
  if (!isTransientFailure(first.error)) return first;
  await wait();
  return run();
}
