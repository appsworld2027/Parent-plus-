// P120 item 3 (C9): a Coach-role staff member marks and corrects attendance, and messages families, ONLY for their assigned live
// batches (src/staff/roles.ts MATRIX.coach: attendance_first, attendance_correct, message_parents; own batches only).
// Validates supabase/candidates/202612070600_staff_coach_attendance_writes.sql and 202612070610_staff_coach_announcements.sql on a
// DISPOSABLE in-memory database (PGlite). Fictional data only.
// Gate (same as staff_coach_batches): active staff row, role coach, not revoked, batch assigned, batch not archived, same academy.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MATRIX, can } from '../src/staff/roles';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, admin, otherOwner, coachElsewhere] = [1, 2, 3, 4, 5].map(id);
const [academy, foreign, batchA, batchB, batchF, batchArch] = [11, 12, 31, 32, 33, 34].map(id);
const [s1, s2, sF, sArch] = [21, 22, 24, 25].map(id);
const [sessA, sessB, sessF, sessArch] = [51, 52, 53, 54].map(id);
// P120_RED=1 runs this file WITHOUT the two new candidates, to show the tests fail on the current functions (TDD evidence).
const RED = process.env.P120_RED === '1';
let db: PGlite;
const ctx: Record<string, string> = {};
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, '.000Z');
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code ?? ''} ${(e as Error).message}`; } };
const mark = (sess: string, kid: string, status = 'present', rev = 0) => err('select public.save_class_attendance_checked($1,$2,$3,$4::jsonb)', [sess, rev, ctx[sess], JSON.stringify([{ student_id: kid, status }])]);
const marks = async (sess: string) => { await db.exec('reset role'); return (await db.query('select student_id, status from public.attendance where session_id=$1', [sess])).rows; };
const anns = async (b: string) => { await db.exec('reset role'); return Number((await db.query<{ n: number }>('select count(*)::int as n from public.batch_announcements where batch_id=$1', [b])).rows[0].n); };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  const cands = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path',
    '202611290040_coach_page', '202611290050_security_hardening', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent',
    '202612020010_enrolment_pause_resume', '202612051320_announcement_delivery', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit',
    '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070320_staff_coach_read', ...(RED ? [] : ['202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements'])];
  for (const f of cands) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [admin, 'a'], [otherOwner, 'x'], [coachElsewhere, 'e']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name,timezone) values ($1,$2,'Fictional A','Asia/Kolkata'),($3,$4,'Fictional B','Asia/Kolkata')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Clay',150000),($3,$2,'Fictional Chess',90000),($4,$5,'Fictional Other',10000),($6,$2,'Fictional Old',1000)`, [batchA, academy, batchB, batchF, foreign, batchArch]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Tara'),($3,$2,'Fictional Ravi'),($4,$5,'Fictional Far'),($6,$2,'Fictional Old Kid')`, [s1, academy, s2, sF, foreign, sArch]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$5,'2020-01-01'),($6,$7,$8,'2020-01-01'),($1,$9,$10,'2020-01-01')`, [academy, s1, batchA, s2, batchB, foreign, sF, batchF, sArch, batchArch]);
  const now = new Date(Date.now() - 60_000), end = new Date(now.getTime() + 3_600_000);
  for (const [sess, a, b, who] of [[sessA, academy, batchA, owner], [sessB, academy, batchB, owner], [sessF, foreign, batchF, otherOwner], [sessArch, academy, batchArch, owner]]) {
    await as(who); await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [a, sess, b, iso(now), iso(end), 'Room 1', 'scheduled']);
    ctx[sess] = `${b}|${iso(now)}|${iso(end)}|scheduled`;
  }
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2,$3]::uuid[])`, [academy, batchA, batchArch]);
  await db.query(`select public.grant_staff_role($1,'a@example.test','admin','{}'::uuid[])`, [academy]);
  await as(otherOwner);
  await db.query(`select public.grant_staff_role($1,'e@example.test','coach',array[$2]::uuid[])`, [foreign, batchF]);
  await db.exec('reset role');
  await db.query('update public.batches set archived_at = now() where id = $1', [batchArch]);
}, 120_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
afterAll(async () => { await db?.close(); });

describe('the matrix this write access follows', () => {
  it('Coach: attendance_first, attendance_correct, message_parents; never fees_edit or roster_edit', () => {
    for (const c of ['attendance_first', 'attendance_correct', 'message_parents'] as const) expect(can('coach', c), c).toBe(true);
    for (const c of ['fees_edit', 'fees_view', 'roster_edit'] as const) expect(can('coach', c), c).toBe(false);
    expect(MATRIX.coach).toHaveLength(5);
  });
});

describe('Coach attendance writes: assigned live batches only', () => {
  it('marks the assigned batch (revision 1), and the mark is stored like the owner\'s', async () => {
    await as(coach); expect(await mark(sessA, s1)).toBe('');
    expect(await marks(sessA)).toEqual([{ student_id: s1, status: 'present' }]);
  });
  it('corrects a saved mark with a reason (attendance_correct)', async () => {
    await as(owner); expect(await mark(sessA, s1, 'present')).toBe('');
    await as(coach);
    expect(await err('select public.correct_class_attendance($1,1,$2::jsonb,$3)', [sessA, JSON.stringify([{ student_id: s1, status: 'late' }]), 'Fictional arrived late'])).toBe('');
    expect(await marks(sessA)).toEqual([{ student_id: s1, status: 'late' }]);
  });
  it('refuses an unassigned batch of the same academy (42501) and stores nothing', async () => {
    await as(coach); expect(await mark(sessB, s2)).toMatch(/^42501 /);
    expect(await err('select public.correct_class_attendance($1,0,$2::jsonb,$3)', [sessB, JSON.stringify([{ student_id: s2, status: 'late' }]), 'Fictional'])).toMatch(/^42501 /);
    expect(await marks(sessB)).toEqual([]);
  });
  it('refuses another academy\'s class, even one with a batch the other academy assigned to a different coach', async () => {
    await as(coach); expect(await mark(sessF, sF)).toMatch(/^42501 /);
    await as(coachElsewhere); expect(await mark(sessA, s1)).toMatch(/^42501 /);
    expect(await marks(sessF)).toEqual([]); expect(await marks(sessA)).toEqual([]);
  });
  it('refuses an archived batch even though it is still in batch_ids', async () => {
    await as(coach); expect(await mark(sessArch, sArch)).toMatch(/^42501 /);
  });
  it('refuses a revoked coach', async () => {
    await db.exec(`update public.academy_staff set revoked_at = now() where user_id='${coach}'`);
    await as(coach); expect(await mark(sessA, s1)).toMatch(/^42501 /);
    expect(await marks(sessA)).toEqual([]);
  });
  it('an Admin gets no write here (Admin writes are a separate follow-up)', async () => {
    await as(admin); expect(await mark(sessA, s1)).toMatch(/^42501 /);
  });
  it('the owner path is unchanged (no regression)', async () => {
    await as(owner); expect(await mark(sessB, s2)).toBe('');
    expect(await marks(sessB)).toEqual([{ student_id: s2, status: 'present' }]);
  });
  it('the internal save functions stay closed to direct calls', async () => {
    await as(coach);
    expect(await err('select public.save_attendance($1,$2::jsonb)', [sessA, JSON.stringify([{ student_id: s1, status: 'present' }])])).toMatch(/^42501 /);
    expect(await err('select public.save_class_attendance($1,0,$2::jsonb)', [sessA, JSON.stringify([{ student_id: s1, status: 'present' }])])).toMatch(/^42501 /);
  });
});

describe('Coach messages: batch announcements to assigned live batches only', () => {
  it('posts and sends to the assigned batch, sharing the owner\'s rate limit', async () => {
    await as(coach);
    expect(await err(`select public.post_batch_announcement($1,'Fictional class moved to Room 2')`, [batchA])).toBe('');
    await as(coach);
    expect(await err(`select * from public.send_batch_announcement($1,'Fictional bring clay',gen_random_uuid())`, [batchA])).toBe('');
    expect(await anns(batchA)).toBe(2);
  });
  it('refuses an unassigned batch, another academy, an archived batch and a revoked coach', async () => {
    await as(coach);
    expect(await err(`select public.post_batch_announcement($1,'Fictional')`, [batchB])).toMatch(/^42501 /);
    expect(await err(`select * from public.send_batch_announcement($1,'Fictional',gen_random_uuid())`, [batchF])).toMatch(/^42501 /);
    expect(await err(`select public.post_batch_announcement($1,'Fictional')`, [batchArch])).toMatch(/^42501 /);
    await db.exec(`reset role; update public.academy_staff set revoked_at = now() where user_id='${coach}'`);
    await as(coach);
    expect(await err(`select public.post_batch_announcement($1,'Fictional again')`, [batchA])).toMatch(/^42501 /);
    expect(await anns(batchB) + await anns(batchF) + await anns(batchA)).toBe(0);
  });
});

describe('Coach still cannot write fees or the roster (no new route)', () => {
  it('fee, batch and roster writes stay refused', async () => {
    await as(coach);
    expect(await err(`update public.batches set monthly_fee_paise = 1 where id = $1`, [batchA])).toBeDefined();
    expect(await err(`insert into public.students(academy_id,name) values ($1,'Fictional New')`, [academy])).not.toBe('');
    expect(await err(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, s2, batchA])).not.toBe('');
    expect(await err(`select public.save_class_session($1,gen_random_uuid(),$2,now(),now()+interval '1 hour','R','scheduled')`, [academy, batchA])).not.toBe('');
    await db.exec('reset role');
    expect((await db.query(`select monthly_fee_paise from public.batches where id=$1`, [batchA])).rows).toEqual([{ monthly_fee_paise: 150000 }]);
    expect((await db.query(`select count(*)::int as n from public.enrolments where batch_id=$1`, [batchA])).rows).toEqual([{ n: 1 }]);
  });
});
