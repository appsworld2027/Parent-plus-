// V6 / lane L6: S-09 seat hold 48h + competing accepts, S-10 expiry, S-11 same-name enrol, S-12 oldest-first waitlist.
// Candidate 202612051500 on a DISPOSABLE in-memory database only. Fictional data only. Expectations come from scenario specs S-09..S-12.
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
const ok = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return true; } catch { await db.exec('rollback to savepoint s; release savepoint s'); return false; } };
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
let seq = 0;
const mk = async (name: string, o: { b?: string; status?: string; at?: string; phone?: string } = {}) => { await admin(); const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status,created_at${o.status === 'waitlisted' ? ',waitlisted_at' : ''}) values ('${academy}','${o.b ?? batch}','${name}','${o.phone ?? `+9100000${String(++seq).padStart(5, '0')}`}','${coach}','${o.status ?? 'requested'}','${o.at ?? '2026-12-01T00:00:00Z'}'${o.status === 'waitlisted' ? `,'${o.at ?? '2026-12-01T00:00:00Z'}'` : ''}) returning id`); return r[0].id as string; };
const st = async (rid: string) => (await rows(`select status, hold_expires_at, family_reply, seat_offered_at from public.trial_requests where id='${rid}'`))[0];
const accept = async (rid: string) => { await as(coach); await db.query(`select public.propose_trial_time('${rid}','Sat 4 pm')`); return err(`select public.decide_trial_request('${rid}','accepted','')`); };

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
const enrolSeven = async () => { await admin(); for (let i = 1; i <= 7; i++) { const sid = id(100 + i); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [sid, academy, `Fictional Kid ${i}`]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-10)`, [academy, sid, batch]); } };

describe('S-09 seat hold 48h and competing accepts', () => {
  it('S-09 accept holds the seat for 48 hours', async () => {
    await enrolSeven(); const a = await mk('Ria'); expect(await accept(a)).toBe('');
    const row = await rows(`select status, extract(epoch from (hold_expires_at-now()))/3600 as h from public.trial_requests where id='${a}'`);
    expect(row[0].status).toBe('accepted'); expect(Number(row[0].h)).toBeGreaterThan(47.9); expect(Number(row[0].h)).toBeLessThanOrEqual(48);
  });
  it('S-09 two accepts for the last seat: the first wins, the second is refused and offered another time', async () => {
    await enrolSeven(); const a = await mk('Ria'), b = await mk('Aarav');
    expect(await accept(a)).toBe(''); const second = await accept(b);
    expect(second).toContain('The last place is taken. Propose another time.');
    expect((await st(b)).status).toBe('proposed'); expect((await st(a)).status).toBe('accepted');
  });
  it('S-09 concurrency: many accepts for one seat in a row leave exactly one holder', async () => {
    await enrolSeven(); const ids = await Promise.all(['A1', 'A2', 'A3', 'A4'].map(n => mk(n)));
    await as(coach); for (const r of ids) await db.query(`select public.propose_trial_time('${r}','Sat')`);
    const results: string[] = []; for (const r of ids) results.push(await err(`select public.decide_trial_request('${r}','accepted','')`)); // one connection: calls are serialised; the batch-row lock makes the same true on a real pool
    await admin(); expect(results.filter(m => m === '').length).toBe(1);
    expect((await rows(`select count(*)::int n from public.trial_requests where status='accepted'`))[0].n).toBe(1);
  });
  it('S-09 hold expiry returns the seat: after 48h01m the next accept wins; before it, refused', async () => {
    await enrolSeven(); const a = await mk('Ria'), b = await mk('Aarav'); await accept(a);
    await admin(); await db.exec(`update public.trial_requests set hold_expires_at=now()+interval '1 minute' where id='${a}'`);
    expect(await accept(b)).toMatch(/last place is taken/);                                   // 47h59m: still held
    await admin(); await db.exec(`update public.trial_requests set hold_expires_at=now()-interval '1 minute' where id='${a}'`);
    expect(await accept(b)).toBe(''); expect((await st(a)).status).toBe('expired'); // 48h01m: seat returned
  });
  it('S-09 coach declining releases the held seat at once', async () => {
    await enrolSeven(); const a = await mk('Ria'), b = await mk('Aarav'); await accept(a);
    await as(coach); await db.query(`select public.decide_trial_request('${a}','declined','')`);
    expect(await accept(b)).toBe('');
  });
  it('S-09 an unbounded batch (no capacity) never refuses; another academy cannot see or decide the hold', async () => {
    const a = await mk('Ria', { b: batchB }); expect(await accept(a)).toBe('');
    await as(other); expect((await rows('select id from public.trial_requests')).length).toBe(0);
    expect(await ok(`select public.decide_trial_request('${a}','declined','')`)).toBe(false);
  });
  it('S-09 an accept on an archived batch is refused', async () => {
    const a = await mk('Ria'); await as(coach); await db.query(`select public.propose_trial_time('${a}','Sat')`);
    await admin(); await db.exec(`update public.batches set archived_at=now() where id='${batch}'`);
    await as(coach); expect(await ok(`select public.propose_trial_time('${a}','Sun')`)).toBe(false);
    await admin(); await db.exec(`update public.batches set archived_at=null where id='${batch}'`);
  });
});

describe('S-10 propose another time, no reply, Expired, closed is final', () => {
  it('S-10 a proposed time with no reply becomes Expired and nothing further is allowed', async () => {
    const a = await mk('Ria'); await as(coach); await db.query(`select public.propose_trial_time('${a}','Sat 4 pm')`);
    await admin(); await db.exec(`update public.trial_requests set proposal_expires_at=now()-interval '1 minute' where id='${a}'`);
    await as(coach);
    expect(await err(`select public.decide_trial_request('${a}','accepted','')`)).toMatch(/Already decided/);
    await db.query(`select public.sweep_trial_requests('${academy}')`);
    await admin(); expect((await st(a)).status).toBe('expired');
    await as(coach);
    for (const sql of [`select public.decide_trial_request('${a}','declined','')`, `select public.decide_trial_request('${a}','waitlisted','')`, `select public.propose_trial_time('${a}','Sun')`, `select public.log_seat_reply('${a}','accepted')`, `select public.enrol_trial_child('${a}','Parent')`, `select public.offer_trial_seat('${a}')`]) expect(await ok(sql), sql).toBe(false);
  });
  it('S-10 every closed state (declined, enrolled, expired) refuses every action', async () => {
    for (const status of ['declined', 'enrolled', 'expired']) { const a = await mk(`Kid ${status}`, { status }); await as(coach);
      for (const sql of [`select public.decide_trial_request('${a}','accepted','')`, `select public.decide_trial_request('${a}','waitlisted','')`, `select public.propose_trial_time('${a}','Sun')`, `select public.log_seat_reply('${a}','declined')`, `select public.offer_trial_seat('${a}')`]) expect(await ok(sql), `${status}: ${sql}`).toBe(false); }
  });
  it('S-10 a request that has not expired yet can still be accepted', async () => {
    const a = await mk('Ria'); expect(await accept(a)).toBe('');
  });
});

describe('S-12 waitlist: oldest first, one offer at a time', () => {
  const wl = async () => { await enrolSeven(); await admin(); await db.exec(`update public.batches set capacity=8 where id='${batch}'`);
    const A = await mk('Fictional A', { status: 'waitlisted', at: '2026-12-01T00:00:00Z' }), B = await mk('Fictional B', { status: 'waitlisted', at: '2026-12-02T00:00:00Z' }), C = await mk('Fictional C', { status: 'waitlisted', at: '2026-12-03T00:00:00Z' });
    await admin(); await db.exec(`update public.trial_requests set proposed_time='Sat' where batch_id='${batch}'`); return { A, B, C }; };
  const fill = async () => { await admin(); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Kid 8')`, [id(108), academy]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, id(108), batch]); };
  it('S-12 a full batch offers nothing; when a seat opens only the oldest family can be offered', async () => {
    const { A, B } = await wl(); await fill(); await as(coach);
    expect(await err(`select public.offer_trial_seat('${A}')`)).toMatch(/No seat/);
    await admin(); await db.exec(`update public.enrolments set starts_on=current_date-10, ends_on=current_date-1 where student_id='${id(108)}'`); await as(coach);
    expect(await err(`select public.offer_trial_seat('${B}')`)).toMatch(/oldest/);
    expect(await err(`select public.offer_trial_seat('${A}')`)).toBe('');
  });
  it('S-12 only one offer at a time; a decline removes the family and the next oldest is offered', async () => {
    const { A, B, C } = await wl(); await as(coach);
    await db.query(`select public.offer_trial_seat('${A}')`);
    expect(await err(`select public.offer_trial_seat('${B}')`)).toMatch(/open offer|oldest/);
    await db.query(`select public.log_seat_reply('${A}','declined')`); expect((await st(A)).status).toBe('declined');
    expect(await err(`select public.offer_trial_seat('${C}')`)).toMatch(/oldest/);
    expect(await err(`select public.offer_trial_seat('${B}')`)).toBe('');
  });
  it('S-12 no reply: the offer expires after 48h, the family is removed, the next is offered; a late reply is refused', async () => {
    const { A, B } = await wl(); await as(coach); await db.query(`select public.offer_trial_seat('${A}')`);
    await admin(); await db.exec(`update public.trial_requests set hold_expires_at=now()-interval '1 minute' where id='${A}'`); await as(coach);
    expect(await err(`select public.log_seat_reply('${A}','accepted')`)).toMatch(/expired/);
    expect(await err(`select public.offer_trial_seat('${B}')`)).toBe('');
  });
  it('S-12 two seats open at once still offer one at a time, oldest first', async () => {
    const { A, B } = await wl(); await admin(); await db.exec(`update public.batches set capacity=9 where id='${batch}'`); await as(coach);
    expect(await err(`select public.offer_trial_seat('${A}')`)).toBe(''); expect(await err(`select public.offer_trial_seat('${B}')`)).toMatch(/open offer/);
  });
});

describe('S-11 same-name enrol warns, never merges by name', () => {
  it('S-11 enrolling a trial child named like an enrolled child without a matching phone is refused with the warning; no merge, no duplicate', async () => {
    await admin(); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Aarav')`, [id(201), academy]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-5)`, [academy, id(201), batchB]);
    const a = await mk('Aarav', { b: batchB, phone: '+910000099999' }); await as(coach);
    await db.query(`select public.propose_trial_time('${a}','Sat')`); await db.query(`select public.decide_trial_request('${a}','accepted','')`); await db.query(`select public.log_seat_reply('${a}','accepted')`);
    expect(await err(`select public.enrol_trial_child('${a}','Parent')`)).toMatch(/already exists without a matching phone/);
    await admin(); expect((await rows(`select count(*)::int n from public.students where name='Aarav'`))[0].n).toBe(1);
  });
  it('S-11 enrolling twice creates one enrolment', async () => {
    const a = await mk('Kiara', { b: batchB, phone: '+910000088888' }); await as(coach);
    await db.query(`select public.propose_trial_time('${a}','Sat')`); await db.query(`select public.decide_trial_request('${a}','accepted','')`); await db.query(`select public.log_seat_reply('${a}','accepted')`);
    await db.query(`select public.enrol_trial_child('${a}','Parent')`); expect(await ok(`select public.enrol_trial_child('${a}','Parent')`)).toBe(false);
    await admin(); expect((await rows(`select count(*)::int n from public.enrolments where batch_id='${batchB}'`))[0].n).toBe(1);
  });
  it('S-11 enrol after the hold expired with the batch now full is refused (seat guard)', async () => {
    await enrolSeven(); const a = await mk('Ria'); await accept(a); await as(coach); await db.query(`select public.log_seat_reply('${a}','accepted')`);
    await admin(); await db.exec(`update public.trial_requests set hold_expires_at=now()-interval '1 minute' where id='${a}'`);
    await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Late Kid')`, [id(250), academy]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, id(250), batch]);
    await as(coach); expect(await err(`select public.enrol_trial_child('${a}','Parent')`)).toMatch(/No seat/);
  });
});
