// S-35 Make-up classes on a DISPOSABLE in-memory Postgres (PGlite). Never touches a hosted project. Fictional data only.
// Oracle: 05-scenarios.md S-35 (eligible -> parent requests -> coach proposes -> parent accepts; a full class refuses; the original absence never changes),
// prototype v4 `makeups` (states Eligible, Requested, Proposed, Accepted, Completed, Expired; "The last place is taken. Propose another class."; "No missed class is eligible.").
// Open product decision D-11 (eligibility rule) is NOT asserted for absent children. Seam proposed for the missing parts: request_makeup / propose_makeup / accept_makeup and batches.capacity.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';
import { blocked } from '../../helpers';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, otherCoach] = [1, 4].map(id);
const [academy, otherAcademy, batch] = [11, 12, 31].map(id);
const [ria, kiara, aarav] = [21, 22, 23].map(id); // Ria excused 21 Nov class, Kiara absent, Aarav present
const [missed, cancelled] = [41, 42].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
async function rejects(sql: string, args: unknown[], code?: string) {
  await expect(db.query(sql, args)).rejects.toMatchObject(code ? { code } : {}); // autocommit: a failed statement leaves nothing behind
}
const snapshot = async () => { await db.exec('reset role'); return JSON.stringify([(await db.query('select session_id, student_id, status from public.attendance order by 1,2')).rows, (await db.query('select id, status, attendance_revision from public.class_sessions order by 1')).rows, (await db.query('select student_id, batch_id, starts_on, ends_on from public.enrolments order by 1,2')).rows]); };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611300071_makeup_classes.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051310_makeup_request_accept.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612051830_makeup_oracle_seams.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [otherCoach, 'o']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay Saturday')`, [batch, academy]);
  for (const [s, n] of [[ria, 'Ria'], [kiara, 'Kiara'], [aarav, 'Aarav']]) { await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, `Fictional ${n}`]); await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-90)`, [academy, s, batch]); }
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3,now()-interval '14 days',now()-interval '14 days'+interval '1 hour','completed'),($4,$2,$3,now()-interval '7 days',now()-interval '7 days'+interval '1 hour','cancelled')`, [missed, academy, batch, cancelled]);
  await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'excused'),($1,$2,$5,$4,'absent'),($1,$2,$6,$4,'present')`, [academy, missed, ria, batch, kiara, aarav]);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('S-35 make-up flow (database)', () => {
  it('S-35 T1 coach offers Ria (excused 21 Nov) a make-up; the family says yes; the coach marks it done; the status path is offered, accepted, completed', async () => {
    await as(coach);
    const offer = (await one<{ o: string }>(`select public.offer_makeup($1,$2,'Saturday 12 Dec, 5 pm') as o`, [missed, ria])).o;
    expect((await one<{ status: string; reason: string }>('select status, reason from public.makeup_offers where id=$1', [offer]))).toEqual({ status: 'offered', reason: 'excused' });
    expect((await one<{ r: string }>(`select public.log_makeup_reply($1,'accepted') as r`, [offer])).r).toBe('accepted');
    expect((await one<{ r: boolean }>('select public.complete_makeup($1) as r', [offer])).r).toBe(true);
    expect((await one<{ status: string }>('select status from public.makeup_offers where id=$1', [offer])).status).toBe('completed');
  });
  it('S-35 T2 the original absence never changes: attendance rows, class rows and enrolments are identical after offer, reply and completion', async () => {
    await db.exec('reset role'); await db.query('delete from public.makeup_offers');
    const before = await snapshot(); await as(coach);
    const offer = (await one<{ o: string }>(`select public.offer_makeup($1,$2,'Saturday 12 Dec, 5 pm') as o`, [cancelled, aarav])).o;
    await db.query(`select public.log_makeup_reply($1,'accepted')`, [offer]); await db.query('select public.complete_makeup($1)', [offer]);
    expect(await snapshot()).toBe(before);
    expect((await one<{ status: string }>('select status from public.attendance where session_id=$1 and student_id=$2', [missed, ria])).status).toBe('excused');
  });
  it('S-35 T3 a child who was present is not eligible for a make-up (22023) and no offer is stored', async () => {
    await db.exec('reset role'); await db.query('delete from public.makeup_offers'); await as(coach);
    await rejects(`select public.offer_makeup($1,$2,'Saturday 12 Dec, 5 pm')`, [missed, aarav], '22023');
    await db.exec('reset role'); expect(Number((await one('select count(*)::int n from public.makeup_offers')).n)).toBe(0);
  });
  it('S-35 T4 two requests for one absence: the second is refused and one offer exists', async () => {
    await as(coach);
    await db.query(`select public.offer_makeup($1,$2,'Saturday 12 Dec, 5 pm')`, [missed, ria]);
    await rejects(`select public.offer_makeup($1,$2,'Sunday 13 Dec, 10 am')`, [missed, ria], '22023');
    await db.exec('reset role'); expect(Number((await one('select count(*)::int n from public.makeup_offers where student_id=$1', [ria])).n)).toBe(1);
  });
  it('S-35 T5 completion needs the family to have said yes; a declined offer cannot be completed; a reply is logged once', async () => {
    await db.exec('reset role'); await db.query('delete from public.makeup_offers'); await as(coach);
    const offer = (await one<{ o: string }>(`select public.offer_makeup($1,$2,'Saturday 12 Dec, 5 pm') as o`, [missed, ria])).o;
    await rejects('select public.complete_makeup($1)', [offer], '22023');
    await db.query(`select public.log_makeup_reply($1,'declined')`, [offer]);
    await rejects('select public.complete_makeup($1)', [offer], '22023'); await rejects(`select public.log_makeup_reply($1,'accepted')`, [offer], '22023');
    expect((await one<{ status: string }>('select status from public.makeup_offers where id=$1', [offer])).status).toBe('declined');
  });
  it('S-35 T6 the coach of another academy cannot offer or reply (42501) and sees no offers', async () => {
    await db.exec('reset role'); await db.query('delete from public.makeup_offers'); await as(coach);
    const offer = (await one<{ o: string }>(`select public.offer_makeup($1,$2,'Saturday 12 Dec, 5 pm') as o`, [missed, ria])).o;
    await as(otherCoach);
    await rejects(`select public.offer_makeup($1,$2,'x')`, [cancelled, aarav], '42501'); await rejects(`select public.log_makeup_reply($1,'accepted')`, [offer], '42501');
    expect((await db.query('select * from public.makeup_offers')).rows).toHaveLength(0);
  });
  it('S-35 T7 a blank or over-long proposed time is refused (1 to 120 characters)', async () => {
    await as(coach);
    for (const t of ['   ', 'x'.repeat(121)]) await rejects(`select public.offer_makeup($1,$2,$3)`, [cancelled, kiara, t], '22023');
    await db.query(`select public.offer_makeup($1,$2,$3)`, [cancelled, kiara, 'x'.repeat(120)]);
  });

  it('S-35 T8 the parent can request a make-up and accept a proposed class: parent-callable request_makeup, propose_makeup and accept_makeup exist', async () => {
    await db.exec('reset role');
    const r = await db.query<{ proname: string; ok: boolean }>(`select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as ok from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('request_makeup','propose_makeup','accept_makeup') order by 1`);
    expect(r.rows.map(x => x.proname), 'the flow is coach-offer only today: no parent request or parent accept functions').toEqual(['accept_makeup', 'propose_makeup', 'request_makeup']);
    expect(r.rows.every(x => x.ok)).toBe(true);
  });
  it('S-35 T9 a full make-up class (capacity 8 of 8) refuses and a class with 7 of 8 accepts: classes carry a capacity', async () => {
    await db.exec('reset role');
    const col = await db.query(`select column_name from information_schema.columns where table_schema='public' and table_name in ('batches','class_sessions') and column_name in ('capacity','seats','max_children')`);
    expect(col.rows.length, 'no capacity column on batches or class_sessions, so a full class cannot be refused').toBeGreaterThan(0);
  });
  it('S-35 T10 an expired proposal cannot be accepted: an offer has an expiry state', async () => {
    await db.exec('reset role');
    const c = await db.query(`select pg_get_constraintdef(c.oid) as d from pg_constraint c join pg_class t on t.oid=c.conrelid where t.relname='makeup_offers' and c.contype='c' and pg_get_constraintdef(c.oid) like '%status%'`);
    expect((c.rows as { d: string }[]).map(r => r.d).join(' '), 'makeup_offers.status has no expired state').toContain('expired');
  });
});
