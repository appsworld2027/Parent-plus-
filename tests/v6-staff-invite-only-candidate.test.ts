// OD-8 (V6, wave W6): supabase/candidates/202612232100_staff_by_private_link.sql on a DISPOSABLE in-memory database. Fictional data only.
// While e-mail confirmation is off anyone can register any address, so knowing (or registering) an address must never give access to an academy.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, invited, stranger, otherOwner] = [1, 2, 3, 4].map(id), [academy, other, batchA, batchB, foreign] = [11, 12, 31, 32, 33].map(id);
const FILE = 'supabase/candidates/202612232100_staff_by_private_link.sql', ADDRESS = 'tara.coach@example.test';
let db: PGlite;
const sql = (f: string) => db.exec(readFileSync(f, 'utf8'));
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (q: string, p: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(q, p); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code} ${(e as Error).message}`; } };
const call = async <T = any>(q: string, p: unknown[] = []) => (await db.query<{ r: T }>(`select ${q} r`, p)).rows[0].r;
const role = (u: string) => as(u).then(() => call<string | null>('public.staff_role($1)', [academy]));
const staff = async () => { await db.exec('reset role'); return (await db.query<{ id: string; user_id: string; role: string; batch_ids: string[] }>('select id,user_id,role,batch_ids from public.academy_staff where revoked_at is null and academy_id=$1', [academy])).rows; };
const invite = async (email: string | null = ADDRESS) => { await as(owner); return (await call<{ token: string }>('public.create_coach_invite($1,$2,null,$3)', [academy, batchA, email])).token; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202611300080_staff_assistant_invites', '202612051510_staff_roles_matrix', '202612051560_staff_owner_only']) await sql(`supabase/candidates/${f}.sql`);
  await db.exec('reset role');
  // The stranger registered the invited person's address. With confirmation off, Supabase marks it confirmed at once.
  for (const [u, e] of [[owner, 'o@example.test'], [invited, 'tara.own@example.test'], [stranger, ADDRESS], [otherOwner, 'x@example.test']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, e]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Fictional Other')`, [academy, owner, other, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional A'),($3,$2,'Fictional B'),($4,$5,'Fictional Foreign')`, [batchA, academy, batchB, foreign, other]);
  for (const f of ['202612161010_fb16_spaces', '202612161100_fb16_s3_coach_profile', '202612161020_fb16_links_invites', '202612161021_fb16_accept_invite_class_recheck', '202612211000_onboarding_v2', '202612231600_v6_invited']) await sql(`supabase/candidates/${f}.sql`);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('the hole, before the candidate', () => {
  it('an address alone gave a stranger the academy', async () => {
    await as(owner); await call('public.grant_staff_role($1,$2,$3,$4)', [academy, ADDRESS, 'admin', []]);
    expect(await role(stranger)).toBe('admin');
  });
});
const NONE = 'supabase/candidates/202612254320_v6_coach_without_class.sql';
describe('202612254320: a coach may be left without a class, as when joining (QA-DEF-13547)', () => {
  beforeEach(async () => { await sql(FILE); await sql(NONE); await sql(NONE); await db.exec('reset role'); });
  const join = async () => { const t = await invite(null); await as(invited); await call('public.v6_accept_invite($1)', [t]); return (await staff())[0].id; };
  it('the last class is taken away and given back; the coach stays a coach on the same row, and may do nothing for that class', async () => {
    const row = await join(); for (const none of [[], []]) { await as(owner); expect(await call('public.set_staff_role($1,$2,$3)', [row, 'coach', none])).toBe(row); expect(await staff()).toMatchObject([{ id: row, role: 'coach', batch_ids: [] }]); }
    expect(await role(invited)).toBe('coach'); await as(owner); await call('public.set_staff_role($1,$2,$3)', [row, 'coach', [batchA]]); expect(await staff()).toMatchObject([{ id: row, batch_ids: [batchA] }]);
    await as(owner); const admin = await call<string>('public.set_staff_role($1,$2,$3)', [row, 'admin', []]); await as(owner); await call('public.set_staff_role($1,$2,$3)', [admin, 'coach', []]); expect(await staff()).toMatchObject([{ role: 'coach', batch_ids: [] }]);
  });
  it('NEGATIVE: everything else is refused as before', async () => {
    const row = await join(); await as(owner); for (const [r, b, why] of [['owner', [], 'Choose admin'], ['coach', null, 'Choose 0 to 50'], ['coach', [batchA, batchA], 'Choose 0 to 50'], ['coach', [foreign], 'Choose 0 to 50'], ['coach', [null], 'Choose 0 to 50']] as const) expect(await err('select public.set_staff_role($1,$2,$3)', [row, r, b])).toContain(why);
    for (const u of [invited, stranger, otherOwner]) { await as(u); expect(await err('select public.set_staff_role($1,$2,$3)', [row, 'coach', []])).toBe('42501 Not available'); }
    await db.exec('reset role; set role anon'); expect(await err('select public.set_staff_role($1,$2,$3)', [row, 'coach', []])).toMatch(/^42501/);
  });
});
describe('after the candidate', () => {
  beforeEach(async () => { await sql(FILE); await sql(FILE); await db.exec('reset role'); }); // twice: a replay is safe
  it('NEGATIVE: neither function gives access by address, for any role', async () => {
    await as(owner);
    for (const r of ['admin', 'coach']) expect(await err('select public.grant_staff_role($1,$2,$3,$4)', [academy, ADDRESS, r, [batchA]])).toBe('42501 Invite this person with a private link');
    expect(await err('select public.grant_assistant($1,$2,$3,30)', [academy, ADDRESS, [batchA]])).toBe('42501 Invite this person with a private link');
    expect(await role(stranger)).toBeNull(); expect(await staff()).toEqual([]);
  });
  it('NEGATIVE: a stranger who registers the invited address, without the link, sees and joins nothing', async () => {
    await invite(); await as(stranger);
    expect(await call('public.v6_invite_state($1)', ['f'.repeat(64)])).toEqual({ status: 'wrong' });
    for (const f of ['v6_accept_invite', 'accept_coach_invite', 'preview_coach_invite', 'redeem_assistant_invite']) expect(await err(`select public.${f}($1)`, ['f'.repeat(64)]), f).toMatch(/^42501/);
    expect((await db.query('select id from public.academies where id=$1', [academy])).rows).toEqual([]);
    expect((await db.query('select id from public.batches')).rows).toEqual([]);
    expect(await err('select token_hash from public.academy_invites')).toMatch(/^42501/);
    expect(await role(stranger)).toBeNull(); expect(await staff()).toEqual([]);
  });
  it('the person holding an open link joins; then the owner makes them an admin, and a coach again', async () => {
    const t = await invite(null); await as(invited); await call('public.v6_accept_invite($1)', [t]);
    expect(await role(invited)).toBe('coach');
    const row = (await staff())[0].id; await as(owner); const admin = await call<string>('public.set_staff_role($1,$2,$3)', [row, 'admin', []]);
    expect(await role(invited)).toBe('admin'); expect(await staff()).toMatchObject([{ id: admin, user_id: invited, role: 'admin', batch_ids: [] }]);
    await as(owner); await call('public.set_staff_role($1,$2,$3)', [admin, 'coach', [batchB]]);
    expect(await staff()).toMatchObject([{ user_id: invited, role: 'coach', batch_ids: [batchB] }]);
    expect((await db.query(`select status from public.academy_links where coach_user_id=$1 and status='active'`, [invited])).rows).toHaveLength(1);
  });
  describe('set_staff_role', () => {
    const join = async () => { const t = await invite(null); await as(invited); await call('public.v6_accept_invite($1)', [t]); return (await staff())[0].id; };
    it('changing only the classes keeps the same row and link', async () => {
      const row = await join(); await as(owner);
      expect(await call('public.set_staff_role($1,$2,$3)', [row, 'coach', [batchA, batchB]])).toBe(row);
      expect((await staff())[0].batch_ids.sort()).toEqual([batchA, batchB]);
    });
    it('NEGATIVE: only the owner of that academy; not the member, another owner, an admin or a signed-out caller', async () => {
      const row = await join();
      for (const u of [invited, stranger, otherOwner]) { await as(u); expect(await err('select public.set_staff_role($1,$2,$3)', [row, 'admin', []])).toBe('42501 Not available'); }
      await as(owner); const admin = await call<string>('public.set_staff_role($1,$2,$3)', [row, 'admin', []]);
      await as(invited); expect(await err('select public.set_staff_role($1,$2,$3)', [admin, 'coach', [batchA]])).toBe('42501 Not available');
      await db.exec('reset role; set role anon'); expect(await err('select public.set_staff_role($1,$2,$3)', [admin, 'coach', [batchA]])).toMatch(/^42501/);
    });
    it('NEGATIVE: a removed member, an unknown id, another role, no classes, a class twice, a class of another academy', async () => {
      const row = await join(); await as(owner);
      for (const [r, b, why] of [['owner', [], 'Choose admin'], [null, [], 'Choose admin'], ['coach', [], 'Choose 1 to 50'], ['coach', null, 'Choose 1 to 50'], ['coach', [batchA, batchA], 'Choose 1 to 50'], ['coach', [batchA, foreign], 'Choose 1 to 50']] as const)
        expect(await err('select public.set_staff_role($1,$2,$3)', [row, r, b])).toContain(why);
      expect(await err('select public.set_staff_role($1,$2,$3)', [id(99), 'admin', []])).toBe('42501 Not available');
      await call('public.revoke_staff_role($1)', [row]); expect(await err('select public.set_staff_role($1,$2,$3)', [row, 'admin', []])).toBe('42501 Not available');
    });
  });
});
