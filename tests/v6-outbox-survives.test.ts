// @vitest-environment happy-dom
// QA-DEF-15068: what waits here outlives the page, for its own coach alone, and is sent once. Each `tab` is the real wiring loaded anew; a closed tab takes its own storage and its sign-in with it, as in production. Invented names only.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const net = vi.hoisted(() => ({ me: null as string | null, sent: [] as string[], /** The server has it, the phone never hears. */ deaf: false, line: true }));
const took = vi.hoisted(() => async (what: string, answer: unknown = 1) => { if (!net.line) throw new Error('Failed to fetch'); net.sent.push(`${net.me} ${what}`); if (net.deaf) throw new Error('Failed to fetch'); return answer; });
vi.mock('react-native', () => ({ Platform: { OS: 'web' }, AppState: { addEventListener: () => ({ remove: () => {} }) } }));
vi.mock('expo-secure-store', () => ({}));
vi.mock('../src/config', async old => { const real = await old<typeof import('../src/config')>(); return { ...real, appConfig: { ...real.appConfig, environment: 'production' } }; });
vi.mock('../src/auth/client', () => {
  const chain: Record<string, unknown> = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: null, error: null }), in: async () => ({ data: net.sent.some(s => s.endsWith('students')) ? [{ id: 'k9' }] : [], error: null }) };
  return { supabase: { auth: { getSession: async () => ({ data: { session: net.me ? { user: { id: net.me } } : null } }) }, from: () => chain, rpc: async (fn: string) => ({ data: await took(fn, { id: 'r1', revision: 1, state: 'alone' }), error: null }) } };
});
vi.mock('../src/classes/service', () => ({ saveAttendance: () => took('attendance'), correctAttendance: () => took('correction'), loadAttendance: async () => ({ session: { attendance_revision: net.sent.length }, marks: net.sent.length ? { k1: 'present' } : {} }) }));
vi.mock('../src/roster/service', () => ({ saveStudent: () => took('students') }));
vi.mock('../src/teaching', () => ({ savePlanOver: () => took('plan', true) }));

const KEY = 'parentplus.outbox.v1', DAY = 86_400_000, stops: (() => void)[] = [];
type Live = typeof import('../src/v6/outbox/live');
/** A new page of the app, with nobody signed in: the app itself tells the outbox so (AuthProvider). */
const page = async () => { vi.resetModules(); const live = await import('../src/v6/outbox/live'), out = await import('../src/v6/outbox/signOut'); if (!net.me) await out.removeNames({ closed: true }); return { ...live, ...out }; };
const settle = () => vi.advanceTimersByTimeAsync(20);
const signIn = async (live: Live, who = 'ana') => { net.me = who; stops.push(live.startOutbox(who)); await settle(); };
const close = () => { stops.splice(0).forEach(f => f()); sessionStorage.clear(); net.me = null; };
const who = { owner: 'ana', academy: 'a1' }, shown = { batch: 'b1', className: 'Drawing', startsAt: '', endsAt: '', children: { k1: 'Zebulon' } };
const review = (words = 'Zebulon drew a cat', id = 'l1') => ({ review: { id: 'r1', session: 's1' }, lines: [{ id, text: words }], skills: [], reflections: [], base: 0, shown }) as never as Parameters<Live['keepReview']>[0];
const KINDS: Record<string, [string, (l: Live) => Promise<unknown>]> = {
  review: ['save_class_review', l => l.keepReview({ ...review(), ...who })],
  moment: ['save_capture', l => l.keepCapture({ ...who, capture: { id: 'c1', words: 'Zebulon smiled' }, lines: [], skills: [], reflections: [], shown: { ...shown, at: '' } } as never)],
  tick: ['set_activity_done', l => l.keepTick({ ...who, session: 's1', activity: { key: 'x', name: 'Lines' }, done: true })],
  attendance: ['attendance', l => l.keepAttendance({ ...who, session: { id: 's1', batch_id: 'b1', starts_at: '', ends_at: '', room: '', status: 'scheduled', attendance_revision: 0 }, want: { k1: 'present' }, note: '' } as never)],
  students: ['students', l => l.keepStudents({ ...who, kids: [{ id: 'k9', name: 'Zebulon' }], batch: null })],
  plan: ['plan', l => l.keepPlan({ ...who, session: 's1', batch: 'b1', plan: { own: 'Bring paper' }, base: 0 } as never)],
};
/** As the browser's own: one at a time per name, over every tab. */
const turns = new Map<string, Promise<unknown>>(), browserLocks = { request: (name: string, a: unknown, b?: unknown) => { const work = (b ?? a) as () => unknown, run = (turns.get(name) ?? Promise.resolve()).then(work); turns.set(name, run.catch(() => undefined)); return run; } };
const locksAre = (value: unknown) => Object.defineProperty(navigator, 'locks', { value, configurable: true });
beforeEach(() => { turns.clear(); locksAre(browserLocks); vi.useFakeTimers(); vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => net.line); Object.assign(net, { me: null, sent: [], deaf: false, line: true }); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { close(); Reflect.deleteProperty(navigator, 'locks'); vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); });

for (const [kind, [call, keep]] of Object.entries(KINDS)) {
  it(`${kind}: kept offline, the page closed, opened offline and again online: sent once after the same coach signs in`, async () => {
    const one = await page(); await signIn(one); net.line = false; expect(await keep(one)).toEqual(kind === 'moment' ? { how: 'kept' } : 'kept'); close();
    await page(); close(); net.line = true; const two = await page(); await settle(); expect(net.sent).toEqual([]);
    await signIn(two); expect(net.sent).toEqual([`ana ${call}`]); close(); const three = await page(); await signIn(three); expect(net.sent).toHaveLength(1); expect(localStorage.getItem(KEY)).toBeNull();
  });
  it(`${kind}: another coach on this phone neither sees nor sends it, and signing them out leaves it`, async () => {
    const one = await page(); await signIn(one); net.line = false; await keep(one); close(); net.line = true;
    const bens = await page(); await signIn(bens, 'ben'); expect(net.sent).toEqual([]); expect(bens.outbox.state()).toMatchObject({ waiting: 0, refused: [], kept: {} }); expect(await bens.hasUnsentWork('ben')).toBe(false); await bens.removeUnsentWork('ben'); close();
    await signIn(await page()); expect(net.sent).toEqual([`ana ${call}`]);
  });
  it(`${kind}: the page closed after the server had it and before the phone heard: it is there once`, async () => {
    const one = await page(); await signIn(one); net.deaf = true; await keep(one); expect(net.sent).toEqual([`ana ${call}`]); close(); net.deaf = false;
    await signIn(await page()); expect(localStorage.getItem(KEY)).toBeNull(); expect(net.sent.length).toBeLessThanOrEqual(['review', 'moment', 'tick', 'plan'].includes(kind) ? 2 : kind === 'attendance' ? 2 : 1); // the first four carry their own id or content: the server's functions give one row for the same request
  });
}
it('two tabs of one coach: what one keeps stays when the other keeps something, and all of it goes once', async () => {
  const one = await page(); await signIn(one); const two = await page(); await signIn(two); net.line = false;
  await Promise.all([KINDS.review[1](one), KINDS.plan[1](two), KINDS.tick[1](one), KINDS.moment[1](two)]); expect(JSON.parse(localStorage.getItem(KEY)!)).toHaveLength(4);
  net.line = true; window.dispatchEvent(new Event('online')); await settle(); expect([...net.sent].sort()).toEqual(['ana plan', 'ana save_capture', 'ana save_class_review', 'ana set_activity_done']);
});
it('two coaches in two tabs: the one who opens a page or signs out takes nothing from the other', async () => {
  const one = await page(); await signIn(one); net.line = false; await KINDS.review[1](one); net.me = null; await page(); expect(localStorage.getItem(KEY)).toContain('Zebulon');
  const bens = await page(); await signIn(bens, 'ben'); await bens.removeUnsentWork('ben'); expect(localStorage.getItem(KEY)).toContain('Zebulon');
});
it('the service ends the sign-in: everything stays locked to its coach (SS-05, SS-06)', async () => {
  const one = await page(); await signIn(one); net.line = false; await KINDS.students[1](one); await one.removeNames({ owner: 'ana' }); close(); net.line = true; await signIn(await page()); expect(net.sent).toEqual(['ana students']);
});
it('seven days after the coach was last here it goes, not before (S-46); a coach who stays signed in loses nothing', async () => {
  const one = await page(); await signIn(one); net.line = false; await KINDS.review[1](one); await vi.advanceTimersByTimeAsync(9 * DAY); stops.splice(0).forEach(f => f()); stops.push(one.startOutbox('ana')); await settle(); expect(one.outbox.state().waiting).toBe(1); close();
  await vi.advanceTimersByTimeAsync(7 * DAY - 60_000); await page(); expect(localStorage.getItem(KEY)).toContain('Zebulon'); await vi.advanceTimersByTimeAsync(120_000); await page(); expect(localStorage.getItem(KEY)).toBeNull();
});
it('work of the version before, in the place of one tab, comes along: with what is here already, once, also from a copied tab', async () => {
  const old = (id: string, owner: string, key: string) => ({ id, kind: 'tick', key, owner, academy: 'a1', at: Date.now(), data: { session: 's1', activity: { key, name: key }, done: true }, tried: false, before: [] });
  localStorage.setItem(KEY, JSON.stringify([old('i1', 'ana', 'x')])); const mine = JSON.stringify([old('i2', 'ana', 'y'), old('i3', 'ben', 'z')]); sessionStorage.setItem(KEY, mine); net.line = false;
  const one = await page(); await signIn(one); expect((await one.queuedTicks('ana')).map(i => i.id)).toEqual(['i1', 'i2']); expect(sessionStorage.getItem(KEY)).toBeNull(); sessionStorage.setItem(KEY, mine); const two = await page(); await signIn(two); expect(JSON.parse(localStorage.getItem(KEY)!)).toHaveLength(3);
});
it('the phone is full: said at once and never "kept"; what waited, in the old place too, is not touched', async () => {
  const one = await page(); await signIn(one); net.line = false; await KINDS.tick[1](one); const before = localStorage.getItem(KEY); sessionStorage.setItem(KEY, JSON.stringify([{ ...JSON.parse(before!)[0], id: 'old', key: 'old' }]));
  const real = localStorage; vi.stubGlobal('localStorage', { getItem: (k: string) => real.getItem(k), removeItem: (k: string) => real.removeItem(k), setItem: () => { throw new DOMException('full', 'QuotaExceededError'); } });
  await expect(KINDS.review[1](one)).rejects.toThrow('full'); expect(localStorage.getItem(KEY)).toBe(before); expect(await one.queuedTicks('ana')).toHaveLength(2); vi.stubGlobal('localStorage', real); expect(await KINDS.review[1](one)).toBe('kept'); expect(await one.queuedTicks('ana')).toHaveLength(2);
});
it('another tab holds the sending and does not answer: the coach hears "kept" after a while, not nothing', async () => {
  const locks = { request: (name: string, a: unknown, b?: unknown) => { const o = (b ? a : {}) as { signal?: AbortSignal }, work = (b ?? a) as () => unknown; return name.includes('send') ? new Promise((_, no) => o.signal?.addEventListener('abort', () => no(new DOMException('Aborted', 'AbortError')))) : Promise.resolve().then(work); } };
  locksAre(locks); const one = await page(); net.me = 'ana'; let end: unknown = null; void KINDS.review[1](one).then(x => { end = x; }); await vi.advanceTimersByTimeAsync(60_000); expect(end).toBe('kept'); expect(localStorage.getItem(KEY)).toContain('Zebulon');
});
