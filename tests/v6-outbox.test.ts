// The outbox (V6-R-33, QA-DEF-13303): what a coach did without a connection stays on the phone, goes once, in order, for that coach only, and is gone after sign-out (SO-01).
import { beforeEach, describe, expect, it } from 'vitest';
import { createOutbox, refusalOf, type Item, type Sender } from '../src/v6/outbox/outbox';

type Data = { n: number };
const lost = () => Object.assign(new Error('Failed to fetch'), { code: '' });
const refused = (code: string) => Object.assign(new Error('refused'), { code });
let disk: { raw: string | null; full?: boolean }, me: string | null, online: boolean, sent: string[], answer: (i: Item<Data>) => Promise<void> | void, clock: number;
/** One queue per name, as the browser's own locks do between tabs. */
const queues = new Map<string, Promise<unknown>>();
const lock = <T,>(name: string, work: () => Promise<T>): Promise<T> => { const run = (queues.get(name) ?? Promise.resolve()).then(work); queues.set(name, run.catch(() => undefined)); return run; };
const store = { read: async () => disk.raw, write: async (v: string) => { if (disk.full) throw new Error('full'); disk.raw = v; }, remove: async () => { disk.raw = null; } };
const send: Sender<Data> = async i => { await answer(i); sent.push(`${i.key}:${i.data.n}`); };
const make = () => createOutbox({ store, lock, senders: { attendance: send as Sender }, user: async () => me, online: () => online, now: () => clock });
const put = (box: ReturnType<typeof make>, key: string, n: number, owner = 'u1') => box.keep({ kind: 'attendance', key, owner, academy: 'a1', data: { n } });
beforeEach(() => { disk = { raw: null }; me = 'u1'; online = true; sent = []; answer = () => undefined; clock = 1_000; queues.clear(); });

describe('keeping and sending', () => {
  it('sends at once with a connection and leaves nothing behind', async () => {
    const box = make(); expect(await put(box, 's1', 1)).toBe('saved'); expect(sent).toEqual(['s1:1']); expect(box.state()).toEqual({ waiting: 0, stuck: false, refused: [], kept: {} }); expect(disk.raw).toBeNull();
  });
  it('without a connection keeps it, and sends everything in order, once, when it is back', async () => {
    const box = make(); online = false; expect(await put(box, 's1', 1)).toBe('kept'); await put(box, 's2', 2); expect(sent).toEqual([]); expect(box.state().waiting).toBe(2); expect(Object.keys(box.state().kept)).toEqual(['attendance s1', 'attendance s2']);
    online = true; await Promise.all([box.flush(), box.flush()]); expect(sent).toEqual(['s1:1', 's2:2']); await box.flush(); expect(sent).toHaveLength(2); expect(box.state().waiting).toBe(0);
  });
  it('a request that gets no answer keeps the item, says it is stuck, and stops there', async () => {
    const box = make(); answer = () => { throw lost(); }; expect(await put(box, 's1', 1)).toBe('kept'); expect(await put(box, 's2', 2)).toBe('kept'); expect(box.state()).toMatchObject({ waiting: 2, stuck: true });
    answer = () => undefined; await box.flush(); expect(sent).toEqual(['s1:1', 's2:2']); expect(box.state().stuck).toBe(false);
  });
  it('a restarted app finds and sends what was waiting', async () => {
    online = false; await put(make(), 's1', 1); online = true; const again = make(); await again.refresh(); expect(again.state().waiting).toBe(1); await again.flush(); expect(sent).toEqual(['s1:1']);
  });
  it('the latest version of the same thing replaces the earlier one', async () => {
    const box = make(); online = false; await put(box, 's1', 1); await put(box, 's1', 2); online = true; await box.flush(); expect(sent).toEqual(['s1:2']);
  });
  it('a version that may already have arrived is remembered, so the next one is not mistaken for a stranger’s', async () => {
    const box = make(); answer = () => { throw lost(); }; await put(box, 's1', 1); let seen: Data[] = []; answer = i => { seen = i.before; }; await put(box, 's1', 2); expect(seen).toEqual([{ n: 1 }]); expect(sent).toEqual(['s1:2']);
  });
  it('a change made while the earlier one is on its way is sent after it, never dropped', async () => {
    const box = make(); let go = () => {}; answer = i => i.data.n === 1 ? new Promise<void>(r => { go = r; }) : undefined;
    const first = put(box, 's1', 1); await new Promise(r => setTimeout(r, 0)); const second = put(box, 's1', 2); await new Promise(r => setTimeout(r, 0)); go(); await Promise.all([first, second]);
    expect(sent).toEqual(['s1:1', 's1:2']); expect(box.state().waiting).toBe(0);
  });
  it('two tabs on one store send one item once', async () => {
    online = false; const a = make(), b = make(); await put(a, 's1', 1); online = true; await Promise.all([a.flush(), b.flush()]); expect(sent).toEqual(['s1:1']);
  });
  it('a phone with no room left still sends with a connection, and says so without one', async () => {
    const box = make(); disk.full = true; expect(await put(box, 's1', 1)).toBe('saved'); expect(sent).toEqual(['s1:1']); online = false; await expect(put(box, 's2', 2)).rejects.toThrow();
  });
});
it('the sign-in cannot be read for a moment: the item counts as stuck, so it is tried again', async () => {
  let broken = true; const box = createOutbox({ store, lock, senders: { attendance: send as Sender }, user: async () => { if (broken) throw new Error('locked'); return 'u1'; }, online: () => true, now: () => clock });
  expect(await put(box, 's1', 1)).toBe('kept'); expect(box.state()).toMatchObject({ waiting: 1, stuck: true }); broken = false; await box.flush(); expect(sent).toEqual(['s1:1']); expect(box.state().stuck).toBe(false);
  me = null; const out = make(); expect(await put(out, 's2', 2)).toBe('kept'); expect(out.state().stuck).toBe(true);
});
describe('a refusal', () => {
  it('while the coach is on the screen goes back to the screen, and nothing is kept', async () => {
    const box = make(); answer = () => { throw refused('40001'); }; await expect(put(box, 's1', 1)).rejects.toMatchObject({ code: '40001' }); expect(box.state()).toEqual({ waiting: 0, stuck: false, refused: [], kept: {} });
  });
  it('later is kept to be told, does not hold up the rest, and is not tried again', async () => {
    const box = make(); online = false; await put(box, 's1', 1); await put(box, 's2', 2); online = true; let tries = 0; answer = i => { if (i.key === 's1') { tries++; throw refused('42501'); } };
    await box.flush(); await box.flush(); expect(sent).toEqual(['s2:2']); expect(tries).toBe(1); expect(box.state()).toMatchObject({ waiting: 0, refused: [{ key: 's1', refused: '42501' }] });
    expect(await box.find('attendance', 's1', 'u1')).toMatchObject({ data: { n: 1 }, refused: '42501' });
    await box.told(box.state().refused[0].id); expect(box.state().refused).toEqual([]); expect(await box.find('attendance', 's1', 'u1')).toMatchObject({ data: { n: 1 } });
  });
  it('is only an answer of the database, never a lost connection or a busy server', () => {
    for (const code of ['42501', '40001', 'P0409', '22023', '23505', 'PGRST116', 'PGRST202', 'XX000']) expect(refusalOf({ code }), code).toBe(code);
    for (const code of ['', undefined, 20, 'ECONNRESET', 'EPIPE', 'PGRST000', 'PGRST003', 'PGRST301', '57014', '53300', '08006', '40P01', '55P03']) expect(refusalOf({ code }), String(code)).toBeNull();
    expect(refusalOf(new Error('x'))).toBeNull(); expect(refusalOf(null)).toBeNull();
  });
});
it('a refusal of a part keeps only that part, and a sender knows whether it was tried before', async () => {
  const box = make(), tried: boolean[] = []; online = false; await put(box, 's1', 5); online = true; let first = true;
  answer = i => { tried.push(i.tried); if (first) { first = false; throw lost(); } throw Object.assign(refused('22023'), { left: { n: 2 } }); };
  await box.flush(); await box.flush(); expect(tried).toEqual([false, true]); expect(box.state().refused[0].data).toEqual({ n: 2 });
  await box.drop(box.state().refused[0].id); expect(disk.raw).toBeNull();
});
describe('one coach only (SO-01)', () => {
  it('another coach on this phone neither sees nor sends it', async () => {
    const box = make(); online = false; await put(box, 's1', 1); online = true; me = 'u2'; await box.refresh(); await box.flush(); expect(sent).toEqual([]); expect(box.state().waiting).toBe(0); expect(await box.find('attendance', 's1', 'u2')).toBeNull();
    me = 'u1'; await box.flush(); expect(sent).toEqual(['s1:1']);
  });
  it('signing out leaves nothing, also when an answer comes in afterwards', async () => {
    const box = make(); online = false; await put(box, 's2', 2); online = true; let fail = (_: Error) => {}; answer = () => new Promise<void>((_, no) => { fail = no; }); const going = box.flush(); await new Promise(r => setTimeout(r, 0));
    await box.wipe('u1'); me = null; fail(lost()); await going; expect(disk.raw).toBeNull(); expect(box.state()).toEqual({ waiting: 0, stuck: false, refused: [], kept: {} });
  });
  it('a session that ended leaves every kind to its own coach for seven days after they were last here, and nothing after that (S-46)', async () => { const box = make(); online = false; await put(box, 's1', 1); await box.keep({ kind: 'students', key: 'k', owner: 'u1', academy: 'a1', data: { n: 1 } }); await box.sweep(); expect(await box.all('students', 'u1')).toHaveLength(1); expect(await box.all('students', 'u2')).toEqual([]); clock += 7 * 86_400_000; await box.sweep(); expect(await box.all('attendance', 'u1')).toHaveLength(1); clock += 1; await box.sweep(); expect(disk.raw).toBeNull(); });
  it('a coach who does not come back within 7 days: it is removed at the next start by somebody else', async () => {
    const box = make(); online = false; await put(box, 's1', 1); me = 'u2'; clock += 8 * 86_400_000; await box.refresh(); expect(disk.raw).toBeNull();
  });
  it('the coach’s own work never expires on them', async () => { const box = make(); online = false; await put(box, 's1', 1); clock += 30 * 86_400_000; await box.refresh(); expect(box.state().waiting).toBe(1); });
  it('a second coach signing out neither hears about nor removes the first one’s work', async () => { const box = make(); online = false; await put(box, 's1', 1); await put(box, 's2', 2, 'u2'); expect(await box.unsent('u2')).toBe(true); await box.wipe('u2'); expect(await box.unsent('u2')).toBe(false); expect(await box.unsent('u1')).toBe(true); });
  it('asks before sign-out while something waits, and when the store cannot be read', async () => {
    const box = make(); expect(await box.unsent('u1')).toBe(false); online = false; await put(box, 's1', 1); expect(await box.unsent('u1')).toBe(true); await box.wipe('u1'); expect(await box.unsent('u1')).toBe(false); disk.raw = '{broken'; expect(await box.unsent('u1')).toBe(true);
  });
});
it('tells listeners, and which items arrived behind the coach’s back', async () => {
  const box = make(); let changes = 0; const late: string[] = []; box.subscribe(() => { changes++; }); box.onSent(i => late.push(i.key)); await put(box, 's1', 1); expect(late).toEqual([]); online = false; await put(box, 's2', 2); online = true; await box.flush(); expect(late).toEqual(['s2']); expect(changes).toBeGreaterThan(0);
});
it('a damaged store starts empty instead of stopping the app', async () => { disk.raw = '[{"id":1},null]'; const box = make(); await box.refresh(); expect(box.state().waiting).toBe(0); expect(await put(box, 's1', 1)).toBe('saved'); });

// QA-DEF-15088, review of #974: a Save that must first look something up puts the words on the phone before it looks, and what it found takes their place.
describe('held on the phone while something is looked up', () => {
  const item = (n: number, owner = 'u1') => ({ kind: 'attendance', key: 's1', owner, academy: 'a1', data: { n } });
  it('is on the phone at once and not sent yet; what was found goes in its place, once', async () => {
    const box = make(), id = await box.hold(item(1)); expect(disk.raw).toContain('"n":1'); expect(sent).toEqual([]); expect(await box.unsent('u1')).toBe(true); expect(box.state().waiting).toBe(1);
    expect(await box.replace(id!, item(2))).toBe('saved'); expect(sent).toEqual(['s1:2']); expect(disk.raw).toBeNull();
  });
  it('the app closes before anything was found: it is sent as it was held when the app opens again', async () => {
    await make().hold(item(1)); const again = make(); await again.refresh(); await again.flush(); expect(sent).toEqual(['s1:1']); expect(disk.raw).toBeNull();
  });
  it('what was held is gone, sent by another tab or taken away by signing out: nothing is put in its place', async () => {
    const box = make(), first = await box.hold(item(1)); await make().flush(); expect(await box.replace(first!, item(2))).toBe('gone'); expect(sent).toEqual(['s1:1']);
    const second = await box.hold(item(3)); await box.wipe('u1'); me = null; expect(await box.replace(second!, item(4))).toBe('gone'); expect(disk.raw).toBeNull(); expect(sent).toEqual(['s1:1']);
  });
  it('newer words were saved meanwhile: they stay', async () => {
    const box = make(), id = await box.hold(item(1)); online = false; await put(box, 's1', 5); expect(await box.replace(id!, item(2))).toBe('gone'); online = true; await box.flush(); expect(sent).toEqual(['s1:5']);
  });
  it('the sign-in ended meanwhile: what was found stays locked to its coach, and another coach neither sees nor sends it', async () => {
    const box = make(), id = await box.hold(item(1)); me = 'u2'; await box.refresh('u2'); expect(await box.replace(id!, item(2))).toBe('kept'); expect(sent).toEqual([]); expect(box.state()).toMatchObject({ waiting: 0, kept: {} }); me = 'u1'; await box.flush(); expect(sent).toEqual(['s1:2']);
  });
  it('it was on its way when something was found: the sender knows it may have arrived', async () => {
    const box = make(), id = await box.hold(item(1)); answer = () => { throw lost(); }; await box.flush(); let before: Data[] = []; answer = i => { before = i.before; }; await box.replace(id!, item(2)); expect(before).toEqual([{ n: 1 }]);
  });
  it('the phone is full: nothing is called held', async () => { disk.full = true; expect(await make().hold(item(1))).toBeNull(); });
});
