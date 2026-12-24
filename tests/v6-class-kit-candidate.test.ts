// V6-R-37: supabase/candidates/202612231830_v6_class_kit.sql on a DISPOSABLE in-memory database. Fictional data only.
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
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612070600_staff_coach_attendance_writes', '202612231830_v6_class_kit', '202612231830_v6_class_kit', '202612251100_v6_class_kit_checked', '202612251100_v6_class_kit_checked']) await db.exec(cand(f)); // each twice: applying it again changes nothing
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x'], [admin, 'a']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]); await db.query(`select public.grant_staff_role($1,'a@example.test','admin',null)`, [academy]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const save = (batch: string, items = "array['Helmets','guards']", have = 'true') => `select public.save_class_kit('${batch}', ${items}, ${have})`;
const read = (batch: string) => rows(`select item, have from public.class_kit where batch_id = '${batch}' order by item`);
describe('what kit a class has', () => {
  it('the owner and the class’s own coach answer it, and can change the answer', async () => {
    await as(owner); await db.query(save(batchA)); expect(await read(batchA)).toEqual([{ item: 'guards', have: true }, { item: 'helmets', have: true }]);
    await as(coach); await db.query(save(batchA, "array['helmets']", 'false')); expect(await read(batchA)).toEqual([{ item: 'guards', have: true }, { item: 'helmets', have: false }]);
  });
  it('nobody else: not a coach of another class, an admin, another academy or a visitor', async () => {
    await as(coach); expect(await code(save(batchB))).toBe('42501'); await as(admin); expect(await code(save(batchA))).toBe('42501');
    await as(otherOwner); expect(await code(save(batchA))).toBe('42501'); await as(null); expect(await code(save(batchA))).toBe('42501');
  });
  it('is read by the academy’s own people only, a coach for their classes only', async () => {
    await as(owner); await db.query(save(batchA)); await db.query(save(batchB)); await as(coach); expect([(await read(batchA)).length, (await read(batchB)).length]).toEqual([2, 0]);
    await as(admin); expect((await read(batchB)).length).toBe(2); await as(otherOwner); expect(await read(batchA)).toEqual([]); await as(null); expect(await code('select * from public.class_kit')).toBe('42501');
  });
  it('is written through the function only, and refuses what is no piece of kit', async () => {
    await as(owner); expect(await code(`insert into public.class_kit(batch_id, academy_id, item, have) values ('${batchA}','${academy}','helmets',true)`)).toBe('42501');
    for (const bad of ["array[]::text[]", 'null', "array['<b>']", "array[null]::text[]", "array(select 'item '||g from generate_series(1,13) g)"]) expect(await code(save(batchA, bad)), bad).toBe('22023'); expect(await code(save(batchA, undefined, 'null'))).toBe('22023');
  });
  it('an archived class takes no answer', async () => { await db.query(`update public.batches set archived_at = now() where id = '${batchA}'`); await as(owner); expect(await code(save(batchA))).toBe('42501'); });
});

// 202612251100: the answer says which answer the coach was looking at (QA-DEF-13563).
const checked = (batch: string, have: string, seen: string, items = "array['mats']") => `select public.save_class_kit_checked('${batch}', ${items}, ${have}, ${seen})`;
const mats = async () => (await rows(`select have, answered_by from public.class_kit where batch_id = '${batchA}' and item = 'mats'`))[0];
describe('an answer never goes over another one that was not seen', () => {
  it('the owner said "Not yet"; "Yes" from a plan left open from before is refused and the no stays', async () => {
    await as(owner); await db.query(checked(batchA, 'false', 'null')); await as(coach); expect(await code(checked(batchA, 'true', 'null'))).toBe('P0409'); expect(await mats()).toEqual({ have: false, answered_by: owner });
    await db.query(checked(batchA, 'true', 'false')); expect(await mats()).toEqual({ have: true, answered_by: coach }); // seen, then changed: as decided, the class's own coach may
    await as(owner); expect(await code(checked(batchA, 'false', 'null'))).toBe('P0409');
  });
  it('an answer taken for "yes" that is "no" by now is not touched, and one the coach saw but that is gone is asked again', async () => {
    await as(owner); await db.query(checked(batchA, 'false', 'null')); expect(await code(checked(batchA, 'true', 'true'))).toBe('P0409'); expect((await mats()).have).toBe(false);
    await db.exec('reset role'); await db.query('delete from public.class_kit'); await as(owner); expect(await code(checked(batchA, 'true', 'false'))).toBe('P0409'); expect(await mats()).toBeUndefined();
  });
  it('the same answer twice is no change over anybody: a tap whose reply was lost can be repeated', async () => { await as(owner); await db.query(checked(batchA, 'true', 'null')); expect(await code(checked(batchA, 'true', 'null'))).toBe(''); });
  it('several things in one answer: one of them answered meanwhile refuses all, whatever its capitals', async () => {
    await as(owner); await db.query(checked(batchA, 'false', 'null')); await as(coach); expect(await code(checked(batchA, 'true', 'null', "array['helmets',' Mats ']"))).toBe('P0409'); expect(await read(batchA)).toEqual([{ item: 'mats', have: false }]);
  });
  it('the same people and the same words as before: nobody else learns whether there is an answer', async () => {
    await as(owner); await db.query(checked(batchA, 'false', 'null')); for (const who of [admin, otherOwner, null]) { await as(who); expect(await code(checked(batchA, 'true', 'null'))).toBe('42501'); }
    await as(coach); expect(await code(checked(batchB, 'true', 'null'))).toBe('42501'); await as(owner); for (const bad of ['null', 'array[]::text[]', "array['<b>']"]) expect(await code(checked(batchA, 'true', 'null', bad)), bad).toBe('22023'); expect(await code(checked(batchA, 'null', 'null'))).toMatch(/^(22023|P0409)$/);
  });
});
