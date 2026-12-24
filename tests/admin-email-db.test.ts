// supabase/candidates/202612251500_v6_admin_email.sql on a DISPOSABLE in-memory database. Fictional addresses.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

it('says yes for a confirmed admin only, to visitors too, and gives no other right', async () => {
  const db = await supabaseDatabase(), id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`; await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612251500_v6_admin_email', '202612251500_v6_admin_email']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  for (const [n, e, ok] of [[1, 'Asha@example.test', true], [2, 'coach@example.test', true], [3, 'new@example.test', false]] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,${ok ? 'now()' : 'null'})`, [id(n), e]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1),($2)', [id(1), id(3)]);
  await db.exec('set role anon');
  const is = async (e: string | null) => (await db.query<{ x: boolean }>('select public.library_admin_email($1) x', [e])).rows[0].x;
  expect(await is(' asha@EXAMPLE.test ')).toBe(true);
  for (const e of ['coach@example.test', 'new@example.test', 'nobody@example.test', '%@example.test', '', null]) expect(await is(e), String(e)).toBe(false);
  await expect(db.query('select * from coach_private.provider_admins')).rejects.toThrow();
}, 60_000);
