// REVIEW FIX TESTS for 202612211001 (independent review). Run with APPLY_FIX=0 to see them fail on the original candidate.
// Onboarding v2 (ONB-R13, R15, R26; S10, S18, S27; C2, C9): validates supabase/candidates/202612211000_onboarding_v2.sql on a DISPOSABLE
// in-memory database (PGlite). Never applied to any Supabase project. Fictional data only. Setup copied from fb16-s4b-links-candidate.test.ts.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, newbie, otherOwner, unconfirmed, anon, hiddenOwner, coachB] = [1, 2, 3, 4, 5, 6, 7, 8].map(id);
const [academy, foreign, hidden, coachOwn, batchA, batchF, coachBOwn] = [11, 12, 13, 14, 31, 33, 15].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code ?? ''} ${(e as Error).message}`; } };
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const rows = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;
const preview = async (tok: string | null) => (await one<{ r: Record<string, unknown> }>(`select public.invite_preview($1) r`, [tok])).r;
const lookup = (q: string | null) => rows<{ name: string; area: string }>(`select * from public.academy_lookup($1)`, [q]);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e, c, a] of [[owner, 'o@example.test', true, false], [coach, 'c@example.test', true, false], [newbie, 'n@example.test', true, false], [otherOwner, 'x@example.test', true, false], [unconfirmed, 'u@example.test', false, false], [anon, 'a@example.test', true, true], [hiddenOwner, 'h@example.test', true, false], [coachB, 'cb@example.test', true, false]] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,$4)', [u, e, c ? new Date().toISOString() : null, a]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Fictional Clayworks Far'),($5,$6,'Fictional Clay Secret')`, [academy, owner, foreign, otherOwner, hidden, hiddenOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$4,'Fictional Far')`, [batchA, academy, batchF, foreign]);
  await db.query(`insert into public.students(academy_id,name) values ($1,'Fictional Child One')`, [foreign]);
  await db.exec(readFileSync('supabase/candidates/202612161010_fb16_spaces.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612161020_fb16_links_invites.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612211000_onboarding_v2.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612211000_onboarding_v2.sql', 'utf8')); // replay must be safe
  if (process.env.APPLY_FIX !== '0') { await db.exec(readFileSync('supabase/candidates/202612211001_onboarding_v2_review_fixes.sql', 'utf8')); await db.exec(readFileSync('supabase/candidates/202612211001_onboarding_v2_review_fixes.sql', 'utf8')); }
  await db.exec('reset role');
  await as(owner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area One')`);
  await as(otherOwner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area Two')`);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('review findings', () => {
  it('(mutation gap) the owner never finds their own academy in lookup', async () => {
    await as(owner);
    expect(await lookup('Fictional Clay Studio')).toEqual([]);
    expect((await lookup('Clay')).map(r => r.name)).toEqual(['Fictional Clayworks Far']);
  });
  it('F1: done cannot be undone by a direct table write, and no direct insert or update exists for the owner', async () => {
    await as(newbie); await db.query(`select public.coach_onboarding_set('done')`);
    expect(await err(`update public.coach_onboarding set step = 'profile' where user_id = '${newbie}'`)).toMatch(/permission denied/i);
    expect(await err(`insert into public.coach_onboarding(user_id, step) values ('${coach}', 'done')`)).toMatch(/permission denied/i);
    expect((await one<{ s: string }>(`select public.coach_onboarding_get() s`)).s).toBe('done');
    expect((await one<{ s: string }>(`select public.coach_onboarding_set('academy') s`)).s).toBe('done');
  });
  it('F1: the setter still works for the owner only and stays closed to anon and unverified', async () => {
    await as(coach); expect((await one<{ s: string }>(`select public.coach_onboarding_set('academy') s`)).s).toBe('academy');
    await as(newbie); expect((await one<{ s: string | null }>(`select public.coach_onboarding_get() s`)).s).toBeNull();
    await as(anon); expect(await err(`select public.coach_onboarding_set('profile')`)).toMatch(/42501/);
    await as(unconfirmed); expect(await err(`select public.coach_onboarding_set('profile')`)).toMatch(/42501/);
    await db.exec('reset role; set role anon'); expect(await err(`select public.coach_onboarding_set('profile')`)).not.toBe('');
  });
  it('F3: three characters means three non-space characters, and an over-long query is empty and free', async () => {
    await as(newbie);
    expect(await lookup('l c')).toEqual([]); // "Fictional Clay" contains "l c" case-insensitively, spaces do not count
    expect(await lookup('x'.repeat(61))).toEqual([]);
    for (let i = 0; i < 30; i++) { await lookup('l c'); await lookup('x'.repeat(61)); }
    expect((await lookup('Fictional Clay Studio')).length).toBe(1);
  });
  it('F2: stale attempt rows are purged in small batches and never block or count against anyone', async () => {
    await db.exec(`reset role; insert into public.academy_lookup_attempts(user_id, at) select '${coach}', now() - interval '3 days' from generate_series(1, 150)`);
    await as(newbie); await lookup('Clay');
    await db.exec('reset role');
    expect((await one<{ n: number }>(`select count(*)::int n from public.academy_lookup_attempts where at < now() - interval '1 day'`)).n).toBe(50);
    await as(coach); expect((await lookup('Clay')).length).toBe(2);
  });
});
