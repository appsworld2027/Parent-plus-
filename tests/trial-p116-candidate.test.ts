// P116 (7 Dec 2026): QA-DEF-5901 and the G6 re-review findings F1 and F2.
// Validates supabase/candidates/202612070300_trial_p116.sql on a DISPOSABLE in-memory database only. Fictional data only.
// F2 approach (recorded in the PR): PGlite is one connection, so a real two-session race cannot run here. Instead each test proves
// the lock is taken: SELECT ... FOR UPDATE stamps the locked batch row's xmax with the current transaction id. If a function
// stops locking the batch row, xmax stays 0 and the test fails. A second check reads the function source (pg_get_functiondef)
// and requires the batch lock to come BEFORE the seat count. Both were shown failing against a copy without the lock.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other] = [id(1), id(2)];
const [academy, academyB, batch, open, batchB, lockA, lockB, lockC] = [11, 12, 31, 32, 33, 34, 35, 36].map(id);
let db: PGlite;
const as = (u = coach) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, unknown>[];
const FILES = ['202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612070300_trial_p116'];

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of FILES) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c@example.test'], [other, 'o@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, academyB, other]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$2,'Fictional Pots',2)`, [batch, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Open Clay')`, [open, academy]); // capacity null = unlimited
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Other Academy')`, [batchB, academyB]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$3,'Fictional Lock A',5),($2,$3,'Fictional Lock B',null),($4,$3,'Fictional Lock C',5)`, [lockA, lockB, academy, lockC]);
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

let seq = 0;
const request = async (b: string, name: string, status = 'requested', extra = '') => {
  await db.exec('reset role'); seq += 1;
  const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status,proposed_time,created_at${extra ? ',' + extra.split('=')[0] : ''})
    values ('${b === batchB ? academyB : academy}','${b}','${name}','+91000000${String(seq).padStart(4, '0')}','${b === batchB ? other : coach}','${status}','Sat 4 pm',now() - interval '${100 - seq} minutes'${extra ? ',' + extra.split('=')[1] : ''}) returning id`);
  return r[0].id as string;
};
const accepted = async (b: string, name: string) => {
  const rid = await request(b, name); await as();
  await db.query(`select public.decide_trial_request('${rid}','accepted','')`); await db.query(`select public.log_seat_reply('${rid}','accepted')`);
  return rid;
};
// true when this transaction holds a row lock (or wrote) on the batch row
const batchLockedByMe = async (b: string) => { await db.exec('reset role'); return (await rows(`select (xmax::text = (txid_current() % 4294967296)::text) as mine from public.batches where id='${b}'`))[0].mine; };

describe('QA-DEF-5901 enrol into a batch without a capacity', () => {
  it('enrols an accepted trial when the batch has no capacity (no integer overflow)', async () => {
    const rid = await accepted(open, 'Fictional Meera');
    expect(await err(`select public.enrol_trial_child('${rid}','Fictional Parent')`)).toBe('');
    await db.exec('reset role');
    expect((await rows(`select status from public.trial_requests where id='${rid}'`))[0].status).toBe('enrolled');
  });
  it('enrols without a guardian name on an unlimited batch too', async () => {
    const rid = await accepted(open, 'Fictional Kabir');
    expect(await err(`select public.enrol_trial_child('${rid}','')`)).toBe('');
  });
  it('a full batch with a capacity still refuses (the fix does not open seats)', async () => {
    const a = await accepted(batch, 'Fictional A1'); await accepted(batch, 'Fictional A2');
    await db.exec('reset role'); const sid = id(300);
    await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Walk-in')`, [sid, academy]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, sid, batch]);
    await as(); expect(await err(`select public.enrol_trial_child('${a}','Fictional Parent')`)).toMatch(/No seat is free/);
  });
  it('the last held seat of a capped batch still enrols (QA-DEF-2410 kept)', async () => {
    const a = await accepted(batch, 'Fictional Last');
    expect(await err(`select public.enrol_trial_child('${a}','Fictional Parent')`)).toBe('');
  });
});

describe('F1 accepting a waitlisted request keeps oldest-first order', () => {
  it('refuses to accept a newer waitlisted request while an older one waits', async () => {
    const older = await request(open, 'Fictional Older', 'waitlisted', "waitlisted_at=now() - interval '2 days'");
    const newer = await request(open, 'Fictional Newer', 'waitlisted', "waitlisted_at=now() - interval '1 day'");
    await as();
    expect(await err(`select public.decide_trial_request('${newer}','accepted','')`)).toMatch(/oldest waiting family/i);
    expect(await err(`select public.decide_trial_request('${older}','accepted','')`)).toBe('');
  });
  it('refuses while another family holds an open seat offer', async () => {
    await request(open, 'Fictional Offered', 'waitlisted', "seat_offered_at=now()");
    await db.exec(`reset role; update public.trial_requests set hold_expires_at = now() + interval '1 day', waitlisted_at = now() - interval '3 days' where child_name='Fictional Offered'`);
    const next = await request(open, 'Fictional Next', 'waitlisted', "waitlisted_at=now() - interval '1 day'");
    await as();
    expect(await err(`select public.decide_trial_request('${next}','accepted','')`)).toMatch(/open offer/i);
  });
  it('the waitlisted request that was offered the seat can still be accepted', async () => {
    const offered = await request(open, 'Fictional Offered2', 'waitlisted', "seat_offered_at=now()");
    await request(open, 'Fictional Older2', 'waitlisted', "waitlisted_at=now() - interval '5 days'");
    await as();
    expect(await err(`select public.decide_trial_request('${offered}','accepted','')`)).toBe('');
  });
  it('a plain requested trial is accepted as before', async () => {
    await request(open, 'Fictional Waiting', 'waitlisted');
    const fresh = await request(open, 'Fictional Fresh'); await as();
    expect(await err(`select public.decide_trial_request('${fresh}','accepted','')`)).toBe('');
  });
  it('fails closed for another academy (C9)', async () => {
    const theirs = await request(batchB, 'Fictional Theirs', 'waitlisted'); await as();
    expect(await err(`select public.decide_trial_request('${theirs}','accepted','')`)).toMatch(/Not available/);
    expect(await err(`select public.offer_trial_seat('${theirs}')`)).toMatch(/Not available/);
  });
});

describe('F2 the batch row lock serialises seat decisions', () => {
  // Rows are created in a COMMITTED step first: inserting a trial request takes a foreign-key share lock on the batch row,
  // which would also stamp xmax. After the commit, only a lock taken by the function under test can make the probe true.
  const committed = async (b: string, name: string, status: string, extra = '') => { await db.exec('reset role; rollback'); const rid = await request(b, name, status, extra); await db.exec('reset role; begin'); return rid; };
  it('a fresh transaction holds no lock (the probe is not always true)', async () => {
    await committed(lockA, 'Fictional Probe', 'requested');
    expect(await batchLockedByMe(lockA)).toBe(false);
  });
  it('decide_trial_request locks the batch row', async () => {
    const rid = await committed(lockA, 'Fictional Lock1', 'requested'); await as();
    await db.query(`select public.decide_trial_request('${rid}','accepted','')`);
    expect(await batchLockedByMe(lockA)).toBe(true);
  });
  it('offer_trial_seat locks the batch row', async () => {
    const rid = await committed(lockB, 'Fictional Lock2', 'waitlisted'); await as();
    await db.query(`select public.offer_trial_seat('${rid}')`);
    expect(await batchLockedByMe(lockB)).toBe(true);
  });
  it('log_seat_reply locks the batch row', async () => {
    const rid = await committed(lockC, 'Fictional Lock3', 'accepted', "hold_expires_at=now() + interval '1 day'"); await as();
    await db.query(`select public.log_seat_reply('${rid}','accepted')`);
    expect(await batchLockedByMe(lockC)).toBe(true);
  });
  it('each function locks the batch before it counts seats or writes (source check)', async () => {
    for (const fn of ['decide_trial_request(uuid,text,text)', 'offer_trial_seat(uuid)', 'log_seat_reply(uuid,text)']) {
      const src = String((await rows(`select pg_get_functiondef('public.${fn}'::regprocedure) as d`))[0].d).replace(/\s+/g, ' ');
      const lock = src.search(/from public\.batches where id = r\.batch_id for update/);
      expect(lock, fn).toBeGreaterThan(0);
      const seat = src.search(/trial_seats_free|update public\.trial_requests/);
      expect(lock, fn).toBeLessThan(seat);
    }
  });
});
