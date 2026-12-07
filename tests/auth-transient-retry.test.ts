// QA-DEF-2201 (P101): one dropped or aborted request while the workspace loads must not show "Let's reconnect".
// Not reproduced on the MM preview (0 of 6 sign-ups, 0 of 20 sign-ins); QA saw 1 of 4 with the academies request ERR_ABORTED.
import { describe, expect, it, vi } from 'vitest';
import { isTransientFailure, retryOnceIfTransient } from '../src/auth/retry';
describe('retryOnceIfTransient', () => {
  it('retries once after a network-shaped failure and returns the second result', async () => {
    const run = vi.fn().mockResolvedValueOnce({ data: null, error: { message: 'TypeError: Failed to fetch', code: '' } }).mockResolvedValueOnce({ data: { id: 'a' }, error: null });
    expect(await retryOnceIfTransient(run, async () => {})).toEqual({ data: { id: 'a' }, error: null });
    expect(run).toHaveBeenCalledTimes(2);
  });
  it('does not retry a database or permission error', async () => {
    const run = vi.fn().mockResolvedValue({ data: null, error: { message: 'permission denied', code: '42501' } });
    expect((await retryOnceIfTransient(run, async () => {})).error).toMatchObject({ code: '42501' });
    expect(run).toHaveBeenCalledTimes(1);
  });
  it('retries at most once', async () => {
    const run = vi.fn().mockResolvedValue({ data: null, error: { message: 'AbortError: The operation was aborted', code: '' } });
    await retryOnceIfTransient(run, async () => {});
    expect(run).toHaveBeenCalledTimes(2);
  });
  it('does not retry a request our own 15-second deadline aborted (SI-06: M11 must show after 15 s, not 30 s)', async () => {
    let t = 0;
    const run = vi.fn().mockImplementation(async () => { t += 15_000; return { data: null, error: { message: 'AbortError: The operation was aborted', code: '' } }; });
    await retryOnceIfTransient(run, async () => {}, () => t);
    expect(run).toHaveBeenCalledTimes(1);
  });
  it('classifies failures', () => {
    expect(isTransientFailure({ message: 'TypeError: NetworkError when attempting to fetch resource.', code: '' })).toBe(true);
    expect(isTransientFailure({ message: 'FetchError: aborted', code: '' })).toBe(true);
    expect(isTransientFailure({ message: 'JWT expired', code: 'PGRST301' })).toBe(false);
    expect(isTransientFailure(null)).toBe(false);
  });
});
