// Coach Plus V6.6, QA-DEF-15108: a coach saves a class review or a moment, and a child in it has got a last day before the date of that class meanwhile. Nothing the coach said is lost.
// The rule of 202612281070: a child who had joined the class by its date may be named in the words about it, whatever their last day says now. Pictures, agreements and receivers ask as strictly as before.
// Disposable in-memory database with every live file, fictional data. Two calls at the same moment: testing/v6/p342/race-1070.mts.
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { academy, admin, art, clay, coach, dev, gone, id, kabir, mira, omar, other, owner, parent, parent2, rival, s2, s9, sqlOf, V66_FILES, v66World, zoya, type World } from './v66-database';

const NEW = '202612281070_v66_child_left_early', BEFORE = V66_FILES.filter(f => f !== NEW);
let w: World;
beforeAll(async () => { w = await v66World(BEFORE); await w.root(); await w.db.exec(sqlOf(NEW)); }, 120_000);
beforeEach(async () => { await w.db.exec('begin'); await w.as(coach); });
afterEach(async () => { await w.db.exec('rollback; reset role'); });
afterAll(async () => { await w?.db.close(); });

const [r1, r2, n1, n2, n3, m1, media] = [101, 102, 111, 112, 113, 131, 141].map(id);
const line = (more = {}) => ({ id: n1, section: 'class', body: 'We worked on shapes', source: 'said', ...more });
const about = (student: string, more = {}) => line({ id: n2, section: 'student', student, body: 'Held the line without help', ...more });
const save = (r = {}, lines: unknown = [line(), about(kabir)], at = 0) => w.fn('save_class_review', { p_review: { id: r1, session: s2, mode: 'voice', aim: 'yes', ...r }, p_lines: lines, p_skills: [], p_reflections: [], p_expected_revision: at });
const keep = (c = {}, lines: unknown = []) => w.fn('save_capture', { p_capture: { id: m1, academy, session: s2, mode: 'text', purpose: 'class', title: 'A moment', words: 'Mixed green', ...c }, p_lines: lines, p_skills: [], p_reflections: [] });
const notes = () => w.rows('select id, student_id, body, capture_id from public.class_notes order by id');
const count = async (t: string) => Number((await w.rows<{ n: number }>(`select count(*) n from ${t}`))[0].n);
/** As someone else, then the coach again. */
const by = async <T,>(who: string | null, f: () => Promise<T>) => { if (who) await w.as(who); else await w.root(); const r = await f(); await w.as(coach); return r; };
/** The owner puts the child's last day in art `days` days back, as the app does it. */
const lastDay = (child: string, days: number | null, batch = art) => by(owner, () => w.call(`select public.end_enrolment($1, $2, current_date - $3::int)`, [child, batch, days]));
const yes = (child: string) => by(owner, () => w.fn('record_coach_media_consent', { target_academy: academy, target_student: child, guardian_name: 'P', evidence_note: 'On paper', allow_photos: true, allow_videos: true, allow_parent_sharing: true }));

describe('a last day that was put back before the class', () => {
  it('the review is kept whole, with the line about that child', async () => {
    expect(await lastDay(kabir, 5)).toBe(true); expect(await save()).toMatchObject({ id: r1, revision: 1 });
    expect((await notes()).map(n => n.student_id)).toEqual([null, kabir]);
  });
  it('a review that was refused before this file goes through when the phone sends the very same request again', async () => {
    await lastDay(kabir, 5); await w.root(); await w.db.exec(sqlOf('202612281020_v66_class_notes_writes')); await w.as(coach);
    expect(await save()).toBe('22023:child'); expect(await count('public.class_reviews')).toBe(0);
    await w.root(); await w.db.exec(sqlOf(NEW)); await w.as(coach); expect(await save()).toMatchObject({ revision: 1 }); expect(await count('public.class_notes')).toBe(2);
  });
  it('the same request twice, the last day put back between them: one answer, nothing double', async () => {
    const first = await save(); await lastDay(kabir, 5); expect(await save()).toEqual(first); expect(await count('public.class_notes')).toBe(2); expect(await count('public.class_reviews')).toBe(1);
  });
  it('two phones: the second is told "changed" and can then add a line about that child', async () => {
    await save({}, [line()]); await lastDay(kabir, 5); expect(await save({ id: r2 }, [about(kabir)])).toBe('P0409:changed'); expect(await save({}, [about(kabir)], 1)).toMatchObject({ revision: 2 }); expect(await save({}, [about(kabir, { id: n3 })], 1)).toBe('P0409:changed'); expect(await count('public.class_notes')).toBe(2);
  });
  it('a line about another child can go over to them', async () => { await save({}, [about(mira)]); await lastDay(kabir, 5); expect(await save({}, [about(kabir)], 1)).toMatchObject({ revision: 2 }); expect((await notes())[0].student_id).toBe(kabir); });
  it('a moment in words waits for the review and joins it, also one recorded about that child alone', async () => {
    await lastDay(kabir, 5); expect(await keep({ purpose: 'student', students: [kabir] }, [about(kabir)])).toMatchObject({ state: 'waiting' }); expect(await w.rows('select student_id from public.capture_students')).toEqual([{ student_id: kabir }]);
    expect(await save({}, [line()])).toMatchObject({ joined: 1 }); expect(await count('public.class_notes')).toBe(2);
  });
  it('restored to the class: their days away do not take the words back out of reach', async () => {
    await lastDay(kabir, 5); expect(await by(owner, () => w.call('select public.add_batch_students($1,$2,$3)', [academy, art, [kabir]]))).toBe(1); expect(await w.rows('select away from public.enrolment_pauses')).toEqual([{ away: true }]);
    expect(await save()).toMatchObject({ revision: 1 });
  });
  it('archived as well, and the last day on the very first day', async () => {
    await by(null, () => w.db.exec(`set session_replication_role = replica; update public.enrolments set ends_on = starts_on where student_id = '${kabir}'; update public.students set archived_at = now() where id = '${kabir}'; set session_replication_role = origin`)); expect(await save()).toMatchObject({ revision: 1 });
  });
});

describe('who stays refused, and then nothing of the request is kept', () => {
  it.each([['who joined after that date', dev], ['of another class', zoya], ['of another academy', omar], ['nobody knows', id(777)]])('a child %s', async (_, child) => {
    expect(await save({}, [line(), about(child)])).toBe('22023:child'); expect(await keep({ students: [child] })).toBe('22023:child'); expect(await keep({}, [about(child)])).toBe('22023:child');
    for (const t of ['public.class_reviews', 'public.class_notes', 'public.captures', 'public.capture_students', 'coach_private.kept_requests']) expect([t, await count(t)]).toEqual([t, 0]);
  });
  it('a child who left another class early', async () => { await lastDay(zoya, 9, clay); expect(await save({}, [about(zoya)])).toBe('22023:child'); });
  it.each([['a coach of another class', other], ['a coach who left', gone], ['the owner of another academy', rival], ['a parent', parent2], ['a visitor', null]])('%s', async (_, who) => {
    await lastDay(kabir, 5); await w.as(who); expect(await save()).toBe(who ? '42501:access' : '42501:'); expect(await keep({ students: [kabir] })).toBe(who ? '42501:access' : '42501:');
  });
  it('an assistant who may only take attendance', async () => {
    await by(null, () => w.db.exec(`set session_replication_role = replica; delete from public.academy_staff where user_id = '${coach}'; insert into public.academy_assistants(academy_id, user_id, granted_by, expires_at) values ('${academy}', '${coach}', '${owner}', now() + interval '1 day'); set session_replication_role = origin`)); await lastDay(kabir, 5); expect(await save()).toBe('42501:access'); expect(await keep({ students: [kabir] }, [about(kabir)])).toBe('42501:access'); expect(await count('public.class_notes')).toBe(0);
  });
});

describe('pictures and agreements ask as strictly as before', () => {
  it('the list of agreements does not name that child', async () => { await yes(kabir); await lastDay(kabir, 5); expect((await w.rows(`select coach_private.v66_children(s) k from public.class_sessions s where id = '${s2}'`))[0].k).not.toContain(kabir); expect(await w.call(`select count(*)::int from public.class_media_agreements('${academy}','${s2}') where student_id = '${kabir}'`)).toBe(0); expect(await w.call(`select count(*)::int from public.class_media_agreements('${academy}','${s9}') where student_id = '${kabir}'`)).toBe(1); });
  it.each(['photo', 'video'])('a %s that shows them, or has a line about them, is refused with every agreement there', async mode => {
    await yes(kabir); await lastDay(kabir, 5); expect(await keep({ mode, students: [kabir] })).toBe('22023:child'); expect(await keep({ mode }, [about(kabir)])).toBe('22023:child'); expect(await count('public.captures')).toBe(0);
  });
  it('without an agreement the answer is the same as before, too', async () => { await lastDay(kabir, 5); expect(await keep({ mode: 'photo', students: [kabir] })).toBe('22023:child'); expect(await keep({ mode: 'photo', students: [mira] })).toBe('42501:agreement'); });
  it('a line of a photo that goes over to them keeps its words and loses the photo', async () => {
    await yes(mira); await yes(kabir); await keep({ mode: 'photo', students: [mira] }, [about(mira)]); await lastDay(kabir, 5); expect(await save({}, [about(kabir)])).toMatchObject({ revision: 1 });
    expect(await notes()).toMatchObject([{ student_id: kabir, capture_id: null }]); expect(await w.rows('select student_id from public.capture_students')).toEqual([{ student_id: mira }]);
  });
  it('a picture of them kept before cannot be shared any more', async () => {
    await yes(kabir); await w.as(owner); await keep({ mode: 'photo', students: [kabir] }); await lastDay(kabir, 5); await w.as(owner); expect(await w.fn('prepare_moment_picture', { p_capture: m1, p_media: media, p_student: kabir, p_bytes: 9 })).toBe('22023:child');
  });
  it('a recording in words about them can never become a picture', async () => { await yes(kabir); await lastDay(kabir, 5); await w.as(owner); await keep({ purpose: 'student', students: [kabir] }); expect(await w.fn('prepare_moment_picture', { p_capture: m1, p_media: media, p_student: kabir, p_bytes: 9 })).toBe('22023:form'); });
});

describe('who sees it', () => {
  it('the coach who said it and the owner; no parent, no other coach, and nothing on another child\u2019s page', async () => {
    await lastDay(kabir, 5); await save({}, [about(kabir)]); const page = (child: string) => w.call(`select count(*)::int from public.student_memory('${academy}','${child}',null,null)`);
    for (const who of [coach, owner]) { await w.as(who); expect([await page(kabir), await page(mira)]).toEqual([1, 0]); }
    for (const who of [other, admin]) { await w.as(who); expect(await page(kabir)).toBe(0); }
    for (const who of [parent, parent2, rival, gone]) { await w.as(who); expect(await page(kabir)).toBe('42501:access'); }
    for (const who of [other, admin, parent, parent2, rival, gone]) { await w.as(who); expect(await w.call('select count(*)::int from public.class_notes')).toBe(0); expect(await w.call('select count(*)::int from public.class_reviews')).toBe(0); }
    expect(await count('public.parent_feedback_handoffs')).toBe(0); expect(await count('public.observations')).toBe(0);
  });
});

describe('the file', () => {
  const FNS = `select p.oid::regprocedure::text f, md5(p.prosrc) || p.prosecdef || p.provolatile::text || coalesce(p.proconfig::text,'') || coalesce(p.proacl::text,'') || p.proowner || pg_get_function_arguments(p.oid) || pg_get_function_result(p.oid) v from pg_proc p where p.pronamespace in ('public'::regnamespace,'coach_private'::regnamespace) and p.prokind = 'f' order by 1`;
  const look = async () => new Map((await w.rows<{ f: string; v: string }>(FNS)).map(r => [r.f, r.v]));
  it('changes the text of two functions and adds one that nobody can call from outside; a second run changes nothing; the way back is exact', async () => {
    await w.db.exec('rollback'); await w.root(); const after = await look(), down = readFileSync(`supabase/candidates/${NEW}.down.txt`, 'utf8'); await w.db.exec(sqlOf(NEW)); expect(await look()).toEqual(after);
    await w.db.exec(down); const before = await look(); expect([...after].filter(([k, v]) => before.get(k) !== v).map(([k]) => k)).toEqual(['coach_private.v66_joined(class_sessions)', 'coach_private.v66_put_lines(uuid,class_sessions,uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'save_capture(jsonb,jsonb,jsonb,jsonb)']);
    for (const f of ['coach_private.v66_put_lines(uuid,class_sessions,uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'save_capture(jsonb,jsonb,jsonb,jsonb)']) expect(after.get(f)!.slice(32)).toBe(before.get(f)!.slice(32));
    const files = new Map(before); await w.db.exec(sqlOf('202612281020_v66_class_notes_writes')); expect(await look()).toEqual(files); // the way back gives the texts of 1020
    await w.db.exec(sqlOf(NEW)); expect(await look()).toEqual(after); for (const r of ['anon', 'authenticated', 'service_role']) expect(await w.rows(`select has_function_privilege('${r}', 'coach_private.v66_joined(public.class_sessions)', 'execute') x`)).toEqual([{ x: false }]); await w.db.exec('begin');
  });
  it.each(['coach_private.v66_put_lines(uuid,public.class_sessions,uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'public.save_capture(jsonb,jsonb,jsonb,jsonb)', 'coach_private.v66_children(public.class_sessions)'])('stops, whole, when %s is not the text it was written for', async f => {
    await w.root(); await w.db.exec(`do $x$ begin execute replace(pg_get_functiondef('${f}'::regprocedure), 'coalesce(', 'coalesce( '); end $x$`); await expect(w.db.exec(sqlOf(NEW))).rejects.toThrow(/1070.*nothing applied/);
  });
});
