// @vitest-environment happy-dom
// P306's review of #891 (25 Dec 2026): the coach leaves, comes back and tries again; taps the microphone twice; a save that fails after leaving. And: Publish, Share, a planned fee and Add a class each ask whether the coach is still there. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const h = vi.hoisted(() => ({ still: null as null | (() => boolean), end: null as null | ((v: unknown) => void), unused: [] as unknown[] }));
/** The last thing a screen hands to a service: is the coach still there? The answer waits for `h.end`. */
const waits = vi.hoisted(() => (...all: unknown[]) => { h.still = all.at(-1) as () => boolean; return new Promise(done => { h.end = done; }); });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const auth = vi.hoisted(() => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => auth }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
vi.mock('../../src/v6/identity/actions', async real => ({ ...await real<object>(), publish: waits, shareFile: waits }));
const facts = vi.hoisted(() => ({ subject: 'Clay', tag: 'Clay', headline: 'Clay', name: 'Asha', parentName: 'Asha', withCoach: 'with Asha', about: 'Clay for children.', gains: [], batches: [], days: '', hours: '', age: '', area: '', place: '', venue: '' }));
const page = vi.hoisted(() => ({ my: { status: 'draft', removed: [], v1: { activity: '', about: '', age_group: '', area: '', price_note: '' }, v2: { slug: 'x', teaching_modes: [] } }, adds: [], batches: [], timings: [], published: null, live: false, url: 'https://example.test/c/x', origin: 'https://example.test' }));
vi.mock('../../src/v6/identity/parts', async real => ({ ...await real<object>(), IdentityPage: ({ children }: { children: (d: unknown, f: unknown, r: () => Promise<void>) => React.ReactNode }) => <>{children(page, facts, async () => {})}</> }));
vi.mock('../../src/v6/identity/Correct', () => ({ Correct: () => null }));
vi.mock('../../src/fees/service', async real => ({ ...await real<object>(), settlePlannedFee: waits, loadFeeContext: async () => ({ students: [], batches: [], enrolments: [], plans: [], pauses: [] }), allMonthInvoices: async () => [] }));
vi.mock('../../src/fees/duePlans', async real => ({ ...await real<object>(), plansUnused: () => h.unused }));
vi.mock('../../src/v6/week/save', async real => { const own = await real<typeof import('../../src/v6/week/save')>(); return { ...own, saveWeek: (...a: Parameters<typeof own.saveWeek>) => (a[4]?.still && a[3] === ('live' as never) ? waits(a[4].still) : own.saveWeek(...a)) }; });
vi.mock('../../src/v6/week/service', async real => ({ ...await real<object>(), liveSaveDeps: () => 'live' }));
vi.mock('../../src/v6/week/store', async real => ({ ...await real<object>(), useCoach: () => ({ coach: { name: 'Asha', callName: '', expertise: ['drawing'], gender: 'F' }, failed: false, retry: () => {} }), useKeptWeek: () => true }));
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { ScheduleScreen } from '../../src/v6/week/ScheduleScreen';
import { VoicePanel } from '../../src/v6/students/VoicePanel';
import { PageScreen } from '../../src/v6/identity/PageScreen';
import { ShareButton } from '../../src/v6/identity/parts';
import { Fees } from '../../src/v6/growth/Fees';
import { lane as week } from '../../src/v6/week/screens';
import { saveWeek, type SaveDeps } from '../../src/v6/week/save';
import { parseWeek } from '../../src/v6/week/week';
import { createWebEngine } from '../../src/voice/Recorder';
import type { SheetServices } from '../../src/v6/week/ClassSheet';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root; const toast = vi.fn(), hold = vi.fn();
const settle = async () => { for (let i = 0; i < 20; i++) await act(async () => { await Promise.resolve(); }); };
const shell = { route: 'settings', params: {}, behind: true, back: () => {}, go: () => {}, tab: () => {}, replace: () => {}, toast, hold, leave: (f: () => void) => f(), earlier: () => {}, setWaiting: () => {}, waiting: false } as never;
const draw = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell}>{node}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const all = () => [...host.querySelectorAll<HTMLElement>('[role=button],[role=tab],[role=radio],[role=checkbox]')], find = (name: string | RegExp) => all().find(b => [b.getAttribute('aria-label') ?? '', b.textContent ?? ''].some(x => (typeof name === 'string' ? x === name : name.test(x))));
const tap = async (name: string | RegExp) => { const b = find(name); expect(b, `${name} in ${all().map(x => x.textContent).join(' | ')}`).toBeTruthy(); await act(async () => { b!.click(); }); await settle(); };
const type = async (label: string, text: string) => { const f = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; expect(f, label).toBeTruthy(); await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f), 'value')!.set!.call(f, text); f.dispatchEvent(new Event('input', { bubbles: true })); }); };
/** 4:00 PM: what the time row opens with. */
const pickTime = async () => { await act(async () => { host.querySelector<HTMLElement>('[aria-label="Time, opens the time picker"]')!.click(); }); };
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; Object.assign(h, { still: null, end: null, unused: [] }); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); toast.mockClear(); hold.mockClear(); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('Add a class, cancelled and added again while the first reading still runs', () => {
  const run = async (first: () => boolean, second: () => boolean) => {
    const writes: string[] = []; let go!: () => void; const gate = new Promise<void>(r => { go = r; });
    const deps = { now: () => new Date('2026-12-23T04:30:00Z'), batches: async () => { await gate; return []; }, sessionsFrom: async () => [], holidays: async () => [], saveBatch: async () => { writes.push('batch'); }, saveClass: async () => { writes.push('class'); } } as unknown as SaveDeps, save = (still: () => boolean) => saveWeek('a1', 'Asia/Kolkata', parseWeek('Mon 4pm Clay'), deps, { byHand: true, still });
    const one = save(first), two = save(second); await settle(); go(); return { one: await one, two: await two, classes: writes.filter(w => w === 'class').length };
  };
  it('the class is made, once', async () => { const r = await run(() => false, () => true); expect(r.two.left).toBeUndefined(); expect(r.classes).toBe(8); });
  it('left both times: nothing is made', async () => { const r = await run(() => false, () => false); expect(r.two.left).toBe(true); expect(r.classes).toBe(0); });
});
describe('the microphone, tapped twice while the browser asks', () => {
  const browser = () => { const allow: (() => void)[] = [], started = vi.fn(), stopped = vi.fn(); class Rec { state = 'inactive'; start() { this.state = 'recording'; started(); } stop() { this.state = 'inactive'; } }
    vi.stubGlobal('MediaRecorder', Rec); Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: () => new Promise(done => { allow.push(() => done({ getTracks: () => [{ stop: stopped }] })); }) } }); return { allow: async () => { await act(async () => { allow.forEach(f => f()); }); await settle(); }, started, stopped }; };
  const services = (): SheetServices => ({ engine: createWebEngine(), hear: vi.fn(), see: vi.fn(), read: vi.fn() } as never), schedule = () => <ScheduleScreen academy="a1" added={[]} week={[]} onBack={() => {}} onRead={() => true} onAdd={() => true} onPreview={() => {}} onLater={() => {}} services={services()} />;
  const inSheet = async (name: string) => { const b = [...document.querySelectorAll<HTMLElement>('[role=dialog] [role=button]')].find(e => (e.getAttribute('aria-label') ?? e.textContent) === name)!; await act(async () => { b.click(); }); await settle(); };
  it.each([['Tell us when you teach', schedule], ['Feedback by voice', () => <VoicePanel academy="a1" batch="b1" kids={[]} shown={() => ''} chosen="" voice={undefined} onVoice={() => {}} onLate={() => {}} engine={createWebEngine()} />]] as const)('%s: it records once, and nobody reads that it cannot', async (_, screen) => {
    const b = browser(); await draw(screen()); await act(async () => { const mic = find(/record|speak/i)!; mic.click(); mic.click(); }); await b.allow(); expect(b.started).toHaveBeenCalledTimes(1); expect(toast.mock.calls).toEqual([]);
  });
  it('Voice at its 3 minutes stops and waits: nothing is sent before the coach taps (P357, P314)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }); try {
      const said = new Blob(['said']), engine = { start: vi.fn(async () => {}), stop: vi.fn(async () => ({ blob: said, seconds: 180 })), cancel: vi.fn() }, words = vi.fn(async () => ({ text: 'Aarav drew.', parts: [] })), onVoice = vi.fn();
      await draw(<VoicePanel academy="a1" batch="b1" kids={[{ id: 'k', name: 'Aarav' }]} shown={() => 'Aarav'} chosen="" voice={undefined} onVoice={onVoice} onLate={() => {}} engine={engine as never} services={{ online: () => true, words } as never} />);
      const press = async (name: RegExp) => { await act(async () => { find(name)!.click(); await vi.advanceTimersByTimeAsync(0); }); }; await press(/^Record feedback$/); expect(engine.start).toHaveBeenCalledTimes(1);
      await act(async () => { await vi.advanceTimersByTimeAsync(180_000); }); expect(engine.stop).toHaveBeenCalledTimes(1); expect(words).not.toHaveBeenCalled(); expect(document.body.textContent).toContain('Your recording waits here. Tap to turn it into words.');
      await press(/turn it into words/); expect(engine.start).toHaveBeenCalledTimes(1); expect(words).toHaveBeenCalledTimes(1); expect(onVoice).toHaveBeenCalledTimes(1);
    } finally { vi.useRealTimers(); }
  });
  it('closed while the browser asks: it does not record, and nothing is said', async () => { const b = browser(); await draw(schedule()); await tap(/speak/i); await inSheet('Close'); await b.allow(); expect(b.started).not.toHaveBeenCalled(); expect(b.stopped).toHaveBeenCalled(); expect(toast.mock.calls).toEqual([]); });
  it('closed and opened again while the first request still waits: the second one records, and nobody reads that it cannot (P306, #894)', async () => {
    const b = browser(); await draw(schedule()); await tap(/speak/i); await inSheet('Close'); await tap(/speak/i); await b.allow();
    expect(toast.mock.calls).toEqual([]); expect(b.started).toHaveBeenCalledTimes(1);
  });
});
describe('a class that could not be saved', () => {
  const add = async () => { let fail!: () => void; await draw(<ScheduleScreen academy="a1" addDay="Mon" added={[]} week={[]} onBack={() => {}} onRead={() => true} onAdd={() => new Promise(done => { fail = () => done(false); })} onPreview={() => {}} onLater={() => {}} />); await type('Class name', 'Clay'); await pickTime(); await tap('+ Add this class'); hold.mockClear(); return async () => { await act(async () => { fail(); }); await settle(); }; };
  it('after the coach has left, the next screen is not made to ask about unsaved words', async () => { const fail = await add(); await draw(null); hold.mockClear(); await fail(); expect(hold).not.toHaveBeenCalled(); });
  it('while they are there, the words are held', async () => { const fail = await add(); await fail(); expect(hold).toHaveBeenCalledWith(true); });
});
describe('what a screen hands to its service says whether the coach is still there', () => {
  const Schedule = week.screens.b_schedule!;
  it.each([
    ['Publish', () => <PageScreen />, async () => { await tap('Publish my page'); }], ['Share a file', () => <ShareButton kind="card" data={page as never} facts={facts as never} />, async () => { await tap(/share/i); }],
    ['a planned fee', () => <Fees />, async () => { await tap(/planned/i); }], ['Add a class', () => <Schedule params={{ day: 'Mon' }} />, async () => { await type('Class name', 'Clay'); await pickTime(); await tap('+ Add this class'); }],
  ] as const)('%s', async (_, screen, press) => { h.unused = [{ batch: 'b1', name: 'Clay', planned: 200000, now: 100000, from: '2026-01-01' }]; await draw(screen()); await press(); expect(h.still).toBeTypeOf('function'); expect(h.still!()).toBe(true); await draw(null); expect(h.still!()).toBe(false); });
});
