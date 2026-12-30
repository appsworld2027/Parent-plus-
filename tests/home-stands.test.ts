// What nobody waits for is fetched only once Home stands, so that it does not share the line with Home's own facts (PR #965).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let mod: typeof import('../src/start/stands');
beforeEach(async () => { vi.useFakeTimers(); vi.resetModules(); mod = await import('../src/start/stands'); });
afterEach(() => vi.useRealTimers());

describe('once Home stands', () => {
  it('waits for it, and goes once', () => {
    const go = vi.fn(); mod.onceHomeStands(go); vi.advanceTimersByTime(mod.STANDS_LIMIT_MS - 1); expect(go).not.toHaveBeenCalled();
    mod.homeStands(); mod.homeStands(); vi.advanceTimersByTime(mod.STANDS_LIMIT_MS * 2); expect(go).toHaveBeenCalledTimes(1);
  });
  it('Home that never comes holds nothing back for ever: a coach in a hall without a connection has the other screens', () => { const go = vi.fn(); mod.onceHomeStands(go); vi.advanceTimersByTime(mod.STANDS_LIMIT_MS); expect(go).toHaveBeenCalledTimes(1); mod.homeStands(); expect(go).toHaveBeenCalledTimes(1); });
  it('stands already: at once', () => { const go = vi.fn(); mod.homeStands(); mod.onceHomeStands(go); expect(go).toHaveBeenCalledTimes(1); });
  it('given up before: never', () => { const go = vi.fn(); mod.onceHomeStands(go)(); mod.homeStands(); vi.advanceTimersByTime(mod.STANDS_LIMIT_MS); expect(go).not.toHaveBeenCalled(); });
});
