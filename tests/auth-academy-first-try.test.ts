// R6 C and G (P114): after sign-in, one slow academy request became "Your workspace could not be loaded" because the one retry
// is skipped when the first try took 10 s or more and every request has a 15 s budget. The academy load now gives the first
// try a short budget, aborts it, and retries once with the full budget. Server refusals (they carry a code) are never retried.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACADEMY_FIRST_TRY_MS, retryAfterShortFirstTry } from '../src/auth/retry';
afterEach(() => { vi.useRealTimers(); });
const ok = { data: { id: 'a1' }, error: null };
describe('retryAfterShortFirstTry', () => {
  it('the first-try budget plus the retry wait fits well inside one 15 s request budget', () => {
    expect(ACADEMY_FIRST_TRY_MS).toBeLessThanOrEqual(7_000);
  });
  it('a first try that never answers is aborted at the short budget and retried once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const signals: (AbortSignal | undefined)[] = [];
    const run = vi.fn((signal?: AbortSignal) => { signals.push(signal); return signals.length === 1 ? new Promise<typeof ok>(() => undefined) : Promise.resolve(ok); });
    const result = retryAfterShortFirstTry(run, ACADEMY_FIRST_TRY_MS, async () => {});
    await vi.advanceTimersByTimeAsync(ACADEMY_FIRST_TRY_MS + 1);
    expect(await result).toEqual(ok);
    expect(run).toHaveBeenCalledTimes(2);
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]).toBeUndefined(); // the retry runs with the full shared budget
  });
  it('a network abort on the first try is retried once', async () => {
    const run = vi.fn().mockResolvedValueOnce({ data: null, error: { message: 'AbortError: The operation was aborted', code: '' } }).mockResolvedValueOnce(ok);
    expect(await retryAfterShortFirstTry(run, ACADEMY_FIRST_TRY_MS, async () => {})).toEqual(ok);
    expect(run).toHaveBeenCalledTimes(2);
  });
  it('retries at most once: a second failure is returned as is', async () => {
    const fail = { data: null, error: { message: 'TypeError: Failed to fetch', code: '' } };
    const run = vi.fn().mockResolvedValue(fail);
    expect(await retryAfterShortFirstTry(run, ACADEMY_FIRST_TRY_MS, async () => {})).toEqual(fail);
    expect(run).toHaveBeenCalledTimes(2);
  });
  it('a server refusal (has a code) is never retried (fail closed)', async () => {
    const run = vi.fn().mockResolvedValue({ data: null, error: { message: 'permission denied', code: '42501' } });
    expect((await retryAfterShortFirstTry(run, ACADEMY_FIRST_TRY_MS, async () => {})).error).toMatchObject({ code: '42501' });
    expect(run).toHaveBeenCalledTimes(1);
  });
  it('a fast answer is returned without a retry and the timer is cleared', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const run = vi.fn().mockResolvedValue(ok);
    expect(await retryAfterShortFirstTry(run, ACADEMY_FIRST_TRY_MS, async () => {})).toEqual(ok);
    expect(vi.getTimerCount()).toBe(0);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
