// @vitest-environment happy-dom
// V6-R-57: when, and by which way, classes were set up is told to the server in the background; what it has not heard stays on the device, without a name, and is sent again. The coach never waits and never sees an error. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const scope = vi.hoisted(() => ({ now: 'tab' as 'tab' | 'persistent' }));
vi.mock('../../src/auth/sessionPolicy', () => ({ webSessionScope: () => scope.now }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-secure-store', () => ({ getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {} }));
import { recordSetup, sendKeptSetups, type SetupClient } from '../../src/v6/week/setupRecord';

const [coach, other, academy, art, clay] = [1, 2, 11, 21, 22].map(n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`), UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const items = [{ batch: art, day: 0, start: '16:00' }, { batch: art, day: 2, start: '16:00' }];
type Answer = { error: { code?: string; message?: string } | null; status?: number };
const OK: Answer = { error: null, status: 200 }, LOST: Answer = { error: { code: '', message: 'Failed to fetch' }, status: 0 };
function server(answers: (Answer | 'throws' | 'never')[], who: string | null = coach) {
  const rpc = vi.fn((_fn: string, _args: Record<string, unknown>): PromiseLike<Answer> => { const a = answers.shift() ?? OK; if (a === 'throws') throw new Error('offline'); return a === 'never' ? new Promise(() => undefined) : Promise.resolve(a); });
  return { rpc, auth: { getSession: async () => ({ data: { session: who ? { user: { id: who } } : null } }) } } satisfies SetupClient;
}
const kept = () => [...Object.keys(sessionStorage), ...Object.keys(localStorage)].map(k => sessionStorage.getItem(k) ?? localStorage.getItem(k)!).join(''), ids = (s: ReturnType<typeof server>) => s.rpc.mock.calls.map(c => c[1].p_id);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); scope.now = 'tab'; });

describe('telling the server', () => {
  it('sends the academy, the way and the classes under a number of its own, and keeps nothing once it is heard', async () => {
    const s = server([]); await recordSetup({ user: coach, academy, way: 'voice', items }, s);
    expect(s.rpc).toHaveBeenCalledExactlyOnceWith('record_class_setup', { p_id: expect.stringMatching(UUID), p_academy: academy, p_way: 'voice', p_items: items }); expect(kept()).toBe('');
  });
  it('is on the device before it is sent, and nothing in it is a name', async () => {
    const s = server(['never']); void recordSetup({ user: coach, academy, way: 'photo', items: [{ ...items[0], name: 'Fictional Mira', place: 'Kothrud' } as never] }, s); await vi.waitFor(() => expect(s.rpc).toHaveBeenCalled());
    expect(kept()).toContain(art); expect(kept()).not.toMatch(/Mira|Kothrud|name|place/); expect(Object.keys((s.rpc.mock.calls[0][1].p_items as object[])[0])).toEqual(['batch', 'day', 'start']);
  });
  it.each([['no connection', LOST], ['a call that breaks', 'throws' as const], ['a server that is down', { error: { code: '57014' }, status: 500 }], ['a sign-in that ran out', { error: { code: 'PGRST301' }, status: 401 }], ['a call sent without the sign-in', { error: { code: '42501' }, status: 401 }]])('after %s the same record, with the same number, is sent at the next opening and then forgotten', async (_what, first) => {
    const s = server([first]); await expect(recordSetup({ user: coach, academy, way: 'voice', items }, s)).resolves.toBeUndefined(); expect(kept()).not.toBe('');
    await sendKeptSetups(coach, s); expect(s.rpc).toHaveBeenCalledTimes(2); expect(s.rpc.mock.calls[1]).toEqual(s.rpc.mock.calls[0]); expect(kept()).toBe(''); await sendKeptSetups(coach, s); expect(s.rpc).toHaveBeenCalledTimes(2);
  });
  it('before the function is in the database it stops quietly and keeps all of them', async () => {
    const none: Answer = { error: { code: 'PGRST202' }, status: 404 }, s = server([none, none, none]); await recordSetup({ user: coach, academy, way: 'voice', items }, s); await recordSetup({ user: coach, academy, way: 'manual', items: [{ batch: clay, day: 5, start: '10:00' }] }, s);
    s.rpc.mockClear(); await sendKeptSetups(coach, s); expect(s.rpc).toHaveBeenCalledTimes(1); s.rpc.mockClear(); await sendKeptSetups(coach, s); expect(s.rpc.mock.calls.map(c => c[1].p_way)).toEqual(['voice', 'manual']); expect(kept()).toBe('');
  });
  it.each(['42501', '22023', '23503'])('refused for good (%s): forgotten, and the next one is still sent', async code => {
    const s = server([LOST, LOST, { error: { code }, status: code === '42501' ? 403 : 400 }]); await recordSetup({ user: coach, academy, way: 'voice', items }, s); await recordSetup({ user: coach, academy, way: 'text', items }, s); s.rpc.mockClear();
    await sendKeptSetups(coach, s); expect(s.rpc.mock.calls.map(c => c[1].p_way)).toEqual(['voice', 'text']); expect(kept()).toBe('');
  });
  it('two at the same moment are both kept and both sent', async () => {
    const down = server([LOST, LOST, LOST, LOST]); await Promise.all([recordSetup({ user: coach, academy, way: 'voice', items }, down), recordSetup({ user: coach, academy, way: 'manual', items }, down)]);
    const s = server([]); await sendKeptSetups(coach, s); expect(new Set(ids(s)).size).toBe(2); expect(kept()).toBe('');
  });
  it('more than 210 go in more than one record', async () => { const s = server([]); await recordSetup({ user: coach, academy, way: 'manual', items: Array.from({ length: 211 }, (_, i) => ({ batch: art, day: i % 7, start: `${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}` })) }, s); expect(s.rpc.mock.calls.map(c => (c[1].p_items as unknown[]).length)).toEqual([210, 1]); expect(new Set(ids(s)).size).toBe(2); });
  it('nothing set up, nothing sent', async () => { const s = server([]); await recordSetup({ user: coach, academy, way: 'voice', items: [] }, s); await recordSetup({ user: coach, academy, way: 'voice', items: [{ batch: 'x', day: 9, start: '4 pm' }] }, s); expect(s.rpc).not.toHaveBeenCalled(); expect(kept()).toBe(''); });
  it('without a client, or with a device that keeps nothing, it neither breaks nor speaks', async () => {
    const said = vi.spyOn(console, 'error'); await expect(recordSetup({ user: coach, academy, way: 'voice', items }, null)).resolves.toBeUndefined(); const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    const s = server([]); await recordSetup({ user: coach, academy, way: 'text', items }, s); expect(s.rpc.mock.calls.at(-1)![1]).toMatchObject({ p_way: 'text' }); full.mockRestore(); expect(said).not.toHaveBeenCalled(); said.mockRestore();
  });
});
describe('where it is kept, and for whom', () => {
  for (const [kind, here, elsewhere] of [['tab', sessionStorage, localStorage], ['persistent', localStorage, sessionStorage]] as const) it(`follows a ${kind} sign-in`, async () => { scope.now = kind; await recordSetup({ user: coach, academy, way: 'voice', items }, server([LOST])); expect([here.length, elsewhere.length]).toEqual([1, 0]); });
  it('the next person on the device sends nothing of it and leaves it there', async () => {
    await recordSetup({ user: coach, academy, way: 'voice', items }, server([LOST])); const next = server([], other); await sendKeptSetups(other, next); expect(next.rpc).not.toHaveBeenCalled(); await recordSetup({ user: other, academy: clay, way: 'text', items }, next); expect(next.rpc).toHaveBeenCalledTimes(1);
    const s = server([]); await sendKeptSetups(coach, s); expect(s.rpc).toHaveBeenCalledTimes(1);
  });
  it('is sent only while the same person is signed in', async () => { for (const who of [null, other]) { const s = server([], who); await recordSetup({ user: coach, academy, way: 'voice', items }, s); expect(s.rpc).not.toHaveBeenCalled(); } expect(kept()).not.toBe(''); });
  it('what is damaged on the device is left out', async () => { await recordSetup({ user: coach, academy, way: 'voice', items }, server([LOST])); const k = sessionStorage.key(0)!; for (const v of ['{', '7', '[null,{"user":1}]', `[{"user":"${coach}","id":"x","academy":"${academy}","way":"voice","items":[]}]`]) { sessionStorage.setItem(k, v); const s = server([]); await sendKeptSetups(coach, s); expect(s.rpc).not.toHaveBeenCalled(); } });
});
describe('the person changes while records are on their way', () => {
  it('the rest is not sent under another sign-in, and a refusal then is not believed', async () => {
    const down = server([LOST, LOST]); await recordSetup({ user: coach, academy, way: 'voice', items }, down); await recordSetup({ user: coach, academy, way: 'text', items }, down);
    let who = coach; const s = server([]); s.auth.getSession = async () => ({ data: { session: { user: { id: who } } } });
    s.rpc.mockImplementationOnce(async () => { who = other; return { error: { code: '42501' }, status: 403 }; }); await sendKeptSetups(coach, s); expect(s.rpc).toHaveBeenCalledTimes(1); who = coach; s.rpc.mockClear();
    s.rpc.mockImplementationOnce(async () => { who = other; return OK; }); await sendKeptSetups(coach, s); expect(s.rpc.mock.calls.map(c => c[1].p_way)).toEqual(['voice']); who = coach; s.rpc.mockClear(); await sendKeptSetups(coach, s); expect(s.rpc.mock.calls.map(c => c[1].p_way)).toEqual(['text']);
  });
});
