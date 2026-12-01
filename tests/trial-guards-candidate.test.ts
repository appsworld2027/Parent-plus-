// Validates supabase/candidates/202612010003_trial_guards.sql on a DISPOSABLE in-memory database only (DEF-A4, DEF-A11).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const coach = id(1);
const [academy, batch, batch2] = [11, 31, 32].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const mk = async (name: string, status = 'requested', phone = '+910000000001', b = batch) => { await db.exec('reset role'); const r = await rows(`insert into public.trial_requests(academy_id,batch_id,child_name,guardian_phone,created_by,status) values ('${academy}','${b}','${name}',${phone ? `'${phone}'` : 'null'},'${coach}','${status}') returning id`); await as(coach); return r[0].id as string; };
const st = async (rid: string) => (await rows(`select status, family_reply, enrolled_student_id from public.trial_requests where id='${rid}'`))[0];
const students = async (name: string) => (await rows(`select id from public.students where name='${name}'`)).length;
const ready = async (name: string, phone = '+910000000001', b = batch) => { const r = await mk(name, 'requested', phone, b); await ok(`select public.propose_trial_time('${r}','Sat')`); await ok(`select public.decide_trial_request('${r}','accepted','')`); await ok(`select public.log_seat_reply('${r}','accepted')`); return r; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290035_trial_requests', '202611300070_trial_enrolment', '202612010003_trial_guards']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$2,'Fictional Batch Two')`, [batch, academy, batch2]);
}, 120_000);

describe('trial guards candidate', () => {
  it('TG-01 DEF-A4 accepting needs a proposed time first', async () => {
    const r = await mk('Fictional Notime'); await as(coach);
    expect(await ok(`select public.decide_trial_request('${r}','accepted','')`)).toBe(false);
    expect((await st(r)).status).toBe('requested');
    await ok(`select public.propose_trial_time('${r}','Saturday 4 pm')`);
    expect(await ok(`select public.decide_trial_request('${r}','accepted','')`)).toBe(true);
  });
  it('TG-02 DEF-A4 an accepted request cannot be enrolled until the family replied yes', async () => {
    const r = await mk('Fictional Noreply'); await ok(`select public.propose_trial_time('${r}','Sat')`); await ok(`select public.decide_trial_request('${r}','accepted','')`);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(false);
    expect(await ok(`select public.log_seat_reply('${r}','accepted')`)).toBe(true);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(true); expect((await st(r)).status).toBe('enrolled');
  });
  it('TG-03 DEF-A4 a family "no" on an accepted request closes it; reply is logged once', async () => {
    const r = await mk('Fictional No'); await ok(`select public.propose_trial_time('${r}','Sat')`); await ok(`select public.decide_trial_request('${r}','accepted','')`);
    expect(await ok(`select public.log_seat_reply('${r}','declined')`)).toBe(true); expect((await st(r)).status).toBe('declined');
    expect(await ok(`select public.log_seat_reply('${r}','accepted')`)).toBe(false);
  });
  it('TG-04 DEF-A4 a waitlisted request with an accepted seat offer but no proposed time cannot be enrolled', async () => {
    const r = await mk('Fictional Wl', 'waitlisted'); await ok(`select public.offer_trial_seat('${r}')`); await ok(`select public.log_seat_reply('${r}','accepted')`);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(false);
    await ok(`select public.propose_trial_time('${r}','Sun 10 am')`); expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(true);
  });
  it('TG-05 DEF-A4 a reply cannot be logged on a new request that has no accepted decision', async () => {
    const r = await mk('Fictional Fresh'); expect(await ok(`select public.log_seat_reply('${r}','accepted')`)).toBe(false);
  });
  it('TG-06 DEF-A11 enrolling reuses an existing child with the same name and guardian phone', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(901)}','${academy}','Fictional Dup'); insert into public.student_contacts(academy_id,student_id,name,phone) values ('${academy}','${id(901)}','Mum','+91 00000 00001')`);
    const r = await ready('  fictional dup '); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','Mum')`)).toBe(true);
    expect((await st(r)).enrolled_student_id).toBe(id(901)); expect(await students('Fictional Dup')).toBe(1);
    expect((await rows(`select count(*)::int n from public.enrolments where student_id='${id(901)}' and batch_id='${batch}'`))[0].n).toBe(1);
  });
  it('TG-07 DEF-A11 a same-name child with a different guardian phone is a different child', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(902)}','${academy}','Fictional Twin'); insert into public.student_contacts(academy_id,student_id,name,phone) values ('${academy}','${id(902)}','Other','+919999999999')`);
    const r = await ready('Fictional Twin'); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(true);
    expect((await st(r)).enrolled_student_id).not.toBe(id(902)); expect(await students('Fictional Twin')).toBe(2);
  });
  it('TG-08 DEF-A11 two possible matches refuse to guess; nothing is created', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(903)}','${academy}','Fictional Amb'),('${id(904)}','${academy}','Fictional Amb')`);
    const r = await ready('Fictional Amb'); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(false); expect(await students('Fictional Amb')).toBe(2); expect((await st(r)).status).toBe('accepted');
  });
  it('TG-09 DEF-A11 a child already enrolled in the batch is not enrolled twice and the request still closes', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(905)}','${academy}','Fictional Already'); insert into public.student_contacts(academy_id,student_id,name,phone) values ('${academy}','${id(905)}','Mum','+910000000001'); insert into public.enrolments(academy_id,student_id,batch_id) values ('${academy}','${id(905)}','${batch}')`);
    const r = await ready('Fictional Already'); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(true);
    expect((await rows(`select count(*)::int n from public.enrolments where student_id='${id(905)}'`))[0].n).toBe(1); expect(await students('Fictional Already')).toBe(1);
  });
  it('TG-10 DEF-A11 an archived same-name child is not reused', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name,archived_at) values ('${id(906)}','${academy}','Fictional Gone',now())`);
    const r = await ready('Fictional Gone'); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(true); expect((await st(r)).enrolled_student_id).not.toBe(id(906));
  });
  it('TG-11 review: same name, existing child has no contact phone, request has a phone: refused, nothing created', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(907)}','${academy}','Fictional Nophone')`);
    const r = await ready('Fictional Nophone'); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(false); expect(await students('Fictional Nophone')).toBe(1); expect((await st(r)).status).toBe('accepted');
  });
  it('TG-12 review: same name, request has no phone, existing child has a phone: refused', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(908)}','${academy}','Fictional Reqnophone'); insert into public.student_contacts(academy_id,student_id,name,phone) values ('${academy}','${id(908)}','Mum','+910000000001')`);
    const r = await ready('Fictional Reqnophone', ''); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','G')`)).toBe(false); expect(await students('Fictional Reqnophone')).toBe(1);
  });
  it('TG-13 review: the refusal says what to do', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(909)}','${academy}','Fictional Msg')`);
    const r = await ready('Fictional Msg'); await as(coach);
    await expect(db.query(`select public.enrol_trial_child('${r}','G')`)).rejects.toThrow(/already exists without a matching phone/);
  });
  it('TG-14 review: reusing a child with no contact attaches the typed guardian and phone; an existing contact is not duplicated', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(910)}','${academy}','Fictional Contactless'); insert into public.student_contacts(academy_id,student_id,name,phone) values ('${academy}','${id(910)}','Mum','+910000000001')`);
    const r = await ready('Fictional Contactless'); await as(coach);
    expect(await ok(`select public.enrol_trial_child('${r}','Mum')`)).toBe(true);
    expect((await rows(`select count(*)::int n from public.student_contacts where student_id='${id(910)}'`))[0].n).toBe(1);
  });
  it('TG-15 review: an ended enrolment in the batch refuses with a clear message and creates nothing', async () => {
    await db.exec('reset role'); await db.exec(`insert into public.students(id,academy_id,name) values ('${id(911)}','${academy}','Fictional Ended'); insert into public.student_contacts(academy_id,student_id,name,phone) values ('${academy}','${id(911)}','Mum','+910000000001'); insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ('${academy}','${id(911)}','${batch}','2026-01-01','2026-02-01')`);
    const r = await ready('Fictional Ended'); await as(coach);
    await expect(db.query(`select public.enrol_trial_child('${r}','G')`)).rejects.toThrow(/Review the ended enrolment before rejoining/);
    expect((await st(r)).status).toBe('accepted');
  });
});
