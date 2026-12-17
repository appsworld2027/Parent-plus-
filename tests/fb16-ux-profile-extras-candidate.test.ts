// FB16 UX onboarding (C2, C9): candidate 202612171000 adds role_kind, call_name, phone_e164 and save_coach_profile_extras. Disposable in-memory database only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [u1, u2] = [1, 2].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612161100_fb16_s3_coach_profile.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612171000_fb16_ux_profile_extras.sql', 'utf8'));
  await db.exec('reset role');
  for (const u of [u1, u2]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${u}@example.test`]);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const save = (n: number) => `select public.save_coach_profile('F', array[${Array.from({ length: n }, (_, i) => `'s${'abcdefgh'[i]}'`).join(',')}]::text[], null, null, null, null)`;

describe('FB16-UX-DB', () => {
  it('stores role, call name and E.164 for the caller only', async () => {
    await as(u1); await db.query(save(2));
    await db.query(`select public.save_coach_profile_extras('both', '  Pri ', '+447700900123')`);
    const r = await db.query<{ role_kind: string; call_name: string; phone_e164: string }>('select role_kind, call_name, phone_e164 from public.coach_profile');
    expect(r.rows).toEqual([{ role_kind: 'both', call_name: 'Pri', phone_e164: '+447700900123' }]);
    await as(u2); expect((await db.query('select 1 from public.coach_profile')).rows).toHaveLength(0);
  });
  it('refuses bad role, bad phone, no profile, signed out and anon; teacher over 3 subjects', async () => {
    await as(u1); await db.query(save(4));
    expect(await err(`select public.save_coach_profile_extras('boss','x',null)`)).toMatch(/Choose a role/);
    expect(await err(`select public.save_coach_profile_extras('owner','x','12345')`)).toMatch(/phone_e164/);
    expect(await err(`select public.save_coach_profile_extras('teacher','x',null)`)).toMatch(/more than 3/);
    expect(await err(`select public.save_coach_profile_extras('owner','x',null)`)).toBe('');
    await as(u2); expect(await err(`select public.save_coach_profile_extras('owner','x',null)`)).toMatch(/Profile not found/);
    await db.exec(`reset role; set role anon`); expect(await err(`select public.save_coach_profile_extras('owner','x',null)`)).toMatch(/permission denied/);
  });
  it('is additive: the original function and columns are unchanged', async () => {
    const cols = (await db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_name='coach_profile'`)).rows.map(r => r.column_name);
    for (const c of ['gender', 'expertise', 'phone', 'class_name', 'lat', 'lng']) expect(cols).toContain(c);
    await as(u1); expect(await err(save(1))).toBe('');
  });
});
