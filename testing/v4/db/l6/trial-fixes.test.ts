// V6 / lane L6 (P69): fixes from the first independent G6 review (P66). Candidate 202612051540 on a DISPOSABLE in-memory database only.
// S-09 T1 pack wording, S-09 T5 archived batch, S-10 pack 08 status model (Proposed, Cancelled), S-11 never merge by name (even when the phone matches).
// Fictional data only. Expectations come from the PM pack (05-scenarios, 08-rules-states-data, prototype v4 A.tr), not from the code.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other] = [1, 4].map(id);
const [academy, foreign, batch, batchB] = [11, 12, 31, 32].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const admin = () => db.exec('reset role');
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
let seq = 0;
const mk = async (name: string, o: { b?: string; status?: string; phone?: string } = {}) => { await admin(); const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status,created_at) values ('${academy}','${o.b ?? batch}','${name}','${o.phone ?? `+9100000${String(++seq).padStart(5, '0')}`}','${coach}','${o.status ?? 'requested'}','2026-12-01T00:00:00Z') returning id`); return r[0].id as string; };
const st = async (rid: string) => { await admin(); return (await rows(`select status, hold_expires_at, proposal_expires_at, enrolled_student_id from public.trial_requests where id='${rid}'`))[0]; };
const propose = async (rid: string) => { await as(coach); return err(`select public.propose_trial_time('${rid}','Sat 4 pm')`); };
const decide = async (rid: string, d: string) => { await as(coach); return err(`select public.decide_trial_request('${rid}','${d}','')`); };
const enrolSeven = async () => { await admin(); for (let i = 1; i <= 7; i++) { const sid = id(100 + i); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [sid, academy, `Fictional Kid ${i}`]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-10)`, [academy, sid, batch]); } };
/** Every coach action on one request; returns those NOT refused. */
async function allowed(rid: string): Promise<string[]> {
  const out: string[] = []; await as(coach);
  for (const [n, sql] of [['accept', `select public.decide_trial_request('${rid}','accepted','')`], ['decline', `select public.decide_trial_request('${rid}','declined','')`], ['waitlist', `select public.decide_trial_request('${rid}','waitlisted','')`], ['cancel', `select public.decide_trial_request('${rid}','cancelled','')`], ['propose', `select public.propose_trial_time('${rid}','Sun')`], ['offer', `select public.offer_trial_seat('${rid}')`], ['reply', `select public.log_seat_reply('${rid}','accepted')`], ['enrol', `select public.enrol_trial_child('${rid}','Parent')`], ['enrol-new', `select public.enrol_trial_child('${rid}','Parent',true)`]] as const) if ((await err(sql)) === '') out.push(n);
  return out;
}

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [other, 'o']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, foreign, other]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$2,'Pinch pots',8),($3,$2,'Open batch',null)`, [batch, academy, batchB]);
});
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('S-09 fixes', () => {
  it('S-09 T1 the second accept for the last seat is refused with the pack wording and stays open', async () => {
    await enrolSeven(); const a = await mk('Ria'), b = await mk('Aarav'); await propose(a); await propose(b);
    expect(await decide(a, 'accepted')).toBe('');
    expect(await decide(b, 'accepted')).toContain('The last place is taken. Propose another time.');
    expect((await st(b)).status).toBe('proposed'); expect((await st(b)).hold_expires_at).toBeNull();
  });
  it('S-09 T5 accept after the batch is archived is refused and holds nothing', async () => {
    const a = await mk('Ria'); await propose(a);
    await admin(); await db.exec(`update public.batches set archived_at=now() where id='${batch}'`);
    expect(await decide(a, 'accepted')).toMatch(/Batch unavailable/);
    const row = await st(a); expect(row.status).toBe('proposed'); expect(row.hold_expires_at).toBeNull();
  });
});

describe('S-10 pack 08 status model: Requested, Proposed, Accepted, Declined, Expired, Cancelled, Enrolled', () => {
  it('S-10 T8 proposing a time moves Requested to Proposed with a 7 day reply window', async () => {
    const a = await mk('Ria'); expect(await propose(a)).toBe('');
    const row = await rows(`select status, extract(epoch from (proposal_expires_at-now()))/86400 as d from public.trial_requests where id='${a}'`);
    expect(row[0].status).toBe('proposed'); expect(Number(row[0].d)).toBeGreaterThan(6.99); expect(Number(row[0].d)).toBeLessThanOrEqual(7);
  });
  it('S-10 Proposed can be accepted (holds a seat 48 h) and re-proposing a new time keeps it Proposed', async () => {
    const a = await mk('Ria'); await propose(a); expect(await propose(a)).toBe(''); expect((await st(a)).status).toBe('proposed');
    expect(await decide(a, 'accepted')).toBe(''); const row = await st(a); expect(row.status).toBe('accepted'); expect(row.hold_expires_at).not.toBeNull(); expect(row.proposal_expires_at).toBeNull();
  });
  it('S-10 T9 Proposed with no reply expires: accept is refused and the swept status reads Expired', async () => {
    const a = await mk('Ria'); await propose(a);
    await admin(); await db.exec(`update public.trial_requests set proposal_expires_at=now()-interval '1 minute' where id='${a}'`);
    expect(await decide(a, 'accepted')).not.toBe('');
    await as(coach); await db.query(`select public.sweep_trial_requests('${academy}')`);
    expect((await st(a)).status).toBe('expired');
  });
  it('S-10 T7 Cancelled is a stored status: the coach cancels a Requested, Proposed or Accepted request, the hold is released at once', async () => {
    for (const from of ['requested', 'proposed', 'accepted']) {
      const a = await mk(`Kid ${from}`); if (from !== 'requested') await propose(a); if (from === 'accepted') expect(await decide(a, 'accepted')).toBe('');
      expect(await decide(a, 'cancelled'), from).toBe('');
      const row = await st(a); expect(row.status).toBe('cancelled'); expect(row.hold_expires_at).toBeNull();
    }
  });
  it('S-10 T7 Expired and Cancelled are closed: every action is refused and the row does not change', async () => {
    for (const s of ['expired', 'cancelled', 'declined', 'enrolled']) {
      const a = await mk(`Closed ${s}`, { status: s }); expect(await allowed(a), s).toEqual([]); expect((await st(a)).status).toBe(s);
    }
  });
  it('S-10 a cancelled hold returns the seat: the next family can be accepted', async () => {
    await enrolSeven(); const a = await mk('Ria'), b = await mk('Aarav'); await propose(a); await propose(b);
    expect(await decide(a, 'accepted')).toBe(''); expect(await decide(b, 'accepted')).not.toBe('');
    expect(await decide(a, 'cancelled')).toBe(''); expect(await decide(b, 'accepted')).toBe('');
  });
  it('S-10 another academy cannot cancel', async () => {
    const a = await mk('Ria'); await as(other); expect(await err(`select public.decide_trial_request('${a}','cancelled','')`)).toMatch(/Not available/);
    expect((await st(a)).status).toBe('requested');
  });
});

describe('S-11 never merge by name, even when the phone matches', () => {
  const P1 = '+910000000101';
  const child = async (n: number, name: string, phone: string) => { await admin(); const s = id(7000 + n); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, name]); await db.query(`insert into public.student_contacts(academy_id,student_id,name,phone,is_primary) values ($1,$2,'Fictional Parent',$3,true)`, [academy, s, phone]); return s; };
  const ready = async (name: string, phone: string) => { const r = await mk(name, { b: batchB, phone }); await propose(r); expect(await decide(r, 'accepted')).toBe(''); await as(coach); await db.query(`select public.log_seat_reply('${r}','accepted')`); return r; };
  const enrolledOn = async () => (await rows('select student_id from public.enrolments')).map(r => r.student_id as string);
  it('S-11 T2 same name and same phone: enrol is refused with the same-name warning; the existing child gets nothing', async () => {
    const first = await child(1, 'Aarav', P1); const r = await ready('Aarav', P1);
    await as(coach); expect(await err(`select public.enrol_trial_child('${r}','Fictional Parent')`)).toContain('A child named Aarav is already in your academy');
    await admin(); expect(await enrolledOn()).not.toContain(first); const row = await st(r); expect(row.status).toBe('accepted'); expect(row.enrolled_student_id).toBeNull();
  });
  it('S-11 T2 after the family confirms it is a different child, enrol creates a new record and leaves the first untouched', async () => {
    const first = await child(1, 'Aarav', P1); const r = await ready('Aarav', P1);
    await as(coach); expect(await err(`select public.enrol_trial_child('${r}','Fictional Parent',true)`)).toBe('');
    await admin(); const row = await st(r); expect(row.status).toBe('enrolled'); expect(row.enrolled_student_id).not.toBe(first);
    expect((await rows(`select count(*)::int n from public.students where name='Aarav'`))[0].n).toBe(2);
    expect(await enrolledOn()).toEqual([row.enrolled_student_id]);
  });
  it('S-11 T3 two same-name children on one phone stay refused without confirmation; confirmed, a third record is created (never a merge)', async () => {
    await child(1, 'Aarav', P1); await child(2, 'Aarav', P1); const r = await ready('Aarav', P1);
    await as(coach); expect(await err(`select public.enrol_trial_child('${r}','Fictional Parent')`)).toContain('More than one child matches');
    expect(await err(`select public.enrol_trial_child('${r}','Fictional Parent',true)`)).toBe('');
    await admin(); expect((await rows(`select count(*)::int n from public.students where name='Aarav'`))[0].n).toBe(3);
  });
  it('S-11 confirmation does not skip the other rules: no family yes means no enrolment', async () => {
    const r = await mk('Meher', { b: batchB }); await propose(r); await decide(r, 'accepted');
    await as(coach); expect(await err(`select public.enrol_trial_child('${r}','Fictional Parent',true)`)).toContain('Not ready to enrol');
  });
  it('S-11 the confirm path is coach-private: anon cannot execute it and another academy is refused', async () => {
    const r = await ready('Kiara', P1);
    await as(other); expect(await err(`select public.enrol_trial_child('${r}','X',true)`)).toMatch(/Not available/);
    await db.exec(`reset role; set role anon;`); expect(await err(`select public.enrol_trial_child('${r}','X',true)`)).toMatch(/permission denied/);
  });
});
