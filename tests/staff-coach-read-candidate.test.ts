// P116 item 1 (QA-DEF-5805, QA-DEF-1507; C9): a staff member with the Coach role sees the batches they are assigned to, and
// the children and families of those batches only. No fees, no other batch, no other academy, no unsent drafts of others.
// Validates supabase/candidates/202612070320_staff_coach_read.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner, admin] = [1, 2, 3, 4].map(id);
const [academy, foreign, batchA, batchB, batchF] = [11, 12, 31, 32, 33].map(id);
const [s1, s2, sOld, sF, sArch, sFut] = [21, 22, 23, 24, 25, 26].map(id);
const batchArch = id(34); const sessArch = id(53);
const [sessA, sessB, obsA, obsB, obsDraft, obsCoachDraft, inv] = [51, 52, 61, 62, 63, 64, 71].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const col = async (sql: string, c = 'id') => ((await db.query(sql)).rows as Record<string, string>[]).map(r => r[c]).sort();
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o@example.test'], [coach, 'c@example.test'], [otherOwner, 'x@example.test'], [admin, 'a@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay Juniors'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Tara'),($3,$2,'Fictional Ravi'),($4,$2,'Fictional Old'),($5,$6,'Fictional Far')`, [s1, academy, s2, sOld, sF, foreign]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ($1,$2,$3,current_date-30,null),($1,$4,$5,current_date-30,null),($1,$6,$3,current_date-60,current_date-10),($7,$8,$9,current_date-30,null)`, [academy, s1, batchA, s2, batchB, sOld, foreign, sF, batchF]);
  await db.query(`insert into public.student_contacts(academy_id,student_id,name,phone) values ($1,$2,'Fictional Tara Parent','+910000000001'),($1,$3,'Fictional Ravi Parent','+910000000002'),($1,$4,'Fictional Old Parent','+910000000003')`, [academy, s1, s2, sOld]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now(),now()+interval '1 hour'),($4,$2,$5,now(),now()+interval '1 hour')`, [sessA, academy, batchA, sessB, batchB]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'present'),($1,$5,$6,$7,'absent')`, [academy, sessA, s1, batchA, sessB, s2, batchB]);
  const obs = `insert into public.observations(id,academy_id,author_id,batch_id,status,note,audience,recorded_at) values ($1,$2,$3,$4,$5,$6,'student',$7)`;
  await db.query(obs, [obsA, academy, owner, batchA, 'recorded', 'Fictional recorded A', new Date().toISOString()]);
  await db.query(obs, [obsB, academy, owner, batchB, 'recorded', 'Fictional recorded B', new Date().toISOString()]);
  await db.query(obs, [obsDraft, academy, owner, batchA, 'draft', 'Fictional owner draft A', null]);
  await db.query(obs, [obsCoachDraft, academy, coach, batchA, 'draft', 'Fictional coach draft A', null]);
  await db.query(`insert into public.observation_recipients(observation_id,academy_id,batch_id,student_id) values ($1,$2,$3,$4),($5,$2,$6,$7),($8,$2,$3,$4)`, [obsA, academy, batchA, s1, obsB, batchB, s2, obsDraft]);
  // P119 (review of #410): an archived child, a future-start enrolment and an archived assigned batch, plus a real fee on the batch.
  await db.query(`update public.batches set monthly_fee_paise = 150000 where id = $1`, [batchA]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Archived Batch',90000)`, [batchArch, academy]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$3,'Fictional Archived Child'),($2,$3,'Fictional Future Child')`, [sArch, sFut, academy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ($1,$2,$3,current_date-30,null),($1,$4,$3,current_date+10,null)`, [academy, sArch, batchA, sFut]);
  await db.query(`insert into public.student_contacts(academy_id,student_id,name,phone,email) values ($1,$2,'Fictional Archived Parent','+910000000004','archived.parent@example.test'),($1,$3,'Fictional Future Parent','+910000000005',null)`, [academy, sArch, sFut]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now(),now()+interval '1 hour')`, [sessArch, academy, batchArch]);
  const enr = (await db.query<{ id: string }>(`select id from public.enrolments where student_id=$1`, [s1])).rows[0].id;
  await db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by) values ($1,$2,$3,date_trunc('month',current_date)::date,current_date,50000,'Fictional Tara','Fictional Clay Juniors',$4)`, [inv, academy, enr, owner]);
  await db.query(`insert into public.student_safety_notes(student_id,academy_id,note,updated_by) values ($1,$3,'Fictional allergy',$4),($2,$3,'Fictional inhaler',$4)`, [s1, s2, academy, owner]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2,$3]::uuid[])`, [academy, batchA, batchArch]);
  await db.query(`select public.grant_staff_role($1,'a@example.test','admin','{}'::uuid[])`, [academy]);
  await db.exec('reset role');
  await db.query(`update public.batches set archived_at = now() where id = $1`, [batchArch]);
  await db.query(`update public.students set archived_at = now() where id = $1`, [sArch]);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('Coach-role staff sees the assigned batch only', () => {
  it('batches: the assigned live batch through staff_batch_list (id, name, room, instructor), not other batches, archived batches or academies', async () => {
    await as(coach);
    expect(await col(`select id from public.staff_batch_list('${academy}')`)).toEqual([batchA]);
    expect(await err(`select * from public.staff_batch_list('${foreign}')`)).toMatch(/Academy unavailable/);
  });
  it('students and enrolments: children currently in the assigned batch only (not ended, not other batches)', async () => {
    await as(coach);
    expect(await col('select id from public.students')).toEqual([s1]);
    expect(await col('select student_id from public.enrolments', 'student_id')).toEqual([s1]);
  });
  it('families: contacts of those children only', async () => {
    await as(coach); expect(await col('select name from public.student_contacts', 'name')).toEqual(['Fictional Tara Parent']);
  });
  it('classes and attendance of the assigned batch only', async () => {
    await as(coach);
    expect(await col('select id from public.class_sessions')).toEqual([sessA]);
    expect(await col('select student_id from public.attendance', 'student_id')).toEqual([s1]);
  });
  it('feedback: recorded notes of the assigned batch and the coach\'s own drafts; never another author\'s draft', async () => {
    await as(coach);
    expect(await col('select id from public.observations')).toEqual([obsA, obsCoachDraft].sort());
    expect(await col('select observation_id from public.observation_recipients', 'observation_id')).toEqual([obsA]);
  });
  it('no fees', async () => {
    await as(coach); expect(await col('select id from public.fee_invoices')).toEqual([]);
  });
  it('the batch fee is unreadable by every route: table select, staff_batch_list and any public view (review HIGH)', async () => {
    await as(coach);
    expect((await db.query(`select monthly_fee_paise from public.batches where id = '${batchA}'`)).rows).toEqual([]);
    expect((await db.query(`select * from public.batches`)).rows).toEqual([]);
    const cols = (await db.query(`select * from public.staff_batch_list('${academy}')`)).fields.map(f => f.name).sort();
    expect(cols).toEqual(['id', 'instructor', 'name', 'room']);
    await db.exec('reset role');
    const views = (await db.query<{ v: string }>(`select distinct table_name as v from information_schema.columns where table_schema = 'public' and column_name in ('monthly_fee_paise','amount_paise','fee_paise') and table_name in (select table_name from information_schema.views where table_schema = 'public')`)).rows.map(r => r.v);
    await as(coach);
    for (const v of views) expect((await db.query(`select * from public.${v}`)).rows, v).toEqual([]);
    await db.exec('reset role');
    expect((await db.query(`select count(*)::int as n from pg_policies where tablename = 'batches' and policyname like 'staff_coach%'`)).rows).toEqual([{ n: 0 }]);
  });
  it('an archived child is hidden with its family phone and email (review MEDIUM)', async () => {
    await as(coach);
    expect(await col('select id from public.students')).not.toContain(sArch);
    expect(await col('select student_id from public.enrolments', 'student_id')).not.toContain(sArch);
    expect(await col('select student_id from public.student_contacts', 'student_id')).not.toContain(sArch);
    expect((await db.query(`select phone, email from public.student_contacts where student_id = '${sArch}'`)).rows).toEqual([]);
    expect(await col(`select student_id from public.get_coach_families('${academy}')`, 'student_id')).not.toContain(sArch);
  });
  it('a future-start enrolment is hidden until it starts (review LOW, decision: hide)', async () => {
    await as(coach);
    expect(await col('select id from public.students')).not.toContain(sFut);
    expect(await col('select student_id from public.enrolments', 'student_id')).not.toContain(sFut);
    expect(await col('select student_id from public.student_contacts', 'student_id')).not.toContain(sFut);
  });
  it('an archived assigned batch and its classes are hidden (review LOW, decision: hide)', async () => {
    await as(coach);
    expect(await col(`select id from public.staff_batch_list('${academy}')`)).not.toContain(batchArch);
    expect(await col('select id from public.class_sessions')).not.toContain(sessArch);
  });
  it('get_coach_families lists the assigned batch\'s children only', async () => {
    await as(coach); expect(await col(`select student_id from public.get_coach_families('${academy}')`, 'student_id')).toEqual([s1]);
  });
  it('student_safety_flags returns the assigned batch\'s flagged children only (ids, no text)', async () => {
    await as(coach); expect(await col(`select public.student_safety_flags('${academy}') as id`)).toEqual([s1]);
  });
});

describe('fail closed (C9)', () => {
  it('another academy stays closed to the coach', async () => {
    await as(coach);
    expect(await err(`select * from public.get_coach_families('${foreign}')`)).toMatch(/Academy unavailable/);
    expect(await err(`select public.student_safety_flags('${foreign}')`)).toMatch(/Not available/);
    expect(await col(`select id from public.students where academy_id='${foreign}'`)).toEqual([]);
  });
  it('a revoked coach sees nothing', async () => {
    await db.exec(`update public.academy_staff set revoked_at = now() where user_id='${coach}'`);
    await as(coach);
    expect(await err(`select * from public.staff_batch_list('${academy}')`)).toMatch(/Academy unavailable/);
    for (const t of ['batches', 'students', 'class_sessions', 'observations']) expect(await col(`select id from public.${t}`), t).toEqual([]);
    expect(await col('select student_id from public.enrolments', 'student_id')).toEqual([]);
    expect(await err(`select * from public.get_coach_families('${academy}')`)).toMatch(/Academy unavailable/);
  });
  it('the read access is read-only: the coach cannot add or change a child, batch or enrolment', async () => {
    await as(coach);
    expect(await err(`insert into public.students(academy_id,name) values ('${academy}','Fictional New')`)).not.toBe('');
    await err(`update public.students set name='Fictional Changed' where id='${s1}'`); // refused or no row: either way unchanged
    await err(`update public.batches set name='Fictional Changed' where id='${batchA}'`);
    await err(`update public.student_contacts set name='Fictional Changed' where student_id='${s1}'`);
    await db.exec('reset role');
    expect((await db.query(`select name from public.students where id='${s1}'`)).rows).toEqual([{ name: 'Fictional Tara' }]);
    expect((await db.query(`select name from public.batches where id='${batchA}'`)).rows).toEqual([{ name: 'Fictional Clay Juniors' }]);
  });
  it('a stranger with no grant sees nothing of the academy', async () => {
    await as(otherOwner);
    expect(await col(`select id from public.students where academy_id='${academy}'`)).toEqual([]);
    expect(await err(`select * from public.get_coach_families('${academy}')`)).toMatch(/Academy unavailable/);
  });
  it('the owner keeps the whole academy (no regression)', async () => {
    await as(owner);
    expect(await col('select id from public.students')).toEqual([s1, s2, sOld, sArch, sFut].sort());
    expect(await col(`select student_id from public.get_coach_families('${academy}')`, 'student_id')).toEqual([s1, s2, sOld, sFut].sort());
    expect((await db.query(`select monthly_fee_paise from public.batches where id = '${batchA}'`)).rows).toEqual([{ monthly_fee_paise: 150000 }]);
    expect(await col(`select id from public.staff_batch_list('${academy}')`)).toEqual([batchA, batchB].sort());
  });
  it('the new policies are select-only', async () => {
    await db.exec('reset role');
    const p = (await db.query(`select distinct cmd from pg_policies where policyname = 'staff_coach_read'`)).rows;
    expect(p).toEqual([{ cmd: 'SELECT' }]);
  });
});
