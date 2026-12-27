// QA-DEF-13413: supabase/candidates/202612231840_v6_class_teaching.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner, admin] = [1, 2, 3, 4].map(id);
const [academy, foreign, batchA, batchB, batchF] = [11, 12, 31, 32, 33].map(id);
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
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612070600_staff_coach_attendance_writes', '202612231830_v6_class_kit', '202612231835_v6_class_ages', '202612231840_v6_class_teaching', '202612231840_v6_class_teaching']) await db.exec(cand(f)); // the last one twice: applying it again changes nothing
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x'], [admin, 'a']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]); await db.query(`select public.grant_staff_role($1,'a@example.test','admin',null)`, [academy]);
  await db.exec('reset role');
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F',array['drawing','chess']),($2,'M',array['phonetics'])`, [owner, coach]);
  const give = (batch: string, of: string, version: number, at: string, names: string[]) => db.query('insert into public.batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) values ($1,$2,$3,$4,$5,$6)', [of, batch, version, JSON.stringify(names.map(name => ({ name }))), of === academy ? owner : otherOwner, at]);
  await give(batchA, academy, 1, '2026-12-01T00:00:00Z', ['Old']); await give(batchA, academy, 2, '2026-12-10T00:00:00Z', ['Lines', 'Paint']); await give(batchF, foreign, 1, '2026-12-06T00:00:00Z', ['Theirs']);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const read = (of = academy) => rows(`select batch_id, started_at, weeks, kit, no_kit, subjects, ages from public.class_teaching('${of}') order by batch_id`);
const A = { batch_id: batchA, started_at: new Date('2026-12-01T00:00:00Z'), weeks: ['Lines', 'Paint'], kit: ['mats'], no_kit: ['cones'], subjects: ['phonetics'], ages: '9-12' }, B = { batch_id: batchB, started_at: null, weeks: null, kit: [], no_kit: [], subjects: ['drawing', 'chess'], ages: null };
describe('what each class is taught from', () => {
  beforeEach(async () => { await as(owner); await db.exec(`select public.save_class_kit('${batchA}', array['mats'], true); select public.save_class_kit('${batchA}', array['cones'], false); select public.save_class_ages('${batchA}', '9-12')`); });
  it('counts from the first course, names the weeks parents were given last and the kit it has; owner and admin see all, also a class without a course', async () => { expect(await read()).toEqual([A, B]); await as(admin); expect(await read()).toEqual([A, B]); });
  it('a coach who told no subject, or one who left, leaves the owner’s', async () => {
    await db.exec(`reset role; update public.coach_profile set expertise = '{}' where user_id = '${coach}'`); await as(owner); expect((await read())[0].subjects).toEqual(['drawing', 'chess']);
    await db.exec(`reset role; update public.coach_profile set expertise = array['phonetics'] where user_id = '${coach}'; update public.academy_staff set revoked_at = now() where user_id = '${coach}'`); await as(owner); expect((await read())[0].subjects).toEqual(['drawing', 'chess']);
  });
  it('an invited coach sees their own classes only', async () => { await as(coach); expect(await read()).toEqual([A]); });
  it('another academy sees nothing of this one, a visitor may not ask', async () => { await as(otherOwner); expect(await read()).toEqual([]); await as(owner); expect(await read(foreign)).toEqual([]); await as(null); expect(await code(`select * from public.class_teaching('${academy}')`)).toBe('42501'); });
  it('the table itself stays the owner’s', async () => { await as(coach); expect(await rows('select id from public.batch_teaching_paths')).toEqual([]); });
});
