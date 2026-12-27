// 202612253400: the answer about a planned fee that is not in use is one step: a fee typed meanwhile is never overwritten. Disposable PGlite, fictional data.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, stranger, gone] = [1, 2, 3, 4, 5].map(id), [academy, batch] = [11, 31].map(id), FILE = 'supabase/candidates/202612253400_v6_planned_fee_one_step.sql';
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const today = async () => (await db.query<{ d: string }>(`select (now() at time zone 'Asia/Kolkata')::date::text d`)).rows[0].d;
const settle = async (u: string, seen: number, take: number, request: number, day?: string) => { const from = day ?? await today(); await as(u); try { return (await db.query<{ n: string }>('select public.settle_fee_plan($1,$2,$3,$4,$5::date,$6) n', [academy, batch, seen, take, from, id(request)])).rows[0].n.length; } catch (e) { return (e as { code?: string }).code; } finally { await db.exec('reset role'); } };
const plans = async () => Number((await db.query<{ n: string }>('select count(*) n from public.fee_plan_versions where batch_id=$1', [batch])).rows[0].n);
const fee = async () => Number((await db.query<{ f: string }>('select monthly_fee_paise f from public.batches where id=$1', [batch])).rows[0].f);
/** 3,000 planned from three days ago, and 2,500 typed by hand afterwards. */
const typed = async () => { await db.exec(`reset role; delete from public.fee_plan_versions; update public.batches set monthly_fee_paise=250000`); await db.query(`insert into public.fee_plan_versions(academy_id,batch_id,version,monthly_fee_paise,effective_from,created_by) values ($1,$2,1,0,'2000-01-01',$3),($1,$2,2,300000,(now() at time zone 'Asia/Kolkata')::date - 3,$3)`, [academy, batch, owner]); };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300073_followups', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612020010_enrolment_pause_resume', '202612170200_fee_plan_bounds', '202612171100_fee_admin_and_due_date', '202612252900_v6_admin_applies_due_fee'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [admin, 'a'], [coach, 'c'], [stranger, 's'], [gone, 'g']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, owner]);
  await db.query(`insert into public.academy_staff(academy_id,user_id,role,granted_by) values ($1,$2,'admin',$4),($1,$3,'coach',$4)`, [academy, admin, coach, owner]);
  await db.query(`insert into public.academy_staff(academy_id,user_id,role,granted_by,revoked_at) values ($1,$2,'admin',$3,now())`, [academy, gone, owner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Maths',0)`, [batch, academy]);
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(FILE, 'utf8'));
}, 120_000);
afterAll(async () => { await db?.close(); });

it.each([['the owner', owner], ['an administrator', admin]])('%s takes the planned fee, or keeps the typed one', async (_, who) => {
  await typed(); expect(await settle(who, 250000, 300000, 100)).toBe(36); expect(await fee()).toBe(300000); expect(await plans()).toBe(3);
  await typed(); expect(await settle(who, 250000, 250000, 101)).toBe(36); expect(await fee()).toBe(250000); expect(await plans()).toBe(3);
});
it('a fee typed on another phone meanwhile stays: refused, and nothing is planned', async () => { await typed(); await db.exec('update public.batches set monthly_fee_paise=280000'); expect(await settle(owner, 250000, 300000, 102)).toBe('P0409'); expect(await fee()).toBe(280000); expect(await plans()).toBe(2); });
it('the same request after a lost answer changes nothing more, also when the fee has been typed again since; with other details it is refused', async () => {
  await typed(); await settle(owner, 250000, 300000, 103); expect(await settle(owner, 250000, 300000, 103)).toBe(36); expect(await plans()).toBe(3); await db.exec('update public.batches set monthly_fee_paise=280000'); expect(await settle(owner, 250000, 300000, 103)).toBe(36); expect(await fee()).toBe(280000);
  expect(await settle(owner, 250000, 310000, 103)).toBe('22023');
});
it('the rules of a plan stay: no day that has gone, no fee of nothing, no unknown fee', async () => { await typed(); expect(await settle(owner, 250000, 300000, 104, '2026-01-01')).toBe('22023'); expect(await settle(owner, 250000, 0, 105)).toBe('22023'); expect(await settle(owner, null as never, 300000, 106)).toBe('P0409'); expect(await fee()).toBe(250000); });
it.each([['a coach', coach], ['a stranger', stranger], ['an administrator who was removed', gone]])('%s is refused, and nothing changes', async (_, who) => { await typed(); expect(await settle(who, 250000, 300000, 107)).toBe('42501'); expect(await fee()).toBe(250000); });
it('the class of another academy is refused', async () => {
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Other')`, [id(12), stranger]); await typed(); await as(stranger); await expect(db.query('select public.settle_fee_plan($1,$2,$3,$4,$5::date,$6)', [id(12), batch, 250000, 300000, '2099-01-01', id(108)])).rejects.toMatchObject({ code: '42501' }); await db.exec('reset role'); expect(await fee()).toBe(250000);
});
it('a visitor cannot call it, a signed-in person can', async () => { const may = async (r: string) => (await db.query<{ a: boolean }>(`select has_function_privilege('${r}','public.settle_fee_plan(uuid,uuid,bigint,bigint,date,uuid)','execute') a`)).rows[0].a; expect([await may('anon'), await may('authenticated')]).toEqual([false, true]); });
