// FB16-S4b follow-up (P232 / QA P233): 202612161020 is ALREADY APPLIED on parentplus-dev, so the class re-check ships as the additive candidate
// 202612161021 (create or replace accept_coach_invite + one revoke). This test applies the APPLIED shape of 1020 (re-check line removed), shows the gap,
// then applies 1021 and shows the fix. DISPOSABLE database, fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach] = [1, 2].map(id);
const [academy, batchA] = [11, 31].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const mk = async (batch: string | null, profile: unknown = null) => (await one<{ r: { token: string } }>(`select public.create_coach_invite($1,$2,$3::jsonb,null) r`, [academy, batch, profile === null ? null : JSON.stringify(profile)])).r;
const applied1020 = () => readFileSync('supabase/candidates/202612161020_fb16_links_invites.sql', 'utf8').split('\n').filter(l => !l.includes('Class-access re-check (P232)') && !l.includes("i.batch_id is not null and not exists (select 1 from public.batches b where b.id = i.batch_id and b.academy_id = i.academy_id and b.archived_at is null)")).join('\n');

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612161010_fb16_spaces']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(applied1020());
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o@example.test'], [coach, 'c@example.test']] as const) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay')`, [batchA, academy]);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('as applied (1020 without the re-check): the gap', () => {
  it('an invite for a class archived after it was sent is still accepted', async () => {
    await as(owner); const inv = await mk(batchA); await db.exec('reset role');
    await db.query(`update public.batches set archived_at = now() where id=$1`, [batchA]);
    await as(coach); expect(await err(`select public.accept_coach_invite($1)`, [inv.token])).toBe('');
  });
});

describe('after 202612161021', () => {
  beforeAll(async () => { await db.exec('reset role'); await db.exec(readFileSync('supabase/candidates/202612161021_fb16_accept_invite_class_recheck.sql', 'utf8')); });
  it('an archived class is refused and grants nothing; an open class is still accepted', async () => {
    await as(owner); const bad = await mk(batchA); const ok = await mk(null); await db.exec('reset role');
    await db.query(`update public.batches set archived_at = now() where id=$1`, [batchA]);
    await as(coach); expect(await err(`select public.accept_coach_invite($1)`, [bad.token])).toMatch(/Invite not available/);
    await db.exec('reset role'); expect((await one<{ n: number }>(`select count(*)::int n from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).n).toBe(0);
    await as(coach); expect(await err(`select public.accept_coach_invite($1)`, [ok.token])).toBe('');
  });
  it('keeps the grants: authenticated may call it, anon may not; fb16_profile_ok is closed to anon and public, and create_coach_invite with a profile still works', async () => {
    await db.exec('reset role');
    expect((await one<{ a: boolean; b: boolean }>(`select has_function_privilege('authenticated','public.accept_coach_invite(text)','execute') a, has_function_privilege('anon','public.accept_coach_invite(text)','execute') b`))).toEqual({ a: true, b: false });
    expect((await one<{ a: boolean }>(`select has_function_privilege('anon','coach_private.fb16_profile_ok(jsonb)','execute') a`)).a).toBe(false);
    expect((await one<{ a: boolean }>(`select has_function_privilege('authenticated','coach_private.fb16_profile_ok(jsonb)','execute') a`)).a).toBe(false);
    await as(owner); expect(await err(`select public.create_coach_invite($1,null,'{"name":"Fictional Meera"}'::jsonb,null)`, [academy])).toBe('');
  });
});
