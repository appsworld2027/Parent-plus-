// S-45 Data export and closure request: verified requester, nothing deleted until verification, retention rule applies, own academy only.
// Disposable in-memory Postgres (PGlite). Sources: 05-scenarios.md S-45, 06-feature-list.md CP-M5 and CP-M6, 09-ai-privacy-safeguarding.md section 4
// ("export and closure requests with verification; retention rule D-27 open"), prototype v4 V.settings ("Received · awaiting verification",
// "Retention rules need legal review (D-27). Nothing is exported or deleted here."). Fictional data only. Owner of the open parts: P28 (V8).
import { readdirSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';


const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, unverifiedOwner] = [1, 2, 3].map(id);
const [academy, otherAcademy, unverifiedAcademy, s1, s2, s3] = [11, 12, 13, 21, 22, 23].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const one = async <T = Record<string, any>>(sql: string, args: unknown[] = []) => (await db.query<T>(sql, args)).rows[0];
async function rejects(sql: string, args: unknown[], code?: string) {
  await db.exec('savepoint e');
  try { await expect(db.query(sql, args)).rejects.toMatchObject(code ? { code } : {}); } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
}
const request = (a: string, kind: 'export' | 'closure') => one<{ r: { id: string; already: boolean } }>('select public.request_account_action($1,$2) as r', [a, kind]).then(x => x.r);
const count = async (table: string) => { await db.exec('reset role'); return Number((await one(`select count(*)::int n from public.${table}`)).n); };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611300075_account_requests.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611300075_account_closure.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now()),($3,$4,now()),($5,$6,null)', [owner, 'owner@example.test', other, 'other@example.test', unverifiedOwner, 'unverified@example.test']);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio'),($5,$6,'Unverified Studio')`, [academy, owner, otherAcademy, other, unverifiedAcademy, unverifiedOwner]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Test'),($3,$2,'Aarav Test'),($4,$5,'Other Academy Child')`, [s1, academy, s2, s3, otherAcademy]);
});
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('S-45 requests are recorded once, by the owner, and delete nothing', () => {
  it('S-45 T1 the owner\'s export request is stored as one row in state "received" and nothing is deleted', async () => {
    const before = [await count('students'), await count('academies')];
    await as(owner); const r = await request(academy, 'export');
    expect(r.already).toBe(false);
    await as(owner);
    expect((await db.query('select kind,status from public.account_requests where academy_id=$1', [academy])).rows).toEqual([{ kind: 'export', status: 'received' }]);
    expect([await count('students'), await count('academies')]).toEqual(before);
  });
  it('S-45 T2 a closure request deletes nothing either: students, academy and the request all remain', async () => {
    await as(owner); await request(academy, 'closure');
    expect(await count('students')).toBe(3);
    expect(await count('academies')).toBe(3);
    expect(await count('account_requests')).toBe(1);
  });
  it('S-45 T3 asking twice for the same kind records one request and answers "already"; export and closure can both be open', async () => {
    await as(owner); const a = await request(academy, 'closure'); const b = await request(academy, 'closure');
    expect(a.already).toBe(false); expect(b.already).toBe(true); expect(b.id).toBe(a.id);
    const c = await request(academy, 'export'); expect(c.already).toBe(false);
    expect(await count('account_requests')).toBe(2);
  });
  it('S-45 T4 an unknown kind and a missing sign-in are refused', async () => {
    await as(owner); await rejects('select public.request_account_action($1,$2)', [academy, 'delete'], '22023');
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role authenticated;`);
    await rejects('select public.request_account_action($1,$2)', [academy, 'export'], '42501');
    expect(await count('account_requests')).toBe(0);
  });
  it('S-45 T5 another academy\'s coach cannot request for this academy, cannot read its requests, and clients cannot write the table (X5)', async () => {
    await as(owner); await request(academy, 'export');
    await as(other); await rejects('select public.request_account_action($1,$2)', [academy, 'closure'], '42501');
    await as(other); expect((await db.query('select id from public.account_requests')).rows).toHaveLength(0);
    await as(owner); await rejects("update public.account_requests set status='received'", [], '42501');
    await rejects("delete from public.account_requests", [], '42501');
    await rejects("insert into public.account_requests(academy_id,kind,created_by) values ($1,'export',$2)", [academy, owner], '42501');
  });
  it('S-45 T6 what an owner can read of their academy for an export holds only that academy\'s students', async () => {
    await as(owner);
    const rows = (await db.query<{ name: string }>('select name from public.students order by name')).rows.map(r => r.name);
    expect(rows).toEqual(['Aarav Test', 'Ria Test']);
  });
});

describe('S-45 verification (state model: received, then verified; nothing is deleted before it)', () => {
  it('S-45 T7 a requester whose e-mail is not confirmed is refused and nothing is recorded', async () => {
    // #276 (DEBT-21) put this rule behind the launch switch, off before launch; check it with the switch on (rolled back after each test).
    await db.exec(`reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select true';`);
    await as(unverifiedOwner);
    let refused = false; let code = '';
    await db.exec('savepoint v');
    try { await db.query('select public.request_account_action($1,$2)', [unverifiedAcademy, 'closure']); } catch (e) { refused = true; code = (e as { code?: string }).code ?? ''; }
    await db.exec('rollback to savepoint v; release savepoint v');
    expect(refused, 'an owner with an unconfirmed e-mail was able to file a closure request').toBe(true);
    expect(code).toBe('42501');
    expect(await count('account_requests')).toBe(0);
  });
  it('S-45 T8 a request can move from "received" to "verified" and even then no student, class or note is deleted', async () => {
    await as(owner); const r = await request(academy, 'closure');
    await db.exec('reset role');
    let allowed = true; let why = '';
    await db.exec('savepoint s');
    try { await db.query("update public.account_requests set status='verified' where id=$1", [r.id]); } catch (e) { allowed = false; why = (e as Error).message; }
    await db.exec('rollback to savepoint s; release savepoint s');
    expect(allowed, `status "verified" is not allowed by the table: ${why}`).toBe(true);
    expect(await count('students')).toBe(3);
  });
  it('S-45 T9 no request function deletes or drops anything (retention rule D-27 is still open, so no deletion path may exist yet)', () => {
    const files = readdirSync('supabase/candidates').filter(f => /account_(requests|closure)/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(2);
    for (const f of files) {
      const sql = readFileSync(`supabase/candidates/${f}`, 'utf8').replace(/--.*$/gm, '');
      expect(/\bdelete\s+from\b|\bdrop\s+table\b|\btruncate\b/i.test(sql), `${f} contains a deletion`).toBe(false);
    }
  });
});

// The screen wired into App.tsx today is AccountDataCard, which records closure through request_account_closure (table account_closure_requests).
describe('S-45 closure request through the wired screen (request_account_closure)', () => {
  it('S-45 T20 the owner\'s closure request is stored once, a second one is refused (22023), and no student is deleted', async () => {
    await as(owner); await one('select public.request_account_closure($1)', [academy]);
    await rejects('select public.request_account_closure($1)', [academy], '22023');
    await as(owner);
    expect((await db.query('select cancelled_at from public.account_closure_requests where academy_id=$1', [academy])).rows).toEqual([{ cancelled_at: null }]);
    expect(await count('students')).toBe(3);
  });
  it('S-45 T21 another academy\'s coach cannot request closure for this academy or read its request (X5)', async () => {
    await as(owner); await one('select public.request_account_closure($1)', [academy]);
    await as(other); await rejects('select public.request_account_closure($1)', [academy], '42501');
    await as(other); expect((await db.query('select id from public.account_closure_requests')).rows).toHaveLength(0);
  });
  it('S-45 T22 the request can be cancelled once (history kept), a cancel with nothing open is refused, and a new request is then allowed', async () => {
    await as(owner); await one('select public.request_account_closure($1)', [academy]);
    await one('select public.cancel_account_closure($1)', [academy]);
    await rejects('select public.cancel_account_closure($1)', [academy], '22023');
    await one('select public.request_account_closure($1)', [academy]);
    await db.exec('reset role');
    expect(Number((await one('select count(*)::int n from public.account_closure_requests where academy_id=$1', [academy])).n)).toBe(2);
  });
  it('S-45 T23 an owner whose e-mail is not confirmed cannot file a closure request through the wired screen either', async () => {
    // #276 (DEBT-21) put this rule behind the launch switch, off before launch; check it with the switch on (rolled back after each test).
    await db.exec(`reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select true';`);
    await as(unverifiedOwner);
    let refused = false;
    await db.exec('savepoint v');
    try { await db.query('select public.request_account_closure($1)', [unverifiedAcademy]); } catch { refused = true; }
    await db.exec('rollback to savepoint v; release savepoint v');
    expect(refused, 'an owner with an unconfirmed e-mail filed a closure request').toBe(true);
  });
});
