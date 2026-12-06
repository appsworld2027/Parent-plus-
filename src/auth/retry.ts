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
