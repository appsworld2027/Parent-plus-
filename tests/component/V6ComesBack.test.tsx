// @vitest-environment happy-dom
// QA-DEF-13584: "Let's reconnect" asks again by itself, quietly, and stops when it is left. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useComesBack } from '../../src/auth/comesBack';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, up = false, online = true; const check = vi.fn(async () => up), again = vi.fn();
function Probe({ stuck }: { stuck: boolean }) { useComesBack(stuck, check, again); return null; }
const show = (stuck: boolean) => act(async () => { root.render(<Probe stuck={stuck} />); }), pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const connection = (on: boolean) => act(async () => { online = on; window.dispatchEvent(new Event(on ? 'online' : 'offline')); await vi.advanceTimersByTimeAsync(0); });
beforeEach(() => { vi.useFakeTimers(); up = false; online = true; check.mockClear(); again.mockClear(); vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online); root = createRoot(document.createElement('div')); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); vi.restoreAllMocks(); });

it('the connection returns: asks at once, and opens again once the server answers', async () => {
  online = false; await show(true); await pass(120_000); expect(check).not.toHaveBeenCalled(); up = true; await connection(true); expect(check).toHaveBeenCalledTimes(1); expect(again).toHaveBeenCalledTimes(1);
});
it('a phone that never said it was offline: asks after 5, 15, 30, then every 60 seconds; no answer changes nothing on the screen', async () => {
  await show(true); for (const [ms, times] of [[4_999, 0], [1, 1], [15_000, 2], [30_000, 3], [60_000, 4], [60_000, 5]]) { await pass(ms); expect(check).toHaveBeenCalledTimes(times); } expect(again).not.toHaveBeenCalled(); up = true; await pass(60_000); expect(again).toHaveBeenCalledTimes(1);
});
it('a workspace that still does not open is asked for less and less often, not every 5 seconds', async () => {
  up = true; await show(true); await pass(5_000); expect(again).toHaveBeenCalledTimes(1); await show(false); await show(true); await pass(14_999); expect(again).toHaveBeenCalledTimes(1); await pass(1); expect(again).toHaveBeenCalledTimes(2);
});
it('left, or not stuck: asks nothing', async () => { await show(false); await pass(120_000); await connection(true); await show(true); await show(false); await pass(120_000); expect(check).not.toHaveBeenCalled(); });
it('a check that throws counts as no answer', async () => { check.mockRejectedValueOnce(new Error('fictional')); await show(true); await pass(5_000); expect(again).not.toHaveBeenCalled(); up = true; await pass(15_000); expect(again).toHaveBeenCalledTimes(1); });
it('open again for a minute: a new fault later in the day starts with the short wait', async () => {
  await show(true); await pass(5_000 + 15_000 + 30_000); expect(check).toHaveBeenCalledTimes(3); await show(false); await pass(60_000); await show(true); await pass(4_999); expect(check).toHaveBeenCalledTimes(3); await pass(1); expect(check).toHaveBeenCalledTimes(4);
});
