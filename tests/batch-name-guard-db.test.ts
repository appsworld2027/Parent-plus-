// QA-DEF-2401: two tabs running quick start must not create two active batches with the same name.
// Validates supabase/candidates/202612061400_batch_name_guard.sql on a DISPOSABLE in-memory database only. Fictional data only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, academy, other, b1, b2, b3] = [1, 11, 12, 31, 32, 33].map(id);
const intruder = id(2);
let db: PGlite;
const asOwner = () => db.exec(`reset role; set request.jwt.claim.sub='${owner}'; set role authenticated;`);
async function code(sql: string, params: unknown[] = []) {
  await db.exec('savepoint s');
  try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; }
  catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code}:${(e as Error).message}`; }
}
const upsert = (bid: string, name: string, room = '') => code(
  'insert into public.batches(id,academy_id,name,room) values($1,$2,$3,$4) on conflict (id) do update set name=excluded.name, room=excluded.room, academy_id=excluded.academy_id', [bid, academy, name, room]);
const count = async (name: string) => Number((await db.query<{ n: number }>('select count(*)::int as n from public.batches where academy_id=$1 and name=$2', [academy, name])).rows[0].n);

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612061400_batch_name_guard.sql', 'utf8'));
  await db.query('insert into auth.users(id) values($1),($2)', [owner, id(2)]);
}, 60_000);
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', other, id(2), 'Fictional B']);
  await asOwner();
});
afterEach(async () => { await db.exec('reset role; rollback'); });
afterAll(async () => { await db?.close(); });

describe('QA-DEF-2401 one active batch per name', () => {
  it('refuses a second active batch with the same name (case, spaces ignored) with 23505', async () => {
    expect(await upsert(b1, 'Clay Twins')).toBe('');
    expect(await upsert(b2, '  clay   TWINS ')).toMatch(/^23505:/);
    expect(await count('Clay Twins')).toBe(1);
  });
  it('lets the same batch be saved again (retry, room edit) and renamed', async () => {
    expect(await upsert(b1, 'Clay Twins')).toBe('');
    expect(await upsert(b1, 'Clay Twins', 'Room 2')).toBe('');
    expect(await upsert(b1, 'Clay Twins Sat')).toBe('');
    expect(await upsert(b2, 'Clay Twins')).toBe('');
  });
  it('allows the name of an archived batch, but restoring then refuses', async () => {
    expect(await upsert(b1, 'Clay Twins')).toBe('');
    expect(await code('select public.archive_batch($1)', [b1])).toBe('');
    expect(await upsert(b2, 'Clay Twins')).toBe('');
    expect(await code('select public.restore_batch($1)', [b1])).toMatch(/^23505:/);
  });
  it('a different academy may use the same name', async () => {
    expect(await upsert(b1, 'Clay Twins')).toBe('');
    await db.exec('reset role');
    expect(await code('insert into public.batches(id,academy_id,name) values($1,$2,$3)', [b3, other, 'Clay Twins'])).toBe('');
  });
  it('P28 review: another user inserting with this academy id gets the RLS refusal (42501), never 23505, and takes no lock', async () => {
    expect(await upsert(b1, 'Clay Twins')).toBe('');
    const locks = async () => { await db.exec('reset role'); return Number((await db.query<{ n: number }>("select count(*)::int as n from pg_locks where locktype in ('advisory','tuple') and granted")).rows[0].n); };
    const before = await locks();
    await db.exec(`reset role; set request.jwt.claim.sub='${intruder}'; set role authenticated;`);
    const insert = (name: string) => code('insert into public.batches(id,academy_id,name) values($1,$2,$3)', [b2, academy, name]);
    expect(await insert('Clay Twins')).toMatch(/^42501:/);
    expect(await insert('Never Used Name')).toMatch(/^42501:/);
    expect(await locks()).toBe(before);
  });
  it('existing duplicates (made before the guard) can still be edited without changing the name', async () => {
    await db.exec('reset role; alter table public.batches disable trigger batch_active_name_guard');
    await db.query('insert into public.batches(id,academy_id,name) values($1,$3,$4),($2,$3,$4)', [b1, b2, academy, 'Old Dup']);
    await db.exec('alter table public.batches enable trigger batch_active_name_guard'); await asOwner();
    expect(await upsert(b1, 'Old Dup', 'Room 9')).toBe('');
    expect(await code('update public.batches set room=$2 where id=$1', [b2, 'Room 3'])).toBe('');
  });
});
