// Validates supabase/candidates/202611300070_trial_enrolment.sql on a DISPOSABLE in-memory database only (TE-01..08).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id);
const [academy, otherAcademy, batch, batch2] = [11, 12, 31, 32].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const mk = async (name: string, b = batch, status?: string) => { await db.exec('reset role'); const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status) values ('${academy}','${b}','${name}','+910000000001','${coach}','${status ?? 'requested'}') returning id`); return r[0].id as string; };
const status = async (rid: string) => (await rows(`select status, proposed_time, family_reply, enrolled_student_id from public.trial_requests where id='${rid}'`))[0];

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290035_trial_requests.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611300070_trial_enrolment.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$2,'Fictional Batch Two')`, [batch, academy, batch2]);
});

describe('trial enrolment candidate', () => {
  it('TE-01 propose a time on an open request; status unchanged; nothing enrolled', async () => {
    const rid = await mk('Fictional One'); await as(coach);
    expect(await ok(`select public.propose_trial_time('${rid}','Saturday 4 pm')`)).toBe(true);
    expect(await status(rid)).toMatchObject({ status: 'requested', proposed_time: 'Saturday 4 pm' });
    expect((await rows('select count(*)::int n from public.students'))[0].n).toBe(0);
  });
  it('TE-02 blank or over-long proposal refused; declined request refuses a proposal', async () => {
    const rid = await mk('Fictional Two'); await as(coach);
    expect(await ok(`select public.propose_trial_time('${rid}','   ')`)).toBe(false);
    expect(await ok(`select public.propose_trial_time('${rid}','${'x'.repeat(121)}')`)).toBe(false);
    await ok(`select public.decide_trial_request('${rid}','declined','')`);
    expect(await ok(`select public.propose_trial_time('${rid}','Sunday')`)).toBe(false);
  });
  it('TE-03 seat offer only for waitlisted; reply logged once', async () => {
    const rid = await mk('Fictional Three'); await as(coach);
    expect(await ok(`select public.offer_trial_seat('${rid}')`)).toBe(false);
    await ok(`select public.decide_trial_request('${rid}','waitlisted','')`);
    expect(await ok(`select public.log_seat_reply('${rid}','accepted')`)).toBe(false); // no offer yet
    expect(await ok(`select public.offer_trial_seat('${rid}')`)).toBe(true);
    expect(await ok(`select public.log_seat_reply('${rid}','maybe')`)).toBe(false);
    expect(await ok(`select public.log_seat_reply('${rid}','accepted')`)).toBe(true);
    expect(await ok(`select public.log_seat_reply('${rid}','declined')`)).toBe(false);
    expect((await status(rid)).family_reply).toBe('accepted');
  });
  it('TE-03 review fix: a second offer is refused and cannot wipe an accepted reply; propose/offer refused on an archived batch', async () => {
    const rid = await mk('Fictional Reoffer', batch, 'waitlisted'); await as(coach);
    await ok(`select public.offer_trial_seat('${rid}')`); await ok(`select public.log_seat_reply('${rid}','accepted')`);
    expect(await ok(`select public.offer_trial_seat('${rid}')`)).toBe(false); expect((await status(rid)).family_reply).toBe('accepted');
    await db.exec('reset role'); await db.exec(`update public.batches set archived_at=now() where id='${batch2}'`);
    const a = await mk('Fictional Archived', batch2, 'waitlisted'); await as(coach);
    expect(await ok(`select public.propose_trial_time('${a}','Sat')`)).toBe(false); expect(await ok(`select public.offer_trial_seat('${a}')`)).toBe(false);
    await db.exec('reset role'); await db.exec(`update public.batches set archived_at=null where id='${batch2}'`);
  });
  it('TE-04 a declined seat offer closes the request as declined', async () => {
    const rid = await mk('Fictional Four', batch, 'waitlisted'); await as(coach);
    await ok(`select public.offer_trial_seat('${rid}')`); expect(await ok(`select public.log_seat_reply('${rid}','declined')`)).toBe(true);
    expect((await status(rid)).status).toBe('declined');
  });
  it('TE-05 enrol creates student, contact and enrolment atomically and marks enrolled', async () => {
    const rid = await mk('Fictional Five'); await as(coach); await ok(`select public.decide_trial_request('${rid}','accepted','')`);
    expect(await ok(`select public.enrol_trial_child('${rid}','Fictional Guardian')`)).toBe(true);
    const s = await status(rid); expect(s.status).toBe('enrolled'); expect(s.enrolled_student_id).toBeTruthy();
    expect((await rows(`select name from public.students where id='${s.enrolled_student_id}'`))[0].name).toBe('Fictional Five');
    expect((await rows(`select name, phone from public.student_contacts where student_id='${s.enrolled_student_id}'`))[0]).toEqual({ name: 'Fictional Guardian', phone: '+910000000001' });
    expect((await rows(`select count(*)::int n from public.enrolments where student_id='${s.enrolled_student_id}' and batch_id='${batch}'`))[0].n).toBe(1);
  });
  it('TE-05 a waitlisted request with an accepted seat offer can be enrolled; without a guardian name no contact is made', async () => {
    const rid = await mk('Fictional Six', batch, 'waitlisted'); await as(coach); await ok(`select public.offer_trial_seat('${rid}')`); await ok(`select public.log_seat_reply('${rid}','accepted')`);
    expect(await ok(`select public.enrol_trial_child('${rid}','')`)).toBe(true);
    const s = await status(rid); expect((await rows(`select count(*)::int n from public.student_contacts where student_id='${s.enrolled_student_id}'`))[0].n).toBe(0);
  });
  it('TE-06 double enrol, enrol of new/declined/unanswered-waitlist, and archived batch are refused; no duplicate student', async () => {
    const before = (await rows('select count(*)::int n from public.students'))[0].n;
    const done = (await rows(`select id from public.trial_requests where status='enrolled' limit 1`))[0].id;
    const fresh = await mk('Fictional Seven'); const dec = await mk('Fictional Eight', batch, 'declined'); const wl = await mk('Fictional Nine', batch, 'waitlisted');
    await as(coach);
    for (const r of [done, fresh, dec, wl]) expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(false);
    const arch = await mk('Fictional Ten', batch2, 'accepted'); await db.exec(`reset role; update public.batches set archived_at=now() where id='${batch2}'`); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${arch}','G')`)).toBe(false);
    await db.exec('reset role'); expect((await rows('select count(*)::int n from public.students'))[0].n).toBe(before);
  });
  it('TE-08 parent and other-academy coach are refused; direct writes and unauthenticated calls are refused', async () => {
    const rid = await mk('Fictional Eleven', batch, 'accepted');
    for (const u of [parent, otherCoach]) { await as(u); for (const sql of [`select public.propose_trial_time('${rid}','x')`, `select public.offer_trial_seat('${rid}')`, `select public.log_seat_reply('${rid}','accepted')`, `select public.enrol_trial_child('${rid}','G')`]) expect(await ok(sql)).toBe(false); }
    await as(coach); expect(await ok(`update public.trial_requests set status='enrolled' where id='${rid}'`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await ok(`select public.enrol_trial_child('${rid}','G')`)).toBe(false);
  });
  it('TE-06 a decided (enrolled) request cannot be re-decided', async () => {
    await db.exec('reset role'); const done = (await rows(`select id from public.trial_requests where status='enrolled' limit 1`))[0].id; await as(coach);
    expect(await ok(`select public.decide_trial_request('${done}','declined','')`)).toBe(false);
  });
});
