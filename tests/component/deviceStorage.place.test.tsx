// @vitest-environment happy-dom
// S5-A4-08 (RC-03): the note "a new password is still due" lies where the sign-in lies. In the tab alone, a closed page would lose it and open the workspace without the new password.
import { beforeEach, expect, it, vi } from 'vitest';
const scope = vi.hoisted(() => ({ now: 'persistent' }));
vi.mock('../../src/auth/sessionPolicy', async real => ({ ...await real<object>(), webSessionScope: () => scope.now }));
import { deviceStorage } from '../../src/deviceStorage';
const RESET = 'parentplus.recovery.pending.v1';
const has = (s: Storage, k: string) => Array.from({ length: s.length }, (_, i) => s.key(i)!).filter(x => x === k || x.startsWith(`${k}.`)).length;
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
it('a sign-in that outlives the page: the note does too, and leaves whole', async () => {
  scope.now = 'persistent'; await deviceStorage.setItem(RESET, 'ana'); expect([has(localStorage, RESET), has(sessionStorage, RESET)]).toEqual([1, 0]); // whole, in one entry
  sessionStorage.clear(); /* the page was closed */ expect(await deviceStorage.getItem(RESET)).toBe('ana'); await deviceStorage.removeItem(RESET); expect(localStorage.length).toBe(0);
});
it('a sign-in of one tab: the note is the tab’s own', async () => { scope.now = 'tab'; await deviceStorage.setItem(RESET, 'ana'); expect([has(localStorage, RESET), has(sessionStorage, RESET)]).toEqual([0, 2]); });
it('drafts and everything else stay with the tab as before', async () => { scope.now = 'persistent'; await deviceStorage.setItem('parentplus.coach.attendance-draft.v1', 'x'); expect(localStorage.length).toBe(0); expect(sessionStorage.length).toBe(2); });
