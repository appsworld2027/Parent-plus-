// Validates supabase/candidates/202611300071_makeup_classes.sql on a DISPOSABLE in-memory database only (MK-01..07).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id);
const [academy, otherAcademy, batch, stuA, stuB, stuC, held, cancelled, otherBatch] = [11, 12, 31, 21, 22, 23, 41, 42, 32].map(id);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const offer = (session: string, student: string, t = 'Saturday 4 pm') => ok(`select public.offer_makeup('${session}','${student}','${t}')`);
const first = async () => { await db.exec('reset role'); return (await rows('select id from public.makeup_offers order by created_at, id limit 1'))[0].id as string; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(`alter table public.attendance drop constraint if exists attendance_status_check; alter table public.attendance add constraint attendance_status_check check (status in ('present','late','absent','excused'));`);
  await db.exec(readFileSync('supabase/candidates/202611300071_makeup_classes.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch'),($3,$2,'Fictional Other Batch')`, [batch, academy, otherBatch]);
  for (const [s, n] of [[stuA, 'A'], [stuB, 'B'], [stuC, 'C']]) { await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, `Fictional ${n}`]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-30)`, [academy, s, batch]); }
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3,now()-interval '3 days',now()-interval '3 days'+interval '1 hour','completed'),($4,$2,$3,now()-interval '2 days',now()-interval '2 days'+interval '1 hour','cancelled')`, [held, academy, batch, cancelled]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'excused'),($1,$2,$5,$4,'absent'),($1,$2,$6,$4,'present')`, [academy, held, stuA, batch, stuB, stuC]);
});

describe('makeup classes candidate', () => {
  it('MK-01 offer for an excused student and for a student of a cancelled class; starts as offered', async () => {
    await as(coach); expect(await offer(held, stuA)).toBe(true); expect(await offer(cancelled, stuC)).toBe(true);
    expect((await rows(`select status, reason, proposed_time from public.makeup_offers order by created_at`)).map(r => [r.status, r.reason])).toEqual([['offered', 'excused'], ['offered', 'cancelled']]);
  });
  it('MK-02 absent, present, a held class without an excused mark, a blank or over-long time are refused', async () => {
    await as(coach);
    expect(await offer(held, stuB)).toBe(false); expect(await offer(held, stuC)).toBe(false);
    expect(await offer(cancelled, stuB, '   ')).toBe(false); expect(await offer(cancelled, stuB, 'x'.repeat(121))).toBe(false);
  });
  it('MK-02 a student not enrolled in the batch is refused', async () => {
    await db.exec('reset role'); const o = id(24); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Outsider')`, [o, academy]);
    await as(coach); expect(await offer(cancelled, o)).toBe(false);
  });
  it('MK-03 a second offer for the same student and class is refused', async () => {
    await as(coach); expect(await offer(held, stuA)).toBe(false); expect(await offer(cancelled, stuC)).toBe(false);
  });
  it('MK-04 reply logged once; unknown reply refused; no closes the offer', async () => {
    const o = await first(); await as(coach);
    expect(await ok(`select public.log_makeup_reply('${o}','maybe')`)).toBe(false);
    expect(await ok(`select public.log_makeup_reply('${o}','accepted')`)).toBe(true);
    expect(await ok(`select public.log_makeup_reply('${o}','declined')`)).toBe(false);
    const other = (await rows(`select id from public.makeup_offers where status='offered' limit 1`))[0].id;
    expect(await ok(`select public.log_makeup_reply('${other}','declined')`)).toBe(true);
    expect((await rows(`select status from public.makeup_offers where id='${other}'`))[0].status).toBe('declined');
  });
  it('MK-05 completion only after yes; attendance and class are unchanged', async () => {
    await db.exec('reset role'); const before = JSON.stringify(await rows(`select session_id, student_id, status from public.attendance order by 1,2`)) + JSON.stringify(await rows(`select id, status from public.class_sessions order by 1`));
    const declined = (await rows(`select id from public.makeup_offers where status='declined'`))[0].id; const accepted = (await rows(`select id from public.makeup_offers where status='accepted'`))[0].id;
    await as(coach); expect(await ok(`select public.complete_makeup('${declined}')`)).toBe(false); expect(await ok(`select public.complete_makeup('${accepted}')`)).toBe(true); expect(await ok(`select public.complete_makeup('${accepted}')`)).toBe(false);
    await db.exec('reset role'); expect((await rows(`select status from public.makeup_offers where id='${accepted}'`))[0].status).toBe('completed');
    expect(JSON.stringify(await rows(`select session_id, student_id, status from public.attendance order by 1,2`)) + JSON.stringify(await rows(`select id, status from public.class_sessions order by 1`))).toBe(before);
  });
  it('MK-07 parent, other-academy coach and anon see nothing and cannot act; direct writes refused', async () => {
    const o = await first();
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows('select * from public.makeup_offers')).length).toBe(0); for (const sql of [`select public.offer_makeup('${cancelled}','${stuB}','x')`, `select public.log_makeup_reply('${o}','accepted')`, `select public.complete_makeup('${o}')`]) expect(await ok(sql)).toBe(false); }
    await as(coach); expect(await ok(`update public.makeup_offers set status='completed'`)).toBe(false); expect(await ok(`insert into public.makeup_offers(academy_id,batch_id,student_id,original_session_id,reason,proposed_time,created_by) values ('${academy}','${batch}','${stuB}','${cancelled}','cancelled','x','${coach}')`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await ok(`select public.offer_makeup('${cancelled}','${stuB}','x')`)).toBe(false);
  });
  it('MK-01 review fix: not enrolled on the class date (joined later or left earlier) is refused', async () => {
    await db.exec('reset role'); const late = id(25), gone = id(26);
    for (const s of [late, gone]) { await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Dated')`, [s, academy]); }
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date)`, [academy, late, batch]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ($1,$2,$3,current_date-20,current_date-10)`, [academy, gone, batch]);
    await as(coach); expect(await offer(cancelled, late)).toBe(false); expect(await offer(cancelled, gone)).toBe(false);
  });
});
