// 16.11: validates supabase/candidates/202612151960_product_events.sql on a DISPOSABLE in-memory database only. Fictional data.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other, unverified] = [1, 2, 3].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return String(e.code); } }
const ins = (user: string, event = 'today_opened') => code(`insert into public.product_events(user_id, event) values ($1,$2)`, [user, event]);
const count = async () => Number((await db.query<{ n: string }>('select count(*) n from public.product_events')).rows[0].n);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611270022_verified_email_gate.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612151960_product_events.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id, email_confirmed_at) values ($1, now()),($2, now())', [coach, other]);
  await db.query('insert into auth.users(id) values ($1)', [unverified]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('product_events (16.11 sink)', () => {
  it('a coach inserts their own event but cannot read it back (no select grant)', async () => {
    await as(coach);
    expect(await ins(coach)).toBe('ok');
    expect(await code('select * from public.product_events')).toBe('42501');
  });
  it('fails closed: another coach id, anon, unknown event and free text are refused', async () => {
    await as(coach);
    expect(await ins(other)).toBe('42501');
    expect(await ins(coach, 'child_name_Asha')).toBe('23514');
    expect(await code(`insert into public.product_events(user_id, event, card) values ($1,'card_shown','Asha Rao phone')`, [coach])).toBe('23514');
    await as(null);
    expect(await ins(coach)).toBe('42501');
  });
  it('update and delete are not granted', async () => {
    await as(coach); await ins(coach);
    expect(await code(`update public.product_events set event='card_shown'`)).toBe('42501');
    expect(await code('delete from public.product_events')).toBe('42501');
  });
  it('an unverified coach cannot insert', async () => {
    await as(unverified);
    expect(await ins(unverified)).toBe('42501');
  });
  it('a backdated or future `at` is refused by the column grant and cannot dodge the cap', async () => {
    await as(coach);
    expect(await code(`insert into public.product_events(user_id, event, at) values ($1,'today_opened', now() - interval '3 days')`, [coach])).toBe('42501');
    for (let i = 0; i < 205; i++) await ins(coach);
    await db.exec('reset role');
    expect(await count()).toBe(200);
  });
  it('caps one coach at 200 rows a day without erroring', async () => {
    await as(coach);
    for (let i = 0; i < 205; i++) await ins(coach);
    await db.exec('reset role');
    expect(await count()).toBe(200);
  });
});
