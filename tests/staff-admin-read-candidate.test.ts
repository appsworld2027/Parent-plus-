// P119 task 2 (C9): a staff member with the Admin role reads the whole academy, as the capability matrix implies (roster_view,
// attendance, fees_view, message_parents, trials_manage), and nothing outside it. Writes stay owner-only.
// Validates supabase/candidates/202612070330_staff_admin_read.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MATRIX, can } from '../src/staff/roles';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, otherOwner] = [1, 2, 3, 4].map(id);
const [academy, foreign, batchA, batchB, batchF] = [11, 12, 31, 32, 33].map(id);
const [s1, s2, sF] = [21, 22, 24].map(id);
const [sessA, obsA, obsDraft, inv, invF] = [51, 61, 63, 71, 72].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const col = async (sql: string, c = 'id') => ((await db.query(sql)).rows as Record<string, string>[]).map(r => r[c]).sort();
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202612070330_staff_admin_read']) await db.exec(cand(f));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o@example.test'], [admin, 'a@example.test'], [coach, 'c@example.test'], [otherOwner, 'x@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Clay',150000),($3,$2,'Fictional Chess',90000),($4,$5,'Fictional Other',10000)`, [batchA, academy, batchB, batchF, foreign]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Tara'),($3,$2,'Fictional Ravi'),($4,$5,'Fictional Far')`, [s1, academy, s2, sF, foreign]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-30),($1,$4,$5,current_date-30),($6,$7,$8,current_date-30)`, [academy, s1, batchA, s2, batchB, foreign, sF, batchF]);
  await db.query(`insert into public.student_contacts(academy_id,student_id,name,phone) values ($1,$2,'Fictional Tara Parent','+910000000001'),($1,$3,'Fictional Ravi Parent','+910000000002'),($4,$5,'Fictional Far Parent','+910000000009')`, [academy, s1, s2, foreign, sF]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now(),now()+interval '1 hour')`, [sessA, academy, batchA]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'present')`, [academy, sessA, s1, batchA]);
  const obs = `insert into public.observations(id,academy_id,author_id,batch_id,status,note,audience,recorded_at) values ($1,$2,$3,$4,$5,$6,'student',$7)`;
  await db.query(obs, [obsA, academy, owner, batchA, 'recorded', 'Fictional recorded A', new Date().toISOString()]);
  await db.query(obs, [obsDraft, academy, owner, batchA, 'draft', 'Fictional owner draft', null]);
  const enr = async (s: string) => (await db.query<{ id: string }>(`select id from public.enrolments where student_id=$1`, [s])).rows[0].id;
  await db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by) values ($1,$2,$3,date_trunc('month',current_date)::date,current_date,150000,'Fictional Tara','Fictional Clay',$4)`, [inv, academy, await enr(s1), owner]);
  await db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by) values ($1,$2,$3,date_trunc('month',current_date)::date,current_date,10000,'Fictional Far','Fictional Other',$4)`, [invF, foreign, await enr(sF), otherOwner]);
  await db.query(`insert into public.student_safety_notes(student_id,academy_id,note,updated_by) values ($1,$2,'Fictional allergy',$3)`, [s2, academy, owner]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'a@example.test','admin','{}'::uuid[])`, [academy]);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('the matrix this access follows (src/staff/roles.ts)', () => {
  it('Admin has roster_view, attendance, fees_view, message_parents and trials_manage; not staff_admins_coaches or transfer_ownership', () => {
    expect(MATRIX.admin).toHaveLength(12);
    for (const c of ['roster_view', 'attendance_first', 'attendance_correct', 'fees_view', 'message_parents', 'trials_manage'] as const) expect(can('admin', c), c).toBe(true);
    expect(can('admin', 'staff_admins_coaches')).toBe(false);
    expect(can('admin', 'transfer_ownership')).toBe(false);
    expect(can('coach', 'fees_view')).toBe(false);
  });
});

describe('Admin-role staff reads the whole academy', () => {
  it('students, enrolments, contacts and families: every child of the academy (not the other academy)', async () => {
    await as(admin);
    expect(await col('select id from public.students')).toEqual([s1, s2].sort());
    expect(await col('select student_id from public.enrolments', 'student_id')).toEqual([s1, s2].sort());
    expect(await col('select name from public.student_contacts', 'name')).toEqual(['Fictional Ravi Parent', 'Fictional Tara Parent']);
    expect(await col(`select student_id from public.get_coach_families('${academy}')`, 'student_id')).toEqual([s1, s2].sort());
  });
  it('batches with the fee (fees_view), through the table and staff_batch_list', async () => {
    await as(admin);
    expect((await db.query(`select id, monthly_fee_paise from public.batches order by name`)).rows).toEqual([{ id: batchB, monthly_fee_paise: 90000 }, { id: batchA, monthly_fee_paise: 150000 }]);
    expect(await col(`select id from public.staff_batch_list('${academy}')`)).toEqual([batchA, batchB].sort());
  });
  it('invoices of this academy only (fees_view)', async () => {
    await as(admin); expect(await col('select id from public.fee_invoices')).toEqual([inv]);
  });
  it('classes, attendance and recorded feedback; never the owner\'s unsent draft', async () => {
    await as(admin);
    expect(await col('select id from public.class_sessions')).toEqual([sessA]);
    expect(await col('select student_id from public.attendance', 'student_id')).toEqual([s1]);
    expect(await col('select id from public.observations')).toEqual([obsA]);
  });
  it('safety: flags (ids) yes, the note text no', async () => {
    await as(admin);
    expect(await col(`select public.student_safety_flags('${academy}') as id`)).toEqual([s2]);
    expect((await db.query('select note from public.student_safety_notes')).rows).toEqual([]);
  });
});

describe('fail closed (C9)', () => {
  it('the other academy stays closed to the admin', async () => {
    await as(admin);
    expect(await err(`select * from public.get_coach_families('${foreign}')`)).toMatch(/Academy unavailable/);
    expect(await err(`select * from public.staff_batch_list('${foreign}')`)).toMatch(/Academy unavailable/);
    expect(await col(`select id from public.fee_invoices where academy_id='${foreign}'`)).toEqual([]);
  });
  it('a revoked admin sees nothing', async () => {
    await db.exec(`update public.academy_staff set revoked_at = now() where user_id='${admin}'`);
    await as(admin);
    for (const t of ['batches', 'students', 'class_sessions', 'observations', 'fee_invoices']) expect(await col(`select id from public.${t}`), t).toEqual([]);
    expect(await err(`select * from public.get_coach_families('${academy}')`)).toMatch(/Academy unavailable/);
  });
  it('the Coach does not gain the Admin route: still no fee and only the assigned batch', async () => {
    await as(coach);
    expect((await db.query('select * from public.batches')).rows).toEqual([]);
    expect(await col('select id from public.fee_invoices')).toEqual([]);
    expect(await col('select id from public.students')).toEqual([s1]);
  });
  it('read only: the admin cannot add, change or remove a child, batch or invoice', async () => {
    await as(admin);
    expect(await err(`insert into public.students(academy_id,name) values ('${academy}','Fictional New')`)).not.toBe('');
    await err(`update public.students set name='Fictional Changed' where id='${s1}'`);
    await err(`update public.batches set monthly_fee_paise=1 where id='${batchA}'`);
    await err(`delete from public.student_contacts where student_id='${s1}'`);
    await db.exec('reset role');
    expect((await db.query(`select name from public.students where id='${s1}'`)).rows).toEqual([{ name: 'Fictional Tara' }]);
    expect((await db.query(`select monthly_fee_paise from public.batches where id='${batchA}'`)).rows).toEqual([{ monthly_fee_paise: 150000 }]);
    expect((await db.query(`select count(*)::int as n from public.student_contacts where student_id='${s1}'`)).rows).toEqual([{ n: 1 }]);
  });
  it('the owner keeps the whole academy (no regression)', async () => {
    await as(owner);
    expect(await col('select id from public.students')).toEqual([s1, s2].sort());
    expect(await col(`select public.student_safety_flags('${academy}') as id`)).toEqual([s2]);
  });
  it('the new policies are select-only', async () => {
    const p = (await db.query(`select distinct cmd from pg_policies where policyname = 'staff_admin_read'`)).rows;
    expect(p).toEqual([{ cmd: 'SELECT' }]);
  });
});
