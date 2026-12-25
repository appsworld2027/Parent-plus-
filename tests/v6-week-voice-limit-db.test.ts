// V6-SCR-05 Voice: the usage limit of week-voice (candidate 202612231500), on a disposable in-memory Postgres. Fictional data only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, other, academy] = [1, 2, 11].map(id);
let db: PGlite;
const reserve = (user = coach) => db.query('select public.reserve_week_voice($1,$2)', [academy, user]);
async function refused(run: () => Promise<unknown>) {
  await db.exec('savepoint refused');
  try { await run(); return null; } catch (e) { return (e as { code?: string }).code ?? 'error'; }
  finally { await db.exec('rollback to savepoint refused; release savepoint refused'); }
}
const past = (n: number, ago: string, user = coach) => db.query(`insert into public.week_voice_uses(academy_id,user_id,at) select $1,$2,now()-$3::interval from generate_series(1,${n})`, [academy, user, ago]);

beforeAll(async () => {
  db = await supabaseDatabase();
  const sql = readFileSync(new URL('../supabase/candidates/202612231500_week_voice_limit.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql); // safe to run twice
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'a@example.test',now(),false),($2,'b@example.test',now(),false)`, [coach, other]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [academy, coach, 'Fictional A']);
});
afterEach(async () => { await db.exec('rollback'); });
afterAll(async () => { await db.close(); });

describe('reserve_week_voice', () => {
  it('lets ten through in a day and refuses the eleventh, per coach', async () => {
    for (let i = 0; i < 10; i++) await reserve();
    expect(await refused(() => reserve())).toBe('P0409');
    await expect(reserve(other)).resolves.toBeTruthy();
  });
  it('counts yesterday against the month, not the day', async () => {
    await past(10, '2 days'); await expect(reserve()).resolves.toBeTruthy();
  });
  it('stops at sixty in thirty days', async () => {
    await past(60, '2 days');
    expect(await refused(() => reserve())).toBe('P0002');
  });
  it('forgets use older than thirty days', async () => {
    await past(60, '31 days'); await expect(reserve()).resolves.toBeTruthy();
  });
  it('is for the server only: a coach can neither call it nor read the counter', async () => {
    for (const role of ['authenticated', 'anon']) {
      await db.exec(`set role ${role}`);
      expect(await refused(() => reserve())).toBe('42501');
      expect(await refused(() => db.query('select * from public.week_voice_uses'))).toBe('42501');
      await db.exec('reset role');
    }
    await db.exec('set role service_role'); await expect(reserve()).resolves.toBeTruthy();
  });
});
