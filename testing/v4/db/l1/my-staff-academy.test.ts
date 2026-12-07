// V1 lane L1: membership source for the shell role. Candidate 202612051700 (my_staff_academy) on a DISPOSABLE database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, assistant, stranger, other, anon] = [1, 2, 3, 4, 5, 6, 7].map(id);
const [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
const admin0 = () => db.exec('reset role');
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const val = async (sql: string) => (await db.query<{ v: any }>(sql)).rows[0].v;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612051510_staff_roles_matrix', '202612051700_my_staff_academy']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
});
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'owner@example.test',now(),false),($2,'admin@example.test',now(),false),($3,'coach@example.test',now(),false),($4,'assistant@example.test',now(),false),($5,'stranger@example.test',now(),false),($6,'other@example.test',now(),false),($7,'anon@example.test',now(),true)`, [owner, admin, coach, assistant, stranger, other, anon]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, other]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Art Basics'),($3,$2,'Chess')`, [batchA, academy, batchB]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'admin@example.test','admin','{}')`, [academy]);
  await db.query(`select public.grant_staff_role($1,'coach@example.test','coach',$2::uuid[])`, [academy, [batchA]]);
  await db.query(`select public.grant_assistant($1,'assistant@example.test',$2::uuid[],90)`, [academy, [batchA]]);
});
afterEach(async () => { await db.exec('reset role; rollback'); });


const mine = async () => (await db.query<{ id: string; name: string; role: string }>('select id, name, role from public.my_staff_academy()')).rows;
describe('L1 my_staff_academy: the shell role comes from the database membership', () => {
  it('an active admin gets the academy and role admin', async () => { await as(admin); expect(await mine()).toEqual([{ id: academy, name: 'Fictional A', role: 'admin' }]); });
  it('an active coach gets the academy and role coach', async () => { await as(coach); expect(await mine()).toEqual([{ id: academy, name: 'Fictional A', role: 'coach' }]); });
  it('the owner, an assistant, a stranger and an anonymous caller get nothing (owners load through their own query; assistants have their own screen)', async () => {
    for (const u of [owner, assistant, stranger]) { await as(u); expect(await mine(), u).toEqual([]); }
    await as(null); expect(await err('select * from public.my_staff_academy()')).not.toBe('');
  });
  it('a revoked grant gets nothing at once', async () => {
    await as(owner); const gid = await val(`select id v from public.academy_staff where user_id='${coach}' and revoked_at is null`); await db.query('select public.revoke_staff_role($1)', [gid]);
    await as(coach); expect(await mine()).toEqual([]);
  });
  it('returns only the caller\'s own academy columns (no owner id, no other academy)', async () => {
    await as(admin); const r = await db.query('select * from public.my_staff_academy()'); expect(r.fields.map(f => f.name).sort()).toEqual(['currency', 'id', 'name', 'role', 'timezone']);
  });
});
