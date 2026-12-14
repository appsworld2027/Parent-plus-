// Requirement 7.08: save a growth scenario (owner-only table). Validates supabase/candidates/202612141850_growth_scenarios.sql
// on a DISPOSABLE in-memory database only (never a live project). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other] = [1, 2].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return String(e.code); } }
const save = (name = 'Three batches', batches = 3, students = 10, fee = 1500, fees = '{1500,2000,1200}') =>
  code(`insert into public.growth_scenarios(name, batches, students_per_batch, fee_per_month, compare_fees, weekly_minutes_per_batch) values ($1,$2,$3,$4,$5,180)`, [name, batches, students, fee, fees]);
const mine = async () => (await db.query<{ user_id: string; name: string }>('select user_id, name from public.growth_scenarios order by created_at desc, name')).rows;

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612141850_growth_scenarios.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('7.08 growth_scenarios (owner-only saved scenarios)', () => {
  it('the owner saves and reads their own scenario; user_id comes from the session', async () => {
    await as(owner);
    expect(await save()).toBe('ok');
    expect(await mine()).toEqual([{ user_id: owner, name: 'Three batches' }]);
  });
  it('another coach can neither read, change nor delete it, nor save one as the owner (fail closed)', async () => {
    await as(owner); await save();
    await as(other);
    expect(await mine()).toEqual([]);
    expect(await code(`update public.growth_scenarios set name = 'x'`)).toBe('42501'); // no update grant: scenarios are saved or deleted
    expect(await code(`delete from public.growth_scenarios`)).toBe('ok');              // RLS: deletes nothing of the owner's
    expect(await code(`insert into public.growth_scenarios(user_id, name, batches, students_per_batch, fee_per_month) values ($1,'Hijack',1,1,0)`, [owner])).toBe('42501');
    await as(owner); expect(await mine()).toEqual([{ user_id: owner, name: 'Three batches' }]);
  });
  it('anon has no access at all', async () => {
    await as(null);
    expect(await code('select * from public.growth_scenarios')).toBe('42501');
  });
  it('keeps the simulator limits: batches 1–20, learners 1–40, fee ₹0–₹50,000, at most 3 compared fees, name ≤ 60', async () => {
    await as(owner);
    expect(await save('x', 21)).toBe('23514');
    expect(await save('x', 3, 41)).toBe('23514');
    expect(await save('x', 3, 10, 50001)).toBe('23514');
    expect(await save('x', 3, 10, 1500, '{1,2,3,4}')).toBe('23514');
    expect(await save('x', 3, 10, 1500, '{60000}')).toBe('23514');
    expect(await save('x', 3, 10, 1500, '{NULL}')).toBe('23514');        // QA #448: no NULL fee
    expect(await save('x', 3, 10, 1500, '{{1},{2}}')).toBe('23514');     // QA #448: one-dimensional only
    expect(await save('x', 3, 10, 1500, '[5:5]={7}')).toBe('23514');     // QA #448: arrays start at 1
    expect(await save('A'.repeat(61))).toBe('23514');
    expect(await save('  ')).toBe('23514');
  });
  it('allows at most 20 saved scenarios per coach (ARCHITECTURE 17.2)', async () => {
    await as(owner);
    for (let i = 0; i < 20; i++) expect(await save(`S${i}`)).toBe('ok');
    expect(await save('S20')).toBe('P0001');
    await as(other);
    expect(await save('Other coach')).toBe('ok');
  });
  it('stores no child or contact data: only the scenario numbers', async () => {
    const cols = (await db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_schema='public' and table_name='growth_scenarios' order by ordinal_position`)).rows.map(r => r.column_name);
    expect(cols).toEqual(['id', 'user_id', 'name', 'batches', 'students_per_batch', 'fee_per_month', 'compare_fees', 'weekly_minutes_per_batch', 'created_at']);
  });
});
