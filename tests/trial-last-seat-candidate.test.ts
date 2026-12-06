// QA-DEF-2410: an accepted trial whose hold is the batch's last seat can be enrolled into that seat.
// Validates supabase/candidates/202612061300_trial_last_seat.sql on a DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const coach = id(1);
const [academy, batch] = [11, 31].map(id);
let db: PGlite;
const as = () => db.exec(`reset role; set request.jwt.claim.sub='${coach}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, unknown>[];
const FILES = ['202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes'];

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of [...FILES, '202612061300_trial_last_seat']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [coach, 'c@example.test']);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$2,'Fictional Pots',4)`, [batch, academy]);
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });
const fill = async (n: number) => { for (let i = 1; i <= n; i++) { const sid = id(100 + i); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [sid, academy, `Fictional Kid ${i}`]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-10)`, [academy, sid, batch]); } };
const accepted = async (name: string, phone: string) => {
  await db.exec('reset role');
  const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status) values ('${academy}','${batch}','${name}','${phone}','${coach}','requested') returning id`);
  const rid = r[0].id as string; await as();
  await db.query(`select public.propose_trial_time('${rid}','Sat 4 pm')`); await db.query(`select public.decide_trial_request('${rid}','accepted','')`); await db.query(`select public.log_seat_reply('${rid}','accepted')`);
  return rid;
};

describe('QA-DEF-2410 last seat', () => {
  it('enrols an accepted trial into the last seat its hold reserved (capacity 4, 3 enrolled)', async () => {
    await fill(3); const rid = await accepted('Fictional Ishita', '+910000000011');
    expect(await err(`select public.enrol_trial_child('${rid}','Fictional Parent')`)).toBe('');
    await db.exec('reset role');
    expect((await rows(`select status from public.trial_requests where id='${rid}'`))[0].status).toBe('enrolled');
    expect(Number((await rows(`select count(*) as n from public.enrolments where batch_id='${batch}'`))[0].n)).toBe(4);
  });
  it('still refuses when the batch is truly full (4 enrolled, the hold is not a real seat)', async () => {
    await fill(3); const rid = await accepted('Fictional Ishita', '+910000000011');
    await db.exec('reset role'); const sid = id(200); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Walk-in')`, [sid, academy]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, sid, batch]);
    await as(); expect(await err(`select public.enrol_trial_child('${rid}','Fictional Parent')`)).toMatch(/No seat is free/);
  });
  it('another live hold still blocks the last seat for a second request', async () => {
    await fill(2); const a = await accepted('Fictional A', '+910000000021'); const b = await accepted('Fictional B', '+910000000022');
    await db.exec('reset role'); const sid = id(201); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Walk-in')`, [sid, academy]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, sid, batch]);
    await as(); expect(await err(`select public.enrol_trial_child('${a}','Fictional Parent')`)).toMatch(/No seat is free/);
    void b;
  });
});
