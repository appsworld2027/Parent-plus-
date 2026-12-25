// @vitest-environment happy-dom
// P267 on #769: the typed week is kept exactly where the sign-in is kept, so it can never stay longer than the sign-in. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const scope = vi.hoisted(() => ({ now: 'tab' as 'tab' | 'persistent' }));
vi.mock('../../src/auth/sessionPolicy', () => ({ webSessionScope: () => scope.now }));
vi.mock('expo-secure-store', () => ({ getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {} }));
import { forgetKeptWeek, keepWeek, keptWeek } from '../../src/v6/week/kept';

const week = [{ day: 'Mon' as const, start: '16:00', end: '17:00', name: 'Fictional Mira and Kabir' }];
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
describe('where the typed week is kept', () => {
  for (const [kind, here, elsewhere] of [['tab', sessionStorage, localStorage], ['persistent', localStorage, sessionStorage]] as const) it(`follows a ${kind} sign-in`, async () => {
    scope.now = kind; await keepWeek('coach-1', week);
    expect(here.length).toBe(1); expect(elsewhere.length).toBe(0);
    expect(await keptWeek('coach-1')).toEqual(week); expect(await keptWeek('coach-2')).toEqual([]);
    await forgetKeptWeek(); expect(here.length).toBe(0);
  });
});
