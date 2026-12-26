// QA-DEF-13748: after a new admin password another device's old key passed library_admin_check for up to an hour. supabase/candidates/202612254310_v6_admin_key_ends.sql on a DISPOSABLE in-memory database. Fictional accounts only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [founder, coach, here, there, theirs] = [1, 2, 71, 72, 73].map(id), FILE = '202612254310_v6_admin_key_ends';
let db: PGlite, before: unknown;
/** As PostgREST does it: the whole key, which the login service signed. */
const as = (u: string, session: string | null) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set request.jwt.claims = '${JSON.stringify({ sub: u, ...(session && { session_id: session }) })}'; set role authenticated;`);
const check = async () => (await db.query<{ x: boolean }>('select public.library_admin_check() x')).rows[0].x;
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202612231000_content_library', '202612231100_copy_admin', '202612231110_v6_copy_admin_fixes', '202612231120_v6_copy_rules']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('create table if not exists auth.sessions(id uuid primary key, user_id uuid not null, not_after timestamptz)');
  for (const u of [founder, coach]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${u.slice(-1)}@example.test`]);
  await db.query('insert into coach_private.provider_admins(user_id) values ($1)', [founder]); await db.query('insert into auth.sessions(id,user_id) values ($1,$2),($3,$2),($4,$5)', [here, founder, there, theirs, coach]);
  await db.exec('delete from auth.sessions where id = \'' + there + '\''); // a new password: the login service ends every other sign-in
  await as(founder, there); before = await check(); await db.exec('reset role');
  for (let i = 0; i < 2; i++) await db.exec(readFileSync(`supabase/candidates/${FILE}.sql`, 'utf8'));
}, 60_000);
it('the fault: before the file an ended sign-in still passed', () => expect(before).toBe(true));
it('an ended sign-in passes no admin page any more, and changes nothing', async () => {
  await as(founder, there); expect(await check()).toBe(false); await expect(db.query('select public.library_copy_list()')).rejects.toMatchObject({ code: '42501' }); await expect(db.query(`select public.library_copy_sync('[]')`)).rejects.toMatchObject({ code: '42501' });
});
it('the sign-in that is still there works; one that has run out, or belongs to somebody else, does not', async () => {
  await as(founder, here); expect(await check()).toBe(true); expect((await db.query('select public.library_copy_list()')).rows).toHaveLength(1);
  await as(founder, theirs); expect(await check()).toBe(false); await as(founder, 'not-a-number'); expect(await check()).toBe(false);
  await db.exec(`reset role; update auth.sessions set not_after = now() - interval '1 minute' where id = '${here}'`); await as(founder, here); expect(await check()).toBe(false); await db.exec(`reset role; update auth.sessions set not_after = now() + interval '1 day' where id = '${here}'`); await as(founder, here); expect(await check()).toBe(true);
});
it('a coach is no admin, whatever the sign-in; nobody may ask the private functions', async () => {
  await as(coach, theirs); expect(await check()).toBe(false); for (const f of ['library_require_admin()', 'signed_in_still()']) await expect(db.query(`select coach_private.${f}`)).rejects.toMatchObject({ code: '42501' });
});
