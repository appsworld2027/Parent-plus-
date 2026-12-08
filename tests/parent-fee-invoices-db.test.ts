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
type Row = { invoice_id: string; student_id: string; academy_id: string; academy_name: string; billing_month: string; due_on: string; balance_paise: number; open_claim: boolean };
const list = async () => ((await db.query<{ r: Row[] }>('select public.list_parent_fee_invoices() r')).rows[0].r ?? []) as Row[];
async function code(sql: string) { try { await db.exec(sql); return 'ok'; } catch (e: any) { return `${e.code}`; } }

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300073_followups', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612070400_parent_fee_invoices'])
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
    expect(rows[0]).toMatchObject({ student_id: kid, academy_id: academy, academy_name: 'Fictional Clay Studio', billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 150000, open_claim: false });
  });
  it('the row carries no child name, batch name, amount history or other column', async () => {
    await as(parent);
    expect(Object.keys((await list())[0]).sort()).toEqual(['academy_id', 'academy_name', 'balance_paise', 'billing_month', 'due_on', 'invoice_id', 'open_claim', 'student_id']);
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
    expect(row).toMatchObject({ invoice_id: open1, balance_paise: 150000, open_claim: true });
    await db.exec('rollback');
  });
  it('the parent still cannot read the invoice table directly', async () => {
    await as(parent);
    expect((await db.query('select id from public.fee_invoices')).rows).toEqual([]);
  });
});
