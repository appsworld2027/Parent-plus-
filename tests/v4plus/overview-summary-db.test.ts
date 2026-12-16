// Requirement 5.08: the overview summary query on a DISPOSABLE in-memory database (PGlite) only. Validates
// supabase/candidates/202612151970_overview_summary.sql (NOT APPLIED). One call returns what overviewLoaderFor reads from five tables:
// past classes, marks aggregated per class (late counts as present), enrolments, fees (voided left out), active parent links.
// Only the academy owner gets rows; no child name or contact is in the result. Fictional data only.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, academy, other, batch, kid1, kid2, kid3, s1, s2, s3, sx] = Array.from({ length: 12 }, (_, i) => id(i + 1));
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
async function call(a: string, tz = 'Asia/Kolkata', now = '2026-12-14T03:30:00Z') {
  try { return { value: (await db.query<any>('select public.coach_overview_summary($1,$2,$3) as v', [a, tz, now])).rows[0].v, error: '' }; } catch (e: any) { return { value: null, error: String(e.code ?? e.message) }; }
}

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612151970_overview_summary.sql', 'utf8'));
  await db.exec('reset role; set session_replication_role = replica');
  for (const u of [coach, rival]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${u.slice(-2)}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, other, rival]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  for (const k of [kid1, kid2, kid3]) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child')`, [k, academy]);
  for (const k of [kid1, kid2, kid3]) await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ($1,$2,$3,'2026-10-01',null)`, [academy, k, batch]);
  const sess = (sid: string, a: string, at: string, st: string) => db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3,$4::timestamptz,$4::timestamptz + interval '1 hour',$5)`, [sid, a, batch, at, st]);
  await sess(s1, academy, '2026-11-02T10:30:00Z', 'completed'); await sess(s2, academy, '2026-11-04T20:00:00Z', 'completed');
  await sess(s3, academy, '2026-12-20T10:30:00Z', 'scheduled'); await sess(sx, academy, '2026-11-03T10:30:00Z', 'cancelled');
  const mark = (sid: string, k: string, st: string) => db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,$5)`, [academy, sid, k, batch, st]);
  await mark(s1, kid1, 'present'); await mark(s1, kid2, 'late'); await mark(s1, kid3, 'absent'); await mark(s2, kid1, 'absent');
  const inv = (n: number, due: string, amt: number, voided: string | null) => db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,voided_at,student_name,batch_name) select $1,$2,e.id,$3::date,$4::date,$5,$6::timestamptz,'Fictional Child','Fictional Batch' from public.enrolments e where e.student_id=$7`, [id(100 + n), academy, due.slice(0, 7) + '-01', due, amt, voided, [kid1, kid2, kid3][n]]);
  await inv(0, '2026-11-05', 100000, null); await inv(1, '2026-12-05', 150000, null); await inv(2, '2026-10-05', 100000, '2026-10-06T00:00:00Z');
  await db.query(`insert into public.fee_payments(academy_id,invoice_id,amount_paise,source,mode,request_id) values ($1,$2,100000,'manual','live',$3)`, [academy, id(100), id(200)]);
  for (const [k, active, at] of [[kid1, true, '2026-11-10T05:00:00Z'], [kid2, false, '2026-11-01T05:00:00Z']] as const) await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,active,linked_at,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$3,$3,$4,$5,'g@example.test',now(),$3,$3)`, [academy, k, id(300), active, at]);
  await db.exec('set session_replication_role = origin');
}, 60000);
afterAll(async () => { await db?.close(); });

describe('5.08 coach_overview_summary', () => {
  it('returns past classes, per-class marks (late = present, India date), enrolments, fees and links for the owner in one call', async () => {
    await as(coach);
    const { value, error } = await call(academy);
    expect(error).toBe('');
    expect(value.history.map((h: any) => h.id)).toEqual([s1, s2]);
    expect(value.attendance).toEqual([{ date: '2026-11-02', present: 2, marked: 3 }, { date: '2026-11-05', present: 0, marked: 1 }]);
    expect(value.enrolments).toHaveLength(3);
    expect(value.enrolments[0]).toEqual({ starts_on: '2026-10-01', ends_on: null });
    expect(value.fees.map((f: any) => f.due_on)).toEqual(['2026-11-05', '2026-12-05']);
    expect(value.fees.map((f: any) => f.paid)).toEqual([true, false]);
    expect(value.parentConnections).toEqual([{ connected_at: '2026-11-10T05:00:00+00:00' }]);
  });
  it('a different timezone moves the class date; an unknown timezone falls back to India', async () => {
    await as(coach);
    expect((await call(academy, 'America/New_York')).value.attendance[1].date).toBe('2026-11-04');
    expect((await call(academy, 'Not/AZone')).value.attendance[1].date).toBe('2026-11-05');
  });
  it('nothing after "now" is counted', async () => {
    await as(coach);
    expect((await call(academy, 'Asia/Kolkata', '2026-11-03T00:00:00Z')).value.history.map((h: any) => h.id)).toEqual([s1]);
  });
  it('another coach, an unknown academy and a guest get empty lists, never rows', async () => {
    const empty = { history: [], attendance: [], enrolments: [], fees: [], parentConnections: [] };
    await as(rival); expect((await call(academy)).value).toEqual(empty);
    await as(coach); expect((await call(id(99))).value).toEqual(empty);
    await as(null); expect((await call(academy)).error).not.toBe('');
  });
  it('the result carries ids, dates and counts only: no child name or contact', async () => {
    await as(coach);
    expect(JSON.stringify((await call(academy)).value)).not.toMatch(/Fictional Child|@example|name/i);
  });
});
