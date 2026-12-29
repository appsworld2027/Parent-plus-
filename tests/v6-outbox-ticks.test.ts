// "We did it" beside an activity (V6.6-CHG-43): kept on the phone without a connection, sent once, and never a reason to trouble the coach about a class that is gone.
import { expect, it, vi } from 'vitest';
import { createOutbox, type Item, type Sender } from '../src/v6/outbox/outbox';
import { createTickSender, tickItem, tickedNow, type TickData } from '../src/v6/outbox/ticks';

const A = { key: 'lib:drawing:dr-one:0', name: 'One circle' }, B = { key: 'own:beam walk', name: 'Beam walk' };
const tick = (activity = A, done = true, session = 's1') => tickItem({ owner: 'u1', academy: 'a1', session, activity, done });
function phone(save: (d: TickData) => Promise<unknown>) {
  let raw: string | null = null, online = true; const lost = vi.fn();
  const box = createOutbox({ store: { read: async () => raw, write: async v => { raw = v; }, remove: async () => { raw = null; } }, lock: (_, work) => work(), user: async () => 'u1', online: () => online, senders: { tick: createTickSender(save, lost) as Sender } });
  return { box, lost, net: (on: boolean) => { online = on; }, raw: () => raw };
}
const no = (code: string) => Object.assign(new Error('no'), { code });

it('is saved at once, and only this activity of this class', async () => { const save = vi.fn(async () => true), p = phone(save); expect(await p.box.keep(tick())).toBe('saved'); expect(save).toHaveBeenCalledWith({ session: 's1', activity: A, done: true }); expect(p.raw()).toBeNull(); });
it('without a connection only the last tap on an activity waits; it goes once when the connection is back', async () => {
  const save = vi.fn(async () => true), p = phone(save); p.net(false); await p.box.keep(tick()); await p.box.keep(tick(A, false)); await p.box.keep(tick(B)); expect(await p.box.keep(tick(A, true))).toBe('kept');
  expect((await p.box.all('tick', 'u1')).length).toBe(2); p.net(true); await p.box.flush(); expect(save.mock.calls.map(c => (c as unknown[])[0])).toEqual([{ session: 's1', activity: B, done: true }, { session: 's1', activity: A, done: true }]); expect(p.raw()).toBeNull();
});
it('a refusal is given to whoever waits for the answer, and nothing stays behind: no card about a tick appears later', async () => {
  const p = phone(async () => { throw no('42501'); }); await p.box.keep(tick()); expect(p.lost).toHaveBeenCalledWith(expect.objectContaining({ session: 's1' }), expect.objectContaining({ code: '42501' })); expect(p.raw()).toBeNull(); expect(p.box.state().refused).toEqual([]);
});
it('a server that does not know ticks yet takes nothing and breaks nothing', async () => { for (const code of ['PGRST202', '42883']) { const p = phone(async () => { throw no(code); }); await p.box.keep(tick()); expect(p.raw()).toBeNull(); expect(p.lost).toHaveBeenCalledTimes(1); } });
it('no answer: it waits and is tried again', async () => { let fail = true; const p = phone(async () => { if (fail) throw new TypeError('Failed to fetch'); return true; }); expect(await p.box.keep(tick())).toBe('kept'); fail = false; await p.box.flush(); expect(p.raw()).toBeNull(); expect(p.lost).not.toHaveBeenCalled(); });
it('what is shown: the saved ticks, and over them what still waits on this phone for this class', () => {
  const waits = [tick(B), tick(A, false), tick({ key: 'own:x', name: 'x' }, true, 's2')].map((d, i) => ({ ...d, id: String(i), at: 0, tried: false, before: [] })) as Item<TickData>[];
  expect([...tickedNow([A.key, 'own:z'], waits, 'a1', 's1')].sort()).toEqual(['own:beam walk', 'own:z']); expect([...tickedNow([A.key], waits, 'a2', 's1')]).toEqual([A.key]);
});
