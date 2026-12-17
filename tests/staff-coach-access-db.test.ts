// P247 (QA-DEF-6345, QA-DEF-6346; C9, C10): staff coach access to feedback and safety notes. Setup copied from staff-coach-read-candidate.test.ts.
// Validates supabase/candidates/202612171200_staff_coach_access.sql on a DISPOSABLE in-memory database. Fictional data only.
// (setup below was P116 item 1, QA-DEF-5805, QA-DEF-1507; C9): a staff member with the Coach role sees the batches they are assigned to, and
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
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  await db.exec(cand('202612070330_staff_admin_read'));
  await db.exec(cand('202612171200_staff_coach_access'));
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


const save = (batch: string, recipients: string[], status = 'draft', obs = id(901), revision = 0, target = academy) =>
  `select id, author_id, status from public.save_observation('${target}','${obs}',${revision},'${batch}',null,'student','{${recipients.join(',')}}'::uuid[],'Fictional note','${status}')`;

describe('QA-DEF-6345: a coach-role staff member can write feedback for the assigned batch only', () => {
  it('saves a draft and a recorded note for a child in the assigned batch; the coach is the author', async () => {
    await as(coach);
    const r = (await db.query<{ author_id: string; status: string }>(save(batchA, [s1], 'draft'))).rows[0];
    expect(r).toMatchObject({ author_id: coach, status: 'draft' });
    expect((await db.query<{ status: string }>(save(batchA, [s1], 'recorded', id(901), 1))).rows[0].status).toBe('recorded');
  });
  it('NEGATIVE: a batch the coach is not assigned to is refused (fail closed)', async () => {
    await as(coach);
    expect(await err(save(batchB, [s2]))).toMatch(/Observation unavailable/);
  });
  it('NEGATIVE: another academy is refused', async () => {
    await as(coach);
    expect(await err(save(batchF, [s1], 'draft', id(902), 0, foreign))).toMatch(/Observation unavailable/);
  });
  it('NEGATIVE: a coach cannot overwrite a note written by the owner', async () => {
    await as(coach);
    expect(await err(save(batchA, [s1], 'draft', obsA, 1))).toMatch(/Observation unavailable/);
  });
  it('NEGATIVE: a child who is not in the chosen batch is refused', async () => {
    await as(coach);
    expect(await err(save(batchA, [s2]))).toMatch(/Selected students changed/);
  });
  it('NEGATIVE: after the grant is revoked the coach can no longer save', async () => {
    await db.exec('reset role'); await db.query(`update public.academy_staff set revoked_at = now() where user_id = $1`, [coach]);
    await as(coach);
    expect(await err(save(batchA, [s1]))).toMatch(/Observation unavailable/);
  });
  it('NEGATIVE: a stranger (owner of another academy) is refused', async () => {
    await as(otherOwner);
    expect(await err(save(batchA, [s1]))).toMatch(/Observation unavailable/);
  });
  it('an Admin can save feedback for any live batch of the academy (matrix: message_parents)', async () => {
    await as(admin);
    expect((await db.query<{ author_id: string }>(save(batchB, [s2]))).rows[0].author_id).toBe(admin);
  });
  it('the owner path is unchanged', async () => {
    await as(owner);
    expect((await db.query<{ author_id: string }>(save(batchA, [s1]))).rows[0].author_id).toBe(owner);
  });
});

describe('QA-DEF-6346: a coach sees the safety note of a child in the assigned batch only', () => {
  it('reads the note of an assigned child', async () => {
    await as(coach);
    expect(await col('select note from public.student_safety_notes', 'note')).toEqual(['Fictional allergy']);
  });
  it('NEGATIVE: not the note of a child in an unassigned batch (s2 has a note too)', async () => {
    await as(coach);
    expect(await col('select student_id from public.student_safety_notes', 'student_id')).not.toContain(s2);
  });
  it('NEGATIVE: not after the grant is revoked', async () => {
    await db.exec('reset role'); await db.query(`update public.academy_staff set revoked_at = now() where user_id = $1`, [coach]);
    await as(coach);
    expect(await col('select student_id from public.student_safety_notes', 'student_id')).toEqual([]);
  });
  it('NEGATIVE: a coach cannot write or clear a safety note (owner only)', async () => {
    await as(coach);
    expect(await err(`select public.save_student_safety_note('${s1}','x')`)).toMatch(/Not available/);
  });
  it('NEGATIVE: a stranger from another academy reads nothing', async () => {
    await as(otherOwner);
    expect(await col('select student_id from public.student_safety_notes', 'student_id')).toEqual([]);
  });
});

describe('stale-state code (P125 trap: PostgREST retries SQLSTATE 40001 and hangs about 125 s)', () => {
  it('the candidate raises P0409, never 40001, for "Observation changed; reload"', async () => {
    await as(owner);
    await db.query(save(batchA, [s1], 'draft', id(903), 0));
    await db.exec('savepoint st');
    await expect(db.query(save(batchA, [s1], 'draft', id(903), 5))).rejects.toMatchObject({ code: 'P0409' });
    await db.exec('rollback to savepoint st');
    expect(cand('202612171200_staff_coach_access')).not.toMatch(/errcode\s*=\s*'40001'/);
  });
});
