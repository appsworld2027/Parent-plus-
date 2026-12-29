// @vitest-environment happy-dom
// QA-DEF-14990, 14991: a week the server refuses can be put aside, and what a broken-off "Add a class" left half made is remembered. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const h = vi.hoisted(() => ({ ahead: vi.fn(async () => undefined), ready: true, source: 'rpc', asked: 0, save: vi.fn(), coach: { name: 'Fictional Asha', callName: '', gender: 'F', expertise: ['Drawing & Art'] } }));
vi.mock('../../src/auth/client', () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { timezone: 'Asia/Kolkata' }, error: null }) }) }) }), rpc: async () => ({ data: null, error: null }) } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' } }) }));
vi.mock('../../src/onboarding/HomeGateMount', () => ({ liveGateDeps: () => ({}) }));
vi.mock('../../src/onboarding/homeGate', async real => ({ ...await real<object>(), checkHomeGate: async () => { h.asked++; return { ready: h.ready, source: h.source }; } }));
vi.mock('../../src/v6/week/service', async real => ({ ...await real<object>(), keepWeekAhead: h.ahead, loadCoachFacts: async () => h.coach, ensurePage: async () => ({ values: {} }), liveSaveDeps: () => ({ now: () => new Date('2026-12-23T04:30:00Z'), batches: async () => [], sessionsFrom: async () => [], holidays: async () => [], saveBatch: async () => undefined, saveClass: h.save }) }));
vi.mock('../../src/v6/week/setupRecord', () => ({ sendKeptSetups: async () => undefined, recordSetup: async () => undefined }));
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn() }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { lane } from '../../src/v6/week';
import { askHomeGate } from '../../src/onboarding/homeGateOnce';
import { start as weekStart } from '../../src/v6/week/start';
import { WaitingWeek } from '../../src/v6/week/WaitingWeek';
import { keepWeek, keptAside, keptMaking, keptWeek } from '../../src/v6/week/kept';
import { setWeek, startOver, weekState } from '../../src/v6/week/store';
import { parseWeek } from '../../src/v6/week/week';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const start = () => weekStart({ userId: 'u1', academyId: 'a1', role: 'owner' } as never), [ART, CLAY] = parseWeek('Mon 4pm Art, Tue 5pm Clay'), names = (l: readonly { name: string }[]) => l.map(s => s.name).join();
let host: HTMLDivElement, root: Root; const go = vi.fn(), tab = vi.fn(), toast = vi.fn();
const shell = (route: string, params = {}) => ({ route, params, behind: true, back: () => {}, go, tab, replace: () => {}, toast, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, setWaiting: () => {}, waiting: false }) as unknown as Shell;
const wait = async (ms = 0) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const draw = async (node: React.ReactNode, s: Shell) => { await act(async () => { root.render(<ShellContext.Provider value={s}>{node}</ShellContext.Provider>); }); await wait(20); };
const tap = async (name: string) => { const b = [...host.querySelectorAll<HTMLElement>('[role=button],button')].find(e => e.getAttribute('aria-label') === name || e.textContent === name); expect(b, `${name} in ${host.textContent}`).toBeTruthy(); await act(async () => { b!.click(); }); await wait(20); };
beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); sessionStorage.clear(); startOver('u1'); h.ready = true; h.ahead.mockClear(); h.save.mockReset(); go.mockClear(); tab.mockClear(); toast.mockClear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('where the app opens', () => {
  it('asks once more when the gate opened only because it could read nothing; an answer it did read is not asked again (F4 of #962)', async () => {
    h.source = 'open-on-failure'; await askHomeGate('u1', 'a1', {} as never); h.source = 'rpc'; h.ready = false; h.asked = 0; expect(await start()).toBe('b_schedule'); expect(h.asked).toBe(1);
    h.ready = true; await askHomeGate('u1', 'a1', {} as never); h.asked = 0; expect(await start()).toBeNull(); expect(h.asked).toBe(0);
  });
  it('on Your week while a typed week waits, and the other classes are renewed all the same', async () => { await keepWeek('u1', [ART]); expect(await start()).toBe('b_review'); await wait(20); expect(h.ahead).toHaveBeenCalledTimes(1); });
  it('on Today once that week was put aside, also before the first class; the classes are renewed', async () => { h.ready = false; await keepWeek('u1', [ART], [], true); expect(await start()).toBeNull(); await wait(20); expect(h.ahead).toHaveBeenCalledTimes(1); expect(await keptWeek('u1')).toEqual([ART]); });
  it('and the renewal is told which class is still unfinished', async () => { await keepWeek('u1', [CLAY], [ART], true); await start(); await wait(20); expect(h.ahead).toHaveBeenCalledWith('a1', 'Asia/Kolkata', [ART]); });
  it('put aside by one coach says nothing about the next', async () => { await keepWeek('u1', [ART], [], true); expect(await keptAside('u2')).toBe(false); });
});
describe('putting it aside', () => {
  it('“I’ll add this later” after a refused save: the week is kept, and Today opens the next time', async () => {
    h.save.mockRejectedValue(new Error('refused')); setWeek([ART]); expect(await start()).toBe('b_review'); const Build = lane.screens!.build!;
    await draw(<Build params={{}} />, shell('build')); await wait(3100); await tap('I’ll add this later'); expect(tab).toHaveBeenCalledWith('today'); await wait(20);
    expect(await keptAside('u1')).toBe(true); expect(names([...await keptWeek('u1'), ...await keptMaking('u1')])).toBe('Art'); expect(await start()).toBeNull();
  });
  it('a class added to it afterwards asks again; one taken off does not', async () => {
    await keepWeek('u1', [ART, CLAY], [], true); await draw(<WaitingWeek user="u1" />, shell('classes')); act(() => setWeek([ART])); await wait(); expect(await keptAside('u1')).toBe(true); act(() => setWeek([ART, CLAY])); await wait(); expect(await keptAside('u1')).toBe(false);
  });
});
describe('Back on Your page is ready (V6.5 CHG-24)', () => {
  const open = async (params: Record<string, string>) => { const Ready = lane.screens!.profprev!, back = vi.fn(); await draw(<Ready params={params} />, { ...shell('profprev', params), back } as Shell); await tap('Back'); return back; };
  it('after Building it goes to the step before it, never to Building: Classes when all is saved, Your week when something waits', async () => {
    const back = await open({ from: 'build' }); expect(back).not.toHaveBeenCalled(); expect(tab).toHaveBeenLastCalledWith('classes'); act(() => setWeek([ART])); await tap('Back'); expect(go.mock.calls.map(c => c[0])).toEqual(['b_schedule', 'b_review']);
  });
  it('opened from another screen it goes back there', async () => { const back = await open({}); expect(back).toHaveBeenCalledTimes(1); expect(tab).not.toHaveBeenCalled(); });
});
describe('Added so far (V6.5 CHG-29)', () => {
  it('each class can be removed there, one row with all its days, and the others stay', async () => {
    setWeek(parseWeek('Mon Wed 4pm Art, Tue 5pm Clay')); const Schedule = lane.screens!.b_schedule!; await draw(<Schedule params={{}} />, shell('b_schedule')); await tap('✋ Manual'); expect(host.textContent).toContain('Added so far'); await tap('Remove Art'); expect(names(weekState().week)).toBe('Clay'); expect(host.textContent).not.toContain('Art'); await tap('Remove Clay'); expect(host.textContent).not.toContain('Added so far');
  });
});
describe('what Classes shows of it', () => {
  it('“Not finished yet” with the classes, and opens Your week', async () => { await keepWeek('u1', [CLAY], [ART], true); await draw(<WaitingWeek user="u1" />, shell('classes')); expect(host.textContent).toContain('Not finished yet'); expect(host.textContent).toContain('Clay'); expect(host.textContent).toContain('Art'); await act(async () => { host.querySelector<HTMLElement>('[role=button],button')!.click(); }); expect(go).toHaveBeenCalledWith('b_review'); });
  it('nothing when nothing waits, or it waits for another coach', async () => { await keepWeek('u2', [ART]); await draw(<WaitingWeek user="u1" />, shell('classes')); expect(host.textContent).toBe(''); });
});
describe('Add a class from an empty day, refused in the middle (QA-DEF-14991)', () => {
  const add = async () => { const Schedule = lane.screens!.b_schedule!; await draw(<Schedule params={{ day: 'Mon' }} />, shell('b_schedule', { day: 'Mon' })); await act(async () => { host.querySelector<HTMLElement>('[aria-label="Time, opens the time picker"]')!.click(); }); await tap('+ Add this class'); };
  it('what is half made waits as unfinished, also on the device, and the next start opens it', async () => {
    let n = 0; h.save.mockImplementation(async () => { if (++n > 2) throw new Error('refused'); }); await add(); expect(toast).toHaveBeenCalled();
    expect(names(weekState().unfinished)).toBe('My class'); expect((await keptMaking('u1')).map(s => [s.name, s.owed])).toEqual([['My class', true]]); expect(await start()).toBe('b_review');
  });
  it('made by a second press, nothing waits any more', async () => {
    let n = 0; h.save.mockImplementation(async () => { if (++n === 3) throw new Error('refused'); }); await add(); expect(weekState().unfinished).toHaveLength(1); await tap('+ Add this class'); expect(weekState().unfinished).toEqual([]); expect(await keptMaking('u1')).toEqual([]);
  });
  it('refused at the first write: nothing was made, so nothing waits', async () => { h.save.mockRejectedValue(new Error('refused')); await add(); expect(weekState().unfinished).toEqual([]); });
});
