// S-45 LAUNCH-ONLY tests (launch: re-enable). Pre-launch the data-request RPCs accept an owner without a confirmed e-mail (founder decision, AGENTS.md section 8 '5 Dec 2026 (evening)', DEBT-21).
// T7 and T23 are moved here verbatim from testing/v4/db/hardening/S-45-data-export-closure-request.test.ts; run with `npm run check:v4-launch`. Original header follows.
// S-45 Data export and closure request: verified requester, nothing deleted until verification, retention rule applies, own academy only.
// Disposable in-memory Postgres (PGlite). Sources: 05-scenarios.md S-45, 06-feature-list.md CP-M5 and CP-M6, 09-ai-privacy-safeguarding.md section 4
// ("export and closure requests with verification; retention rule D-27 open"), prototype v4 V.settings ("Received · awaiting verification",
// "Retention rules need legal review (D-27). Nothing is exported or deleted here."). Fictional data only. Owner of the open parts: P28 (V8).
import { readdirSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../tests/support/supabaseDatabase';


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
  // Launch switch ON (DEBT-21): pre-launch the candidates define require_confirmed_email() as false; these tests check the launch behaviour. Rolled back with the transaction.
  await db.exec("reset role; create or replace function coach_private.require_confirmed_email() returns boolean language sql stable set search_path = '' as 'select true'");
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio'),($5,$6,'Unverified Studio')`, [academy, owner, otherAcademy, other, unverifiedAcademy, unverifiedOwner]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Test'),($3,$2,'Aarav Test'),($4,$5,'Other Academy Child')`, [s1, academy, s2, s3, otherAcademy]);
});
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('S-45 launch: the requester must have a confirmed e-mail', () => {
  it('S-45 T7 a requester whose e-mail is not confirmed is refused and nothing is recorded', async () => {
    await as(unverifiedOwner);
    let refused = false; let code = '';
    await db.exec('savepoint v');
    try { await db.query('select public.request_account_action($1,$2)', [unverifiedAcademy, 'closure']); } catch (e) { refused = true; code = (e as { code?: string }).code ?? ''; }
    await db.exec('rollback to savepoint v; release savepoint v');
    expect(refused, 'an owner with an unconfirmed e-mail was able to file a closure request').toBe(true);
    expect(code).toBe('42501');
    expect(await count('account_requests')).toBe(0);
  });
  it('S-45 T23 an owner whose e-mail is not confirmed cannot file a closure request through the wired screen either', async () => {
    await as(unverifiedOwner);
    let refused = false;
    await db.exec('savepoint v');
    try { await db.query('select public.request_account_closure($1)', [unverifiedAcademy]); } catch { refused = true; }
    await db.exec('rollback to savepoint v; release savepoint v');
    expect(refused, 'an owner with an unconfirmed e-mail filed a closure request').toBe(true);
  });
});
