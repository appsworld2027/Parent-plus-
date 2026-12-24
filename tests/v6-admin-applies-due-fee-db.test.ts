// 202612252900: an administrator can put a fee in force whose day has come, as the owner can; nobody else, and never early. Disposable PGlite, fictional data. ADMIN_FEE_RED=1 runs it without the file and shows the fault.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, stranger, gone] = [1, 2, 3, 4, 5].map(id), [academy, batch] = [11, 31].map(id), FILE = 'supabase/candidates/202612252900_v6_admin_applies_due_fee.sql';
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const apply = async (u: string) => { await as(u); try { return Number((await db.query<{ n: number }>('select public.apply_due_fee_plans($1) n', [academy])).rows[0].n); } catch (e) { return (e as { code?: string }).code; } finally { await db.exec('reset role'); } };
const fee = async () => Number((await db.query<{ f: string }>('select monthly_fee_paise f from public.batches where id=$1', [batch])).rows[0].f);
/** The plan of the class: no fee at first, 3,000 from `days` days after today. */
const plan = async (days: number) => { await db.exec(`reset role; delete from public.fee_plan_versions; update public.batches set monthly_fee_paise=0`); await db.query(`insert into public.fee_plan_versions(academy_id,batch_id,version,monthly_fee_paise,effective_from,created_by) values ($1,$2,1,0,'2000-01-01',$3),($1,$2,2,300000,(now() at time zone 'Asia/Kolkata')::date + $4::int,$3)`, [academy, batch, owner, days]); };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300073_followups', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612020010_enrolment_pause_resume', '202612170200_fee_plan_bounds', '202612171100_fee_admin_and_due_date'])
    await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [admin, 'a'], [coach, 'c'], [stranger, 's'], [gone, 'g']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, owner]);
  await db.query(`insert into public.academy_staff(academy_id,user_id,role,granted_by) values ($1,$2,'admin',$4),($1,$3,'coach',$4)`, [academy, admin, coach, owner]);
  await db.query(`insert into public.academy_staff(academy_id,user_id,role,granted_by,revoked_at) values ($1,$2,'admin',$3,now())`, [academy, gone, owner]);
  await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Maths',0)`, [batch, academy]);
  if (!process.env.ADMIN_FEE_RED) for (let i = 0; i < 2; i++) await db.exec(readFileSync(FILE, 'utf8'));
}, 120_000);
afterAll(async () => { await db?.close(); });

it.each([['the owner', owner], ['an administrator', admin]])('%s puts a fee in force from its day on, and not the day before', async (_, who) => {
  await plan(1); expect(await apply(who)).toBe(1); expect(await fee()).toBe(0); await plan(0); expect(await apply(who)).toBe(1); expect(await fee()).toBe(300000);
});
it.each([['a coach', coach], ['a stranger', stranger], ['an administrator who was removed', gone]])('%s is refused, and nothing changes', async (_, who) => { await plan(0); expect(await apply(who)).toBe('42501'); expect(await fee()).toBe(0); });
it('a visitor cannot call it', async () => { expect((await db.query<{ a: boolean }>(`select has_function_privilege('anon','public.apply_due_fee_plans(uuid)','execute') a`)).rows[0].a).toBe(false); });
/** A second class, with a fee typed by hand after its plans. */
const other = id(32), otherFee = async () => Number((await db.query<{ f: string }>('select monthly_fee_paise f from public.batches where id=$1', [other])).rows[0].f);
it.each([['in none of its plans', 250000], ['of a plan whose day has not come', 400000]])('one class waits: another keeps a fee typed by hand that is %s (P266)', async (_, typed) => {
  await plan(0); await db.query(`insert into public.batches(id,academy_id,name,monthly_fee_paise) values ($1,$2,'Fictional Chess',$3::bigint) on conflict (id) do update set monthly_fee_paise=$3::bigint`, [other, academy, typed]);
  await db.query(`insert into public.fee_plan_versions(academy_id,batch_id,version,monthly_fee_paise,effective_from,created_by) values ($1,$2,1,100000,'2000-01-01',$3),($1,$2,2,200000,'2026-01-01',$3),($1,$2,3,400000,(now() at time zone 'Asia/Kolkata')::date + 40,$3)`, [academy, other, owner]);
  const n = await apply(owner); expect(await otherFee()).toBe(typed); expect(await fee()).toBe(300000); expect(n).toBe(1);
});
it('a class still on an older plan of several takes the latest whose day has come, also one that was missed between', async () => { await db.exec('update public.batches set monthly_fee_paise=100000 where id=\'' + other + '\''); expect(await apply(admin)).toBe(2); expect(await otherFee()).toBe(200000); });
