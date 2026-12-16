// FB16 S3 (CP-A5, CP-B1): candidate 202612161100 on a DISPOSABLE in-memory database (PGlite) only. NOT APPLIED to any hosted project. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [meera, ravi, owner] = [1, 2, 3].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const save = async (u: string | null, g: string | null = 'F', exp: string[] = ['drawing', 'music'], phone: string | null = null, cls: string | null = 'Drawing', lat: number | null = null, lng: number | null = null) => {
  await as(u); return call('select public.save_coach_profile($1,$2,$3,$4,$5,$6)', [g, exp, phone, cls, lat, lng]);
};
const mine = async (u: string) => { await as(u); return (await db.query<any>('select * from public.coach_profile')).rows; };

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec('reset role');
  for (const [u, e] of [[meera, 'meera'], [ravi, 'ravi'], [owner, 'owner']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.exec(readFileSync('supabase/candidates/202612161100_fb16_s3_coach_profile.sql', 'utf8'));
}, 120000);
afterAll(async () => { await db?.close(); });

describe('FB16-S3 coach_profile (disposable database)', () => {
  it('a signed-in user saves their own profile; expertise is de-duplicated and location rounded to 2 decimals', async () => {
    expect((await save(meera, 'F', ['music', 'drawing', 'drawing'], '9876543210', 'Drawing', 12.97161, 77.59461)).error).toBe('');
    const rows = await mine(meera);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ gender: 'F', expertise: ['drawing', 'music'], phone: '9876543210', class_name: 'Drawing', set_up_by: null });
    expect(Number(rows[0].lat)).toBe(12.97); expect(Number(rows[0].lng)).toBe(77.59);
    expect(rows[0].confirmed_at).not.toBeNull();
  });
  it('saving again updates the same row and keeps location when none is sent', async () => {
    expect((await save(meera, 'M', ['chess'], null, 'Chess')).error).toBe('');
    const rows = await mine(meera);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ gender: 'M', expertise: ['chess'], phone: null });
    expect(Number(rows[0].lat)).toBe(12.97);
  });
  it('fails closed: anon refused, gender must be M or F, bad phone refused', async () => {
    expect((await save(null)).error).toMatch(/42501/);
    for (const g of ['X', null, '']) expect((await save(ravi, g)).error).toBe('22023');
    expect((await save(ravi, 'F', ['drawing'], '12345')).error).toBe('23514');
  });
  it('a user cannot read or write another user\'s profile', async () => {
    expect(await mine(ravi)).toHaveLength(0);
    await as(ravi);
    expect((await call('insert into public.coach_profile(user_id,gender) values ($1,$2)', [meera, 'F'])).error).toBe('42501');
    expect((await call('update public.coach_profile set gender = $1 where user_id = $2', ['F', meera])).rows).toEqual([]);
    await as(meera);
    expect((await db.query<any>('select gender from public.coach_profile')).rows[0].gender).toBe('M');
  });
  it('identity set up by someone else is private to its setter and owner until confirmed (data model; S4 owns the flow)', async () => {
    await db.exec('reset role');
    await db.query('insert into public.coach_profile(user_id,gender,set_up_by) values ($1,$2,$3)', [ravi, 'M', owner]);
    expect(await mine(owner)).toHaveLength(1);
    expect(await mine(ravi)).toHaveLength(1);
    expect(await mine(meera)).toHaveLength(1); // only her own, never the owner-set row
    await as(meera);
    expect((await db.query<any>('select user_id from public.coach_profile')).rows.map(r => r.user_id)).toEqual([meera]);
    await as(ravi);
    expect((await call('insert into public.coach_profile(user_id,gender,set_up_by) values ($1,$2,$3)', [ravi, 'F', owner])).error).toBe('42501');
  });
  it('QA P216: a coach cannot rewrite set_up_by or confirmed_at on their own row by a direct update', async () => {
    await db.exec('reset role');
    await db.query('delete from public.coach_profile where user_id = $1', [ravi]);
    await db.query('insert into public.coach_profile(user_id,gender,set_up_by) values ($1,$2,$3)', [ravi, 'M', owner]);
    await as(ravi);
    expect((await call('update public.coach_profile set set_up_by = null, confirmed_at = now(), gender = $1 where user_id = $2', ['F', ravi])).error).toBe('');
    await db.exec('reset role');
    const row = (await db.query<any>('select gender, set_up_by, confirmed_at from public.coach_profile where user_id = $1', [ravi])).rows[0];
    expect(row.gender).toBe('F');
    expect(row.set_up_by).toBe(owner);
    expect(row.confirmed_at).toBeNull();
  });
  it('QA P216: when the coach saves their own profile through save_coach_profile the owner-set row is confirmed and keeps set_up_by', async () => {
    expect((await save(ravi, 'M', ['chess'], null, 'Chess')).error).toBe('');
    await db.exec('reset role');
    const row = (await db.query<any>('select set_up_by, confirmed_at from public.coach_profile where user_id = $1', [ravi])).rows[0];
    expect(row.set_up_by).toBe(owner);
    expect(row.confirmed_at).not.toBeNull();
  });
});
