// QA-DEF-2201: a single dropped or aborted request (no database code, network-shaped message) is retried once
// before the workspace shows "Let's reconnect". Database, permission and auth errors are never retried.
export function isTransientFailure(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  const message = 'message' in error ? String((error as { message?: unknown }).message ?? '') : '';
  return !code && /fetch|network|abort/i.test(message);
}
export async function retryOnceIfTransient<T extends { error: unknown }>(run: () => PromiseLike<T>, wait: () => Promise<void> = () => new Promise(r => setTimeout(r, 800))): Promise<T> {
  const first = await run();
  if (!isTransientFailure(first.error)) return first;
  await wait();
  return run();
}
