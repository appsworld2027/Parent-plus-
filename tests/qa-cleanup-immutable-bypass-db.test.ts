// QA-DEF-301 follow-up: the DEV-ONLY QA cleanup must be able to delete a run's invoices and assistant log, which are
// otherwise immutable. The bypass needs BOTH the service_role JWT role AND the transaction-local flag
// parentplus.qa_cleanup='on' (set only by qa_cleanup_parent_plus_run); updates stay refused and truncate stays refused.
// Validates supabase/candidates/202612070100_qa_cleanup_immutable_bypass.sql on a DISPOSABLE in-memory database. Fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, academy, batch, student, enrolment, invoice, assistant] = [1, 11, 31, 21, 41, 61, 71].map(id);
let db: PGlite;
const cand = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
async function run(sql: string) { await db.exec('savepoint e'); try { await db.exec(sql); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return `${e.code}`; } }
const as = (role: 'service_role' | 'authenticated', flag: boolean) =>
  `select set_config('request.jwt.claim.role','${role}',true), set_config('request.jwt.claim.sub','${owner}',true)${flag ? ", set_config('parentplus.qa_cleanup','on',true)" : ''};`;
const count = async (t: string) => Number((await db.query<{ n: number }>(`select count(*)::int n from public.${t}`)).rows[0].n);
beforeAll(async () => {
  db = await supabaseDatabase();
  // The PGlite fixture has no auth.role(); this is Supabase's own definition (role claim of the request JWT).
  await db.exec(`create or replace function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;`);
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300073_followups', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612070100_qa_cleanup_immutable_bypass']) await cand(f);
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'qa-coach-x@example.test',now())`, [owner]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'QA-x-Academy')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'QA Batch')`, [batch, academy]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'QA Kid')`, [student, academy]);
  await db.query(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,$4,'2026-11-01')`, [enrolment, academy, student, batch]);
  await db.query(`insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name) values ($1,$2,$3,'2026-12-01','2026-12-10',150000,'QA Kid','QA Batch')`, [invoice, academy, enrolment]);
  await db.query(`insert into public.academy_assistants(id,academy_id,user_id,granted_by,expires_at) values ($1,$2,$3,$3,now()+interval '30 days')`, [assistant, academy, owner]);
  await db.query(`insert into public.academy_assistant_log(academy_id,assistant_id,actor,action) values ($1,$2,$3,'granted')`, [academy, assistant, owner]);
});
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('QA-DEF-301 follow-up: immutability bypass for the dev-only cleanup only', () => {
  it('service_role + transaction-local flag can delete an invoice', async () => {
    expect(await run(as('service_role', true) + `delete from public.fee_invoices where id='${invoice}'`)).toBe('ok');
    expect(await count('fee_invoices')).toBe(0);
  });
  it('service_role without the flag is still refused (22023)', async () => {
    expect(await run(as('service_role', false) + `delete from public.fee_invoices where id='${invoice}'`)).toBe('22023');
  });
  it('the academy owner (signed in, no flag) still gets 22023 when deleting an invoice', async () => {
    expect(await run(as('authenticated', false) + `delete from public.fee_invoices where id='${invoice}'`)).toBe('22023');
    expect(await count('fee_invoices')).toBe(1);
  });
  it('a signed-in user with the flag set is still refused', async () => {
    expect(await run(as('authenticated', true) + `delete from public.fee_invoices where id='${invoice}'`)).toBe('22023');
  });
  it('the flag never makes an issued invoice editable', async () => {
    expect(await run(as('service_role', true) + `update public.fee_invoices set amount_paise = 1 where id='${invoice}'`)).toBe('22023');
  });
  it('the assistant log: delete allowed only with service_role + flag; update and truncate stay refused', async () => {
    expect(await run(as('service_role', false) + 'delete from public.academy_assistant_log')).toBe('42501');
    expect(await run(as('service_role', true) + 'update public.academy_assistant_log set detail = detail')).toBe('42501');
    expect(await run(as('service_role', true) + 'truncate public.academy_assistant_log')).toBe('42501');
    expect(await run(as('service_role', true) + 'delete from public.academy_assistant_log')).toBe('ok');
    expect(await count('academy_assistant_log')).toBe(0);
  });
});
describe('the dev-only cleanup sets the flag for its own transaction only', () => {
  it("qa_cleanup_parent_plus_run sets parentplus.qa_cleanup='on' (is_local) after its service_role check and before deleting invoices", () => {
    const fn = readFileSync('testing/support/dev-only/qa_cleanup_parent_plus_run.sql', 'utf8');
    const flag = fn.indexOf("set_config('parentplus.qa_cleanup', 'on', true)");
    expect(flag).toBeGreaterThan(fn.indexOf("auth.role() is distinct from 'service_role'"));
    expect(flag).toBeLessThan(fn.indexOf('delete from public.fee_invoices'));
    expect(flag).toBeLessThan(fn.indexOf('delete from public.academy_assistant_log'));
  });
});
