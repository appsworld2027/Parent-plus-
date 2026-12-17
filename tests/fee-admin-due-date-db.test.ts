// QA-DEF-6340 / Q70-D05 (admin refused on fee writes) and QA-DEF-6348/6349 / Q70-D12 / Q93 FLOW-01 (invoice born overdue).
// Candidate 202612171100_fee_admin_and_due_date.sql. Disposable PGlite, fictional data.
// Rule A (src/staff/roles.ts MATRIX.admin has fees_edit; D-04 only concerns staff management): an Admin may write fees; a Coach, Assistant and stranger may not.
// Rule B (PROVISIONAL, 05-DECISIONS D-V4P-FEE-DUE): an invoice for the CURRENT month is due on max(requested due, today + 7 days); other months keep the requested date; the full month is billed.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, stranger] = [1, 2, 3, 4].map(id);
const [academy, batch, kid, enrol, kid2, enrol2] = [11, 31, 21, 41, 22, 42].map(id);
let db: PGlite; let today = ''; let month = ''; let nextMonth = '';
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const codeOf = async (p: Promise<unknown>) => { try { await p; return 'none'; } catch (e) { return (e as { code?: string }).code; } };
const mk = (n: number, m: string, due: string, e = enrol) => db.query<{ r: string }>('select public.create_fee_invoice($1,$2,$3,$4::date,$5::date,120000::bigint) r', [academy, id(n), e, m, due]);
const dueOf = async (n: number) => (await db.query<{ d: string }>('select due_on::text d from public.fee_invoices where id=$1', [id(n)])).rows[0].d;
const sql = async (q: string, p: unknown[] = []) => (await db.query<{ d: string }>(q, p)).rows[0].d;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300073_followups', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612020010_enrolment_pause_resume', '202612170200_fee_plan_bounds', '202612171100_fee_admin_and_due_date'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [admin, 'a'], [coach, 'c'], [stranger, 's']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, owner]);
  await db.query(`insert into public.academy_staff(academy_id,user_id,role,granted_by) values ($1,$2,'admin',$4),($1,$3,'coach',$4)`, [academy, admin, coach, owner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Maths',120000)`, [batch, academy]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Test')`, [kid, academy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,$4,'2026-01-01')`, [enrol, academy, kid, batch]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Sam Test')`, [kid2, academy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,$4,'2026-01-01')`, [enrol2, academy, kid2, batch]);
  today = await sql(`select ((now() at time zone timezone)::date)::text d from public.academies where id=$1`, [academy]);
  month = await sql(`select date_trunc('month',$1::date)::date::text d`, [today]);
  nextMonth = await sql(`select (date_trunc('month',$1::date)+interval '1 month')::date::text d`, [today]);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('Rule B: an invoice is never born overdue', () => {
  it('QA-DEF-6348: this month, a requested due date in the past becomes today + 7 days', async () => {
    await as(owner);
    const past = await sql(`select ($1::date - 5)::text d`, [today]);
    await mk(101, month, past);
    expect(await dueOf(101)).toBe(await sql(`select ($1::date + 7)::text d`, [today]));
    expect((await db.query<{ a: string }>('select amount_paise::text a from public.fee_invoices where id=$1', [id(101)])).rows[0].a).toBe('120000'); // full month billed
  });
  it('an exact retry returns the same invoice (the raised due date is not a "changed request")', async () => {
    const past = await sql(`select ($1::date - 5)::text d`, [today]);
    expect((await mk(101, month, past)).rows[0].r).toBe(id(101));
  });
  it('a later requested due date is kept; next month keeps the requested 10th', async () => {
    const later = await sql(`select ($1::date + 20)::text d`, [today]);
    await mk(102, month, later, enrol2); expect(await dueOf(102)).toBe(later);
    const tenth = await sql(`select ($1::date + 9)::text d`, [nextMonth]);
    await mk(103, nextMonth, tenth, enrol2); expect(await dueOf(103)).toBe(tenth);
  });
  it('a back-dated earlier month keeps its real due date', async () => {
    const m = await sql(`select (date_trunc('month',$1::date)-interval '1 month')::date::text d`, [today]);
    const due = await sql(`select ($1::date + 9)::text d`, [m]);
    await mk(104, m, due); expect(await dueOf(104)).toBe(due);
  });
});

describe('Rule A: an Admin may write fees; a Coach and a stranger may not', () => {
  it('QA-DEF-6340: admin creates an invoice, records, reverses, voids and changes a fee plan', async () => {
    await as(admin);
    const due = await sql(`select ($1::date + 20)::text d`, [today]);
    const m = await sql(`select (date_trunc('month',$1::date)+interval '2 month')::date::text d`, [today]);
    expect(await codeOf(mk(110, m, due))).toBe('none');
    expect(await codeOf(db.query(`select public.record_manual_fee_payment($1,$2,$3,50000::bigint,$4::date,'cash','r1')`, [academy, id(110), id(120), today]))).toBe('none');
    expect(await codeOf(db.query(`select public.reverse_manual_fee_payment($1,(select id from public.fee_payments where request_id=$2),$3,'wrong child')`, [academy, id(120), id(121)]))).toBe('none');
    expect(await codeOf(db.query(`select public.void_fee_invoice($1,$2,'duplicate')`, [academy, id(110)]))).toBe('none');
    expect(await codeOf(db.query(`select public.set_fee_plan($1,$2,130000::bigint,($3::date + 30),$4)`, [academy, batch, today, id(130)]))).toBe('none');
    const m2 = await sql(`select (date_trunc('month',$1::date)+interval '3 month')::date::text d`, [today]);
    // collect_student_fee: the role check passes for an admin (any other error is a business rule, never 42501).
    expect(await codeOf(db.query(`select public.collect_student_fee($1,$2,$3::date,null,130000::bigint,$4,130000::bigint,$5::date,'cash','r2')`, [academy, enrol, m2, id(131), today]))).not.toBe('42501');
  });
  it('a staff Coach and a stranger are still refused with 42501 on every fee write', async () => {
    for (const u of [coach, stranger]) {
      await as(u);
      const due = await sql(`select ($1::date + 20)::text d`, [today]);
      expect(await codeOf(mk(140, nextMonth, due))).toBe('42501');
      expect(await codeOf(db.query(`select public.record_manual_fee_payment($1,$2,$3,100::bigint,$4::date,'cash','r')`, [academy, id(101), id(141), today]))).toBe('42501');
      expect(await codeOf(db.query(`select public.reverse_manual_fee_payment($1,$2,$3,'x')`, [academy, id(150), id(142)]))).toBe('42501');
      expect(await codeOf(db.query(`select public.void_fee_invoice($1,$2,'x')`, [academy, id(101)]))).toBe('42501');
      expect(await codeOf(db.query(`select public.set_fee_plan($1,$2,100000::bigint,($3::date + 40),$4)`, [academy, batch, today, id(143)]))).toBe('42501');
      expect(await codeOf(db.query(`select public.collect_student_fee($1,$2,$3::date,null,120000::bigint,$4,100::bigint,$5::date,'cash','r')`, [academy, enrol, month, id(144), today]))).toBe('42501');
    }
  });
  it('set_fee_plan keeps its bounds for an admin (Rs 0.01 to Rs 1,00,000)', async () => {
    await as(admin);
    expect(await codeOf(db.query(`select public.set_fee_plan($1,$2,10000001::bigint,($3::date + 50),$4)`, [academy, batch, today, id(160)]))).toBe('22023');
    expect(await codeOf(db.query(`select public.set_fee_plan($1,$2,0::bigint,($3::date + 50),$4)`, [academy, batch, today, id(161)]))).toBe('22023');
  });
});
