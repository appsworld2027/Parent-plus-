// V7 S-27 (G7 finding MEDIUM, P98): the server withdraws an approved child card whenever the records of that month change,
// so withdrawal no longer depends on the coach app being open. Disposable in-memory Postgres (PGlite); fictional data only.
// Month = the academy's local month (academies.timezone), same as the app (monthKey). Other months and other children stay approved.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const coach = id(1);
const [academy, student, other, batch, enA, enB, nov, novLate, dec, obs] = [11, 21, 22, 31, 41, 42, 61, 62, 63, 71].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const status = async (s = student, month = '2026-11') => (await db.query<{ status: string }>('select status from public.child_cards where student_id=$1 and month=$2', [s, month])).rows[0]?.status;
const approve = (s = student, month = '2026-11') => db.query('select public.approve_child_card($1,$2,$3,$4,$5,$6)', [academy, s, month, 'sig-' + s.slice(-4) + month, '', 'Came to 1 of 1 recorded classes.']);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_teaching_path.sql', '202612061000_child_cards.sql', '202612061200_child_cards_withdraw_on_change.sql'])
    await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name,timezone) values ($1,$2,'Fictional Studio','Asia/Kolkata')`, [academy, coach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$3,'Ria Test'),($2,$3,'Dev Test')`, [student, other, academy]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Clay',250000)`, [batch, academy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$3,$4,$5,'2026-01-01'),($2,$3,$6,$5,'2026-01-01')`, [enA, enB, academy, student, batch, other]);
  // 30 Nov 20:00 UTC is 1 Dec 01:30 in India: that class belongs to the DECEMBER card.
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values
    ($1,$4,$5,'2026-11-11T11:30:00Z','2026-11-11T12:30:00Z'),($2,$4,$5,'2026-11-30T20:00:00Z','2026-11-30T21:00:00Z'),($3,$4,$5,'2026-12-03T11:30:00Z','2026-12-03T12:30:00Z')`, [nov, novLate, dec, academy, batch]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'present'),($1,$2,$5,$4,'present')`, [academy, nov, student, batch, other]);
  await db.query(`insert into public.observations(id,academy_id,author_id,batch_id,session_id,status,note,audience,recorded_at) values ($1,$2,$3,$4,$5,'recorded','Rolled a long coil.','student','2026-11-11T12:00:00Z')`, [obs, academy, coach, batch, nov]);
  await db.query(`insert into public.observation_recipients(academy_id,observation_id,student_id,batch_id) values ($1,$2,$3,$4)`, [academy, obs, student, batch]);
}, 120_000);
beforeEach(async () => { await db.exec('reset role; begin'); await as(coach); for (const [s, m] of [[student, '2026-11'], [other, '2026-11'], [student, '2026-12']]) await approve(s, m); await db.exec('reset role'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
afterAll(async () => { await db?.close(); });

describe('S-27 card withdrawn on the server when the month records change', () => {
  it('control: all three cards start approved', async () => {
    expect([await status(), await status(other), await status(student, '2026-12')]).toEqual(['approved', 'approved', 'approved']);
  });
  it('changing this child\'s November attendance withdraws only the November card of this child', async () => {
    await db.query(`update public.attendance set status='absent' where session_id=$1 and student_id=$2`, [nov, student]);
    expect([await status(), await status(other), await status(student, '2026-12')]).toEqual(['withdrawn', 'approved', 'approved']);
    expect((await db.query<{ w: boolean }>('select withdrawn_at is not null as w from public.child_cards where student_id=$1 and month=$2', [student, '2026-11'])).rows[0].w).toBe(true);
  });
  it('re-saving the same attendance status (no change) keeps the card approved', async () => {
    await db.query(`update public.attendance set status='present', updated_at=now() where session_id=$1 and student_id=$2`, [nov, student]);
    expect(await status()).toBe('approved');
  });
  it('new attendance in the academy\'s local month (1 Dec in India, 30 Nov UTC) withdraws the December card, not November', async () => {
    await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'late')`, [academy, novLate, student, batch]);
    expect([await status(), await status(student, '2026-12')]).toEqual(['approved', 'withdrawn']);
  });
  it('deleting attendance withdraws the card', async () => {
    await db.query('delete from public.attendance where session_id=$1 and student_id=$2', [nov, student]);
    expect(await status()).toBe('withdrawn');
  });
  it('editing a recorded note withdraws the card of every child the note is for, and nobody else', async () => {
    await db.query(`update public.observations set note='Rolled a long coil and a spiral.' where id=$1`, [obs]);
    expect([await status(), await status(other)]).toEqual(['withdrawn', 'approved']);
  });
  it('adding a child to a note withdraws that child\'s card', async () => {
    await db.query('insert into public.observation_recipients(academy_id,observation_id,student_id,batch_id) values ($1,$2,$3,$4)', [academy, obs, other, batch]);
    expect([await status(other), await status()]).toEqual(['withdrawn', 'approved']);
  });
  it('removing a child from a note withdraws that child\'s card', async () => {
    await db.query('delete from public.observation_recipients where observation_id=$1 and student_id=$2', [obs, student]);
    expect(await status()).toBe('withdrawn');
  });
  it('the coach approves again after a change and the card is approved once more (one row per month)', async () => {
    await db.query(`update public.attendance set status='absent' where session_id=$1 and student_id=$2`, [nov, student]);
    await as(coach); await db.query('select public.approve_child_card($1,$2,$3,$4,$5,$6)', [academy, student, '2026-11', 'sig-new', '', 'Came to 0 of 1 recorded classes.']); await db.exec('reset role');
    expect(await status()).toBe('approved');
    expect((await db.query('select 1 from public.child_cards where student_id=$1 and month=$2', [student, '2026-11'])).rows.length).toBe(1);
  });
  it('the trigger helper cannot be called by a signed-in user (no direct withdraw path)', async () => {
    await db.exec('savepoint p'); await as(coach);
    await expect(db.query(`select coach_private.withdraw_child_card_for($1,$2,now())`, [academy, student])).rejects.toMatchObject({ code: '42501' });
    await db.exec('rollback to savepoint p; reset role');
  });
});

describe('S-27 / S-06 approve_child_card refuses promise wording in the card body as well (G7 LOW)', () => {
  it('a body that promises an outcome is refused with 22023 and nothing is stored', async () => {
    await db.exec('savepoint p'); await as(coach);
    await expect(db.query('select public.approve_child_card($1,$2,$3,$4,$5,$6)', [academy, other, '2026-10', 'sig-x', '', 'Dev will master the wheel by age 6.'])).rejects.toMatchObject({ code: '22023' });
    await db.exec('rollback to savepoint p; reset role');
    expect(await status(other, '2026-10')).toBeUndefined();
  });
  it('control: a neutral body is approved', async () => {
    await as(coach);
    await db.query('select public.approve_child_card($1,$2,$3,$4,$5,$6)', [academy, other, '2026-10', 'sig-y', '', 'Came to 2 of 2 recorded classes.']);
    await db.exec('reset role');
    expect(await status(other, '2026-10')).toBe('approved');
  });
});
