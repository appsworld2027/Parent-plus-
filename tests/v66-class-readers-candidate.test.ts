// Coach Plus V6.6, section 12 line 8: who reads class notes, My teaching and Recordings, tried on the database itself for every table and function; and the three reads behind the memory of a class, a child and the coach.
// Disposable in-memory database with every live file, fictional data.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CaptureOut, ClassMemoryRow, MyTeachingRow, StudentMemoryRow } from '../src/contracts/classReview';
import { CLASS_REVIEW_EXPORT } from '../src/contracts/classReview';
import { academy, admin, art, clay, coach, elsewhere, gone, id, kabir, mira, omar, other, owner, parent, rival, s16, s2, s9, tara, v66World, zoya, c3, type World } from './v66-database';

let w: World;
const L = (n: number, more: object = {}) => ({ id: id(n), section: 'class', body: `line ${n}`, source: 'said', ...more });
const TABLES = [...Object.keys(CLASS_REVIEW_EXPORT), 'ai_uses'];
const write = async (session: string, r: number, lines: object[], skills: object[] = [], more: object = {}) => { const a = await w.fn('save_class_review', { p_review: { id: id(r), session, mode: 'voice', aim: 'yes', ...more }, p_lines: lines, p_skills: skills, p_reflections: [{ id: id(r + 5000), body: `my own ${r}`, theme: 'Timing', source: 'said' }], p_expected_revision: 0 }); expect(a).toMatchObject({ revision: 1 }); };
/** The coach reviewed art 16 and 9 days ago and has a moment waiting 2 days ago; the owner reviewed one of the same classes; the other coach reviewed clay. */
beforeAll(async () => {
  w = await v66World(); await w.db.exec('begin'); await w.as(coach);
  await write(s16, 201, [L(301, { activity_key: 'own:beam walk', activity_name: 'Beam walk', worked: false }), L(302, { section: 'student', student: kabir, quote: 'Mira and Kabir ran' }), L(303, { section: 'student', student: tara })], [{ note: id(302), pack: 'drawing', skill: 'Focus', value: 'work' }]);
  await write(s9, 202, [L(311, { section: 'student', student: kabir }), L(312, { section: 'next' })], [{ note: id(311), pack: 'drawing', skill: 'focus', value: 'up' }, { note: id(311), pack: 'drawing', skill: 'Balance', value: 'up' }], { topic: 'Shapes', course: 'drawing', course_month: 1, course_week: 2 });
  expect(await w.fn('save_capture', { p_capture: { id: id(401), academy, session: s2, students: [kabir], mode: 'text', purpose: 'student', title: 'Green', words: 'Mixed green' }, p_lines: [L(321, { section: 'student', student: kabir, source: 'moment' })], p_skills: [], p_reflections: [] })).toMatchObject({ state: 'waiting' });
  expect(await w.fn('save_capture', { p_capture: { id: id(402), academy, mode: 'text', purpose: 'me', title: 'Me', words: 'Slow down' }, p_lines: [], p_skills: [], p_reflections: [{ id: id(5402), body: 'Slow down', source: 'wrote' }] })).toMatchObject({ state: 'alone' });
  await w.fn('set_activity_done', { p_session: s9, p_activity: 'own:beam walk', p_name: 'Beam walk', p_done: true });
  await w.as(owner); await write(s9, 203, [L(331, { section: 'student', student: kabir })]); await w.as(other); await write(c3, 204, [L(341, { section: 'student', student: zoya })]);
  await w.root(); await w.db.exec('commit');
}, 120_000);
beforeEach(async () => { await w.db.exec('begin'); }); afterEach(async () => { await w.db.exec('rollback; reset role'); }); afterAll(async () => { await w?.db.close(); });
const ids = async (table: string, col = 'id') => { const r = await w.call<string[] | string>(`select coalesce(array_agg(${col}::text order by ${col}::text), '{}') from public.${table}`); return Array.isArray(r) ? r.map(x => Number(x.slice(-4))) : r; };
const read = async <T>(name: string, args: Record<string, unknown>): Promise<T[] | string> => { const k = Object.keys(args); const r = await w.call<T[] | string>(`select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.${name}(${k.map((a, i) => `${a} => $${i + 1}`).join(', ')}) x`, Object.values(args)); return r; };
const klass = (p_batch: string | null = art, p_before: string | null = null, p_limit: number | null = 20, p_academy = academy) => read<ClassMemoryRow>('class_memory', { p_academy, p_batch, p_before, p_limit });
const child = (p_student = kabir, p_before: string | null = null, p_limit: number | null = 20, p_academy = academy) => read<StudentMemoryRow>('student_memory', { p_academy, p_student, p_before, p_limit });
const recordings = (p_before: string | null = null, p_limit: number | null = 20, p_academy = academy) => read<CaptureOut>('my_captures', { p_academy, p_before, p_limit });
const teaching = (p_before: string | null = null, p_limit: number | null = 20, p_academy = academy) => read<MyTeachingRow>('my_teaching', { p_academy, p_before, p_limit });

describe('the tables, read directly', () => {
  it('the coach reads what they wrote', async () => {
    await w.as(coach); expect(await ids('class_reviews')).toEqual([201, 202]); expect(await ids('class_notes')).toEqual([301, 302, 303, 311, 312, 321]); expect(await ids('class_note_skills', 'note_id')).toEqual([302, 311, 311]);
    expect(await ids('coach_reflections')).toEqual([5201, 5202, 5402]); expect(await ids('captures')).toEqual([401, 402]); expect(await ids('class_activity_ticks', 'session_id')).toEqual([42]);
  });
  it('the owner reads every class note of the academy, and only their own My teaching and Recordings (R-85)', async () => {
    await w.as(owner); expect(await ids('class_reviews')).toEqual([201, 202, 203, 204]); expect(await ids('class_notes')).toEqual([301, 302, 303, 311, 312, 321, 331, 341]); expect(await ids('class_note_skills', 'note_id')).toEqual([302, 311, 311]); expect(await ids('class_activity_ticks', 'session_id')).toEqual([42]);
    expect(await ids('coach_reflections')).toEqual([5203]); expect(await ids('captures')).toEqual([]);
  });
  it.each([['an admin', admin, {}], ['a coach of another class', other, { class_reviews: [204], class_notes: [341], coach_reflections: [5204] }], ['a coach who left', gone, {}], ['the owner of another academy', rival, {}], ['a parent of the child', parent, {}]] as const)('%s reads nothing that is not their own', async (_, u, own) => {
    await w.as(u); for (const t of TABLES) { const col = { class_note_skills: 'note_id', class_activity_ticks: 'session_id', capture_students: 'capture_id' }[t] ?? 'id', got = await ids(t, col); expect([t, got]).toEqual([t, t === 'ai_uses' ? '42501:' : (own as Record<string, number[]>)[t] ?? []]); }
  });
  it('a visitor cannot even ask', async () => { await w.as(null); for (const t of TABLES) expect([t, await w.call(`select count(*) from public.${t}`)]).toEqual([t, '42501:']); });
  it('with the access everything closes at once, also My teaching and Recordings, and it comes back with the access', async () => {
    const set = async (sql: string) => { await w.root(); await w.db.exec(`set session_replication_role = replica; update public.academy_staff set ${sql} where user_id='${coach}'; set session_replication_role = origin`); await w.as(coach); };
    await set('revoked_at=now()'); for (const t of ['class_reviews', 'class_notes', 'coach_reflections', 'captures', 'class_activity_ticks', 'class_note_skills']) expect(await w.call(`select count(*)::int from public.${t}`)).toBe(0); for (const f of [klass, child, teaching, recordings]) expect(await f()).toBe('42501:access');
    await set(`revoked_at=null`); expect(await ids('class_notes')).toHaveLength(6);
  });
  it('a coach who is given another class keeps reading what they wrote, and can no longer write for the old one', async () => {
    await w.root(); await w.db.exec(`set session_replication_role = replica; update public.academy_staff set batch_ids='{${clay}}' where user_id='${coach}'; set session_replication_role = origin`); await w.as(coach); expect(await ids('class_notes')).toHaveLength(6); expect(await klass()).toHaveLength(3); expect(await w.fn('set_activity_done', { p_session: s9, p_activity: 'own:x', p_name: 'X', p_done: true })).toBe('42501:access');
  });
  it.each([owner, admin, coach, other, parent, null])('nobody writes a table directly (%s)', async u => {
    await w.as(u); for (const t of TABLES) for (const sql of [`insert into public.${t} default values`, `update public.${t} set academy_id = academy_id`, `delete from public.${t}`, `truncate public.${t}`]) expect([sql, await w.call(sql)]).toEqual([sql, '42501:']);
  });
  it('the private tables are closed to everybody, the server included', async () => { for (const go of [() => w.as(owner), () => w.as(null), () => w.server()]) { await go(); for (const t of ['kept_requests', 'picture_deletions']) expect(await w.call(`select count(*) from coach_private.${t}`)).toBe('42501:'); } });
});

describe('the functions', () => {
  it('each is a definer with an empty search path, closed to visitors; the server ones closed to the signed-in too', async () => {
    const all = await w.rows<{ name: string; def: boolean; path: string | null; anon: boolean; auth: boolean; srv: boolean }>(`select p.pronamespace::regnamespace || '.' || p.proname name, p.prosecdef def, p.proconfig::text path, has_function_privilege('anon', p.oid, 'execute') anon, has_function_privilege('authenticated', p.oid, 'execute') auth, has_function_privilege('service_role', p.oid, 'execute') srv
      from pg_proc p where p.proname in ('save_class_review','save_capture','change_capture','delete_class_review','delete_capture','set_activity_done','class_memory','student_memory','my_teaching','my_captures','ai_child_names','class_media_agreements','parent_media_choices','get_parent_media_choices','prepare_moment_picture','share_moment_picture','withdraw_moment_picture','reserve_ai_use','moment_pictures_to_delete','moment_picture_deleted') or p.proname like 'v66\\_%'`);
    const pub = all.filter(f => f.name.startsWith('public.')), server = ['public.reserve_ai_use', 'public.ai_child_names', 'public.moment_pictures_to_delete', 'public.moment_picture_deleted']; expect(pub).toHaveLength(20);
    for (const f of all) expect(f).toMatchObject({ path: '{"search_path=\\"\\""}', anon: false }); for (const f of pub) expect(f).toMatchObject({ def: true, auth: !server.includes(f.name) }); for (const f of pub.filter(x => server.includes(x.name))) expect(f.srv).toBe(true);
    const open = all.filter(f => !f.name.startsWith('public.') && f.auth).map(f => f.name); expect(open).toEqual(['coach_private.v66_my_academy_ids']); // the row rules need it; it answers only about the caller
  });
  it.each([['a parent', parent], ['the owner of another academy', rival], ['a coach who left', gone]])('%s is refused by every read', async (_, u) => { await w.as(u); for (const f of [klass, child, teaching, recordings]) expect(await f()).toBe('42501:access'); });
  it('a visitor is refused by every read', async () => { await w.as(null); for (const f of [klass, child, teaching, recordings]) expect(await f()).toMatch(/^42501:/); });
});

describe('deleting by someone who is no staff', () => {
  it.each([['a parent', parent], ['a coach who left', gone]])('%s gets one answer, whether the number exists or not, and leaves nothing behind', async (_, u) => {
    const kept = async () => { await w.root(); return Number((await w.rows('select count(*) n from coach_private.kept_requests'))[0].n); }, before = await kept(); await w.as(u);
    for (const n of [201, 401, 9901]) { expect(await w.fn('delete_class_review', { p_review: id(n) })).toBe('42501:access'); expect(await w.fn('delete_capture', { p_capture: id(n) })).toBe('42501:access'); }
    expect(await kept()).toBe(before);
  });
  it('also a coach whose access ends today cannot delete their own any more', async () => {
    await w.root(); await w.db.exec(`update public.academy_staff set revoked_at=now() where user_id='${coach}'`); await w.as(coach); expect(await w.fn('delete_class_review', { p_review: id(201) })).toBe('42501:access'); expect(await w.fn('delete_capture', { p_capture: id(9901) })).toBe('42501:access');
  });
});

describe('class_memory', () => {
  it('one row for a class date and coach, newest first, with waiting moments, skills, ticks and the coach\u2019s own lines', async () => {
    await w.as(coach); const r = await klass() as ClassMemoryRow[]; expect(r.map(x => [Number(x.session_id.slice(-2)), x.review?.id ? Number(x.review.id.slice(-3)) : null, x.mine])).toEqual([[41, null, true], [42, 202, true], [43, 201, true]]);
    expect(r[0]).toMatchObject({ batch_id: art, class_name: 'Little Artists', cancelled: false, coach_id: coach, coach_name: 'Fictional Person 3', reflections: [], done: [] }); expect(r[0].notes).toEqual([expect.objectContaining({ id: id(321), student: kabir, student_name: 'Kabir Sen', capture: id(401), source: 'moment', skills: [] })]);
    expect(r[1].review).toMatchObject({ revision: 1, mode: 'voice', aim: 'yes', topic: 'Shapes', course: 'drawing', course_month: 1, course_week: 2 }); expect(r[1].done).toEqual([{ key: 'own:beam walk', name: 'Beam walk' }]); expect(r[1].notes[0].skills).toEqual([{ pack: 'drawing', skill: 'Balance', value: 'up' }, { pack: 'drawing', skill: 'focus', value: 'up' }]); expect(r[1].reflections).toEqual([expect.objectContaining({ body: 'my own 202', theme: 'Timing' })]);
    expect(r[2].notes.map(n => n.worked)).toEqual([false, null, null]);
  });
  it('the owner sees the staff\u2019s reviews beside their own, and none of their My teaching lines', async () => {
    await w.as(owner); const r = await klass() as ClassMemoryRow[]; expect(r).toHaveLength(4); expect(r.filter(x => x.mine)).toHaveLength(1); for (const x of r) expect(x.reflections.length).toBe(x.mine ? 1 : 0); expect(JSON.stringify(r)).not.toMatch(/my own 20[12]|Slow down/);
    expect((await klass(null) as ClassMemoryRow[]).map(x => x.batch_id).filter(b => b === clay)).toHaveLength(1);
  });
  it('a line of My teaching that waits beside the owner\u2019s own moment of the same class stays the coach\u2019s (R-85)', async () => {
    await w.as(admin); expect(await w.fn('save_capture', { p_capture: { id: id(601), academy, session: s2, mode: 'text', purpose: 'me', title: 'T' }, p_lines: [], p_skills: [], p_reflections: [{ id: id(602), body: 'PRIVATE', source: 'wrote' }] })).toMatchObject({ state: 'waiting' });
    await w.as(owner); await w.fn('save_capture', { p_capture: { id: id(603), academy, session: s2, mode: 'text', purpose: 'class', title: 'T' }, p_lines: [L(604)], p_skills: [], p_reflections: [] }); const r = await klass() as ClassMemoryRow[]; expect(r.some(x => x.mine && x.session_id === s2)).toBe(true); expect(JSON.stringify(r)).not.toContain('PRIVATE'); await w.as(admin); expect(JSON.stringify(await klass())).toContain('PRIVATE');
  });
  it('a class date with a tick alone has a row, for its coach and the owner only, and never a second one', async () => {
    const tick = (p_session: string, p_done = true) => w.fn('set_activity_done', { p_session, p_activity: 'own:beam walk', p_name: 'Beam walk', p_done }), at = async (s = s2) => (await klass() as ClassMemoryRow[]).filter(x => x.session_id === s), done = [{ key: 'own:beam walk', name: 'Beam walk' }];
    await w.as(admin); expect(await tick(s2)).toBe(true); expect(await klass()).toEqual([expect.objectContaining({ session_id: s2, batch_id: art, coach_id: admin, mine: true, review: null, notes: [], reflections: [], done })]); expect(await klass(clay)).toEqual([]);
    await w.as(owner); expect((await at()).map(x => [x.coach_id, x.mine, x.done]).sort()).toEqual([[admin, false, done], [coach, false, []]].sort()); await w.as(coach); expect((await at()).map(x => x.coach_id)).toEqual([coach]);
    await tick(s2); await tick(s16); expect((await klass() as ClassMemoryRow[]).map(x => x.done)).toEqual([done, done, done]); // beside a waiting moment and beside a review: still one row each
    await w.as(admin); await w.fn('save_capture', { p_capture: { id: id(611), academy, session: s2, mode: 'text', purpose: 'me', title: 'T' }, p_lines: [], p_skills: [], p_reflections: [{ id: id(612), body: 'PRIVATE', source: 'wrote' }] }); expect((await at()).map(x => [x.reflections.length, x.done])).toEqual([[1, done]]);
    await w.as(owner); expect((await at()).filter(x => x.coach_id === admin).map(x => [x.reflections, x.done])).toEqual([[[], done]]); expect(JSON.stringify(await klass())).not.toContain('PRIVATE');
    await w.as(other); expect(await tick(c3)).toBe(true); expect(await klass(null)).toHaveLength(1); await w.as(admin); await tick(s2, false); expect((await at()).map(x => x.done)).toEqual([[]]); await w.as(owner); expect((await at()).map(x => x.coach_id)).toEqual([coach]);
  });
  it('an admin sees their own only, and a coach asks in vain for another class', async () => { await w.as(admin); expect(await klass()).toEqual([]); await w.as(coach); expect(await klass(clay)).toEqual([]); expect(await klass(art, null, 20, elsewhere)).toBe('42501:access'); });
  it('a class another one was joined into also shows the dates of the old one', async () => { await w.root(); await w.db.exec(`update public.batches set merged_into='${clay}', archived_at=now() where id='${art}'`); await w.as(owner); expect((await klass(clay) as ClassMemoryRow[]).map(x => x.batch_id)).toEqual([art, clay, art, art, art]); await w.as(coach); expect(await klass(art)).toHaveLength(3); });
  it('pages follow each other without a gap, and rows of one moment come together', async () => {
    await w.as(owner); const first = await klass(art, null, 2) as ClassMemoryRow[]; expect(first.map(x => Number(x.session_id.slice(-2)))).toEqual([41, 42, 42]); const next = await klass(art, first[2].starts_at, 2) as ClassMemoryRow[]; expect(next.map(x => Number(x.session_id.slice(-2)))).toEqual([43]); expect(await klass(art, next[0].starts_at, 2)).toEqual([]);
  });
  it('a page is at most 200 and at least 1', async () => { await w.as(coach); for (const n of [0, 201, -1]) expect(await klass(art, null, n)).toBe('22023:limit'); expect(await klass(art, null, null)).toHaveLength(3); expect(await klass(art, null, 200)).toHaveLength(3); });
});

describe('student_memory', () => {
  it('every line about the child, newest class first, and the exact words as they were said', async () => {
    await w.as(coach); const r = await child() as StudentMemoryRow[]; expect(r.map(x => [Number(x.note_id.slice(-3)), x.reviewed, x.mine])).toEqual([[321, false, true], [311, true, true], [302, true, true]]); expect(r[2]).toMatchObject({ class_name: 'Little Artists', quote: 'Mira and Kabir ran', skills: [{ pack: 'drawing', skill: 'Focus', value: 'work' }] });
    expect(await child(kabir, r[0].starts_at, 1)).toEqual([expect.objectContaining({ note_id: id(311) })]);
  });
  it('a child who left keeps their page; a child nobody mentioned has none; a child of another coach shows nothing', async () => { await w.as(coach); expect(await child(tara)).toHaveLength(1); expect(await child(mira)).toEqual([]); expect(await child(zoya)).toEqual([]); });
  it('the owner reads all coaches\u2019 lines about the child, another academy\u2019s child is refused', async () => { await w.as(owner); expect(await child()).toHaveLength(4); expect(await child(omar)).toBe('42501:access'); expect(await child(omar, null, 20, elsewhere)).toBe('42501:access'); });
});

describe('my_teaching', () => {
  it('only the caller\u2019s own lines, with the class they belong to', async () => {
    await w.as(coach); const r = await teaching() as MyTeachingRow[]; expect(r.map(x => x.body)).toEqual(['Slow down', 'my own 202', 'my own 201']); expect(r[0]).toMatchObject({ session_id: null, class_name: null, reviewed: false }); expect(r[1]).toMatchObject({ session_id: s9, batch_id: art, class_name: 'Little Artists', reviewed: true, theme: 'Timing' });
    expect((await teaching(r[1].at, 5) as MyTeachingRow[]).map(x => x.body)).toEqual(['my own 201']); await w.as(owner); expect((await teaching() as MyTeachingRow[]).map(x => x.body)).toEqual(['my own 203']); await w.as(admin); expect(await teaching()).toEqual([]);
  });
});

describe('my_captures', () => {
  it('only the caller\u2019s own recordings, with class and children', async () => {
    await w.as(coach); const r = await recordings() as CaptureOut[]; expect(r).toHaveLength(2); expect(r.find(x => x.id === id(401))).toMatchObject({ revision: 1, session_id: s2, class_name: 'Little Artists', starts_at: expect.any(String), students: [{ id: kabir, name: 'Kabir Sen' }], title: 'Green', words: 'Mixed green', points: [], with_ai: false, share: null }); expect(r.find(x => x.id === id(402))).toMatchObject({ session_id: null, students: [], purpose: 'me' });
    expect(JSON.stringify(r)).not.toMatch(/path|http/); for (const u of [owner, admin, other]) { await w.as(u); expect(await recordings()).toEqual([]); }
  });
});
