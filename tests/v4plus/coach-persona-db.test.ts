// V4P-W0-15 (requirements 16.01, 16.09): coach_persona is owner-only. Validates supabase/candidates/202612131800_coach_persona.sql
// on a DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other] = [1, 2].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
async function code(sql: string, args: unknown[] = []) { await db.exec('savepoint e'); try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; } catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e'); return String(e.code); } }
const rows = async () => (await db.query<{ user_id: string; display_name: string }>('select user_id, display_name from public.coach_persona order by user_id')).rows;
const upsert = (user: string, name: string) => code(`insert into public.coach_persona(user_id, display_name, expertise) values ($1,$2,'{drawing}') on conflict (user_id) do update set display_name = excluded.display_name`, [user, name]);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('coach_persona (V4+ persona store)', () => {
  it('the owner creates, reads and updates only their own row', async () => {
    await as(owner);
    expect(await upsert(owner, 'Ananya')).toBe('ok');
    expect(await upsert(owner, 'Ananya R')).toBe('ok');
    expect(await rows()).toEqual([{ user_id: owner, display_name: 'Ananya R' }]);
  });
  it('another coach can neither read nor write it (fail closed)', async () => {
    await as(owner); await upsert(owner, 'Ananya');
    await as(other);
    expect(await rows()).toEqual([]);
    expect(await upsert(owner, 'Hijack')).toBe('42501');
    expect(await code(`update public.coach_persona set display_name='x' where user_id=$1`, [owner])).toBe('ok');
    await as(owner); expect((await rows())[0].display_name).toBe('Ananya');
  });
  it('anon has no access at all', async () => {
    await as(owner); await upsert(owner, 'Ananya');
    await as(null);
    expect(await code('select * from public.coach_persona')).toBe('42501');
    expect(await upsert(owner, 'x')).toBe('42501');
  });
  it('rejects unknown expertise codes, bad themes and over-long names', async () => {
    await as(owner);
    expect(await code(`insert into public.coach_persona(user_id, expertise) values ($1,'{hacking}')`, [owner])).toBe('23514');
    expect(await code(`insert into public.coach_persona(user_id, theme_key) values ($1,'neon')`, [owner])).toBe('23514');
    expect(await code(`insert into public.coach_persona(user_id, display_name) values ($1,$2)`, [owner, 'A'.repeat(41)])).toBe('23514');
  });
  it('limits stored preferences to 4 KB and keeps updated_at current (review notes)', async () => {
    await as(owner);
    expect(await code(`insert into public.coach_persona(user_id, prefs) values ($1, jsonb_build_object('x', repeat('a', 5000)))`, [owner])).toBe('23514');
    await upsert(owner, 'Ananya');
    await db.exec(`update public.coach_persona set updated_at = '2020-01-01' where user_id = '${owner}'`);
    await upsert(owner, 'Ananya R');
    const r = await db.query<{ fresh: boolean }>(`select updated_at > '2021-01-01' as fresh from public.coach_persona where user_id = $1`, [owner]);
    expect(r.rows[0].fresh).toBe(true);
  });
  it('the owner can delete their own row; deleting the auth user removes it', async () => {
    await as(owner); await upsert(owner, 'Ananya');
    expect(await code('delete from public.coach_persona where user_id=$1', [owner])).toBe('ok');
    expect(await rows()).toEqual([]);
    await upsert(owner, 'Ananya');
    await db.exec('reset role'); await db.query('delete from auth.users where id=$1', [owner]);
    expect(await rows()).toEqual([]);
  });
});
