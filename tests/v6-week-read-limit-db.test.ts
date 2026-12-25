// V6.4: how often AI may read a coach's words (candidate 202612254010), on a disposable in-memory Postgres. Fictional data only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other, academy] = [1, 2, 11].map(id);
let db: PGlite;
const reserve = (user = coach, what = 'read') => db.query(`select public.reserve_week_${what}($1,$2)`, [academy, user]);
async function refused(run: () => Promise<unknown>) {
  await db.exec('savepoint refused');
  try { await run(); return null; } catch (e) { return (e as { code?: string }).code ?? 'error'; }
  finally { await db.exec('rollback to savepoint refused; release savepoint refused'); }
}
const past = (n: number, ago: string) => db.query(`insert into public.week_read_uses(academy_id,user_id,at) select $1,$2,now()-$3::interval from generate_series(1,${n})`, [academy, coach, ago]);
const source = (f: string) => readFileSync(new URL(`../supabase/candidates/${f}.sql`, import.meta.url), 'utf8');

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec('alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role'); // as a hosted project does
  await db.exec(source('202612231500_week_voice_limit'));
  const sql = source('202612254010_v6_week_read_limit'); await db.exec(sql); await db.exec(sql); // safe to run twice
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'a@example.test',now(),false),($2,'b@example.test',now(),false)`, [coach, other]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [academy, coach, 'Fictional A']);
});
afterEach(async () => { await db.exec('rollback'); });
afterAll(async () => { await db?.close(); });

describe('reserve_week_read', () => {
  it('lets ten through in a day and refuses the eleventh, per coach', async () => {
    for (let i = 0; i < 10; i++) await reserve();
    expect(await refused(() => reserve())).toBe('P0409'); await expect(reserve(other)).resolves.toBeTruthy();
  });
  it('has its own count: hearing a recording does not use up a reading', async () => {
    for (let i = 0; i < 10; i++) await reserve(coach, 'voice'); await expect(reserve()).resolves.toBeTruthy();
  });
  it('counts yesterday against the month, not the day', async () => { await past(10, '2 days'); await expect(reserve()).resolves.toBeTruthy(); });
  it('stops at sixty in thirty days, and forgets older ones', async () => {
    await past(60, '31 days'); await expect(reserve()).resolves.toBeTruthy(); await past(59, '2 days'); expect(await refused(() => reserve())).toBe('P0002');
  });
  it('is for the server only', async () => {
    for (const role of ['authenticated', 'anon']) {
      await db.exec(`set role ${role}`);
      expect(await refused(() => reserve())).toBe('42501');
      for (const q of ['select * from public.week_read_uses', 'delete from public.week_read_uses']) expect(await refused(() => db.query(q))).toBe('42501');
      await db.exec('reset role');
    }
    await db.exec('set role service_role'); await expect(reserve()).resolves.toBeTruthy(); expect(await refused(() => db.query('delete from public.week_read_uses'))).toBe('42501');
  });
  it('keeps who and when, never what, and goes with the academy or the person', async () => {
    await reserve(); expect((await db.query<{ c: string }>(`select string_agg(column_name, ',' order by ordinal_position) c from information_schema.columns where table_name='week_read_uses'`)).rows[0].c).toBe('id,academy_id,user_id,at');
    await db.query('delete from public.academies where id=$1', [academy]); await db.query('delete from auth.users where id=$1', [coach]); expect((await db.query('select 1 from public.week_read_uses')).rows).toHaveLength(0);
  });
});
