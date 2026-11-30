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
});
