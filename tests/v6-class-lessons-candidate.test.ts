// supabase/candidates/202612250300_v6_class_lessons.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner, admin] = [1, 2, 3, 4].map(id);
const [academy, foreign, batchA, batchB, batchF] = [11, 12, 31, 32, 33].map(id);
const [s1, s2, s3] = [51, 52, 53].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const code = async (q: string) => { await db.exec('savepoint s'); try { await db.query(q); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202611290034_teaching_path', '202612161100_fb16_s3_coach_profile']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612070600_staff_coach_attendance_writes', '202612231830_v6_class_kit', '202612231835_v6_class_ages', '202612231840_v6_class_teaching', '202612141820_session_plans', '202612250300_v6_class_lessons', '202612250300_v6_class_lessons']) await db.exec(cand(f)); // the last one twice: applying it again changes nothing
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x'], [admin, 'a']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]); await db.query(`select public.grant_staff_role($1,'a@example.test','admin',null)`, [academy]);
  await db.exec('reset role');
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F',array['drawing','chess']),($2,'M',array['phonetics'])`, [owner, coach]);
  const give = (batch: string, of: string, version: number, at: string, names: string[]) => db.query('insert into public.batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) values ($1,$2,$3,$4,$5,$6)', [of, batch, version, JSON.stringify(names.map(name => ({ name, when: 'Week 1', acts: [`${name} lesson`], signs: [] }))), of === academy ? owner : otherOwner, at]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now()-interval '3 days',now()-interval '3 days'+interval '1 hour'),($4,$2,$3,now()-interval '200 days',now()-interval '200 days'+interval '1 hour'),($5,$2,$6,now()+interval '1 day',now()+interval '25 hours')`, [s1, academy, batchA, s2, s3, batchB]);
  await give(batchA, academy, 1, '2026-12-01T00:00:00Z', ['Old']); await give(batchA, academy, 2, '2026-12-10T00:00:00Z', ['Lines', 'Paint']); await give(batchF, foreign, 1, '2026-12-06T00:00:00Z', ['Theirs']);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

/** The time a lesson was saved is checked on its own. */
const plain = (r: Record<string, unknown>): Record<string, unknown> => ({ ...r, taught: Object.fromEntries(Object.entries(r.taught as Record<string, { at?: string }>).map(([k, v]) => { const { at, ...rest } = v; expect(Math.abs(Date.now() - Date.parse(at!))).toBeLessThan(3_600_000); return [k, rest]; })) });
const read = async (of = academy) => (await rows(`select batch_id, first_class, course_from, months, taught from public.class_lessons('${of}') order by batch_id`)).map(plain);
const save = (session: string, batch: string, lesson: string) => db.query(`select public.save_session_plan($1,$2,'drawing','approved',$3)`, [batch, session, JSON.stringify({ pack: 'drawing', templateId: lesson, own: 'Private words about Fictional Asha' })]);
const month = (at: string, ...names: string[]) => ({ at, weeks: names.map(name => ({ name, lessons: [`${name} lesson`] })) });
describe('the months and the taught lessons of each class', () => {
  it('gives every approval in order, the first date and the saved lesson of each class date; owner, admin and the class’s own coach read the same', async () => {
    await as(coach); await save(s1, batchA, 'dr-lines'); const mine = await read(); await as(owner); await save(s3, batchB, 'dr-comic'); const all = await read(); await as(admin); expect(await read()).toEqual(all);
    expect(mine).toEqual([all[0]]); expect(all.map(r => r.batch_id)).toEqual([batchA, batchB]); const months = (all[0].months as { at: string; weeks: unknown }[]).map(m => ({ ...m, at: new Date(m.at).toISOString().slice(0, 10) })); expect(months).toEqual([month('2026-12-01', 'Old'), month('2026-12-10', 'Lines', 'Paint')]); expect(all[1].months).toEqual([]);
    expect(all[0].taught).toEqual({ [s1]: { pack: 'drawing', lesson: 'dr-lines' } }); expect(all[1].taught).toEqual({ [s3]: { pack: 'drawing', lesson: 'dr-comic' } }); expect(Date.now() - (all[0].first_class as Date).getTime()).toBeGreaterThan(199 * 86_400_000);
  });
  it('the class’s coach comes before the owner; a coach who left no longer counts', async () => {
    await as(owner); await save(s1, batchA, 'of-the-owner'); await as(coach); await save(s1, batchA, 'of-the-coach'); await as(owner); expect((await read())[0].taught).toEqual({ [s1]: { pack: 'drawing', lesson: 'of-the-coach' } });
    await db.exec(`reset role; update public.academy_staff set revoked_at = now() where user_id = '${coach}'`); await as(owner); const s1Is = async (lesson: string) => expect(((await read())[0].taught as Record<string, unknown>)[s1]).toEqual({ pack: 'drawing', lesson }); await s1Is('of-the-owner'); await as(coach); expect(await read()).toEqual([]);
    await db.exec(`reset role; delete from public.session_plans where coach_id = '${owner}'`); await as(owner); await s1Is('of-the-coach'); // what was taught stays
  });
  it('a plan of a coach who left counts for no class to come', async () => {
    await db.exec(`reset role; update public.class_sessions set starts_at = now() + interval '2 days', ends_at = now() + interval '49 hours' where id = '${s1}'`); await as(coach); await save(s1, batchA, 'of-the-coach'); await db.exec(`reset role; update public.academy_staff set revoked_at = now() where user_id = '${coach}'`); await as(owner); expect((await read())[0].taught).toEqual({});
  });
  it('two coaches on one class each read their own saved lesson, the owner theirs', async () => {
    await as(owner); await db.query(`select public.grant_staff_role($1,'x@example.test','coach',array[$2]::uuid[])`, [academy, batchA]); await as(coach); await save(s1, batchA, 'first-coach'); await as(otherOwner); await save(s1, batchA, 'second-coach');
    const mine = async () => ((await read())[0].taught as Record<string, { lesson: string }>)[s1].lesson; expect(await mine()).toBe('second-coach'); await as(coach); expect(await mine()).toBe('first-coach');
  });
  it('the first date after the approval is given; an archived class is left out; a visitor has no right to the function', async () => {
    await as(owner); const [a] = await read(); expect(Date.now() - (a.course_from as Date).getTime()).toBeLessThan(4 * 86_400_000); expect((await read())[1].course_from).toBeNull(); await db.exec(`reset role; update public.batches set archived_at = now() where id = '${batchB}'`); await as(owner); expect((await read()).map(r => r.batch_id)).toEqual([batchA]);
    await db.exec('reset role'); expect((await rows(`select has_function_privilege('anon', 'public.class_lessons(uuid)', 'execute') as may`))[0].may).toBe(false);
  });
  it('never gives the coach’s own words, and old class dates are left out', async () => { await as(owner); await save(s1, batchA, 'dr-lines'); await save(s2, batchA, 'dr-old'); const got = JSON.stringify(await read()); expect(got).not.toContain('Private words'); expect(got).not.toContain('Asha'); expect(got).not.toContain('dr-old'); });
  it('another academy sees nothing of this one, a visitor may not ask, and the tables stay as closed as they were', async () => {
    await as(owner); await save(s1, batchA, 'dr-lines'); expect(await read(foreign)).toEqual([]); await as(otherOwner); expect(await read()).toEqual([]); await as(null); expect(await code(`select * from public.class_lessons('${academy}')`)).toBe('42501');
    await as(coach); expect(await rows('select id from public.batch_teaching_paths')).toEqual([]); expect(await rows('select id from public.session_plans')).toEqual([]);
  });
});
