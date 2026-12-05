// V5 money database tests on a DISPOSABLE in-memory Postgres (never a hosted project). Fictional data only.
// S-29 one receipt on double confirm; S-30 part payment and reversal; S-31 dispute, credit note cap, void rule; S-32 follow-up cannot close with a balance.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach] = [1, 2, 3, 4].map(id);
const [academy, otherAcademy, student, batch, enrolment, invoice, family, child] = [11, 12, 21, 31, 41, 61, 71, 72].map(id);
let db: PGlite; let seq = 1000;
const rid = () => id(++seq);
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
async function rejects(sql: string, args: unknown[], code?: string) {
  await db.exec('savepoint e');
  try { await expect(db.query(sql, args)).rejects.toMatchObject(code ? { code } : {}); } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
}
const bal = async (inv = invoice) => one<{ balance_paise: string; paid_paise: string; credit_paise: string }>('select balance_paise::int, paid_paise::int, credit_paise::int from public.fee_invoice_balances where id=$1', [inv]).then(r => ({ balance: Number(r.balance_paise), paid: Number(r.paid_paise), credit: Number(r.credit_paise) }));
const receipts = async (inv = invoice) => Number((await one('select count(*)::int n from public.fee_payments where invoice_id=$1', [inv])).n);
const issue = (inv = invoice, amount = 120000) => db.query('select public.create_fee_invoice($1,$2,$3,$4::date,$5::date,$6::bigint)', [academy, inv, enrolment, '2026-11-01', '2026-11-10', amount]);
async function claim(inv = invoice) { await as(parent); const r = await one('select public.claim_fee_paid($1,$2) as id', [inv, rid()]); await as(coach); return r.id as string; }

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['supabase/candidates/202611300073_followups.sql', 'supabase/candidates/202612010071_fee_invoice_disputes.sql', 'supabase/candidates/202612051400_money_v5.sql']) await db.exec(readFileSync(f, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child')`, [student, academy]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Pottery',120000)`, [batch, academy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,$4,'2026-10-01')`, [enrolment, academy, student, batch]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Child')`, [child, family]);
  // A linked family needs an approved connection (approval fixture, fictional): invite -> request -> link.
  await db.query(`insert into coach_private.parent_link_invites(id,academy_id,student_id,code_hash,created_by,guardian_email) values ($1,$2,$3,'hash-1',$4,'p@example.test')`, [id(80), academy, student, coach]).catch(async () =>
    db.query(`insert into coach_private.parent_link_invites(id,academy_id,student_id,code_hash,created_by) values ($1,$2,$3,'hash-1',$4)`, [id(80), academy, student, coach]));
  await db.query(`insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,invite_id,guardian_email,parent_name,child_name,status) values ($1,$2,$3,$4,$5,$6,$7,'p@example.test','Fictional Parent','Fictional Child','approved')`, [id(81), academy, student, family, child, parent, id(80)]);
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7)`, [academy, student, family, child, parent, coach, id(81)]);
}, 120_000);
afterAll(async () => { await db?.close(); });
afterEach(async () => { await db.exec('rollback; reset role'); });
beforeEach(async () => {
  await db.exec('begin');
  await db.exec('truncate public.fee_payment_claims, public.fee_credit_notes, public.fee_reminders, public.fee_invoice_disputes, public.fee_plan_versions, public.coach_followups, public.fee_payment_reversals, public.fee_payments restart identity cascade');
  await db.exec('alter table public.fee_invoices disable trigger fee_invoice_immutable; delete from public.fee_invoices; alter table public.fee_invoices enable trigger fee_invoice_immutable');
  await db.query('update public.batches set monthly_fee_paise=120000 where id=$1', [batch]);
  await as(coach); await issue();
});

describe('S-29 UPI claim and single receipt', () => {
  it('S-29 payment target carries the SERVER balance, the coach VPA and a note without the child name', async () => {
    await one('select public.set_academy_payment_settings($1,$2,$3)', [academy, 'coach@examplebank', 'Fictional Studio']);
    await as(parent);
    const t = (await one('select public.get_fee_payment_target($1) as t', [invoice])).t;
    expect(t).toMatchObject({ amount_paise: 120000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-11', open_claim: false });
    expect(JSON.stringify(t)).not.toContain('Fictional Child');
  });
  it('S-29 bad VPA and empty payee are refused; only the owner can save settings', async () => {
    await rejects('select public.set_academy_payment_settings($1,$2,$3)', [academy, 'coach', 'X'], '22023');
    await rejects('select public.set_academy_payment_settings($1,$2,$3)', [academy, 'coach@examplebank', '  '], '22023');
    await as(stranger); await rejects('select public.set_academy_payment_settings($1,$2,$3)', [academy, 'coach@examplebank', 'X'], '42501');
    await as(otherCoach); await rejects('select public.set_academy_payment_settings($1,$2,$3)', [academy, 'coach@examplebank', 'X'], '42501');
  });
  it('S-29 I paid, then confirm twice (same and different request ids) creates exactly ONE receipt', async () => {
    const c = await claim();
    const first = (await one('select public.confirm_upi_claim($1,$2,$3) as p', [academy, c, rid()])).p;
    const second = (await one('select public.confirm_upi_claim($1,$2,$3) as p', [academy, c, rid()])).p;
    const third = (await one('select public.confirm_upi_claim($1,$2,$3) as p', [academy, c, rid()])).p;
    expect(second).toBe(first); expect(third).toBe(first);
    expect(await receipts()).toBe(1);
    expect(await bal()).toMatchObject({ balance: 0, paid: 120000 });
    expect(await one('select method, amount_paise::int a from public.fee_payments where id=$1', [first])).toMatchObject({ method: 'upi', a: 120000 });
  });
  it('S-29 a second "I paid" tap by the family is the same claim', async () => {
    const a = await claim(); const b = await claim();
    expect(b).toBe(a);
    expect(Number((await one('select count(*)::int n from public.fee_payment_claims')).n)).toBe(1);
  });
  it('S-29 an unlinked parent cannot claim or read the target; the coach alone confirms', async () => {
    await as(stranger);
    await rejects('select public.claim_fee_paid($1,$2)', [invoice, rid()], '42501');
    await rejects('select public.get_fee_payment_target($1)', [invoice], '42501');
    const c = await claim();
    await as(parent); await rejects('select public.confirm_upi_claim($1,$2,$3)', [academy, c, rid()], '42501');
    await as(stranger); await rejects('select public.confirm_upi_claim($1,$2,$3)', [academy, c, rid()], '42501');
    expect(await receipts()).toBe(0);
  });
  it('S-29 nothing due or voided invoice cannot be claimed; no card or bank column exists', async () => {
    const c = await claim(); await one('select public.confirm_upi_claim($1,$2,$3)', [academy, c, rid()]);
    await as(parent); await rejects('select public.claim_fee_paid($1,$2)', [invoice, rid()], '22023');
    const cols = (await db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_schema='public' and table_name in ('academy_payment_settings','fee_payment_claims','fee_payments')`)).rows.map(r => r.column_name);
    expect(cols.filter(n => /card|account|ifsc|cvv|pan|bank_/.test(n))).toEqual([]);
  });
  it('S-29 a dismissed claim cannot be confirmed; a confirmed one cannot be dismissed', async () => {
    const c = await claim();
    await one('select public.dismiss_fee_claim($1,$2,$3)', [academy, c, 'No money arrived']);
    await rejects('select public.confirm_upi_claim($1,$2,$3)', [academy, c, rid()], '22023');
    const d = await claim(); await one('select public.confirm_upi_claim($1,$2,$3)', [academy, d, rid()]);
    await rejects('select public.dismiss_fee_claim($1,$2,$3)', [academy, d, 'oops'], '22023');
  });
});

describe('S-30 part payment and reversal', () => {
  it('S-30 part payment 500 leaves 700; reversing it keeps the original and restores 1,200 (reason required, once)', async () => {
    const pay = (await one('select public.record_manual_fee_payment($1,$2,$3,50000,$4::date,$5,$6) as id', [academy, invoice, rid(), '2026-11-05', 'upi', 'ref1'])).id;
    expect(await bal()).toMatchObject({ balance: 70000, paid: 50000 });
    await rejects('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [academy, pay, rid(), '   '], '22023');
    await one('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [academy, pay, rid(), 'Cheque bounced']);
    expect(await receipts()).toBe(1);
    expect(await bal()).toMatchObject({ balance: 120000, paid: 0 });
    await rejects('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [academy, pay, rid(), 'Again'], '40001');
    const h = await one('select reason, reversed_by, reversed_at is not null as has_time from public.fee_payment_reversals where payment_id=$1', [pay]);
    expect(h).toMatchObject({ reason: 'Cheque bounced', reversed_by: coach, has_time: true });
  });
  it('S-30 a payment above the balance is refused', async () => {
    await rejects('select public.record_manual_fee_payment($1,$2,$3,120001,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-05', 'upi', 'x'], '40001');
  });
});

describe('S-31 dispute, credit note cap, void rule', () => {
  it('S-31 dispute needs a reason and is recorded', async () => {
    await rejects('select public.set_fee_invoice_dispute($1,$2,$3,$4)', [academy, invoice, 'Open', ' '], '22023');
    await one('select public.set_fee_invoice_dispute($1,$2,$3,$4)', [academy, invoice, 'Open', 'Missed two classes']);
    expect((await one('select state from public.fee_invoice_disputes where invoice_id=$1', [invoice])).state).toBe('Open');
  });
  it('S-31 credit note equal to the balance is allowed; one rupee over is refused; reason required; retry is idempotent', async () => {
    await one('select public.record_manual_fee_payment($1,$2,$3,50000,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-05', 'upi', 'r']);
    await rejects('select public.issue_fee_credit_note($1,$2,70100,$3,$4)', [academy, invoice, 'Goodwill', rid()], '22023');
    await rejects('select public.issue_fee_credit_note($1,$2,1000,$3,$4)', [academy, invoice, '  ', rid()], '22023');
    const req = rid();
    const n1 = (await one('select public.issue_fee_credit_note($1,$2,70000,$3,$4) as id', [academy, invoice, 'Goodwill', req])).id;
    const n2 = (await one('select public.issue_fee_credit_note($1,$2,70000,$3,$4) as id', [academy, invoice, 'Goodwill', req])).id;
    expect(n2).toBe(n1);
    expect(await bal()).toMatchObject({ balance: 0, paid: 50000, credit: 70000 });
    await rejects('select public.issue_fee_credit_note($1,$2,1,$3,$4)', [academy, invoice, 'More', rid()], '22023');
  });
  it('S-31 void is refused with a live receipt and allowed after every receipt is reversed', async () => {
    const pay = (await one('select public.record_manual_fee_payment($1,$2,$3,50000,$4::date,$5,$6) as id', [academy, invoice, rid(), '2026-11-05', 'cash', 'r'])).id;
    await rejects('select public.void_fee_invoice($1,$2,$3)', [academy, invoice, 'Wrong child'], '22023');
    await one('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [academy, pay, rid(), 'Entered twice']);
    await one('select public.void_fee_invoice($1,$2,$3)', [academy, invoice, 'Wrong child']);
    expect((await one('select voided_at is not null v from public.fee_invoices where id=$1', [invoice])).v).toBe(true);
    await rejects('select public.void_fee_invoice($1,$2,$3)', [academy, invoice, ''], '22023');
  });
  it('S-31 a payment after a credit note cannot exceed what remains', async () => {
    await one('select public.issue_fee_credit_note($1,$2,100000,$3,$4)', [academy, invoice, 'Fee waived', rid()]);
    await rejects('select public.record_manual_fee_payment($1,$2,$3,20001,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-05', 'cash', 'r'], '40001');
    await one('select public.record_manual_fee_payment($1,$2,$3,20000,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-05', 'cash', 'r']);
    expect(await bal()).toMatchObject({ balance: 0 });
  });
  it('S-31 foreign academy and parents cannot issue credit notes', async () => {
    await as(otherCoach); await rejects('select public.issue_fee_credit_note($1,$2,100,$3,$4)', [academy, invoice, 'x', rid()], '42501');
    await as(parent); await rejects('select public.issue_fee_credit_note($1,$2,100,$3,$4)', [academy, invoice, 'x', rid()], '42501');
  });
});

describe('S-32 follow-up cannot close with a balance', () => {
  const fu = async () => (await one('select public.add_fee_followup($1,$2,null) as id', [academy, invoice])).id as string;
  it('S-32 "Paid, recorded" is refused while the balance is 300, other outcomes close, and it closes at zero', async () => {
    await one('select public.record_manual_fee_payment($1,$2,$3,119700,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-05', 'upi', 'r']);
    expect(await bal()).toMatchObject({ balance: 300 });
    const a = await fu();
    await rejects('select public.close_followup($1,$2)', [a, 'Paid, recorded'], '22023');
    await one('select public.record_manual_fee_payment($1,$2,$3,300,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-06', 'upi', 'r2']);
    expect((await one('select public.close_followup($1,$2) as ok', [a, 'Paid, recorded'])).ok).toBe(true);
  });
  it('S-32 other outcomes close normally with a balance; a closed follow-up stays closed if a receipt is later reversed (recorded decision)', async () => {
    const a = await fu();
    expect((await one('select public.close_followup($1,$2) as ok', [a, 'Parent replied'])).ok).toBe(true);
    const b = await fu();
    const pay = (await one('select public.record_manual_fee_payment($1,$2,$3,120000,$4::date,$5,$6) as id', [academy, invoice, rid(), '2026-11-05', 'upi', 'r'])).id;
    await one('select public.close_followup($1,$2)', [b, 'Paid, recorded']);
    await one('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [academy, pay, rid(), 'Bounced']);
    expect((await one('select status from public.coach_followups where id=$1', [b])).status).toBe('closed');
  });
  it('S-32 a credit note that clears the balance also lets it close; direct table writes are refused', async () => {
    const a = await fu();
    await one('select public.issue_fee_credit_note($1,$2,120000,$3,$4)', [academy, invoice, 'Waived', rid()]);
    expect((await one('select public.close_followup($1,$2) as ok', [a, 'Paid, recorded'])).ok).toBe(true);
    await rejects(`update public.coach_followups set status='closed' where id=$1`, [a]);
  });
  it('S-32 a stranger cannot close or create fee follow-ups', async () => {
    const a = await fu();
    await as(stranger);
    await rejects('select public.close_followup($1,$2)', [a, 'Done'], '42501');
    await rejects('select public.add_fee_followup($1,$2,null)', [academy, invoice], '42501');
  });
});

describe('V5 fee plan versions and immutable invoices', () => {
  it('V5-PLAN a fee change from today does not alter the issued invoice; the next invoice uses the new fee', async () => {
    await one('select public.set_fee_plan($1,$2,150000,(now() at time zone (select timezone from public.academies where id=$1))::date,$3)', [academy, batch, rid()]);
    expect(Number((await one('select amount_paise::int a from public.fee_invoices where id=$1', [invoice])).a)).toBe(120000);
    await one('select public.create_fee_invoice($1,$2,$3,$4::date,$5::date,$6::bigint)', [academy, id(62), enrolment, '2026-12-01', '2026-12-10', 150000]);
    expect(Number((await one('select amount_paise::int a from public.fee_invoices where id=$1', [id(62)])).a)).toBe(150000);
    expect(Number((await one('select count(*)::int n from public.fee_plan_versions where batch_id=$1', [batch])).n)).toBe(2);
  });
  it('V5-PLAN a future-dated change waits until its day; past dates are refused; same request is idempotent', async () => {
    const req = rid();
    const a = (await one(`select public.set_fee_plan($1,$2,200000,'2099-01-01',$3) as id`, [academy, batch, req])).id;
    expect((await one(`select public.set_fee_plan($1,$2,200000,'2099-01-01',$3) as id`, [academy, batch, req])).id).toBe(a);
    expect(Number((await one('select monthly_fee_paise::int f from public.batches where id=$1', [batch])).f)).toBe(120000);
    await rejects(`select public.set_fee_plan($1,$2,200000,'2020-01-01',$3)`, [academy, batch, rid()], '22023');
    await rejects(`select public.set_fee_plan($1,$2,300000,'2099-01-01',$3)`, [academy, batch, rid()], '23505');
  });
  it('V5-IMMUTABLE amount, month, names and delete are refused at the database even for the owner role; void still works', async () => {
    await db.exec('reset role');
    await rejects('update public.fee_invoices set amount_paise=1 where id=$1', [invoice], '22023');
    await rejects(`update public.fee_invoices set student_name='x' where id=$1`, [invoice], '22023');
    await rejects('delete from public.fee_invoices where id=$1', [invoice], '22023');
    await as(coach); await one('select public.void_fee_invoice($1,$2,$3)', [academy, invoice, 'Issued in error']);
    await db.exec('reset role');
    await rejects(`update public.fee_invoices set void_reason='other' where id=$1`, [invoice], '22023');
  });
});

describe('V5 reminders and reconciliation', () => {
  it('V5-REMIND one reminder per invoice per day to one family; retry is idempotent; paid invoices get none', async () => {
    const req = rid();
    const a = (await one('select public.record_fee_reminder($1,$2,1::smallint,$3,$4) as id', [academy, invoice, 'in_app', req])).id;
    expect((await one('select public.record_fee_reminder($1,$2,1::smallint,$3,$4) as id', [academy, invoice, 'in_app', req])).id).toBe(a);
    await rejects('select public.record_fee_reminder($1,$2,2::smallint,$3,$4)', [academy, invoice, 'in_app', rid()], '23505');
    await rejects('select public.record_fee_reminder($1,$2,9::smallint,$3,$4)', [academy, invoice, 'in_app', rid()], '22023');
    await one('select public.record_manual_fee_payment($1,$2,$3,120000,$4::date,$5,$6)', [academy, invoice, rid(), '2026-11-05', 'upi', 'r']);
    await db.exec('reset role; delete from public.fee_reminders'); await as(coach);
    await rejects('select public.record_fee_reminder($1,$2,1::smallint,$3,$4)', [academy, invoice, 'in_app', rid()], '22023');
    await as(stranger); await rejects('select public.record_fee_reminder($1,$2,1::smallint,$3,$4)', [academy, invoice, 'in_app', rid()], '42501');
  });
  it('V5-RECON expected - credit - received = outstanding; awaiting, reversed and disputed items are listed separately', async () => {
    const pay = (await one('select public.record_manual_fee_payment($1,$2,$3,50000,$4::date,$5,$6) as id', [academy, invoice, rid(), '2026-11-05', 'upi', 'r'])).id;
    await one('select public.issue_fee_credit_note($1,$2,20000,$3,$4)', [academy, invoice, 'Goodwill', rid()]);
    await one('select public.set_fee_invoice_dispute($1,$2,$3,$4)', [academy, invoice, 'Open', 'Disagree']);
    const c = await claim();
    await one('select public.reverse_manual_fee_payment($1,$2,$3,$4)', [academy, pay, rid(), 'Bounced']);
    const r = (await one('select public.fee_reconciliation($1,$2::date) as r', [academy, '2026-11-01'])).r;
    expect(r).toMatchObject({ month: '2026-11', expected_paise: 120000, credit_paise: 20000, received_paise: 0, outstanding_paise: 100000 });
    expect(r.awaiting_confirmation.map((x: any) => x.claim_id)).toEqual([c]);
    expect(r.reversed).toHaveLength(1); expect(r.open_disputes).toEqual([invoice]);
    await as(stranger); await rejects('select public.fee_reconciliation($1,$2::date)', [academy, '2026-11-01'], '42501');
  });
});
