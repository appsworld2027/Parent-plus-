// FB16-S4b (D1, D6, A5 #6, B1; C9): academy links and coach invites with or without a class. Validates
// supabase/candidates/202612161020_fb16_links_invites.sql on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, stranger, otherOwner, unconfirmed, anon, oldCoach, admin] = [1, 2, 3, 4, 5, 6, 7, 8].map(id);
const [academy, foreign, batchA, batchF] = [11, 12, 31, 33].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const mk = async (batch: string | null = null, profile: unknown = null, ac = academy) => (await one<{ r: { token: string; id: string; expires_at: string } }>(`select public.create_coach_invite($1,$2,$3::jsonb,null) r`, [ac, batch, profile == null ? null : JSON.stringify(profile)])).r;
const PROFILE = { name: 'Fictional Meera', gender: 'F', expertise: ['Drawing'], phone: '+910000000009' };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e, c, a] of [[owner, 'o@example.test', true, false], [coach, 'c@example.test', true, false], [stranger, 's@example.test', true, false], [otherOwner, 'x@example.test', true, false], [unconfirmed, 'u@example.test', false, false], [anon, 'a@example.test', true, true], [oldCoach, 'old@example.test', true, false], [admin, 'ad@example.test', true, false]] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,$4)', [u, e, c ? new Date().toISOString() : null, a]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy'),($3,$4,'Fictional Other')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$4,'Fictional Far')`, [batchA, academy, batchF, foreign]);
  // An existing staff coach and admin BEFORE the candidate: the migration must backfill the coach's link and leave the admin alone.
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'old@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.query(`select public.grant_staff_role($1,'ad@example.test','admin','{}'::uuid[])`, [academy]);
  await db.exec('reset role');
  await db.exec(readFileSync('supabase/candidates/202612161010_fb16_spaces.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612161020_fb16_links_invites.sql', 'utf8'));
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('migration of existing staff coaches (additive)', () => {
  it('backfills an active link for an existing coach grant, confirmed by the owner, and none for an admin', async () => {
    const rows = (await db.query<{ coach_user_id: string; status: string; confirmed_by_owner_at: string | null; show_academy_on_page: boolean }>(`select coach_user_id,status,confirmed_by_owner_at,show_academy_on_page from public.academy_links`)).rows;
    expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({ coach_user_id: oldCoach, status: 'active', show_academy_on_page: false }); expect(rows[0].confirmed_by_owner_at).not.toBeNull();
    expect((await one(`select count(*)::int n from public.academy_staff where revoked_at is null`)).n).toBe(2);
  });
  it('grant_staff_role then creates a link and revoke_staff_role ends it (one path for both)', async () => {
    await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
    await db.exec('reset role');
    expect((await one(`select status from public.academy_links where coach_user_id=$1`, [coach])).status).toBe('active');
    const sid = (await one<{ id: string }>(`select id from public.academy_staff where user_id=$1`, [coach])).id;
    await as(owner); await db.query(`select public.revoke_staff_role($1)`, [sid]); await db.exec('reset role');
    expect((await one(`select status from public.academy_links where coach_user_id=$1`, [coach])).status).toBe('ended');
  });
});

describe('create_coach_invite', () => {
  it('lets the owner invite with a class and without one; only the hash is stored', async () => {
    await as(owner);
    const a = await mk(batchA, PROFILE); const b = await mk(null);
    expect(a.token).toMatch(/^[0-9a-f]{64}$/); expect(b.id).not.toBe(a.id);
    await db.exec('reset role');
    const row = await one<{ token_hash: string; batch_id: string | null }>(`select token_hash,batch_id from public.academy_invites where id=$1`, [a.id]);
    expect(row.token_hash).not.toBe(a.token); expect(row.batch_id).toBe(batchA);
    expect((await one(`select batch_id from public.academy_invites where id=$1`, [b.id])).batch_id).toBeNull();
  });
  it('fails closed: not the owner, admin, coach, stranger, unconfirmed, anonymous, signed out, another academy batch', async () => {
    for (const u of [coach, admin, stranger, oldCoach]) { await as(u); expect(await err(`select public.create_coach_invite($1,null,null,null)`, [academy])).toMatch(/Not available/); }
    await as(unconfirmed); expect(await err(`select public.create_coach_invite($1,null,null,null)`, [academy])).toMatch(/Not available/);
    await as(anon); expect(await err(`select public.create_coach_invite($1,null,null,null)`, [academy])).toMatch(/Not available/);
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role authenticated`); expect(await err(`select public.create_coach_invite($1,null,null,null)`, [academy])).toMatch(/Sign in/);
    await as(owner); expect(await err(`select public.create_coach_invite($1,$2,null,null)`, [academy, batchF])).toMatch(/batch/i);
    await db.exec('reset role; set role anon'); expect(await err(`select public.create_coach_invite($1,null,null,null)`, [academy])).toMatch(/permission denied/i);
  });
  it('accepts only the lean profile: name, gender M or F, expertise list, phone', async () => {
    await as(owner);
    for (const bad of [{ gender: 'M' }, { expertise: ['Drawing'] }, { name: 'A', gender: null }, { name: 'A', phone: null }, { name: 'A', expertise: null }, { ...PROFILE, gender: 'X' }, { ...PROFILE, flat: '4B' }, { ...PROFILE, expertise: Array(11).fill('a') }, { name: '' }, { ...PROFILE, name: 'x'.repeat(101) }]) expect(await err(`select public.create_coach_invite($1,null,$2::jsonb,null)`, [academy, JSON.stringify(bad)])).toMatch(/profile/i);
  });
  it('caps open invites at 20', async () => {
    await as(owner); for (let i = 0; i < 20; i++) await mk(null);
    expect(await err(`select public.create_coach_invite($1,null,null,null)`, [academy])).toMatch(/Too many/);
  });
});

describe('invites made for an email only work for that account (bearer link when no email)', () => {
  it('an invite with an email is previewed, accepted and declined only by the account with that email; others get the same neutral message', async () => {
    await as(owner);
    const inv = (await one<{ r: { token: string } }>(`select public.create_coach_invite($1,null,null,'C@Example.Test') r`, [academy])).r;
    for (const u of [stranger, otherOwner]) {
      await as(u);
      expect(await err(`select public.preview_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
      expect(await err(`select public.accept_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
      expect(await err(`select public.decline_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
    }
    await as(coach); await db.query(`select public.preview_coach_invite($1)`, [inv.token]); await db.query(`select public.accept_coach_invite($1)`, [inv.token]);
    await db.exec('reset role'); expect((await one(`select count(*)::int n from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).n).toBe(1);
  });
  it('an invite without an email stays a bearer link anyone verified can use', async () => {
    await as(owner); const inv = await mk(null); await as(stranger);
    await db.query(`select public.preview_coach_invite($1)`, [inv.token]); await db.query(`select public.accept_coach_invite($1)`, [inv.token]);
  });
});

describe('preview and accept', () => {
  it('shows the coach the academy, class and the proposed profile; any other token fails the same way', async () => {
    await as(owner); const inv = await mk(batchA, PROFILE);
    await as(coach);
    const p = (await one<{ r: Record<string, unknown> }>(`select public.preview_coach_invite($1) r`, [inv.token])).r;
    expect(p).toMatchObject({ academy_name: 'Fictional Academy', class_name: 'Fictional Clay', profile: PROFILE });
    const e1 = await err(`select public.preview_coach_invite($1)`, ['0'.repeat(64)]); expect(e1).toMatch(/Invite not available/);
    await as(unconfirmed); expect(await err(`select public.preview_coach_invite($1)`, [inv.token])).toMatch(/Invite not available|Not available/);
  });
  it('accept re-checks the class: an invite for a class archived after it was sent is refused and grants nothing (P232 review)', async () => {
    await as(owner); const inv = await mk(batchA, PROFILE); await db.exec('reset role');
    await db.query(`update public.batches set archived_at = now() where id=$1`, [batchA]);
    await as(coach); expect(await err(`select public.accept_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
    await db.exec('reset role'); expect((await one<{ n: number }>(`select count(*)::int n from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).n).toBe(0);
  });
  it('accept creates the grant (assigned class), the link with the coach own space, marks the invite used and purges the profile', async () => {
    await as(owner); const inv = await mk(batchA, PROFILE);
    await as(coach); const r = (await one<{ r: Record<string, unknown> }>(`select public.accept_coach_invite($1) r`, [inv.token])).r;
    expect(r).toMatchObject({ academy_id: academy, profile: PROFILE });
    await db.exec('reset role');
    const staff = await one<{ role: string; batch_ids: string[] }>(`select role,batch_ids from public.academy_staff where user_id=$1 and revoked_at is null`, [coach]);
    expect(staff.role).toBe('coach'); expect(staff.batch_ids).toEqual([batchA]);
    const link = await one<{ coach_space_id: string | null; status: string; show_academy_on_page: boolean }>(`select coach_space_id,status,show_academy_on_page from public.academy_links where coach_user_id=$1 and academy_id=$2`, [coach, academy]);
    expect(link.status).toBe('active'); expect(link.show_academy_on_page).toBe(false);
    expect(link.coach_space_id).toBe((await one<{ id: string }>(`select id from public.academies where owner_id=$1`, [coach])).id);
    const inv2 = await one<{ accepted_by: string; proposed_profile: unknown }>(`select accepted_by,proposed_profile from public.academy_invites where id=$1`, [inv.id]);
    expect(inv2.accepted_by).toBe(coach); expect(inv2.proposed_profile).toBeNull();
    await as(coach); expect(await err(`select public.accept_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
  });
  it('an invite without a class gives a grant with no batches', async () => {
    await as(owner); const inv = await mk(null);
    await as(coach); await db.query(`select public.accept_coach_invite($1)`, [inv.token]); await db.exec('reset role');
    expect((await one<{ batch_ids: string[] }>(`select batch_ids from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).batch_ids).toEqual([]);
  });
  it('refuses the owner, an unconfirmed or anonymous account, an expired or revoked invite', async () => {
    await as(owner); const inv = await mk(null); const rev = await mk(null);
    expect(await err(`select public.accept_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
    await db.query(`select public.revoke_coach_invite($1)`, [rev.id]);
    await db.exec('reset role'); await db.query(`update public.academy_invites set expires_at = now() - interval '1 minute' where id = $1`, [inv.id]);
    for (const [u, t] of [[coach, rev.token], [coach, inv.token]] as const) { await as(u); expect(await err(`select public.accept_coach_invite($1)`, [t])).toMatch(/Invite not available/); }
    await as(owner); const ok = await mk(null);
    for (const u of [unconfirmed, anon]) { await as(u); expect(await err(`select public.accept_coach_invite($1)`, [ok.token])).toMatch(/Not available|Invite not available/); }
  });
  it('refuses a person who is already an admin of the academy', async () => {
    await as(owner); const inv = await mk(null); await as(admin);
    expect(await err(`select public.accept_coach_invite($1)`, [inv.token])).toMatch(/Invite not available/);
  });
});

describe('decline, revoke, expiry purge the proposed profile (DPDP)', () => {
  it('decline and revoke null the profile; list purges an expired one', async () => {
    await as(owner); const a = await mk(null, PROFILE); const b = await mk(null, PROFILE); const c = await mk(null, PROFILE);
    await as(coach); await db.query(`select public.decline_coach_invite($1)`, [a.token]);
    await as(owner); await db.query(`select public.revoke_coach_invite($1)`, [b.id]);
    await db.exec('reset role'); await db.query(`update public.academy_invites set expires_at = now() - interval '1 minute' where id = $1`, [c.id]);
    await as(owner); const list = (await one<{ r: { id: string; status: string }[] }>(`select public.list_coach_invites($1) r`, [academy])).r;
    expect(list.find(x => x.id === c.id)?.status).toBe('expired');
    await db.exec('reset role');
    expect((await one(`select count(*)::int n from public.academy_invites where proposed_profile is not null`)).n).toBe(0);
  });
  it('only the owner lists invites; the list never contains a token or hash', async () => {
    await as(owner); await mk(null, PROFILE);
    const list = (await one<{ r: unknown }>(`select public.list_coach_invites($1) r`, [academy])).r;
    expect(JSON.stringify(list)).not.toMatch(/token/);
    await as(stranger); expect(await err(`select public.list_coach_invites($1)`, [academy])).toMatch(/Not available/);
    await as(coach); expect(await err(`select public.list_coach_invites($1)`, [academy])).toMatch(/Not available/);
  });
});

describe('links: read access and ending', () => {
  it('only the owner and the coach of a link can read it; other academies and strangers read nothing', async () => {
    const n = async (u: string) => { await as(u); return (await one<{ n: number }>(`select count(*)::int n from public.academy_links`)).n; };
    expect(await n(owner)).toBe(1); expect(await n(oldCoach)).toBe(1); expect(await n(stranger)).toBe(0); expect(await n(otherOwner)).toBe(0); expect(await n(unconfirmed)).toBe(0); expect(await n(admin)).toBe(0);
    await as(owner); expect(await err(`insert into public.academy_links(academy_id,coach_user_id,status) values ($1,$2,'active')`, [academy, stranger])).toMatch(/permission denied/i);
    await db.exec('reset role; set role anon'); expect(await err(`select * from public.academy_links`)).toMatch(/permission denied/i);
  });
  it('the owner or the coach can end a link (it revokes the grant); a stranger cannot', async () => {
    const lid = (await one<{ id: string }>(`select id from public.academy_links where coach_user_id=$1`, [oldCoach])).id;
    await as(stranger); expect(await err(`select public.end_academy_link($1)`, [lid])).toMatch(/Not available/);
    await as(unconfirmed); expect(await err(`select public.end_academy_link($1)`, [lid])).toMatch(/Not available/);
    await as(oldCoach); await db.query(`select public.end_academy_link($1)`, [lid]); await db.exec('reset role');
    expect((await one(`select status from public.academy_links where id=$1`, [lid])).status).toBe('ended');
    expect((await one(`select count(*)::int n from public.academy_staff where user_id=$1 and revoked_at is null`, [oldCoach])).n).toBe(0);
  });
  it('my_academy_links lists the coach own links with the academy name only', async () => {
    await as(oldCoach); const rows = (await one<{ r: Record<string, unknown>[] }>(`select public.my_academy_links() r`)).r;
    expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({ academy_name: 'Fictional Academy', status: 'active' }); expect(Object.keys(rows[0])).not.toContain('coach_user_id');
    await as(unconfirmed); expect((await one<{ r: unknown[] }>(`select public.my_academy_links() r`)).r).toEqual([]);
  });
});
