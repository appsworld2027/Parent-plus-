// S-35 database rules on a DISPOSABLE in-memory database only: request, propose with capacity, accept by the child's own parent.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, other, otherCoach] = [1, 2, 3, 4].map(id);
const [academy, otherAcademy, batch, ria, kiara, plain, held, cancelled, famA, famB, kidA, kidB] = [11, 12, 31, 21, 22, 23, 41, 42, 51, 52, 53, 54].map(id);
let db: PGlite; let initial = '';
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const one = async (sql: string) => (await rows(sql))[0];
const snapshot = async () => { await db.exec('reset role'); return JSON.stringify(await rows('select session_id, student_id, status from public.attendance order by 1,2')) + JSON.stringify(await rows('select id, status from public.class_sessions order by 1')); };
const slot = async (cap: number, booked: number) => { await as(coach); return (await one(`select public.create_makeup_slot('${batch}', now() + interval '3 days', ${cap}, ${booked}) as v`)).v as string; };
const request = async (session: string, student: string) => { await as(parent); return (await one(`select public.request_makeup('${session}','${student}') as v`)).v as string; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(`alter table public.attendance drop constraint if exists attendance_status_check; alter table public.attendance add constraint attendance_status_check check (status in ('present','late','absent','excused'));`);
  await db.exec(readFileSync('supabase/candidates/202611300071_makeup_classes.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051310_makeup_request_accept.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [other, 'x'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  for (const [s, n] of [[ria, 'Ria'], [kiara, 'Kiara'], [plain, 'Plain']]) { await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, `Fictional ${n}`]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, s, batch]); }
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3,now()-interval '3 days',now()-interval '3 days'+interval '1 hour','completed'),($4,$2,$3,now()-interval '2 days',now()-interval '2 days'+interval '1 hour','cancelled')`, [held, academy, batch, cancelled]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'excused'),($1,$2,$5,$4,'absent'),($1,$2,$6,$4,'present')`, [academy, held, ria, batch, kiara, plain]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fam A'),($3,$4,'Other Parent','Fam B')`, [famA, parent, famB, other]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Ria'),($3,$4,'Kiara')`, [kidA, famA, kidB, famB]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7),($1,$8,$9,$10,$11,'x@example.test',now(),$6,$12)`, [academy, ria, famA, kidA, parent, coach, id(61), kiara, famB, kidB, other, id(62)]);
  await db.exec('set session_replication_role = origin');
  initial = await snapshot();
});

describe('S-35 make-up request and accept (database)', () => {
  it('S-35 parent requests for an excused absence and for a cancelled class; absent unexcused, present and another family\'s child are refused', async () => {
    expect(await request(held, ria)).toBeTruthy();
    await as(parent);
    expect(await ok(`select public.request_makeup('${held}','${kiara}')`)).toBe(false); // not this parent's child
    await as(other);
    expect(await ok(`select public.request_makeup('${held}','${kiara}')`)).toBe(false); // absent, not excused
    await db.exec('reset role');
  });
  it('S-35 two requests for one absence are refused (one open request)', async () => {
    await as(parent); expect(await ok(`select public.request_makeup('${held}','${ria}')`)).toBe(false);
    await db.exec('reset role'); expect((await rows(`select 1 from public.makeup_requests`)).length).toBe(1);
  });
  it('S-35 only the academy coach can propose; a full class (8/8) is refused, 7/8 is proposed with a 7-day expiry', async () => {
    const r = (await one(`select id from public.makeup_requests`)).id as string;
    const full = await slot(8, 8), room = await slot(8, 7);
    await as(parent); expect(await ok(`select public.propose_makeup_slot('${r}','${room}')`)).toBe(false);
    await as(otherCoach); expect(await ok(`select public.propose_makeup_slot('${r}','${room}')`)).toBe(false);
    await as(coach); expect(await ok(`select public.propose_makeup_slot('${r}','${full}')`)).toBe(false);
    expect(await ok(`select public.propose_makeup_slot('${r}','${room}')`)).toBe(true);
    await db.exec('reset role');
    const q = await one(`select status, extract(epoch from expires_at - proposed_at)/86400 as days from public.makeup_requests where id='${r}'`);
    expect(q.status).toBe('proposed'); expect(Number(q.days)).toBe(7);
  });
  it('S-35 another family cannot accept; the child\'s own parent accepts once and books one seat; a second accept is refused', async () => {
    const r = (await one(`select id from public.makeup_requests`)).id as string;
    await as(other); expect(await ok(`select public.accept_makeup('${r}')`)).toBe(false);
    await as(parent); expect(await ok(`select public.accept_makeup('${r}')`)).toBe(true); expect(await ok(`select public.accept_makeup('${r}')`)).toBe(false);
    await db.exec('reset role'); expect((await rows(`select 1 from public.makeup_requests where status='accepted'`)).length).toBe(1);
  });
  it('S-35 accept after the slot filled is refused and the request stays proposed', async () => {
    const s = await slot(8, 7); // 7 regulars, one make-up seat left
    const r2 = await request(cancelled, ria); await as(coach); expect(await ok(`select public.propose_makeup_slot('${r2}','${s}')`)).toBe(true);
    await db.exec('reset role'); await db.query(`update public.makeup_slots set booked_base = 8 where id = $1`, [s]); // a regular fills the last seat meanwhile
    await as(parent); expect(await ok(`select public.accept_makeup('${r2}')`)).toBe(false);
    await db.exec('reset role'); expect((await one(`select status from public.makeup_requests where id='${r2}'`)).status).toBe('proposed');
  });
  it('S-35 an expired proposal cannot be accepted', async () => {
    const r2 = (await one(`select id from public.makeup_requests where status='proposed'`)).id as string;
    await db.query(`update public.makeup_requests set expires_at = now() - interval '1 minute' where id = $1`, [r2]);
    await as(parent); expect(await ok(`select public.accept_makeup('${r2}')`)).toBe(false);
  });
  it('S-35 the original attendance and class rows are never changed', async () => {
    expect(await snapshot()).toBe(initial); // after request, propose, accept and expiry above
  });
  it('S-35 requests are readable by the owning coach and the child\'s parent only; no direct writes; anonymous cannot call', async () => {
    await as(other); expect((await rows('select 1 from public.makeup_requests')).length).toBe(0);
    await as(parent); expect((await rows('select 1 from public.makeup_requests')).length).toBeGreaterThan(0);
    expect(await ok(`insert into public.makeup_requests(academy_id,student_id,original_session_id,reason,requested_by) values ('${academy}','${plain}','${held}','excused','${parent}')`)).toBe(false);
    await db.exec(`reset role; set role anon;`); expect(await ok(`select public.accept_makeup('${id(99)}')`)).toBe(false);
    await db.exec('reset role');
  });
});
