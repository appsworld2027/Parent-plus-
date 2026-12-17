// QA-DEF-6314 (S3): set_fee_plan accepted an absurd monthly fee (Rs 9,99,99,999) and a same-day correction was refused (23505 -> "Not saved").
// QA-DEF-6325 (S4, PROVISIONAL): a Rs 0 plan is refused (it would make every invoice for the batch unbillable).
// Candidate 202612170200 replaces set_fee_plan (same signature and grants). Disposable PGlite, fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy, batch] = [1, 11, 31].map(id);
const MAX = 10_000_000; // Rs 1,00,000 a month, in paise
let db: PGlite; let today = ''; let aclBefore: unknown;
const sig = 'public.set_fee_plan(uuid,uuid,bigint,date,uuid)';
const acl = async () => (await db.query(`select prosecdef, proconfig, proacl::text acl, proowner::regrole::text owner, has_function_privilege('authenticated','${sig}','execute') auth, has_function_privilege('anon','${sig}','execute') anon, has_function_privilege('service_role','${sig}','execute') svc from pg_proc where oid='${sig}'::regprocedure`)).rows[0];
const plan = (paise: number | null, day: string, req: string) => db.query<{ id: string }>('select public.set_fee_plan($1,$2,$3::bigint,$4::date,$5::uuid) as id', [academy, batch, paise, day, req]);
const codeOf = async (p: Promise<unknown>) => { try { await p; return 'none'; } catch (e) { return (e as { code?: string }).code; } };
const fee = async () => Number((await db.query<{ f: string }>('select monthly_fee_paise f from public.batches where id=$1', [batch])).rows[0].f);
const versions = async () => (await db.query<{ d: string; f: string }>('select effective_from::text d, monthly_fee_paise::text f from public.fee_plan_versions where batch_id=$1 order by version', [batch])).rows;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300073_followups.sql', '202612010071_fee_invoice_disputes.sql', '202612051400_money_v5.sql']) await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  aclBefore = await acl();
  await db.exec(readFileSync('supabase/candidates/202612170200_fee_plan_bounds.sql', 'utf8'));
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'fictional-coach@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, coach]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Maths',120000)`, [batch, academy]);
  today = (await db.query<{ d: string }>(`select ((now() at time zone timezone)::date)::text d from public.academies where id=$1`, [academy])).rows[0].d;
  await db.exec(`set request.jwt.claim.sub='${coach}'; set role authenticated`);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('set_fee_plan bounds and same-day correction', () => {
  it('QA-DEF-6314 refuses an absurd fee (Rs 9,99,99,999) and one paisa above the Rs 1,00,000 cap; accepts the cap', async () => {
    expect(await codeOf(plan(9_999_999_900, today, id(101)))).toBe('22023');
    expect(await codeOf(plan(MAX + 1, today, id(102)))).toBe('22023');
    expect(await versions()).toEqual([]);
    await plan(MAX, today, id(103)); expect(await fee()).toBe(MAX);
  });
  it('QA-DEF-6325 refuses Rs 0 and null', async () => {
    expect(await codeOf(plan(0, '2099-01-01', id(104)))).toBe('22023');
    expect(await codeOf(plan(null, '2099-01-01', id(105)))).toBe('22023');
  });
  it('QA-DEF-6314 a same-day correction replaces that day\'s fee instead of failing; the batch fee follows', async () => {
    await plan(120000, today, id(106)); expect(await fee()).toBe(120000);
    const v = await versions(); expect(v.filter(x => x.d === today)).toEqual([{ d: today, f: '120000' }]);
    expect(await codeOf(plan(150000, today, id(107)))).toBe('none');
    expect((await versions()).filter(x => x.d === today)).toEqual([{ d: today, f: '150000' }]);
    expect(await fee()).toBe(150000);
  });
  it('a retry of the correction is a no-op; replaying the OLD request never reverts the correction', async () => {
    const a = await plan(150000, today, id(107)); const b = await plan(150000, today, id(107)); expect(a.rows[0].id).toBe(b.rows[0].id);
    expect(await codeOf(plan(120000, today, id(106)))).toBe('22023');
    expect(await fee()).toBe(150000);
  });
  it('still refuses a start day in the past, and a normal future version still works', async () => {
    expect(await codeOf(plan(100000, '2000-01-02', id(108)))).toBe('22023');
    await plan(160000, '2099-01-01', id(109)); expect((await versions()).some(x => x.d === '2099-01-01' && x.f === '160000')).toBe(true);
    expect(await fee()).toBe(150000);
  });
  it('grants are exactly what they were before the replace: authenticated and service_role can execute, anon cannot; owner, SECURITY DEFINER and search_path unchanged', async () => {
    await db.exec('reset role');
    const after = await acl();
    expect(after).toEqual(aclBefore);
    expect(after).toMatchObject({ prosecdef: true, auth: true, anon: false });
    expect(String((after as { proconfig: unknown }).proconfig)).toMatch(/search_path="?"?$/);
  });
  it('anon cannot execute it', async () => {
    await db.exec('reset role');
    expect((await db.query<{ ok: boolean }>(`select has_function_privilege('anon','public.set_fee_plan(uuid,uuid,bigint,date,uuid)','execute') ok`)).rows[0].ok).toBe(false);
  });
});
