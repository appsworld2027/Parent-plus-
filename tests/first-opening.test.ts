// The first opening (P379): what used to be asked one after the other is asked together, and the set-up question once. What decides stays the same.
import { beforeEach, expect, test, vi } from 'vitest';
const step = vi.fn(), ready = vi.fn();
import { askHomeGate, takeHomeGate } from '../src/onboarding/homeGateOnce';
import { signInKept } from '../src/start/kept';

const deps = () => ({ role: 'owner', serverStep: step, rpcReady: ready, roster: async () => ({ batches: [], students: [] }) });
beforeEach(() => { step.mockReset().mockResolvedValue('launchpad'); ready.mockReset().mockResolvedValue({ data: false, error: null }); takeHomeGate('u1', 'a1'); });
test('the answer of the gate serves the shell that opens behind it, once', async () => {
  const first = await askHomeGate('u1', 'a1', deps()), taken = await takeHomeGate('u1', 'a1');
  expect(taken).toEqual(first); expect(taken).toEqual({ ready: false, source: 'rpc' }); expect(ready).toHaveBeenCalledTimes(1);
  expect(takeHomeGate('u1', 'a1')).toBeNull(); // the next opening asks anew
});
test('never another coach’s or another academy’s answer, and none that is older than this opening', async () => {
  await askHomeGate('u1', 'a1', deps()); expect(takeHomeGate('u2', 'a1')).toBeNull(); expect(takeHomeGate('u1', 'a1')).toBeNull();
  await askHomeGate('u1', 'a1', deps()); expect(takeHomeGate('u1', 'a2')).toBeNull();
  vi.useFakeTimers(); try { await askHomeGate('u1', 'a1', deps()); vi.advanceTimersByTime(60_001); expect(takeHomeGate('u1', 'a1')).toBeNull(); } finally { vi.useRealTimers(); }
});
test('a kept sign-in only says which files to fetch: found by its name, and a browser that refuses says no', () => {
  const area = (...keys: string[]) => ({ length: keys.length, key: (i: number) => keys[i] ?? null });
  expect(signInKept([() => area('x', 'sb-abc-auth-token')])).toBe(true); expect(signInKept([() => area(), () => area('sb-abc-auth-token')])).toBe(true);
  expect(signInKept([() => area('sb-abc-auth-token-code-verifier', 'pp.onb')])).toBe(false); expect(signInKept([() => { throw new Error('refused'); }])).toBe(false);
});
