// V6-SCR-03 candidate 202612231300 on a DISPOSABLE in-memory database (PGlite) only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [meera, ravi] = [1, 2].map(id);
const sql = (name: string) => readFileSync(`supabase/candidates/${name}.sql`, 'utf8');
let db: PGlite, grantsBefore: unknown;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const save = async (u: string | null, gender: string | null, expertise: string[]) => {
  await as(u);
  try { await db.query('select public.save_coach_profile($1,$2,$3,$4,$5,$6)', [gender, expertise, null, null, null, null]); return ''; } catch (e: any) { return String(e.code ?? e.message); }
};
const row = async (u: string) => { await db.exec('reset role'); return (await db.query<any>('select * from public.coach_profile where user_id = $1', [u])).rows[0]; };
const grants = async () => { await db.exec('reset role'); return (await db.query<any>("select proacl::text, prosecdef, proconfig from pg_proc where proname = 'save_coach_profile'")).rows; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec('reset role');
  for (const [u, e] of [[meera, 'meera'], [ravi, 'ravi']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.exec(sql('202612161100_fb16_s3_coach_profile'));
  await save(ravi, 'M', ['yoga', 'chess']);
  grantsBefore = await grants();
  await db.exec('reset role');
  await db.exec(sql('202612231300_v6_profile'));
}, 120000);
afterAll(async () => { await db?.close(); });

describe('202612231300 v6 profile', () => {
  it('keeps the order the coach chose and removes duplicates (V6-R-09)', async () => {
    expect(await save(meera, 'F', ['phonetics', 'drawing', 'phonetics', 'Not A Code', 'football', 'drawing'])).toBe('');
    expect((await row(meera)).expertise).toEqual(['phonetics', 'drawing', 'football']);
  });
  it('saves a profile without a gender, and clears one the coach unpicked', async () => {
    expect(await save(meera, null, ['drawing'])).toBe('');
    expect((await row(meera)).gender).toBeNull();
  });
  it('refuses any other gender, an empty text included, and anyone not signed in', async () => {
    for (const g of ['', 'X', 'f']) expect(await save(meera, g, ['drawing'])).toBe('22023');
    expect(await save(null, 'F', ['drawing'])).toBe('42501');
  });
  it('leaves another coach’s row untouched', async () => {
    expect(await row(ravi)).toMatchObject({ gender: 'M', expertise: ['chess', 'yoga'] });
  });
  it('can be run again, with the same grants and the same caller rights as before', async () => {
    await db.exec('reset role');
    await db.exec(sql('202612231300_v6_profile'));
    expect(await grants()).toEqual(grantsBefore);
    expect((await row(meera)).expertise).toEqual(['drawing']);
  });
});
