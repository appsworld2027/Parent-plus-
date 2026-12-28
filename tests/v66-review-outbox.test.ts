// A class review saved offline, twice, with a lost answer and from two phones: one review, nothing lost, nothing written over (10-V6.6-CHANGES 4.7, section 12 line 12). Against the real functions of V6.6 in a disposable database.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createOutbox, type Store } from '../src/v6/outbox/outbox';
import { createReviewSender, joinReviews, reviewItem, type ReviewData, type ReviewIO } from '../src/v6/outbox/review';
import { academy, art, coach, id, mira, s16, s2, s9, v66World, type World } from './v66-database';

let w: World; beforeAll(async () => { w = await v66World(); }, 120_000); afterAll(async () => { await w.db.close(); });
beforeEach(async () => { await w.db.exec('begin'); await w.as(coach); }); afterEach(async () => { await w.db.exec('rollback'); });
const line = (n: number, body = `Line ${n}`) => ({ id: id(700 + n), section: 'student' as const, student: mira, body, source: 'said' as const, quote: 'Mira was brave' });
const data = (o: Partial<ReviewData> = {}): ReviewData => ({ review: { id: id(601), session: s2, mode: 'voice', aim: 'yes' }, lines: [line(1)], skills: [{ note: id(701), pack: 'drawing', skill: 'Confidence', value: 'up' }], reflections: [], base: 0, shown: { batch: art, className: 'Little Artists', startsAt: '2026-12-26T06:00:00Z', endsAt: '2026-12-26T07:00:00Z', children: { [mira]: 'Mira Shah' } }, ...o });
/** `lose`: how many answers do not reach the phone although the server has done the work. */
function phone(lose = 0, asBefore = false) {
  let raw: string | null = null, on = true, left = lose, saves = 0; const store: Store = { read: async () => raw, write: async v => { raw = v; }, remove: async () => { raw = null; } };
  const answer = <T,>(v: unknown): T => { if (typeof v === 'string' && /^[0-9A-Z]{5}:/.test(v)) { const [real, hint] = v.split(':'), code = real === 'P0409' && !asBefore ? '40001' : real /* the app's own fetch hands it on so (src/auth/requestBudget.ts) */; throw Object.assign(new Error('no'), { code, hint }); } return v as T; };
  const io: ReviewIO = {
    save: async (d, revision) => { saves++; const out = answer<{ id: string; revision: number }>(await w.fn('save_class_review', { p_review: d.review, p_lines: d.lines, p_skills: d.skills, p_reflections: d.reflections, p_expected_revision: revision })); if (left-- > 0) throw new TypeError('Failed to fetch'); return out; },
    read: async session => { const r = (await w.rows<{ id: string; revision: number; aim: null; pace: null }>('select id, revision, aim, pace from public.class_reviews where session_id = $1 and coach_id = $2', [session, coach]))[0]; return r ? { ...r, lines: (await w.rows<{ id: string }>('select id from public.class_notes where review_id = $1 union all select id from public.coach_reflections where review_id = $1', [r.id])).map(x => x.id) } : null; },
  };
  const turns = new Map<string, Promise<unknown>>(), box = createOutbox({ store, lock: <T,>(n: string, f: () => Promise<T>) => { const run = (turns.get(n) ?? Promise.resolve()).then(f); turns.set(n, run.catch(() => undefined)); return run; } /* as live.ts */, senders: { review: createReviewSender(io) as never }, user: async () => coach, online: () => on });
  return { box, keep: (d: ReviewData, took = false) => box.keep(reviewItem({ owner: coach, academy, ...d }), took ? undefined : joinReviews), wire: (v: boolean) => { on = v; }, saves: () => saves, raw: () => raw };
}
const reviews = async () => (await w.rows<{ id: string; revision: number; aim: string | null }>('select id, revision, aim from public.class_reviews'));
const lines = async () => (await w.rows<{ body: string }>('select body from public.class_notes order by body')).map(x => x.body);

describe('one review', () => {
  it('online: saved at once', async () => { const p = phone(); expect(await p.keep(data())).toBe('saved'); expect(await reviews()).toEqual([{ id: id(601), revision: 1, aim: 'yes' }]); expect(p.raw()).toBeNull(); });
  it('offline: waits, goes by itself, once', async () => {
    const p = phone(); p.wire(false); expect(await p.keep(data())).toBe('kept'); expect(await reviews()).toEqual([]);
    p.wire(true); await p.box.flush(); await p.box.flush(); expect(await reviews()).toHaveLength(1); expect(await lines()).toEqual(['Line 1']); expect(p.saves()).toBe(1);
  });
  it('the answer is lost: the same save again changes nothing', async () => { const p = phone(1); expect(await p.keep(data())).toBe('kept'); await p.box.flush(); expect((await reviews())[0].revision).toBe(1); expect(await lines()).toEqual(['Line 1']); expect(p.box.state()).toMatchObject({ waiting: 0, refused: [] }); });
  it('a double tap', async () => { const p = phone(); await Promise.all([p.keep(data()), p.keep(data())]); expect(await reviews()).toHaveLength(1); expect(await lines()).toEqual(['Line 1']); });
  it('more was added while the first still waited: both arrive in one', async () => {
    const p = phone(); p.wire(false); await p.keep(data()); await p.keep(data({ review: { id: id(602), session: s2, mode: 'write' }, lines: [line(2)], skills: [] })); p.wire(true); await p.box.flush();
    expect(await reviews()).toEqual([{ id: id(601), revision: 1, aim: 'yes' }]); expect(await lines()).toEqual(['Line 1', 'Line 2']);
  });
  it('the first arrived without us hearing, then more was added: ours, so it goes on', async () => {
    const p = phone(1); await p.keep(data()); await p.keep(data({ lines: [line(2)], skills: [] }));
    expect(await reviews()).toEqual([{ id: id(601), revision: 2, aim: 'yes' }]); expect(await lines()).toEqual(['Line 1', 'Line 2']);
  });
});
describe('two phones', () => {
  it('the second is told, and what the first saved stays', async () => {
    await phone().keep(data()); const second = phone();
    await expect(second.keep(data({ review: { id: id(603), session: s2, mode: 'write', aim: 'no' }, lines: [line(3)], skills: [] }))).rejects.toMatchObject({ code: '40001', hint: 'changed' });
    expect(await reviews()).toEqual([{ id: id(601), revision: 1, aim: 'yes' }]); expect(await lines()).toEqual(['Line 1']); expect(second.raw()).toBeNull();
  });
  it('both added to the same saved review: the second is told', async () => {
    await phone().keep(data()); await phone().keep(data({ lines: [line(2)], skills: [], base: 1 }));
    await expect(phone().keep(data({ lines: [line(3)], skills: [], base: 1 }))).rejects.toMatchObject({ code: '40001' }); expect(await lines()).toEqual(['Line 1', 'Line 2']);
  });
  it('kept offline and refused later: it stays on the phone, for the coach to put on the newer one', async () => {
    const second = phone(); second.wire(false); await second.keep(data({ review: { id: id(603), session: s2, mode: 'write' }, lines: [line(3)], skills: [] })); await phone().keep(data());
    second.wire(true); await second.box.flush(); expect(second.box.state().refused).toHaveLength(1); expect((await second.box.find('review', s2, coach))?.data).toMatchObject({ lines: [{ body: 'Line 3' }] });
  });
  it('only taps on both: the newer answer is not written over unseen', async () => {
    const taps = (aim: 'yes' | 'no', base: number) => data({ review: { id: id(601), session: s2, mode: 'taps', aim }, lines: [], skills: [], base });
    await phone().keep(taps('yes', 0)); await phone().keep(taps('no', 1)); await expect(phone().keep(taps('yes', 1))).rejects.toMatchObject({ code: '40001' }); expect((await reviews())[0]).toMatchObject({ revision: 2, aim: 'no' });
  });
});
describe('found by the reviewer (P358)', () => {
  const other = () => phone().keep(data({ review: { id: id(609), session: s2, mode: 'write' }, lines: [line(9)], skills: [] })), more = () => data({ review: { id: id(602), session: s2, mode: 'write' }, lines: [line(2)], skills: [] });
  const held = async (p: ReturnType<typeof phone>) => ((await p.box.find('review', s2, coach))?.data as ReviewData | undefined)?.lines.map(l => l.body);
  it('H1 a joined save that is refused stays on the phone, whole', async () => { const p = phone(); p.wire(false); await p.keep(data()); await other(); p.wire(true); await expect(p.keep(more())).rejects.toMatchObject({ hint: 'changed' }); expect(await held(p)).toEqual(['Line 1', 'Line 2']); expect(await p.box.unsent(coach)).toBe(true); });
  it('H2 a refused review is not replaced without its words; where they were taken over it is', async () => {
    const p = phone(); p.wire(false); await p.keep(data()); await other(); p.wire(true); await p.box.flush(); expect(p.box.state().refused).toHaveLength(1);
    p.wire(false); await p.keep({ ...more(), review: { ...more().review, id: id(609) }, base: 1 }); expect(await held(p)).toEqual(['Line 1', 'Line 2']); p.wire(true); await p.box.flush(); expect(await lines()).toEqual(['Line 1', 'Line 2', 'Line 9']); expect(await reviews()).toHaveLength(1);
    const q = phone(); q.wire(false); await q.keep(data({ review: { id: id(603), session: s2, mode: 'write' }, lines: [line(3)], skills: [] })); q.wire(true); await q.box.flush(); q.wire(false); await q.keep(data({ lines: [line(4)], skills: [] }), true); expect(await held(q)).toEqual(['Line 4']);
  });
  it('M2 the answer is lost twice, with more added each time; also where only My teaching or only taps were sent', async () => {
    const p = phone(2); await p.keep(data()); await p.keep(more()); await p.keep(data({ lines: [line(3)], skills: [] })); await p.box.flush(); expect(await lines()).toEqual(['Line 1', 'Line 2', 'Line 3']); expect(p.box.state()).toMatchObject({ waiting: 0, refused: [] });
    const mine = data({ review: { id: id(611), session: s9, mode: 'write' }, lines: [], skills: [], reflections: [{ id: id(801), body: 'Calmer', source: 'wrote' }] }), q = phone(1); await q.keep(mine); await q.keep({ ...mine, reflections: [{ id: id(802), body: 'Shorter', source: 'wrote' }] }); expect(q.box.state()).toMatchObject({ waiting: 0, refused: [] });
    await phone().keep(data({ review: { id: id(612), session: s16, mode: 'taps', aim: 'yes' }, lines: [], skills: [] })); const r = phone(1), taps = (aim: 'no' | null, l: ReviewData['lines']) => data({ review: { id: id(612), session: s16, mode: 'taps', aim }, lines: l, skills: [], base: 1 }); await r.keep(taps('no', [])); await r.keep(taps(null, [line(5)])); expect(r.box.state()).toMatchObject({ waiting: 0, refused: [] });
  });
  it('M3 two saves at once: neither is lost', async () => { const p = phone(); p.wire(false); await Promise.all([p.keep(data()), p.keep(more())]); expect(await held(p)).toEqual(['Line 1', 'Line 2']); });
  it('M5 more than one request may hold goes in several', async () => { const y = (from: number) => Array.from({ length: 20 }, (_, i) => ({ id: id(900 + from + i), body: `Y${from + i}`, source: 'wrote' as const })), p = phone(); p.wire(false); await p.keep(data({ reflections: y(0) })); await p.keep(data({ lines: [], skills: [], reflections: y(20) })); p.wire(true); await p.box.flush(); expect(p.box.state()).toMatchObject({ waiting: 0, refused: [] }); expect(await w.rows('select id from public.coach_reflections')).toHaveLength(40); });
  it('M6 a server without V6.6: it waits', async () => { let raw: string | null = null; const box = createOutbox({ store: { read: async () => raw, write: async v => { raw = v; }, remove: async () => { raw = null; } }, lock: async (_n, f) => f(), user: async () => coach, online: () => true, senders: { review: createReviewSender({ save: async () => { throw Object.assign(new Error('x'), { code: 'PGRST202' }); }, read: async () => null }) as never } }); expect(await box.keep(reviewItem({ owner: coach, academy, ...data() }), joinReviews as never)).toBe('kept'); expect(box.state().refused).toEqual([]); });
});
it('joined: the first review stays, its answers unless there is a new one, and a line taken out goes', () => {
  const j = joinReviews(data(), data({ review: { id: id(602), session: s2, mode: 'write', aim: null, pace: 'long', removed: [id(701)] }, lines: [line(2)], skills: [], base: 4 }));
  expect(j.review).toMatchObject({ id: id(601), mode: 'voice', aim: 'yes', pace: 'long', removed: [id(701)] }); expect([j.base, j.lines.map(l => l.id), j.skills]).toEqual([0, [id(702)], []]);
});
