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
  await db.exec('reset role');
  await as(owner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area One')`);
  await as(otherOwner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area Two')`);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('coach_onboarding_get / set (R15, S10): owner only, additive, resumable', () => {
  it('is empty at first, saves the furthest step, and reads it back', async () => {
    await as(newbie);
    expect((await one<{ s: string | null }>(`select public.coach_onboarding_get() s`)).s).toBeNull();
    expect((await one<{ s: string }>(`select public.coach_onboarding_set('academy') s`)).s).toBe('academy');
    await db.query(`select public.coach_onboarding_set('launchpad')`);
    expect((await one<{ s: string }>(`select public.coach_onboarding_get() s`)).s).toBe('launchpad');
  });
  it('Back may move to an earlier step, but done is final', async () => {
    await as(newbie);
    await db.query(`select public.coach_onboarding_set('launchpad')`);
    expect((await one<{ s: string }>(`select public.coach_onboarding_set('profile') s`)).s).toBe('profile');
    await db.query(`select public.coach_onboarding_set('done')`);
    expect((await one<{ s: string }>(`select public.coach_onboarding_set('academy') s`)).s).toBe('done');
  });
  it('NEGATIVE: an unknown step, null, and a table write that skips the rules are refused', async () => {
    await as(newbie);
    expect(await err(`select public.coach_onboarding_set('finished')`)).toMatch(/22023/);
    expect(await err(`select public.coach_onboarding_set(null)`)).toMatch(/22023/);
    expect(await err(`insert into public.coach_onboarding(user_id, step) values ('${coach}', 'done')`)).not.toBe('');
  });
  it('NEGATIVE: nobody reads another coach\'s step; the table has no anon access', async () => {
    await as(newbie); await db.query(`select public.coach_onboarding_set('launchpad')`);
    await as(coach);
    expect((await one<{ s: string | null }>(`select public.coach_onboarding_get() s`)).s).toBeNull();
    expect((await one<{ n: number }>(`select count(*)::int n from public.coach_onboarding`)).n).toBe(0);
    await db.exec('reset role; set role anon');
    expect(await err(`select public.coach_onboarding_get()`)).not.toBe('');
  });
  it('NEGATIVE: anonymous and unverified accounts are refused', async () => {
    await as(anon); expect(await err(`select public.coach_onboarding_set('profile')`)).toMatch(/42501/);
    await as(unconfirmed); expect(await err(`select public.coach_onboarding_get()`)).toMatch(/42501/);
  });
});

describe('academy_lookup (R26, S27): discoverable only, 3+ characters, name and area only, rate limited', () => {
  it('finds a discoverable academy by part of its name and returns exactly name and area', async () => {
    await as(newbie);
    const r = await lookup('clay stu');
    expect(r).toEqual([{ name: 'Fictional Clay Studio', area: 'Fictional Area One' }]);
    expect(Object.keys(r[0]).sort()).toEqual(['area', 'name']);
  });
  it('NEGATIVE: a non-discoverable academy never appears, even for its exact name', async () => {
    await as(newbie);
    expect(await lookup('Fictional Clay Secret')).toEqual([]);
    expect((await lookup('Clay')).map(r => r.name).sort()).toEqual(['Fictional Clay Studio', 'Fictional Clayworks Far']);
  });
  it('NEGATIVE: switching discovery off removes it at once, and discovery needs an area', async () => {
    await as(owner); await db.query(`select public.academy_set_discovery(false, null)`);
    await as(newbie); expect(await lookup('Fictional Clay Studio')).toEqual([]);
    await as(owner);
    expect(await err(`select public.academy_set_discovery(true, '  ')`)).toMatch(/22023/);
    expect(await err(`select public.academy_set_discovery(true, null)`)).toMatch(/22023/);
  });
  it('NEGATIVE: under 3 characters after trimming returns nothing, and does not use up the allowance', async () => {
    await as(newbie);
    for (const q of ['', '  ', 'cl', '  cl  ', ' c l ', null]) expect(await lookup(q)).toEqual([]);
    for (let i = 0; i < 30; i++) await lookup('ab');
    expect((await lookup('Fictional Clay Studio')).length).toBe(1);
  });
  it('NEGATIVE: wildcard characters match literally, not everything', async () => {
    await as(newbie);
    expect(await lookup('%%%')).toEqual([]); expect(await lookup('___')).toEqual([]);
  });
  it('NEGATIVE: the 11th lookup inside a minute is refused with the calm code P0409, per caller', async () => {
    await as(newbie);
    for (let i = 0; i < 10; i++) await lookup('Clay');
    expect(await err(`select * from public.academy_lookup('Clay')`)).toMatch(/P0409.*slow down/i);
    await as(coach); expect((await lookup('Clay')).length).toBe(2); // another caller is not affected
  });
  it('the allowance returns once the window has passed', async () => {
    await as(newbie);
    for (let i = 0; i < 10; i++) await lookup('Clay');
    await db.exec(`reset role; update public.academy_lookup_attempts set at = now() - interval '2 minutes'`);
    await as(newbie); expect((await lookup('Clay')).length).toBe(2);
  });
  it('NEGATIVE: no child or staff data can be reached; other academies are unreadable; anon and unverified are refused', async () => {
    await as(coach);
    expect((await one<{ n: number }>(`select count(*)::int n from public.academies where id = $1`, [foreign])).n).toBe(0);
    expect((await one<{ n: number }>(`select count(*)::int n from public.students where academy_id = $1`, [foreign])).n).toBe(0);
    expect(await err(`select count(*) from public.academy_lookup_attempts`)).toMatch(/permission denied/i);
    await as(anon); expect(await err(`select * from public.academy_lookup('Clay')`)).toMatch(/42501/);
    await as(unconfirmed); expect(await err(`select * from public.academy_lookup('Clay')`)).toMatch(/42501/);
    await db.exec('reset role; set role anon'); expect(await err(`select * from public.academy_lookup('Clay')`)).not.toBe('');
  });
});

describe('invite_preview (R13, S15): says valid, expired, used or wrong; shows the academy only when valid', () => {
  const mk = async (email: string | null = null) => { await as(owner); const t = (await one<{ r: { token: string; id: string } }>(`select public.create_coach_invite($1,null,null,$2) r`, [academy, email])).r; await db.exec('reset role'); return t; };
  it('valid: academy name and area only (the area works for a private academy too, because the link is the permission)', async () => {
    const t = await mk(); await as(coach);
    expect(await preview(t.token)).toEqual({ status: 'valid', academy_name: 'Fictional Clay Studio', area: 'Fictional Area One' });
    await as(owner); await db.query(`select public.academy_set_discovery(false, null)`);
    await as(coach); expect(await preview(t.token)).toMatchObject({ status: 'valid', academy_name: 'Fictional Clay Studio' });
  });
  it('NEGATIVE: wrong, empty, null and garbled tokens leak nothing', async () => {
    await as(coach);
    for (const bad of ['nope', '', null, 'a'.repeat(64), '%', "' or 1=1 --"]) expect(await preview(bad)).toEqual({ status: 'wrong' });
  });
  it('NEGATIVE: expired and used invites say so and carry no academy data', async () => {
    const t = await mk(); const u = await mk();
    await db.query(`update public.academy_invites set expires_at = now() - interval '1 day' where id = $1`, [t.id]);
    await as(coach); expect(await preview(t.token)).toEqual({ status: 'expired' });
    await db.query(`select public.accept_coach_invite($1)`, [u.token]);
    expect(await preview(u.token)).toEqual({ status: 'used' });
    await as(owner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area One')`);
  });
  it('NEGATIVE: a revoked invite, an invite for another email, and the owner of that academy all read as wrong', async () => {
    const r = await mk(); const e = await mk('someone.else@example.test'); const o = await mk();
    await as(owner); await db.query(`select public.revoke_coach_invite($1)`, [r.id]);
    await as(coach); expect(await preview(r.token)).toEqual({ status: 'wrong' }); expect(await preview(e.token)).toEqual({ status: 'wrong' });
    await as(owner); expect(await preview(o.token)).toEqual({ status: 'wrong' });
  });
  it('NEGATIVE: anonymous and unverified callers are refused', async () => {
    const t = await mk();
    await as(anon); expect(await err(`select public.invite_preview($1)`, [t.token])).toMatch(/42501/);
    await as(unconfirmed); expect(await err(`select public.invite_preview($1)`, [t.token])).toMatch(/42501/);
    await db.exec('reset role; set role anon'); expect(await err(`select public.invite_preview($1)`, [t.token])).not.toBe('');
  });
  it('F1: accepting links a coach who keeps their own academy as a member of the other one (existing accept_coach_invite, no new path)', async () => {
    const t = await mk(); await as(coach);
    await db.query(`select public.accept_coach_invite($1)`, [t.token]);
    await db.exec('reset role');
    expect((await one<{ n: number }>(`select count(*)::int n from public.academy_staff where user_id=$1 and academy_id=$2 and role='coach' and revoked_at is null`, [coach, academy])).n).toBe(1);
    expect((await one<{ n: number }>(`select count(*)::int n from public.academies where owner_id=$1`, [coach])).n).toBe(1);
    expect((await one<{ n: number }>(`select count(*)::int n from public.academy_links where coach_user_id=$1 and academy_id=$2 and status='active'`, [coach, academy])).n).toBe(1);
  });
});

describe('coach_home_ready (D-ONB-13, S18): a class, a student, or a batch through a linked academy', () => {
  const ready = async () => (await one<{ r: boolean }>(`select public.coach_home_ready() r`)).r;
  it('false for a new coach with nothing', async () => { await as(newbie); await db.query(`select public.ensure_my_space(null, 'Fictional Newbie')`); expect(await ready()).toBe(false); });
  it('true with one class of their own academy', async () => {
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Own')`, [coachOwn, coach]);
    await db.query(`insert into public.batches(academy_id,name) values ($1,'Fictional Own Class')`, [coachOwn]);
    await as(coach); expect(await ready()).toBe(true);
  });
  it('true with one student and no class', async () => {
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Own')`, [coachOwn, coach]);
    await db.query(`insert into public.students(academy_id,name) values ($1,'Fictional Pupil')`, [coachOwn]);
    await as(coach); expect(await ready()).toBe(true);
  });
  it('NEGATIVE: an archived class and an archived student do not count', async () => {
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Own')`, [coachOwn, coach]);
    await db.query(`insert into public.batches(academy_id,name,archived_at) values ($1,'Fictional Old Class',now())`, [coachOwn]);
    await db.query(`insert into public.students(academy_id,name,archived_at) values ($1,'Fictional Old Pupil',now())`, [coachOwn]);
    await as(coach); expect(await ready()).toBe(false);
  });
  it('true with a batch assigned through a linked academy; NEGATIVE: linked with no batch, or a revoked grant, is not enough', async () => {
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional CoachB Own')`, [coachBOwn, coachB]);
    const inv = async (batch: string | null) => { await as(owner); const t = (await one<{ r: { token: string } }>(`select public.create_coach_invite($1,$2,null,null) r`, [academy, batch])).r.token; await as(coachB); await db.query(`select public.accept_coach_invite($1)`, [t]); };
    await inv(null); expect(await ready()).toBe(false); // linked, but no batch assigned yet
    await inv(batchA); expect(await ready()).toBe(true);
    await db.exec('reset role'); await db.query(`update public.academy_staff set revoked_at = now() where user_id = $1`, [coachB]);
    await as(coachB); expect(await ready()).toBe(false);
  });
  it('NEGATIVE: someone else\'s class never counts; anonymous and unverified are false-closed', async () => {
    await as(newbie); expect(await ready()).toBe(false);
    await as(anon); expect(await err(`select public.coach_home_ready()`)).toMatch(/42501/);
    await as(unconfirmed); expect(await err(`select public.coach_home_ready()`)).toMatch(/42501/);
  });
});

describe('static rules for the candidate file (C2, C9)', () => {
  const sql = readFileSync('supabase/candidates/202612211000_onboarding_v2.sql', 'utf8').split('\n').filter(l => !l.trimStart().startsWith('--')).join('\n');
  it('uses P0409, never 40001; no destructive statements; every function pins search_path', () => {
    expect(sql).not.toMatch(/40001/);
    expect(sql).toMatch(/P0409/);
    expect(sql).not.toMatch(/\b(drop table|drop column|truncate|delete from public\.(academies|students|batches))/i);
    const fns = sql.match(/create or replace function [\s\S]*?\$\$;?/g) ?? [];
    expect(fns.length).toBeGreaterThanOrEqual(6);
    for (const f of fns) expect(f).toMatch(/set search_path\s*=\s*''/);
  });
  it('every public function is revoked from public and anon', () => {
    for (const f of ['coach_onboarding_get()', 'coach_onboarding_set(text)', 'academy_set_discovery(boolean,text)', 'academy_lookup(text)', 'invite_preview(text)', 'coach_home_ready()']) expect(sql).toContain(`'${f}'`);
    expect(sql).toMatch(/revoke all on function public\.%s from public, anon/);
  });
});
