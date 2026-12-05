// Validates supabase/candidates/202611300075_account_requests.sql on a DISPOSABLE in-memory database only (ST-02, ST-03).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id); const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
const call = async (kind: string, a = academy) => { try { return (await rows(`select public.request_account_action('${a}','${kind}') r`))[0].r; } catch { return null; } };
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202611300075_account_requests.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
});
describe('account requests candidate', () => {
  it('ST-02 owner records a request once per kind; second call reports the existing one', async () => {
    await as(coach); const a = await call('closure'); expect(a.already).toBe(false); expect(a.id).toBeTruthy();
    const b = await call('closure'); expect(b.already).toBe(true); expect(b.id).toBe(a.id);
    expect((await call('export')).already).toBe(false);
    expect((await rows(`select kind, status from public.account_requests order by kind`))).toEqual([{ kind: 'closure', status: 'received' }, { kind: 'export', status: 'received' }]);
  });
  it('ST-02 unknown kind refused; nothing is deleted from existing data', async () => {
    await as(coach); expect(await call('delete')).toBeNull(); expect(await call('')).toBeNull();
    expect((await rows(`select count(*)::int n from public.academies`))[0].n).toBe(1);
  });
  it('ST-03 parent, other coach and anon cannot request or read; direct writes refused', async () => {
    for (const u of [parent, otherCoach]) { await as(u); expect(await call('export')).toBeNull(); expect((await rows('select * from public.account_requests')).length).toBe(0); }
    await as(coach);
    for (const sql of [`update public.account_requests set status='received'`, `delete from public.account_requests`, `insert into public.account_requests(academy_id,kind,created_by) values ('${academy}','export','${coach}')`]) { let failed = false; try { await db.query(sql); } catch { failed = true; } expect(failed).toBe(true); }
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await call('export')).toBeNull();
  });
  it('ST-02 the database itself refuses a second open request of the same kind, even from a superuser insert', async () => {
    await db.exec('reset role'); let failed = false; try { await db.query(`insert into public.account_requests(academy_id,kind,created_by) values ('${academy}','export','${coach}')`); } catch { failed = true; } expect(failed).toBe(true);
  });
  it('ST-03 each denied role is refused for the right reason, and anon has no execute right', async () => {
    const why = async (u: string) => { await as(u); try { await db.query(`select public.request_account_action('${academy}','export')`); return ''; } catch (e) { return String((e as Error).message); } };
    expect(await why(parent)).toContain('Not available'); expect(await why(otherCoach)).toContain('Not available');
    await db.exec('reset role'); expect((await rows(`select has_function_privilege('anon','public.request_account_action(uuid,text)','execute') a, has_function_privilege('public','public.request_account_action(uuid,text)','execute') p`))[0]).toEqual({ a: false, p: false });
  });
  it('S-45 verification: received -> verified stamps who and when, never goes back, deletes nothing, and clients cannot verify', async () => {
    await db.exec('reset role'); const [r] = await rows(`select id from public.account_requests where academy_id='${academy}' and kind='closure'`);
    await as(coach); let failed = false; try { await db.query(`update public.account_requests set status='verified' where id='${r.id}'`); } catch { failed = true; } expect(failed).toBe(true);
    await db.exec(`reset role; set request.jwt.claim.sub = '${otherCoach}';`); await db.query(`update public.account_requests set status='verified' where id='${r.id}'`);
    const [v] = await rows(`select status, verified_at is not null stamped, verified_by from public.account_requests where id='${r.id}'`);
    expect(v).toEqual({ status: 'verified', stamped: true, verified_by: otherCoach });
    failed = false; try { await db.query(`update public.account_requests set status='received' where id='${r.id}'`); } catch { failed = true; } expect(failed).toBe(true);
    expect((await rows(`select count(*)::int n from public.academies`))[0].n).toBe(2);
  });
  it('S-45 DEBT-21 pre-launch: the launch switch is off, so a signed-in owner with an unconfirmed e-mail can request; still only the owner, and nothing is deleted', async () => {
    const u = id(8), a = id(18); await db.exec('reset role');
    expect((await rows(`select coach_private.require_confirmed_email() s`))[0].s).toBe(false);
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'u8@example.test',null)`, [u]);
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional U8')`, [a, u]);
    await as(u); const r = (await rows(`select public.request_account_action('${a}','closure') r`))[0].r; expect(r.already).toBe(false);
    await as(parent); expect(await call('export', a)).toBeNull();
    await db.exec('reset role'); expect((await rows(`select kind, status from public.account_requests where academy_id='${a}'`))).toEqual([{ kind: 'closure', status: 'received' }]);
    expect((await rows(`select count(*)::int n from public.academies where id='${a}'`))[0].n).toBe(1);
  });
  it('S-45 an owner whose e-mail is not confirmed is refused with a clear reason and nothing is recorded', async () => {
    await db.exec(`reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select true';`);
    const u = id(9), a = id(19); await db.exec('reset role');
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'u@example.test',null)`, [u]);
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional U')`, [a, u]);
    await as(u); let why = ''; try { await db.query(`select public.request_account_action('${a}','export')`); } catch (e) { why = String((e as Error).message); }
    expect(why).toContain('Confirm your e-mail address first');
    await db.exec('reset role'); expect((await rows(`select count(*)::int n from public.account_requests where academy_id='${a}'`))[0].n).toBe(0);
    await db.exec(`reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select false';`);
  });
  it('S-45 both candidates can be re-applied over an existing database (as on parentplus-dev) without losing a request', async () => {
    await db.exec('reset role'); const before = (await rows(`select count(*)::int n from public.account_requests`))[0].n;
    await db.exec(readFileSync('supabase/candidates/202611300075_account_requests.sql', 'utf8')); await db.exec(readFileSync('supabase/candidates/202611300075_account_requests.sql', 'utf8'));
    await db.exec('reset role'); expect((await rows(`select count(*)::int n from public.account_requests`))[0].n).toBe(before);
    expect((await rows(`select pg_get_constraintdef(oid) d from pg_constraint where conname='account_requests_status_check'`))[0].d).toContain('verified');
  });
});
