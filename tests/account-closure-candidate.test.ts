// Validates supabase/candidates/202611300075_account_closure.sql on a DISPOSABLE in-memory database only (CL-01..04).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, otherCoach] = [1, 2, 4].map(id); const [academy, otherAcademy] = [11, 12].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, any>[];
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/candidates/202611300075_account_closure.sql', 'utf8')); await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [otherCoach, 'o']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
});
describe('account closure candidate', () => {
  it('CL-01 the owner records a request; it deletes nothing', async () => { await as(coach); expect(await ok(`select public.request_account_closure('${academy}')`)).toBe(true); expect((await rows(`select * from public.account_closure_requests`)).length).toBe(1); expect((await rows(`select id from public.academies`)).length).toBe(1); });
  it('CL-02 a second open request is refused', async () => { await as(coach); expect(await ok(`select public.request_account_closure('${academy}')`)).toBe(false); });
  it('CL-03 cancelling works once; then a new request is allowed', async () => { await as(coach); expect(await ok(`select public.cancel_account_closure('${academy}')`)).toBe(true); expect(await ok(`select public.cancel_account_closure('${academy}')`)).toBe(false); expect(await ok(`select public.request_account_closure('${academy}')`)).toBe(true); });
  it('CL-04 parent, other coach and anon cannot read, request or cancel; direct writes refused', async () => {
    for (const u of [parent, otherCoach]) { await as(u); expect((await rows('select * from public.account_closure_requests')).length).toBe(0); expect(await ok(`select public.request_account_closure('${academy}')`)).toBe(false); expect(await ok(`select public.cancel_account_closure('${academy}')`)).toBe(false); }
    await as(coach); expect(await ok(`select public.request_account_closure('${otherAcademy}')`)).toBe(false); // no open request exists there, so only the owner check can refuse
    await as(parent); expect(await ok(`select public.request_account_closure('${otherAcademy}')`)).toBe(false);
    await as(coach); expect(await ok(`update public.account_closure_requests set cancelled_at = now()`)).toBe(false); expect(await ok(`delete from public.account_closure_requests`)).toBe(false);
    await db.exec(`reset role; set request.jwt.claim.sub = ''; set role anon;`); expect(await ok(`select public.request_account_closure('${academy}')`)).toBe(false);
  });
  it('S-45 DEBT-21: closure from an owner with an unconfirmed e-mail is accepted while the launch switch is off, and refused once it is on', async () => {
    const u = id(8), a = id(18); await db.exec('reset role');
    await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'u8@example.test',null)`, [u]);
    await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional U8')`, [a, u]);
    await as(u); expect(await ok(`select public.request_account_closure('${a}')`)).toBe(true); expect(await ok(`select public.cancel_account_closure('${a}')`)).toBe(true);
    await db.exec(`reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select true';`);
    await as(u); expect(await ok(`select public.request_account_closure('${a}')`)).toBe(false);
    await db.exec(`reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select false';`);
  });
});
