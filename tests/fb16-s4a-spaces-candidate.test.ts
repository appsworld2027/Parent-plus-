// FB16-S4a (D1, CP-A7; C9): every user owns a space (the academies row, shown as "teaching business profile") and my_spaces lists
// every space the caller can open, own first. Validates supabase/candidates/202612161010_fb16_spaces.sql on a DISPOSABLE in-memory database.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, stranger, anon, unconfirmed] = [1, 2, 3, 4, 5].map(id);
const [academy, batchA] = [11, 31].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
type Row = { id: string; name: string; role: string; is_own: boolean };
const spaces = async () => (await db.query<Row>('select id,name,role,is_own from public.my_spaces()')).rows;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612161010_fb16_spaces.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e, a] of [[owner, 'o@example.test', false], [coach, 'c@example.test', false], [stranger, 's@example.test', false], [anon, 'a@example.test', true]] as const) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),$3)', [u, e, a]);
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'u@example.test',null,false)`, [unconfirmed]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay')`, [batchA, academy]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('ensure_my_space', () => {
  it('creates the caller their own space once, idempotently, with a default name', async () => {
    await as(stranger);
    const a = (await db.query<{ id: string; owner_id: string; name: string }>(`select * from public.ensure_my_space(null, null)`)).rows[0];
    const b = (await db.query<{ id: string }>(`select * from public.ensure_my_space('Other name', 'Fictional Tutor')`)).rows[0];
    expect(a.owner_id).toBe(stranger); expect(a.name.length).toBeGreaterThan(0); expect(b.id).toBe(a.id);
    expect((await db.query(`select count(*)::int n from public.academies where owner_id=$1`, [stranger])).rows[0]).toEqual({ n: 1 });
  });
  it('fails closed: no sign-in and anonymous accounts get nothing; anon role cannot execute', async () => {
    await db.exec('reset role; set request.jwt.claim.sub=\'\'; set role authenticated');
    expect(await err(`select public.ensure_my_space(null,null)`)).toMatch(/Sign in required/);
    await as(anon);
    expect(await err(`select public.ensure_my_space(null,null)`)).toMatch(/Not available/);
    await db.exec('reset role; set role anon');
    expect(await err(`select public.ensure_my_space(null,null)`)).toMatch(/permission denied/i);
  });
  it('refuses an account whose email is not confirmed, like create_academy (restrictive verified_email_only)', async () => {
    await as(unconfirmed);
    expect(await err(`select public.ensure_my_space(null,null)`)).toMatch(/Not available/);
    expect(await err(`select public.create_academy('X','Y')`)).not.toBe('');
    await db.exec('reset role');
    expect((await db.query(`select count(*)::int n from public.academies where owner_id=$1`, [unconfirmed])).rows[0]).toEqual({ n: 0 });
  });
  it('rejects overlong names', async () => {
    await as(stranger);
    expect(await err(`select public.ensure_my_space('${'x'.repeat(101)}', null)`)).toMatch(/name/i);
  });
});

describe('my_spaces', () => {
  it('lists the own space first, then granted spaces, each with the caller role', async () => {
    await as(coach); await db.query(`select * from public.ensure_my_space('Fictional Coach Space', 'Fictional Coach')`);
    const rows = await spaces();
    expect(rows.map(r => [r.role, r.is_own])).toEqual([['owner', true], ['coach', false]]);
    expect(rows[0].name).toBe('Fictional Coach Space'); expect(rows[1].id).toBe(academy);
  });
  it('shows a coach with no own space only the granted academy', async () => {
    await as(coach);
    expect((await spaces()).map(r => r.role)).toEqual(['coach']);
  });
  it('shows nothing to a stranger, an anonymous account or a revoked coach (fail closed)', async () => {
    await as(stranger); expect(await spaces()).toEqual([]);
    await as(anon); expect(await spaces()).toEqual([]);
    await db.exec('reset role'); await db.query(`update public.academy_staff set revoked_at=now() where user_id=$1`, [coach]);
    await as(coach); expect(await spaces()).toEqual([]);
  });
  it('shows nothing to an unconfirmed account even with a grant', async () => {
    await db.exec('reset role'); await db.query(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ($1,$2,'coach','{}',$3)`, [academy, unconfirmed, owner]);
    await as(unconfirmed); expect(await spaces()).toEqual([]);
  });
  it('never shows another owner their own academy through a grant they do not hold', async () => {
    await as(owner); expect((await spaces()).map(r => r.id)).toEqual([academy]);
    await db.exec('reset role; set role anon');
    expect(await err(`select * from public.my_spaces()`)).toMatch(/permission denied/i);
  });
});
