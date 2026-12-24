// V6-R-37: supabase/candidates/202612231835_v6_class_ages.sql on a DISPOSABLE in-memory database. Fictional data only.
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
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612070600_staff_coach_attendance_writes', '202612231830_v6_class_kit', '202612231835_v6_class_ages', '202612231835_v6_class_ages', '202612251100_v6_class_kit_checked', '202612251100_v6_class_kit_checked']) await db.exec(cand(f)); // each twice: applying it again changes nothing
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x'], [admin, 'a']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]); await db.query(`select public.grant_staff_role($1,'a@example.test','admin',null)`, [academy]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const save = (batch: string, band = "'6-8'") => `select public.save_class_ages('${batch}', ${band})`;
const read = (batch: string) => rows(`select band from public.class_ages where batch_id = '${batch}'`);
describe('how old a class is, said once for the class', () => {
  it('the owner and the class’s own coach answer it, and can change the answer', async () => { await as(owner); await db.query(save(batchA)); await as(coach); await db.query(save(batchA, "'13+'")); expect(await read(batchA)).toEqual([{ band: '13+' }]); });
  it('nobody else: not a coach of another class, an admin, another academy or a visitor; an archived class takes none', async () => {
    await as(coach); expect(await code(save(batchB))).toBe('42501'); await as(admin); expect(await code(save(batchA))).toBe('42501'); await as(otherOwner); expect(await code(save(batchA))).toBe('42501'); await as(null); expect(await code(save(batchA))).toBe('42501');
    await db.exec(`reset role; update public.batches set archived_at = now() where id = '${batchA}'`); await as(owner); expect(await code(save(batchA))).toBe('42501');
  });
  it('is read by the academy’s own people only, a coach for their classes only', async () => {
    await as(owner); await db.query(save(batchA)); await db.query(save(batchB)); await as(coach); expect([(await read(batchA)).length, (await read(batchB)).length]).toEqual([1, 0]); await as(admin); expect((await read(batchB)).length).toBe(1);
    await as(otherOwner); expect(await read(batchA)).toEqual([]); await as(null); expect(await code('select * from public.class_ages')).toBe('42501');
  });
  it('is written through the function only, and takes the four age groups only', async () => {
    await as(owner); expect(await code(`insert into public.class_ages(batch_id, academy_id, band) values ('${batchA}','${academy}','6-8')`)).toBe('42501'); for (const bad of ["'5'", "''", 'null']) expect(await code(save(batchA, bad)), bad).toBe('22023');
  });
});

// 202612251100: the answer says which answer the coach was looking at (as QA-DEF-13563 for kit).
const checked = (batch: string, band: string, seen: string) => `select public.save_class_ages_checked('${batch}', ${band}, ${seen})`;
describe('an age group never goes over another one that was not seen', () => {
  it('the owner said 3 to 5; "13 and over" from a plan left open from before is refused; seen, it can be changed', async () => {
    await as(owner); await db.query(checked(batchA, "'3-5'", 'null')); await as(coach); for (const seen of ['null', "'6-8'"]) expect(await code(checked(batchA, "'13+'", seen))).toBe('P0409'); expect(await read(batchA)).toEqual([{ band: '3-5' }]);
    await db.query(checked(batchA, "'13+'", "'3-5'")); expect(await read(batchA)).toEqual([{ band: '13+' }]);
  });
  it('the same answer twice is no change over anybody; one that is gone is asked again', async () => {
    await as(owner); await db.query(checked(batchA, "'6-8'", 'null')); expect(await code(checked(batchA, "'6-8'", 'null'))).toBe(''); await db.exec('reset role'); await db.query('delete from public.class_ages'); await as(owner); expect(await code(checked(batchA, "'13+'", "'6-8'"))).toBe('P0409'); expect(await read(batchA)).toEqual([]);
  });
  it('the same people and age groups as before: nobody else learns whether there is an answer', async () => {
    await as(owner); await db.query(checked(batchA, "'6-8'", 'null')); for (const who of [admin, otherOwner, null]) { await as(who); expect(await code(checked(batchA, "'13+'", 'null'))).toBe('42501'); }
    await as(coach); expect(await code(checked(batchB, "'13+'", 'null'))).toBe('42501'); await as(owner); for (const bad of ["'5'", "''", 'null']) expect(await code(checked(batchA, bad, "'6-8'")), bad).toBe('22023');
  });
});

it('202612251200, once the new app is out: a page left open from before can no longer go over an unseen answer; the checked functions go on working', async () => {
  const oldKit = `select public.save_class_kit('${batchA}', array['mats'], true)`, newKit = `select public.save_class_kit_checked('${batchA}', array['mats'], false, null)`;
  await as(owner); expect([await code(save(batchA)), await code(oldKit)]).toEqual(['', '']); await db.exec('reset role; delete from public.class_ages; delete from public.class_kit'); for (let i = 0; i < 2; i++) await db.exec(cand('202612251200_v6_class_answers_old_closed'));
  for (const who of [owner, coach, null]) { await as(who); expect([await code(save(batchA)), await code(oldKit)]).toEqual(['42501', '42501']); }
  await as(coach); expect([await code(checked(batchA, "'6-8'", 'null')), await code(newKit)]).toEqual(['', '']); expect(await read(batchA)).toEqual([{ band: '6-8' }]); expect(await rows('select item, have from public.class_kit')).toEqual([{ item: 'mats', have: false }]);
});
