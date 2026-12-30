// An academy where coaches teach (P301's two weeks, QA-DEF-14013 to 14016): what the owner and the coach read on Today and under the bell. Fictional data.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { sendAll } from '../src/v6/today/actions';
import { buildToday, type TodayRows } from '../src/v6/today/model';
import { loadTeam } from '../src/v6/today/team';
import { createOffRead } from '../src/v6/growth/offClasses';
import { anythingWaits, loadWaiting } from '../src/v6/growth/notifWaiting';
import type { SavedNote } from '../src/v6/students/ownerReview';

const IN = 'Asia/Kolkata', at = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();
const session = (id: string, batch_id: string, date: string) => ({ id, batch_id, starts_at: at(date, '16:00'), ends_at: at(date, '17:00'), status: 'scheduled' as const });
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }];
const note = (over: Partial<SavedNote> = {}): SavedNote => ({ id: 'n1', batch: 'b1', text: 'Aarav balanced well today.', revision: 1, oneChild: true, kids: ['k1'], coach: 'Fictional Asha', ...over });
const rows = (over: Partial<TodayRows> = {}): TodayRows => ({ timezone: IN, batches: [{ id: 'b1', name: 'Beginners' }, { id: 'b2', name: 'Painters' }], sessions: [session('mon', 'b1', '2026-12-21'), session('wed', 'b1', '2026-12-23'), session('own', 'b2', '2026-12-22'), session('fri', 'b1', '2026-12-25')], studentCount: 2, studentNames: [], batchStudents: { b1: 2 },
  courseSince: null, runs: [], drafts: [], draftKids: {}, everyone: kids, lastFeedbackAt: null, lastSeenAt: null, marks: {}, present: {}, teach: { timezone: IN, batches: [], students: [], enrolments: [], sessions: [] }, ...over });
const build = (over: Partial<TodayRows>, date: string, time: string) => buildToday(rows(over), new Date(at(date, time)));

describe('a message a coach saved (14013)', () => {
  test('waits on the owner’s Today with its words and its child', () => {
    const v = build({ forOwner: [note(), note({ id: 'n2', oneChild: false, kids: ['k1', 'k2'], text: 'We practised balance.' })] }, '2026-12-24', '10:00');
    expect(v.stage).toBe(10); expect(v.updates).toMatchObject([{ id: 'n1', name: 'Aarav Rao', scope: 'student', sendable: true }, { id: 'n2', name: null, scope: 'batch', sendable: true }]);
  });
  test('one about a child who has left is counted, and not offered for sending', () => expect(build({ forOwner: [note()], everyone: [{ ...kids[0], left: true } as never] }, '2026-12-24', '10:00').updates).toMatchObject([{ name: null, sendable: false }]));
  const server = (waiting: SavedNote[]) => { const calls: [string, any][] = []; return { calls, client: { pending: async () => [], rpc: async (name: string, a: any) => { calls.push([name, a]); return { data: name === 'v6_waiting_for_owner' ? waiting.map(n => ({ id: n.id, batch_id: n.batch, note: n.text, revision: n.revision, audience: n.oneChild ? 'student' : 'batch', student_ids: n.kids })) : name === 'queue_parent_feedback' ? a.selected_students.map(() => ({})) : null, error: null }; } } }; };
  const send = (saved: SavedNote[], s = server(saved), extra: object = {}) => sendAll({ academyId: 'a1', owner: true, spellings: { scripts: [], said: [] }, drafts: [], kids: { b1: kids }, everyone: kids, saved, client: s.client as never, ...extra });
  test('"Approve and send all" sends exactly those words, each to its own family', async () => {
    const all = [note(), note({ id: 'n2', oneChild: false, kids: ['k1', 'k2'], text: 'We practised balance.' })], s = server(all); expect(await send(all, s)).toEqual({ ok: true, sent: 2, children: ['k1', 'k2'] });
    expect(s.calls.filter(c => c[0] === 'queue_parent_feedback').map(c => [c[1].target_observation, c[1].expected_revision, c[1].selected_students])).toEqual([['n1', 1, ['k1']], ['n2', 1, ['k1', 'k2']]]);
  });
  test('a paused child is left out of a class message', async () => { const all = [note({ oneChild: false, kids: ['k1', 'k2'], text: 'We practised balance.' })], s = server(all); expect(await send(all, s, { kids: { b1: [kids[0], { ...kids[1], paused: true }] } })).toMatchObject({ ok: true, children: ['k1'] }); });
  test.each([['names another child', note({ text: 'Aarav helped Mira.' }), kids], ['a word that may be a name', note({ text: 'Aarav danced with Mirabhai.' }), kids], ['too long', note({ text: 'We drew circles. '.repeat(200) }), kids], ['the child has left', note(), [{ ...kids[0], left: true }, kids[1]]]])('%s: nothing goes, the review opens', async (_, n, everyone) => {
    const s = server([n]); expect(await send([n], s, { everyone })).toEqual({ ok: false, review: true }); expect(s.calls).toEqual([]);
  });
  // Only Review says these two things (P284 and P304 on #884): nothing may go from Today without them.
  const HINDI = { scripts: ['devanagari' as const], said: [] };
  test.each([['too long for the server to check', note({ text: 'We drew circles. '.repeat(150) }), {}], ['another child’s name could not be checked in these letters', note({ text: 'आज बहुत अच्छा गाया' }), { spellings: HINDI }]])('%s: nothing goes, the review opens', async (_, n, extra) => {
    const s = server([n]); expect(await send([n], s, extra)).toEqual({ ok: false, review: true }); expect(s.calls).toEqual([]);
    const own = server([]), draft = { draftId: 'd1', batchId: 'b1', items: [{ id: 'i1', studentId: 'k1', name: null, text: n.text, scope: 'student' as const, sendable: true }] };
    expect(await send([], own, { ...extra, drafts: [draft] })).toEqual({ ok: false, review: true }); expect(own.calls).toEqual([]);
  });
  test('every other child’s name is written in those letters: it goes from Today as before', async () => { const s = server([note({ text: 'आज बहुत अच्छा गाया' })]); expect(await send([note({ text: 'आज बहुत अच्छा गाया' })], s, { spellings: { ...HINDI, said: [{ student: 'k2', script: 'devanagari', written: 'मीरा सेन' }] } })).toMatchObject({ ok: true, sent: 1 }); });
  test('given back or changed meanwhile: not sent, and Today does not say why in the code’s words', async () => { const s = server([]); expect(await send([note()], s)).toEqual({ ok: false, message: null }); expect(s.calls.some(c => c[0] === 'queue_parent_feedback')).toBe(false); });
  test('only the owner sends', async () => { const s = server([note()]); expect(await send([note()], s, { owner: false })).toEqual({ ok: false, review: true }); expect(s.calls).toEqual([]); });
});

describe('classes of an invited coach on the owner’s Today (14014)', () => {
  const team = { theirs: ['b1'], joinedAt: null };
  test('neither running nor just ended for the owner; still the academy’s next class', () => {
    expect(build({ team }, '2026-12-23', '16:20')).toMatchObject({ live: null, next: { sessionId: 'fri' } }); expect(build({ team }, '2026-12-23', '16:20').stage).not.toBe(8);
    const after = build({ team }, '2026-12-23', '17:10'); expect(after.stage).not.toBe(9); expect(after.rhythm).toMatchObject({ done: 1, planned: 1 }); // the owner's own class of Tuesday
  });
  test('the owner’s own classes are as before, and so is an academy without coaches, and rows for which it was not asked', () => {
    expect(build({ team }, '2026-12-22', '16:20').live).toMatchObject({ sessionId: 'own' }); for (const team of [undefined, { theirs: [], joinedAt: null }]) expect(build({ team }, '2026-12-23', '17:10')).toMatchObject({ stage: 9, rhythm: { done: 3, planned: 4 } });
  });
});

// Not known who else teaches is never "nobody" (P413, B1 on #967): Home begins no note, mark or review in a class that may be another coach's.
describe('it could not be read who else teaches', () => {
  test('no class is offered as running or just ended, and Home knows that it has to say so', () => {
    expect(build({ teamUnknown: true }, '2026-12-23', '16:20')).toMatchObject({ live: null, unsure: true, next: { sessionId: 'fri' } }); expect(build({ teamUnknown: true }, '2026-12-23', '16:20').stage).not.toBe(8);
    const after = build({ teamUnknown: true }, '2026-12-23', '17:10'); expect(after).toMatchObject({ ended: null, lately: false, unsure: true }); expect(after.stage).not.toBe(9);
  });
  test('nothing is said while no class would have been offered, nor where the list is known', () => {
    expect(build({ teamUnknown: true }, '2026-12-24', '10:00').unsure).toBe(false); for (const team of [undefined, { theirs: [], joinedAt: null }, { theirs: ['b1'], joinedAt: null }]) expect(build({ team }, '2026-12-23', '16:20').unsure).toBe(false);
  });
  test('the weeks taught are counted as before', () => expect(build({ teamUnknown: true }, '2026-12-23', '17:10').rhythm).toEqual(build({}, '2026-12-23', '17:10').rhythm));
});

describe('a coach who has taught (14015)', () => {
  test.each([['2026-12-20', true], ['2026-12-24', false]])('joined on %s, before or after the classes that took place: %s', (joined, taught) => expect(build({ team: { theirs: [], joinedAt: at(joined, '09:00') } }, '2026-12-24', '10:00').hasTaught).toBe(taught));
  test('who has which class comes from the staff list: coaches only, never the reader', async () => {
    const list = [{ user_id: 'u1', role: 'coach', batch_ids: ['b1'], granted_at: 'x' }, { user_id: 'u2', role: 'coach', batch_ids: ['b2', 'b3'], granted_at: 'y' }, { user_id: 'u3', role: 'admin', batch_ids: ['b4'], granted_at: 'z' }];
    const client = (error: unknown = null) => ({ from: () => ({ select: () => ({ eq: () => ({ is: async () => ({ data: list, error }) }) }) }) });
    expect(await loadTeam(client(), 'a1', 'u1')).toEqual({ theirs: ['b2', 'b3'], joinedAt: 'x' }); expect(await loadTeam(client(), 'a1', 'owner')).toEqual({ theirs: ['b1', 'b2', 'b3'], joinedAt: null }); await expect(loadTeam(client({ code: '57014' }), 'a1', 'u1')).rejects.toBeTruthy();
  });
});

describe('a class the owner cancelled, for its coach (14016)', () => {
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(at('2026-12-24', '10:00'))); }); afterAll(() => { vi.useRealTimers(); });
  const off = [{ id: 's1', name: 'Beginners', at: at('2026-12-29', '16:00') }], store = () => { const kept: Record<string, string> = {}; return { kept, getItem: async (k: string) => kept[k] ?? null, setItem: async (k: string, v: string) => { kept[k] = v; } }; };
  test('news until it was read; also after the app was closed; put back on and cancelled again is news once more', async () => {
    const s = store(), first = createOffRead(s); expect(await first.fresh('u1', off)).toBe(1); first.read('u1', off); expect(await first.fresh('u1', off)).toBe(0);
    const later = createOffRead(s); expect(await later.fresh('u1', off)).toBe(0); expect(await later.fresh('u2', off)).toBe(1); expect(JSON.stringify(s.kept)).not.toContain('Beginners'); later.read('u1', []); expect(await later.fresh('u1', off)).toBe(1);
  });
  const client = (sessions: object) => { const asked: string[] = []; return { asked, rpc: async () => ({ data: [], error: null }), from: (name: string) => { asked.push(name); const q: any = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok: any) => Promise.resolve(name === 'class_sessions' ? sessions : name === 'batches' ? { data: [{ id: 'b1', name: 'Beginners' }], error: null } : { data: [], error: null, count: 0 }).then(ok) : () => q) }); return q; } }; };
  const one = { data: [{ id: 's1', batch_id: 'b1', starts_at: off[0].at, status: 'cancelled' }, { id: 's2', batch_id: 'gone', starts_at: off[0].at, status: 'cancelled' }], error: null };
  test('stands under the coach’s bell and lights it; nobody else is asked about it', async () => {
    const w = await loadWaiting('a1', false, client(one), false, async o => o.length); expect(w).toMatchObject({ off, news: 1 }); expect(anythingWaits(w)).toBe(true); expect(anythingWaits({ ...w, news: 0 })).toBe(false);
    for (const [owner, manages] of [[true, true], [false, true]]) { const c = client(one); expect((await loadWaiting('a1', owner, c, manages, async o => o.length)).off).toEqual([]); expect(c.asked).not.toContain('class_sessions'); }
  });
  test('a class moved, or put back on, is a line of its own, and news again after the cancellation was read; an ordinary class is none', async () => {
    const at = off[0].at, w = await loadWaiting('a1', false, client({ data: [{ id: 's1', batch_id: 'b1', starts_at: at, status: 'scheduled', notice_state: 'sent' }, { id: 's3', batch_id: 'b1', starts_at: at, status: 'scheduled', notice_state: 'not_sent' }, { id: 's4', batch_id: 'b1', starts_at: at, status: 'scheduled', notice_state: 'none' }, { id: 's5', batch_id: 'b1', starts_at: at, status: 'scheduled' }], error: null }), false, async o => o.length);
    expect(w.off).toEqual([{ ...off[0], on: true }, { ...off[0], id: 's3', on: true }]); expect(w.news).toBe(2);
    const read = createOffRead(store()); read.read('u1', off); expect(await read.fresh('u1', [{ ...off[0], on: true }])).toBe(1);
  });
  test('a failed read is a failure, never "all caught up"', async () => { await expect(loadWaiting('a1', false, client({ data: null, error: { code: '57014' } }), false, async o => o.length)).rejects.toBeTruthy(); });
});
