// P120 item 1 (C9, review finding MEDIUM on 202612070330): an Admin (fees_view) must see the same fee balance as the owner.
// fee_invoice_balances is security_invoker, so it reads fee_payments, fee_payment_reversals and fee_credit_notes AS THE CALLER:
// without an Admin read policy on payments and reversals, a paid invoice looked fully due to the Admin.
// Validates supabase/candidates/202612070330_staff_admin_read.sql together with 202612051400_money_v5 on a DISPOSABLE in-memory
// database (PGlite). Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, otherOwner, parent] = [1, 2, 3, 4, 5].map(id);
const [academy, foreign, batchA, batchF] = [11, 12, 31, 33].map(id);
const [s1, s2, sF] = [21, 22, 24].map(id);
const [invPaid, invPart, invRev, invF] = [71, 72, 73, 74].map(id);
const [payPaid, payPart, payRev, payF] = [81, 82, 83, 84].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const col = async (sql: string, c = 'id') => ((await db.query(sql)).rows as Record<string, string>[]).map(r => r[c]).sort();
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const balances = async () => (await db.query(`select id, paid_paise::int as paid, credit_paise::int as credit, balance_paise::int as balance from public.fee_invoice_balances order by id`)).rows;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300073_followups', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202612070330_staff_admin_read']) await db.exec(cand(f));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [admin, 'a'], [coach, 'c'], [otherOwner, 'x'], [parent, 'p']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Clay',150000),($3,$4,'Fictional Other',10000)`, [batchA, academy, batchF, foreign]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Tara'),($3,$2,'Fictional Ravi'),($4,$5,'Fictional Far')`, [s1, academy, s2, sF, foreign]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2026-10-01'),($1,$4,$3,'2026-10-01'),($5,$6,$7,'2026-10-01')`, [academy, s1, batchA, s2, foreign, sF, batchF]);
  const enr = async (s: string) => (await db.query<{ id: string }>(`select id from public.enrolments where student_id=$1`, [s])).rows[0].id;
  const inv = async (i: string, a: string, s: string, month: string, by: string) => db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by) values ($1,$2,$3,$4::date,$4::date+9,150000,'Fictional','Fictional',$5)`, [i, a, await enr(s), month, by]);
  await inv(invPaid, academy, s1, '2026-10-01', owner);
  await inv(invPart, academy, s1, '2026-11-01', owner);
  await inv(invRev, academy, s2, '2026-11-01', owner);
  await inv(invF, foreign, sF, '2026-11-01', otherOwner);
  const pay = `insert into public.fee_payments(id,invoice_id,academy_id,amount_paise,source,mode,request_id) values ($1,$2,$3,$4,'manual','live',gen_random_uuid())`;
  await db.query(pay, [payPaid, invPaid, academy, 150000]);
  await db.query(pay, [payPart, invPart, academy, 50000]);
  await db.query(pay, [payRev, invRev, academy, 150000]);
  await db.query(pay, [payF, invF, foreign, 150000]);
  await db.query(`insert into public.fee_payment_reversals(payment_id,academy_id,request_id,reason,reversed_by) values ($1,$2,gen_random_uuid(),'Fictional bounced',$3)`, [payRev, academy, owner]);
  await db.query(`insert into public.fee_credit_notes(academy_id,invoice_id,amount_paise,reason,request_id,created_by) values ($1,$2,20000,'Fictional sibling discount',gen_random_uuid(),$3)`, [academy, invPart, owner]);
  await db.query(`insert into public.fee_payment_claims(academy_id,invoice_id,claimed_by,request_id) values ($1,$2,$3,gen_random_uuid())`, [academy, invRev, parent]);
  await db.query(`insert into public.fee_reminders(academy_id,invoice_id,level,channel,request_id,sent_by,local_day) values ($1,$2,1,'in_app',gen_random_uuid(),$3,current_date)`, [academy, invRev, owner]);
  await db.query(`insert into public.fee_plan_versions(academy_id,batch_id,version,monthly_fee_paise,effective_from) values ($1,$2,1,150000,'2026-10-01'),($3,$4,1,10000,'2026-10-01')`, [academy, batchA, foreign, batchF]);
  await db.query(`insert into public.academy_payment_settings(academy_id,upi_vpa,payee_name,updated_by) values ($1,'fictional@bank','Fictional A',$2),($3,'other@bank','Fictional B',$4)`, [academy, owner, foreign, otherOwner]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'a@example.test','admin','{}'::uuid[])`, [academy]);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const expected = [
  { id: invPaid, paid: 150000, credit: 0, balance: 0 },
  { id: invPart, paid: 50000, credit: 20000, balance: 80000 },
  { id: invRev, paid: 0, credit: 0, balance: 150000 },
];

describe('Admin (fees_view) sees the same fee balances as the owner', () => {
  it('the owner baseline: paid, part-paid with a credit note, reversed payment', async () => {
    await as(owner); expect(await balances()).toEqual(expected);
  });
  it('the Admin sees the paid invoice as paid (not fully due), the credit and the reversal', async () => {
    await as(admin); expect(await balances()).toEqual(expected);
  });
  it('the Admin reads payments and reversals of this academy only', async () => {
    await as(admin);
    expect(await col('select id from public.fee_payments')).toEqual([payPaid, payPart, payRev].sort());
    expect(await col('select payment_id from public.fee_payment_reversals', 'payment_id')).toEqual([payRev]);
  });
  it('the Admin reads the other money_v5 tables of this academy only: credit notes, claims, reminders, plan versions, UPI settings', async () => {
    await as(admin);
    expect(await col('select invoice_id from public.fee_credit_notes', 'invoice_id')).toEqual([invPart]);
    expect(await col('select invoice_id from public.fee_payment_claims', 'invoice_id')).toEqual([invRev]);
    expect(await col('select invoice_id from public.fee_reminders', 'invoice_id')).toEqual([invRev]);
    expect(await col('select batch_id from public.fee_plan_versions', 'batch_id')).toEqual([batchA]);
    expect(await col('select upi_vpa from public.academy_payment_settings', 'upi_vpa')).toEqual(['fictional@bank']);
  });
});

describe('fail closed (C9)', () => {
  it('a revoked Admin sees no payment, reversal, credit or balance', async () => {
    await db.exec(`update public.academy_staff set revoked_at = now() where user_id='${admin}'`);
    await as(admin);
    for (const t of ['fee_payments', 'fee_invoice_balances', 'fee_credit_notes', 'fee_payment_claims', 'fee_reminders', 'fee_plan_versions']) expect(await col(`select academy_id as id from public.${t}`), t).toEqual([]);
    expect(await col('select payment_id from public.fee_payment_reversals', 'payment_id')).toEqual([]);
    expect(await col('select academy_id from public.academy_payment_settings', 'academy_id')).toEqual([]);
  });
  it('the Coach never sees payments, reversals or balances (no fees_view)', async () => {
    await as(coach);
    expect(await col('select id from public.fee_payments')).toEqual([]);
    expect(await col('select payment_id from public.fee_payment_reversals', 'payment_id')).toEqual([]);
    expect(await balances()).toEqual([]);
    expect(await col('select academy_id from public.academy_payment_settings', 'academy_id')).toEqual([]);
  });
  it('the Admin cannot record a payment, reverse one or issue a credit note (writes stay owner-only)', async () => {
    await as(admin);
    const tryIt = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return 'ok'; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
    expect(await tryIt(`insert into public.fee_payments(invoice_id,academy_id,amount_paise,source,mode,request_id) values ('${invRev}','${academy}',1,'manual','live',gen_random_uuid())`)).not.toBe('ok');
    expect(await tryIt(`delete from public.fee_payment_reversals where payment_id='${payRev}'`)).toBeDefined();
    expect(await tryIt(`select public.record_manual_fee_payment('${academy}','${invRev}',gen_random_uuid(),100,current_date,'cash','')`)).toMatch(/Invoice unavailable/);
    expect(await tryIt(`select public.issue_fee_credit_note('${academy}','${invRev}',100,'Fictional',gen_random_uuid())`)).toMatch(/Invoice unavailable/);
    await db.exec('reset role');
    expect((await db.query(`select count(*)::int as n from public.fee_payment_reversals`)).rows).toEqual([{ n: 1 }]);
    expect((await db.query(`select count(*)::int as n from public.fee_payments where academy_id='${academy}'`)).rows).toEqual([{ n: 3 }]);
  });
});
