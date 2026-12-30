// V6-SCR-15 facts loader: a handful of requests whatever the size of the academy, only this academy's rows,
// and one failed extra never blanks Today.
import { forgetTeachFacts, type Origin } from '../src/v6/classes/teachFacts';
import { describe, expect, test, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
const role = vi.hoisted(() => ({ is: null as string | null }));
vi.mock('../src/staff/staffBatches', async real => ({ ...await real<object>(), staffRole: async () => role.is }));
import { loadTodayRows, SLOW_FACTS_MS } from '../src/v6/today/load';
import { seen } from '../src/v6/shell/seen';

const NOW = new Date('2026-12-23T04:30:00Z');
type Call = { table: string; filters: [string, string, unknown][] };
function client(data: Record<string, unknown[]>, fail: string[] = []) {
  const calls: Call[] = [];
  const from = (table: string) => {
    const call: Call = { table, filters: [] }; let from = 0, to = 999, single = false, counted = false;
    const q: any = {
      select: (_: string, o?: { count?: string }) => { counted = !!o?.count; return q; },
      order: () => q, limit: (n: number) => { to = from + n - 1; return q; }, range: (a: number, b: number) => { from = a; to = b; return q; },
      maybeSingle: () => { single = true; return q; },
      then: (ok: any, no: any) => {
        calls.push(call);
        const rows = data[table] ?? [];
        const res = fail.includes(table) ? { data: null, error: { message: 'nope' } } : { data: single ? rows[0] ?? null : rows.slice(from, to + 1), error: null, ...(counted ? { count: rows.length } : {}) };
        return Promise.resolve(res).then(ok, no);
      },
    };
    for (const f of ['eq', 'neq', 'gte', 'lte', 'gt', 'lt', 'in', 'is', 'not']) q[f] = (column: string, value: unknown) => { call.filters.push([f, column, value]); return q; };
    return q;
  };
  return { calls, client: { from } as never };
}
const academy = (classes: number, students: number) => ({
  batches: Array.from({ length: classes }, (_, i) => ({ id: `b${i}`, name: `Class ${i}`, archived_at: null })),
  class_sessions: Array.from({ length: classes * 17 }, (_, i) => ({ id: `s${i}`, batch_id: `b${i % classes}`, starts_at: '2026-12-24T10:00:00Z', ends_at: '2026-12-24T11:00:00Z', status: 'scheduled' })),
  students: Array.from({ length: students }, (_, i) => ({ id: `k${i}`, name: `Child ${i}` })),
  enrolments: Array.from({ length: students }, (_, i) => ({ batch_id: `b${i % classes}`, student_id: `k${i}`, ends_on: null })),
  coach_persona: [{ prefs: { lastSeenAt: '2026-12-20T00:00:00Z' } }],
});
const args = (c: never) => ({ client: c, academyId: 'a1', userId: 'u1', timezone: 'Asia/Kolkata', now: NOW, batchNames: undefined });

test('words of Voice that wait on this phone stand beside the drafts of the server, and by the same rules may be sent or not (QA-DEF-15048)', async () => {
  const item = { id: 'i1', studentId: 'k0', nameUnclear: false, text: 'Aarav drew.', flag: null, scope: 'student' as const }, spoken = { here: true as const, draftId: 'v1', noteId: '', batchId: 'b0', academyId: 'a1', items: [item, { ...item, id: 'i2', flag: 'injury' as const }, { ...item, id: 'i3', studentId: null, nameUnclear: true }, { ...item, id: 'i4', studentId: null, scope: 'batch' as const }] };
  const d = (await loadTodayRows({ ...args(client(academy(1, 2)).client), spoken: async () => [spoken as never] })).drafts; expect(d).toMatchObject([{ here: true, draftId: 'v1', batchId: 'b0' }]); expect(d[0].items.map(i => i.sendable)).toEqual([true, false, false, true]); expect(d[0].harm).toBeUndefined();
  expect((await loadTodayRows({ ...args(client(academy(1, 2)).client), spoken: async () => [{ ...spoken, items: [spoken.items[1]] } as never] })).drafts).toMatchObject([{ here: true, harm: true }]);
  expect((await loadTodayRows({ ...args(client(academy(1, 2)).client), spoken: async () => { throw new Error('store'); } })).drafts).toEqual([]);
});
describe('requests', () => {
  test('30 classes and 300 students take no more requests than one class', async () => {
    const small = client(academy(1, 2)), big = client(academy(30, 300));
    await loadTodayRows(args(small.client)); const rows = await loadTodayRows(args(big.client));
    expect(big.calls.length).toBe(small.calls.length);
    expect(big.calls.length).toBeLessThanOrEqual(12); // the eleventh: who is paused; the twelfth: the coach's own saved plans, where the database does not tell the taught lessons itself
    expect(rows.batches).toHaveLength(30); expect(rows.studentCount).toBe(300); expect(rows.studentNames).toHaveLength(6);
    expect(Object.values(rows.batchStudents).reduce((a, b) => a + b, 0)).toBe(300);
    expect(rows.sessions).toHaveLength(510);
  });
  test('every academy table is asked for this academy only', async () => {
    const c = client(academy(2, 3));
    await loadTodayRows(args(c.client));
    for (const call of c.calls.filter(x => !['coach_persona', 'session_plans'].includes(x.table))) expect(call.filters, call.table).toContainEqual(['eq', 'academy_id', 'a1']);
    // session_plans has no academy: its row rule gives a coach their own plans only (202612141820).
    expect(c.calls.find(x => x.table === 'coach_persona')!.filters).toContainEqual(['eq', 'user_id', 'u1']);
  });
});

describe('what is read', () => {
  test('a group whose dates were never saved, without a child, is no class: the week is still asked for (QA-DEF-15001)', async () => {
    const data = { ...academy(2, 0), class_sessions: academy(1, 0).class_sessions } as any, c = client(data); expect((await loadTodayRows(args(c.client))).batches.map(b => b.id)).toEqual(['b0']);
    const ask = c.calls.filter(x => x.table === 'class_sessions').at(-1)!; expect(ask.filters).toContainEqual(['in', 'batch_id', ['b1']]); expect(ask.filters).toContainEqual(['eq', 'academy_id', 'a1']);
    expect((await loadTodayRows(args(client({ ...academy(1, 0), class_sessions: [] }).client))).batches).toEqual([]);
  });
  test('a coach who was given a class without dates keeps it (QA-DEF-15001)', async () => { const c = client({ ...academy(1, 0), class_sessions: [] }); expect((await loadTodayRows({ ...args(c.client), team: async () => ({ theirs: [], joinedAt: '2026-12-01T00:00:00Z' }) })).batches).toHaveLength(1); });
  test('who else teaches: the last list known counts, else it is asked once more, else it is not known, never "nobody" (P413, B1)', async () => {
    const no = async () => { throw new Error('no'); }, asha = { theirs: ['b1'], joinedAt: null }, load = async (team: () => Promise<typeof asha>) => { const r = await loadTodayRows({ ...args(client(academy(2, 2)).client), team }); return [r.team, r.teamUnknown]; };
    seen.forget(); let asked = 0; expect(await load(async () => { asked++; return no(); })).toEqual([undefined, true]); expect(asked).toBe(2);
    let turn = 0; expect(await load(async () => (turn++ ? asha : no()))).toEqual([asha, undefined]); expect(await load(no)).toEqual([asha, undefined]); seen.forget(); expect(await load(no)).toEqual([undefined, true]);
    const r = await loadTodayRows(args(client(academy(2, 2)).client)); expect(r.team).toBeUndefined(); expect(r.teamUnknown).toBeUndefined(); // not asked for: Sent, tips
  });
  test('an invited coach is given only their own classes, so nothing is unknown', async () => { seen.forget(); role.is = 'coach'; try { expect((await loadTodayRows({ ...args(client(academy(1, 1)).client), team: async () => { throw new Error('no'); } })).teamUnknown).toBeUndefined(); } finally { role.is = null; } });
  test('with a child in it, or dates far away, it is one; and when nobody can say, it stays one (QA-DEF-15001)', async () => {
    expect((await loadTodayRows(args(client({ ...academy(1, 1), class_sessions: [] }).client))).batches).toHaveLength(1);
    for (const [answer, n] of [[{ data: [{ batch_id: 'b0' }], error: null }, 1], [{ data: [], error: null }, 0], [{ data: null, error: { message: 'nope' } }, 1]] as const) {
      const c = client({ ...academy(1, 0), class_sessions: [] }), real = (c.client as any).from; let asked = 0;
      const later = { from: (table: string) => { const q = real(table); if (table !== 'class_sessions') return q; const plain = q.in; q.in = (...a: unknown[]) => { asked++; plain(...a); q.then = (ok: any, no: any) => Promise.resolve(answer).then(ok, no); return q; }; return q; } };
      expect((await loadTodayRows(args(later as never))).batches).toHaveLength(n); expect(asked).toBe(1);
    }
  });
  test('archived classes, ended enrolments and a child in two classes', async () => {
    const data = academy(2, 3);
    data.batches.push({ id: 'old', name: 'Old', archived_at: '2026-01-01' as never });
    data.enrolments.push({ batch_id: 'b1', student_id: 'k0', ends_on: null }, { batch_id: 'b0', student_id: 'k1', ends_on: '2020-01-01' as never });
    const rows = await loadTodayRows(args(client(data).client));
    expect(rows.batches.map(b => b.id)).toEqual(['b0', 'b1']);
    expect(rows.batchStudents).toEqual({ b0: 2, b1: 2 });
    expect(rows.lastSeenAt).toBe('2026-12-20T00:00:00Z');
  });
  test('a paused child is not counted in the class; a note already waiting stays theirs, and a whole-class note leaves them out', async () => {
    const data = { ...academy(1, 3), voice_drafts: [{ id: 'd1', voice_notes: { batch_id: 'b0' }, voice_draft_items: [] }],
      enrolments: [0, 1, 2].map(i => ({ id: `e${i}`, batch_id: 'b0', student_id: `k${i}`, ends_on: null })),
      enrolment_pauses: [{ enrolment_id: 'e1', paused_from: '2026-12-20', paused_until: null, cancelled_at: null }, { enrolment_id: 'e2', paused_from: '2026-12-24', paused_until: null, cancelled_at: null }] };
    const rows = await loadTodayRows(args(client(data).client));
    expect(rows.batchStudents).toEqual({ b0: 2 }); expect(rows.studentCount).toBe(3);
    expect(rows.draftKids.b0).toEqual([{ id: 'k0', name: 'Child 0' }, { id: 'k1', name: 'Child 1', paused: true }, { id: 'k2', name: 'Child 2' }]);
    expect((await loadTodayRows(args(client(data, ['enrolment_pauses']).client))).batchStudents).toEqual({ b0: 3 }); // not readable: Today still opens
  });
  test('waiting drafts keep safety notes and unclear names out of "send all"', async () => {
    const data = { ...academy(1, 2), voice_drafts: [{ id: 'd1', voice_notes: { batch_id: 'b0' }, voice_draft_items: [
      { id: 'i1', student_id: 'k0', text: 'Kind work.', status: 'pending', scope: 'student', name_unclear: false, flag_category: null },
      { id: 'i2', student_id: null, text: 'Great class.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null },
      { id: 'i3', student_id: 'k1', text: 'x', status: 'pending', scope: 'student', name_unclear: false, flag_category: 'injury' },
      { id: 'i4', student_id: null, text: 'y', status: 'pending', scope: 'student', name_unclear: true, flag_category: null },
      { id: 'i5', student_id: 'k1', text: 'z', status: 'sent', scope: 'student', name_unclear: false, flag_category: null }] }] };
    const rows = await loadTodayRows(args(client(data).client));
    expect(rows.drafts[0].items.map(i => [i.id, i.name, i.sendable])).toEqual([['i1', 'Child 0', true], ['i2', null, true], ['i3', 'Child 1', false], ['i4', null, false]]);
    expect(rows.drafts[0].batchId).toBe('b0');
    expect(rows.everyone).toEqual([{ id: 'k0', name: 'Child 0' }, { id: 'k1', name: 'Child 1' }]);
    expect(rows.draftKids).toEqual({ b0: [{ id: 'k0', name: 'Child 0' }, { id: 'k1', name: 'Child 1' }] });
  });
  test('marks are counted per class date', async () => {
    const data = { ...academy(1, 2), attendance: [{ session_id: 's1', status: 'present' }, { session_id: 's1', status: 'absent' }, { session_id: 's2', status: 'late' }] };
    expect(await loadTodayRows(args(client(data).client))).toMatchObject({ marks: { s1: 2, s2: 1 }, present: { s1: 1, s2: 1 } });
  });
  test('a failed extra (drafts, runs, feedback, visit) is left out, not fatal', async () => {
    const c = client(academy(1, 1), ['voice_drafts', 'class_runs', 'observations', 'coach_persona']);
    await expect(loadTodayRows(args(c.client))).resolves.toMatchObject({ drafts: [], runs: [], lastFeedbackAt: null, lastSeenAt: null });
  });
  test('only the course facts fail: Today stays, asks for no course and says none is set, and no class counts as having mats', async () => {
    forgetTeachFacts(); // what earlier reads of this file remembered
    await expect(loadTodayRows(args(client(academy(1, 1), ['batch_teaching_paths']).client))).resolves.toMatchObject({ courseUnknown: true, teach: { unread: true } });
  });
  test.each(['batches', 'class_sessions', 'students', 'enrolments'])('a failed %s read is an error, never an empty academy', async table => {
    await expect(loadTodayRows(args(client(academy(1, 1), [table]).client))).rejects.toBeTruthy();
  });
  test('the coach’s own answers come with the last visit, in the same request; whether others teach only when it is asked for (V6-R-36)', async () => {
    const data = { ...academy(1, 1), coach_persona: [{ prefs: { lastSeenAt: '2026-12-20T00:00:00Z', coachType: 'part_time', teachingMode: 'at_home', weekFrom: 'photo' } }] }, plain = client(academy(1, 1)), told = client(data);
    await loadTodayRows(args(plain.client)); const rows = await loadTodayRows({ ...args(told.client), staff: async () => true });
    expect(rows.about).toEqual({ corrected: 'part_time', teaches: 'at_home', weekFrom: 'photo' }); expect(rows.staff).toBe(true); expect(told.calls.length).toBe(plain.calls.length);
  });
  test('what cannot be read about the coach is not known, never "no", and Today still opens', async () => {
    const c = client({ ...academy(1, 1), coach_persona: [{ prefs: { coachType: 'boss', teachingMode: 7, weekFrom: 'fax' } }] });
    expect((await loadTodayRows({ ...args(c.client), staff: async () => { throw new Error('offline'); } })).about).toEqual({ corrected: null, teaches: null, weekFrom: null });
    expect((await loadTodayRows(args(client(academy(1, 1), ['coach_persona']).client))).about).toBeUndefined(); // not read is not "said nothing"
  });
});
describe('one slow answer about the lessons (QA-DEF-15058)', () => {
  const paths = [{ batch_id: 'b0', created_at: '2026-12-01T00:00:00Z', version: 1, stages: [{ name: 'Lines', acts: [] }] }];
  /** The client of above, with `class_lessons` answering when the test says so. */
  const slow = () => {
    let answer!: (v: unknown) => void; const asked = new Promise(r => { answer = r; }), { client: tables } = client({ ...academy(2, 6), batch_teaching_paths: paths });
    return { answer, client: { ...(tables as object), rpc: (name: string) => (name === 'class_lessons' ? asked : Promise.resolve({ data: [{ batch_id: 'b0', started_at: '2026-12-01T00:00:00Z', weeks: ['Lines'], kit: ['mats'], no_kit: [], subjects: [] }], error: null })) } as never };
  };
  test('Home gets everything else after a short wait, with the course as not known; the real answer follows by itself', async () => {
    forgetTeachFacts(); vi.useFakeTimers(); try {
      const s = slow(), late = vi.fn(), going = loadTodayRows({ ...args(s.client), later: late }); await vi.advanceTimersByTimeAsync(SLOW_FACTS_MS);
      const rows = await Promise.race([going, Promise.resolve(null)]); expect(rows).not.toBeNull(); expect(late).not.toHaveBeenCalled();
      expect(rows!.studentCount).toBe(6); expect(rows!.batches).toHaveLength(2); expect(rows!.teach.unread).toBe(true); expect(rows!.courseUnknown).toBe(true); expect(rows!.courseSince).toBeNull();
      s.answer({ data: [], error: null }); await vi.advanceTimersByTimeAsync(0); expect(late).toHaveBeenCalledTimes(1);
      const full = late.mock.calls[0][0](rows); expect(full.teach.unread).toBeUndefined(); expect(full.courseUnknown).toBeUndefined(); expect(full.courseSince).toBe('2026-12-01T00:00:00Z'); expect(full.teach.kit).toEqual([{ batch_id: 'b0', item: 'mats', have: true }]); expect(full.teach.sessions).toBe(rows!.teach.sessions);
      const newer = { ...rows!, teach: { ...rows!.teach, now: 'read after it' } }; expect(late.mock.calls[0][0](newer)).toBe(newer); // never over facts that were read afterwards
    } finally { vi.useRealTimers(); }
  });
  test('the last good answer stands meanwhile when there is one', async () => {
    forgetTeachFacts(); const quick = slow(); quick.answer({ data: [], error: null }); await loadTodayRows(args(quick.client));
    vi.useFakeTimers(); try { const going = loadTodayRows({ ...args(slow().client), later: () => undefined }); await vi.advanceTimersByTimeAsync(SLOW_FACTS_MS); const rows = await going; expect(rows.teach.unread).toBeUndefined(); expect(rows.courseSince).toBe('2026-12-01T00:00:00Z'); } finally { vi.useRealTimers(); }
  });
  test('what is only remembered says so until the answer is here, and nothing of the old answer stays under the new one (F1 of #962)', async () => {
    forgetTeachFacts(); const quick = slow(); quick.answer({ data: [{ batch_id: 'b0', first_class: '2026-11-01', months: [], taught: { old: { pack: 'p', lesson: 'l' } } }], error: null }); expect((await loadTodayRows(args(quick.client))).teach).not.toHaveProperty('remembered');
    vi.useFakeTimers(); try {
      const s = slow(), late = vi.fn(), going = loadTodayRows({ ...args(s.client), later: late }); await vi.advanceTimersByTimeAsync(SLOW_FACTS_MS); const rows = await going; expect(rows.teach).toMatchObject({ remembered: true, first: { b0: '2026-11-01' } }); expect(rows.teach).not.toHaveProperty('waits');
      s.answer({ data: [], error: null }); await vi.advanceTimersByTimeAsync(0); const full = late.mock.calls[0][0](rows).teach; for (const gone of ['remembered', 'first']) expect(full).not.toHaveProperty(gone); expect(full.taught).toEqual({});
    } finally { vi.useRealTimers(); }
  });
  test('slow is not failed: it waits until the answer fails, and only then is it not readable (F2 of #962)', async () => {
    forgetTeachFacts(); vi.useFakeTimers(); try {
      const s = slow(), late = vi.fn(), going = loadTodayRows({ ...args(s.client), later: late }); await vi.advanceTimersByTimeAsync(SLOW_FACTS_MS); const rows = await going; expect(rows.teach).toMatchObject({ unread: true, waits: true, remembered: true });
      s.answer(Promise.reject(new TypeError('Failed to fetch'))); await vi.advanceTimersByTimeAsync(0); expect(late).toHaveBeenCalledTimes(1); const failed = late.mock.calls[0][0](rows); expect(failed.teach.unread).toBe(true); expect(failed.teach).not.toHaveProperty('waits'); expect(failed.courseUnknown).toBe(true);
    } finally { vi.useRealTimers(); }
  });
  test('an answer that is refused leaves the last good one, and that is only remembered', async () => {
    forgetTeachFacts(); const quick = slow(); quick.answer({ data: [], error: null }); await loadTodayRows(args(quick.client)); const no = slow(); no.answer({ data: null, error: { code: '57014' } });
    const { teach } = await loadTodayRows(args(no.client)); expect((teach as Origin).remembered).toBe(true); expect(teach.unread).toBeUndefined();
  });
  test('an answer in time is simply there, a lost connection is still said, and a caller that cannot take a later answer waits for it', async () => {
    forgetTeachFacts(); const quick = slow(), late = vi.fn(); quick.answer({ data: [], error: null }); expect((await loadTodayRows({ ...args(quick.client), later: late })).teach.unread).toBeUndefined(); expect(late).not.toHaveBeenCalled();
    const lost = client(academy(1, 2)).client as object; await expect(loadTodayRows({ ...args({ ...lost, rpc: () => Promise.reject(new TypeError('Failed to fetch')) } as never), later: late })).rejects.toThrow('Failed to fetch');
    forgetTeachFacts(); vi.useFakeTimers(); try { const s = slow(); let done = false; const going = loadTodayRows(args(s.client)).then(r => { done = true; return r; }); await vi.advanceTimersByTimeAsync(20_000); expect(done).toBe(false); s.answer({ data: [], error: null }); await vi.advanceTimersByTimeAsync(0); expect((await going).teach.unread).toBeUndefined(); } finally { vi.useRealTimers(); }
  });
});
