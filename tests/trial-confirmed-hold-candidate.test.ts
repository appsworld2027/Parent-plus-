// P121 (7 Dec 2026): G6 finding F3, founder decision 7 Dec ("Go ahead with all 5 Recommendation").
// A family-confirmed trial (status accepted or offered-waitlisted, family_reply accepted) keeps its seat until it is enrolled,
// declined or cancelled. Validates supabase/candidates/202612070700_trial_confirmed_hold.sql on a DISPOSABLE in-memory database only.
// Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other] = [id(1), id(2)];
const [academy, academyB, one, two, otherBatch] = [11, 12, 41, 42, 43].map(id);
let db: PGlite;
const as = (u = coach) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, unknown>[];
const FILES = ['202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612070300_trial_p116', '202612070700_trial_confirmed_hold'];

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of FILES) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c@example.test'], [other, 'o@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, academyB, other]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$3,'Fictional One Seat',1),($2,$3,'Fictional Two Seats',2)`, [one, two, academy]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$2,'Fictional Theirs',1)`, [otherBatch, academyB]);
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

let seq = 0;
/** Inserts a trial request as the database owner (fictional). `cols` adds extra column=value pairs. */
const request = async (b: string, name: string, status = 'requested', cols: Record<string, string> = {}) => {
  await db.exec('reset role'); seq += 1;
  const k = Object.keys(cols); const v = Object.values(cols);
  const owner = b === otherBatch ? [academyB, other] : [academy, coach];
  const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status,proposed_time,created_at${k.map(c => ',' + c).join('')})
    values ('${owner[0]}','${b}','${name}','+91000001${String(seq).padStart(4, '0')}','${owner[1]}','${status}','Sat 4 pm',now() - interval '${100 - seq} minutes'${v.map(x => ',' + x).join('')}) returning id`);
  return r[0].id as string;
};
const CONFIRMED_LATE = { family_reply: "'accepted'", hold_expires_at: "now() - interval '1 hour'", decided_at: "now() - interval '49 hours'" };
const free = async (b: string) => { await db.exec('reset role'); return (await rows(`select coach_private.trial_seats_free('${b}', null) as f`))[0].f; };
const statusOf = async (rid: string) => { await db.exec('reset role'); return (await rows(`select status from public.trial_requests where id='${rid}'`))[0].status; };

describe('F3 a family-confirmed trial keeps its seat after 48 hours', () => {
  it('G6 reproduction: capacity 1, A confirmed with hold 1 h ago; accepting B is refused and A still enrols', async () => {
    const a = await request(one, 'Fictional Asha', 'accepted', CONFIRMED_LATE);
    const b = await request(one, 'Fictional Bela');
    await as();
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('The last place is taken. Propose another time.');
    expect(await err(`select public.enrol_trial_child('${a}','Fictional Parent')`)).toBe('');
    expect(await statusOf(a)).toBe('enrolled');
  });
  it('the seat count still counts the confirmed request after a sweep', async () => {
    const a = await request(one, 'Fictional Chitra', 'accepted', CONFIRMED_LATE);
    await as(); expect(await err(`select public.sweep_trial_requests('${academy}')`)).toBe('');
    expect(await statusOf(a)).toBe('accepted');
    expect(await free(one)).toBe(0);
  });
  it('an offered waitlisted request the family confirmed also keeps its seat', async () => {
    await request(one, 'Fictional Dev', 'waitlisted', { ...CONFIRMED_LATE, seat_offered_at: "now() - interval '49 hours'" });
    const b = await request(one, 'Fictional Esha');
    await as();
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('The last place is taken. Propose another time.');
  });
  it('a two-seat batch with one confirmed late hold still has one seat to give', async () => {
    await request(two, 'Fictional Farah', 'accepted', CONFIRMED_LATE);
    const b = await request(two, 'Fictional Gita');
    await as();
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('');
  });
});

describe('F3 the seat comes back when the confirmed trial closes', () => {
  it('declining the confirmed request frees the seat for the next family', async () => {
    const a = await request(one, 'Fictional Hari', 'accepted', CONFIRMED_LATE);
    const b = await request(one, 'Fictional Isha');
    await as();
    expect(await err(`select public.decide_trial_request('${a}','declined','')`)).toBe('');
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('');
  });
  it('cancelling the confirmed request frees the seat for the next family', async () => {
    const a = await request(one, 'Fictional Jai', 'accepted', CONFIRMED_LATE);
    const b = await request(one, 'Fictional Kiran');
    await as();
    expect(await err(`select public.decide_trial_request('${a}','cancelled','')`)).toBe('');
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('');
  });
  it('once enrolled, the child counts as an enrolment, not twice', async () => {
    const a = await request(two, 'Fictional Lata', 'accepted', CONFIRMED_LATE);
    await as(); expect(await err(`select public.enrol_trial_child('${a}','Fictional Parent')`)).toBe('');
    expect(await free(two)).toBe(1);
  });
});

describe('F3 unanswered holds still expire after 48 hours (unchanged)', () => {
  it('an accepted hold with no family reply expires and the seat goes to the next family', async () => {
    const a = await request(one, 'Fictional Mira', 'accepted', { hold_expires_at: "now() - interval '1 hour'" });
    const b = await request(one, 'Fictional Neel');
    await as();
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('');
    expect(await statusOf(a)).toBe('expired');
  });
  it('a family that declined holds nothing', async () => {
    await request(one, 'Fictional Om', 'declined', { family_reply: "'declined'" });
    const b = await request(one, 'Fictional Pia');
    await as();
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('');
  });
  it('a live unanswered hold still takes the seat', async () => {
    await request(one, 'Fictional Ravi', 'accepted', { hold_expires_at: "now() + interval '10 hours'" });
    const b = await request(one, 'Fictional Sana');
    await as();
    expect(await err(`select public.decide_trial_request('${b}','accepted','')`)).toBe('The last place is taken. Propose another time.');
  });
});

describe('F3 access stays closed (C9)', () => {
  it('trial_seats_free is not callable by app users', async () => {
    await as(); expect(await err(`select coach_private.trial_seats_free('${one}', null)`)).toMatch(/permission denied/);
  });
  it('another academy cannot decide on this academy\'s confirmed request', async () => {
    const a = await request(one, 'Fictional Tara', 'accepted', CONFIRMED_LATE);
    await as(other); expect(await err(`select public.decide_trial_request('${a}','declined','')`)).toMatch(/Not available/);
  });
});
