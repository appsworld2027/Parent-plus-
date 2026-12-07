// QA-DEF-301: the DEV-ONLY QA cleanup function must remove academy_payment_settings and fee_plan_versions before the
// batches and the academy (both reference them, no cascade). Replays the function's delete statements, in order, on a
// DISPOSABLE in-memory database that holds a saved UPI id and a fee change. Never run against a hosted project. Fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy, batch] = [1, 11, 31].map(id);
const FN = readFileSync('testing/support/dev-only/qa_cleanup_parent_plus_run.sql', 'utf8');
const deletes = [...FN.matchAll(/delete from ([a-z_]+\.[a-z_]+)\s+where([^;]+);/g)].map(m => ({ table: m[1], sql: m[0] }));
let db: PGlite;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300073_followups.sql', '202612010071_fee_invoice_disputes.sql', '202612051400_money_v5.sql']) await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'qa-coach-x@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'QA-x-Academy')`, [academy, coach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'QA Batch')`, [batch, academy]);
  await db.query(`insert into public.academy_payment_settings(academy_id,upi_vpa,payee_name,updated_by) values ($1,'qa.coach@okbank','QA Coach',$2)`, [academy, coach]);
  await db.query(`insert into public.fee_plan_versions(academy_id,batch_id,version,monthly_fee_paise,effective_from,created_by) values ($1,$2,1,150000,current_date,$3)`, [academy, batch, coach]);
}, 120_000);
describe('QA-DEF-301 dev-only cleanup covers the money tables', () => {
  it('deletes academy_payment_settings and fee_plan_versions before batches and the academy', () => {
    const at = (t: string) => deletes.findIndex(d => d.table === t);
    for (const t of ['public.academy_payment_settings', 'public.fee_plan_versions']) { expect(at(t), t).toBeGreaterThan(-1); expect(at(t), t).toBeLessThan(at('public.batches')); }
    for (const t of ['public.fee_reminders', 'public.fee_payment_claims', 'public.fee_credit_notes']) { expect(at(t), t).toBeGreaterThan(-1); expect(at(t), t).toBeLessThan(at('public.fee_invoices')); }
    expect(at('public.owner_notices')).toBeGreaterThan(-1); expect(at('public.owner_notices')).toBeLessThan(at('public.support_cases'));
    expect(at('public.batches')).toBeLessThan(at('public.academies'));
  });
  it('replaying the deletes in order removes an academy that saved a UPI id and a fee change (no FK error)', async () => {
    const exists = async (t: string) => (await db.query<{ r: string | null }>('select to_regclass($1)::text r', [t])).rows[0].r !== null;
    await db.exec('begin');
    for (const d of deletes) if (await exists(d.table)) await db.query(d.sql.replace(/p_academy/g, `'${academy}'::uuid`).replace(/p_family|p_coach|p_parent|p_staff/g, 'null::uuid').replace(/= any\(v_links\)/g, `= any(array[]::uuid[])`));
    const left = (await db.query<{ n: number }>(`select (select count(*) from public.academies)+(select count(*) from public.batches)+(select count(*) from public.academy_payment_settings)+(select count(*) from public.fee_plan_versions) as n`)).rows[0].n;
    await db.exec('rollback');
    expect(Number(left)).toBe(0);
  });
});
