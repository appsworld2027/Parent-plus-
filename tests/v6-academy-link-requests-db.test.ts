// V6-ACT-25, candidate 202612231310 on a DISPOSABLE in-memory database only. Fictional data only.
// A coach asks from a search result; nothing is joined until the academy's owner approves; no names or addresses reach a searcher.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, newbie, otherOwner, hiddenOwner, unconfirmed] = [1, 2, 3, 4, 5, 6].map(id);
const [academy, foreign, hidden, own, batch] = [11, 12, 13, 14, 15].map(id);
const sql = (name: string) => readFileSync(`supabase/candidates/${name}.sql`, 'utf8');
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
/** The value of a one-column call, or the error code. */
async function run(u: string | null, q: string, params: unknown[] = []): Promise<any> {
  await as(u); await db.exec('savepoint s');
  try { const r = await db.query<any>(q, params); await db.exec('release savepoint s'); return Object.values(r.rows[0] ?? {})[0] ?? null; }
  catch (e: any) { await db.exec('rollback to savepoint s; release savepoint s'); return `error ${e.code}`; }
}
const ask = (u: string | null, name = 'Fictional Clay Studio', area = 'Fictional Area One') => run(u, 'select public.request_academy_link($1,$2)', [name, area]);
const mine = (u: string) => run(u, 'select public.my_academy_link_requests()');
const waiting = (u: string, a = academy) => run(u, 'select public.list_academy_link_requests($1)', [a]);
const decide = (u: string | null, request: string, approve: boolean) => run(u, 'select public.decide_academy_link_request($1,$2)', [request, approve]);
const admin = async (q: string, params: unknown[] = []) => { await db.exec('reset role'); return (await db.query<any>(q, params)).rows; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(sql(f));
  await db.exec('reset role');
  for (const [u, e, c] of [[owner, 'o', true], [coach, 'c', true], [newbie, 'n', true], [otherOwner, 'x', true], [hiddenOwner, 'h', true], [unconfirmed, 'u', false]] as const) {
    await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,$3)', [u, `${e}@example.test`, c ? new Date().toISOString() : null]);
  }
  await db.query(`insert into public.profiles(id,display_name) values ($1,'Fictional Owner'),($2,'Fictional Coach')`, [owner, coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Fictional Far Studio'),($5,$6,'Fictional Secret Studio'),($7,$8,'Fictional Coach Own')`, [academy, owner, foreign, otherOwner, hidden, hiddenOwner, own, coach]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay')`, [batch, academy]);
  await db.query(`insert into public.students(academy_id,name) values ($1,'Fictional Child One')`, [academy]);
  for (const f of ['202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612211000_onboarding_v2', '202612231310_v6_academy_link_requests']) await db.exec(sql(f));
  await db.exec(sql('202612231310_v6_academy_link_requests')); // replay must be safe
  await db.exec('reset role');
  await as(owner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area One')`);
  await as(otherOwner); await db.query(`select public.academy_set_discovery(true, 'Fictional Area Two')`);
  await db.exec('reset role');
}, 120000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('202612231310 academy link requests', () => {
  it('records a request, joins nothing, and shows the coach only what the search already showed', async () => {
    expect(await ask(coach)).toBe('requested');
    expect(await mine(coach)).toEqual([{ academy_name: 'Fictional Clay Studio', area: 'Fictional Area One' }]);
    expect(await admin('select 1 from public.academy_staff where user_id = $1', [coach])).toEqual([]);
    expect(await admin('select 1 from public.academy_links where coach_user_id = $1', [coach])).toEqual([]);
  });
  it('keeps one open request per coach and academy', async () => {
    await ask(coach); expect(await ask(coach)).toBe('requested');
    expect(await admin('select count(*)::int as n from public.academy_link_requests')).toEqual([{ n: 1 }]);
  });
  it('refuses a hidden academy, a wrong area, your own academy, an unconfirmed account and a visitor', async () => {
    expect(await ask(coach, 'Fictional Secret Studio', 'Fictional Area One')).toBe('error 42501');
    expect(await ask(coach, 'Fictional Clay Studio', 'Fictional Area Two')).toBe('error 42501');
    expect(await ask(owner)).toBe('error 42501');
    expect(await ask(unconfirmed)).toBe('error 42501');
    expect(await ask(null)).toBe('error 42501');
  });
  it('lets only the owner see who is asking, by name and never by address, and only the owner decide', async () => {
    await ask(coach);
    const rows = await waiting(owner);
    expect(rows).toEqual([{ id: expect.any(String), coach_name: 'Fictional Coach', requested_at: expect.any(String) }]);
    expect(JSON.stringify(rows)).not.toContain('@');
    expect(await waiting(coach)).toBe('error 42501'); expect(await waiting(otherOwner)).toBe('error 42501');
    for (const u of [coach, otherOwner, null]) expect(await decide(u, rows[0].id, true)).toBe('error 42501');
  });
  it('approval adds the coach with no class, so no child is visible, and the coach can then unlink', async () => {
    await ask(coach); const [{ id: request }] = await waiting(owner);
    expect(await decide(owner, request, true)).toBe(true);
    expect(await admin('select role, batch_ids from public.academy_staff where user_id = $1 and revoked_at is null', [coach])).toEqual([{ role: 'coach', batch_ids: [] }]);
    expect(await admin('select status, coach_space_id from public.academy_links where coach_user_id = $1', [coach])).toEqual([{ status: 'active', coach_space_id: own }]);
    expect(await run(coach, 'select count(*)::int from public.students where academy_id = $1', [academy])).toBe(0);
    expect(await mine(coach)).toEqual([]); expect(await ask(coach)).toBe('linked');
    expect(await decide(owner, request, true)).toBe('error 22023');
  });
  it('a declined request joins nothing and cannot be sent again at once', async () => {
    await ask(coach); const [{ id: request }] = await waiting(owner);
    expect(await decide(owner, request, false)).toBe(true);
    expect(await admin('select 1 from public.academy_staff where user_id = $1', [coach])).toEqual([]);
    expect(await ask(coach)).toBe('error P0409');
  });
  it('waits for a coach who has not finished setting up', async () => {
    await ask(newbie); const [{ id: request }] = await waiting(owner);
    expect(await decide(owner, request, true)).toBe('error P0409');
    expect(await admin('select 1 from public.academy_staff where user_id = $1', [newbie])).toEqual([]);
  });
  it('limits how many requests one coach can send in a day', async () => {
    for (let i = 0; i < 5; i++) await admin(`insert into public.academy_link_requests(academy_id, coach_user_id, status, decided_at) values ($1,$2,'declined', now() - interval '60 days')`, [foreign, coach]);
    expect(await ask(coach)).toBe('error P0409');
  });
  it('has no direct row access', async () => {
    await ask(coach);
    for (const u of [coach, owner, null]) expect(await run(u, 'select count(*) from public.academy_link_requests')).toBe('error 42501');
  });
});
