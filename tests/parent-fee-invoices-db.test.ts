// QA-DEF-2001 (S2, P117): the parent app needs the child's open invoices so it can show the UPI link and "I have paid".
// Validates supabase/candidates/202612070400_parent_fee_invoices.sql on a DISPOSABLE in-memory database (PGlite). Fictional data.
// Rules: a parent sees only invoices of children they are ACTIVELY linked to; voided and fully paid invoices are left out;
// the row carries no child name and no other family's data; "I have paid" (claim_fee_paid) never pays an invoice.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, oldParent, otherCoach] = [1, 2, 3, 4, 5].map(id);
const [academy, otherAcademy, batch, otherBatch] = [11, 12, 31, 32].map(id);
const [kid, sibling, oldKid, otherKid] = [21, 22, 23, 24].map(id);
const [enrol, enrolSibling, enrolOld, enrolOther] = [41, 42, 43, 44].map(id);
const [open1, paidInv, voidInv, siblingInv, oldInv, otherInv] = [61, 62, 63, 64, 65, 66].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
type Row = { invoice_id: string; student_id: string; academy_id: string; academy_name: string; billing_month: string; due_on: string; balance_paise: number; open_claim: boolean; amount_paise: number; paid_paise: number };
type Receipt = { payment_id: string; invoice_id: string; student_id: string; academy_id: string; academy_name: string; billing_month: string; amount_paise: number; method: string | null; paid_on: string | null; recorded_at: string };
const receipts = async () => ((await db.query<{ r: Receipt[] }>('select public.list_parent_fee_receipts() r')).rows[0].r ?? []) as Receipt[];
const list = async () => ((await db.query<{ r: Row[] }>('select public.list_parent_fee_invoices() r')).rows[0].r ?? []) as Row[];
async function code(sql: string) { try { await db.exec(sql); return 'ok'; } catch (e: any) { return `${e.code}`; } }

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300073_followups', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612070400_parent_fee_invoices', '202612170400_parent_fee_receipts'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [oldParent, 'o'], [otherCoach, 'x']] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Clay Juniors'),($3,$4,'Other Batch')`, [batch, academy, otherBatch, otherAcademy]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$5,'Ria Test'),($2,$5,'Sibling Test'),($3,$5,'Old Test'),($4,$6,'Other Test')`, [kid, sibling, oldKid, otherKid, academy, otherAcademy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$5,$6,$9,'2026-11-01'),($2,$5,$7,$9,'2026-11-01'),($3,$5,$8,$9,'2026-11-01'),($4,$10,$11,$12,'2026-11-01')`,
    [enrol, enrolSibling, enrolOld, enrolOther, academy, kid, sibling, oldKid, batch, otherAcademy, otherKid, otherBatch]);
  const inv = (i: string, a: string, e: string, m: string, name: string, b: string) => db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name) values ($1,$2,$3,$4::date,($4::date + 9),150000,$5,$6)`, [i, a, e, m, name, b]);
  await inv(open1, academy, enrol, '2026-12-01', 'Ria Test', 'Clay Juniors');
  await inv(paidInv, academy, enrol, '2026-11-01', 'Ria Test', 'Clay Juniors');
  await inv(siblingInv, academy, enrolSibling, '2026-12-01', 'Sibling Test', 'Clay Juniors');
  await inv(oldInv, academy, enrolOld, '2026-12-01', 'Old Test', 'Clay Juniors');
  await inv(otherInv, otherAcademy, enrolOther, '2026-12-01', 'Other Test', 'Other Batch');
  await db.query(`insert into public.fee_payments(invoice_id,academy_id,amount_paise,source,mode,request_id,provider_payment_id) values ($1,$2,150000,'gateway','live',$3,'fictional_live')`, [paidInv, academy, id(95)]);
  await inv(voidInv, academy, enrol, '2026-10-01', 'Ria Test', 'Clay Juniors');
  await db.exec('set session_replication_role = replica');
  await db.query(`update public.fee_invoices set voided_at=now(), void_reason='duplicate' where id=$1`, [voidInv]);
  // Payments: open1 has a live part payment (50000, cash), one that was reversed (30000) and a test-mode one (10000); the sibling, the ended-link child, the other academy and the voided invoice also have payments the parent must NOT see.
  const pay = (invoice: string, acad: string, n: number, amount: number, mode: string, method: string, day: string) => db.query(`insert into public.fee_payments(invoice_id,academy_id,amount_paise,source,mode,request_id,paid_on,method,reference) values ($1,$2,$4,'manual',$5,$3,$7::date,$6,'SECRET-REF-1')`, [invoice, acad, id(n), amount, mode, method, day]);
  await pay(open1, academy, 201, 50000, 'live', 'cash', '2026-12-02');
  await pay(open1, academy, 202, 30000, 'live', 'upi', '2026-12-03');
  await pay(open1, academy, 203, 10000, 'test', 'cash', '2026-12-03');
  await pay(siblingInv, academy, 204, 20000, 'live', 'cash', '2026-12-02');
  await pay(oldInv, academy, 205, 5000, 'live', 'cash', '2026-12-02');
  await pay(otherInv, otherAcademy, 206, 7000, 'live', 'cash', '2026-12-02');
  await pay(voidInv, academy, 207, 9000, 'live', 'cash', '2026-10-02');
  await db.query(`insert into public.fee_payment_reversals(payment_id,academy_id,request_id,reason,reversed_by) select p.id,p.academy_id,$2,'entered twice',$3 from public.fee_payments p where p.request_id=$1`, [id(202), id(301), coach]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','F1'),($3,$4,'Old Parent','F2')`, [id(51), parent, id(52), oldParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Ria'),($3,$4,'Old')`, [id(71), id(51), id(72), id(52)]);
  // parent: ACTIVE link to kid only (not to the sibling). oldParent: ENDED link to oldKid.
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id,active)
    values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7,true),($1,$8,$9,$10,$11,'o@example.test',now(),$6,$12,false)`,
    [academy, kid, id(51), id(71), parent, coach, id(81), oldKid, id(52), id(72), oldParent, id(82)]);
  await db.exec('set session_replication_role = origin');
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('QA-DEF-2001 list_parent_fee_invoices: the parent sees only their own child\'s open invoices', () => {
  it('the linked parent gets exactly the open December invoice for their child (not paid, not voided, not the sibling)', async () => {
    await as(parent);
    const rows = await list();
    expect(rows.map(r => r.invoice_id)).toEqual([open1]);
    expect(rows[0]).toMatchObject({ student_id: kid, academy_id: academy, academy_name: 'Fictional Clay Studio', billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 100000, amount_paise: 150000, paid_paise: 50000, open_claim: false });
  });
  it('the row carries the invoice total and what has been paid (QA-DEF-6317) but no child name, batch name, reference or other column', async () => {
    await as(parent);
    expect(Object.keys((await list())[0]).sort()).toEqual(['academy_id', 'academy_name', 'amount_paise', 'balance_paise', 'billing_month', 'credit_paise', 'due_on', 'invoice_id', 'open_claim', 'paid_paise', 'student_id']);
  });
  it('a stranger, a parent whose link ended and another academy\'s coach get an empty list', async () => {
    for (const u of [stranger, oldParent, otherCoach]) { await as(u); expect(await list(), u).toEqual([]); }
  });
  it('signed out is refused (42501)', async () => {
    await db.exec('reset role; reset request.jwt.claim.sub; set role authenticated;');
    expect(await code('select public.list_parent_fee_invoices()')).toBe('42501');
    await db.exec('reset role');
    expect((await db.query<{ ok: boolean }>(`select has_function_privilege('anon', 'public.list_parent_fee_invoices()', 'execute') ok`)).rows[0].ok).toBe(false);
  });
  it('"I have paid" only records a claim: the invoice stays unpaid until the coach confirms', async () => {
    await as(parent);
    await db.exec('begin');
    await db.query('select public.claim_fee_paid($1,$2)', [open1, id(901)]);
    const [row] = await list();
    expect(row).toMatchObject({ invoice_id: open1, balance_paise: 100000, open_claim: true });
    await db.exec('rollback');
  });
  it('the parent still cannot read the invoice table directly', async () => {
    await as(parent);
    expect((await db.query('select id from public.fee_invoices')).rows).toEqual([]);
  });
});

describe('QA-DEF-6317 invoice total and part payments', () => {
  it('amount, live paid (reversed and test-mode payments excluded) and balance add up for the linked parent', async () => {
    await as(parent);
    const [row] = await list();
    expect(row.amount_paise).toBe(150000); expect(row.paid_paise).toBe(50000); expect(row.balance_paise).toBe(row.amount_paise - row.paid_paise);
  });
});

describe('QA-DEF-6315 list_parent_fee_receipts: the parent sees only live, unreversed payments of their own child', () => {
  it('returns exactly the 50000 cash payment on the December invoice and the 150000 gateway payment on November', async () => {
    await as(parent);
    const rows = await receipts();
    expect(rows.map(r => [r.invoice_id, r.amount_paise, r.method]).sort()).toEqual([[open1, 50000, 'cash'], [paidInv, 150000, null]].sort());
    expect(rows.every(r => r.student_id === kid && r.academy_id === academy && r.academy_name === 'Fictional Clay Studio')).toBe(true);
  });
  it('never shows a reversed payment, a test-mode payment, a voided invoice\'s payment, the sibling, an ended link or another academy', async () => {
    await as(parent);
    const rows = await receipts();
    for (const hidden of [id(202), id(203), id(204), id(205), id(206), id(207)]) expect(rows.some(r => r.payment_id === hidden)).toBe(false);
    expect(rows.length).toBe(2);
  });
  it('carries no reference, no recorder, no reversal reason, no child or batch name', async () => {
    await as(parent);
    expect(Object.keys((await receipts())[0]).sort()).toEqual(['academy_id', 'academy_name', 'amount_paise', 'billing_month', 'invoice_id', 'method', 'paid_on', 'payment_id', 'recorded_at', 'student_id']);
    expect(JSON.stringify(await receipts())).not.toMatch(/SECRET-REF|entered twice|Ria Test|Clay Juniors/);
  });
  it('newest first, and at most 200 rows: 201 live payments are capped at 200 and the oldest are dropped', async () => {
    await as(parent);
    const rows = await receipts();
    expect([...rows].sort((a, b) => b.recorded_at.localeCompare(a.recorded_at)).map(r => r.payment_id)).toEqual(rows.map(r => r.payment_id));
    await db.exec('reset role; begin; set session_replication_role = replica');
    // 201 extra live payments on the linked child's December invoice, each one second newer than the last (all newer than the 2 seeded ones).
    await db.query(`insert into public.fee_payments(invoice_id,academy_id,amount_paise,source,mode,request_id,paid_on,method,recorded_at)
      select $1,$2,100,'manual','live', ('00000000-0000-0000-0001-' || lpad(n::text,12,'0'))::uuid, '2026-12-05'::date, 'cash', now() + (n || ' seconds')::interval from generate_series(1,201) n`, [open1, academy]);
    const ids = new Map((await db.query<{ id: string; n: number }>(`select id, right(request_id::text,3)::int n from public.fee_payments where request_id::text like '00000000-0000-0000-0001-%'`)).rows.map(r => [r.n, r.id]));
    await db.exec('set session_replication_role = origin');
    await as(parent);
    const capped = await receipts();
    await db.exec('reset role; rollback');
    expect(capped.length).toBe(200);
    expect(capped[0].payment_id).toBe(ids.get(201));
    expect(capped.some(r => r.payment_id === ids.get(1))).toBe(false);
    expect(capped.some(r => r.payment_id === ids.get(2))).toBe(true);
    expect(capped.every(r => ids.has(Number([...ids].find(([, v]) => v === r.payment_id)?.[0])))).toBe(true); // every kept row is one of the 201 new payments: the 2 seeded (oldest) payments are dropped as well
    expect([...capped].sort((a, b) => b.recorded_at.localeCompare(a.recorded_at)).map(r => r.payment_id)).toEqual(capped.map(r => r.payment_id));
    await as(parent);
    expect((await receipts()).length).toBe(2); // rolled back: other tests unaffected
  });
  it('a stranger, a parent whose link ended and another academy\'s coach get an empty list', async () => {
    for (const u of [stranger, oldParent, otherCoach]) { await as(u); expect(await receipts(), u).toEqual([]); }
  });
  it('signed out is refused (42501); anon cannot execute; authenticated can; both functions are SECURITY DEFINER with an empty search_path', async () => {
    await db.exec('reset role; reset request.jwt.claim.sub; set role authenticated;');
    expect(await code('select public.list_parent_fee_receipts()')).toBe('42501');
    await db.exec('reset role');
    for (const fn of ['public.list_parent_fee_receipts()', 'public.list_parent_fee_invoices()']) {
      const r = (await db.query<{ anon: boolean; auth: boolean; svc: boolean; def: boolean; cfg: string[] }>(`select has_function_privilege('anon','${fn}','execute') anon, has_function_privilege('authenticated','${fn}','execute') auth, has_function_privilege('service_role','${fn}','execute') svc, prosecdef def, to_jsonb(proconfig) cfg from pg_proc where oid='${fn}'::regprocedure`)).rows[0];
      expect(r, fn).toMatchObject({ anon: false, auth: true, def: true }); expect(r.cfg, fn).toEqual(['search_path=""']);
    }
  });
  it('a coach (not a parent) of the academy gets nothing from the parent read, and the parent still cannot read payments directly', async () => {
    await as(coach); expect(await receipts()).toEqual([]);
    await as(parent); expect((await db.query('select id from public.fee_payments')).rows).toEqual([]);
  });
});
