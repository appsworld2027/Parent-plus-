// V6 lane L6 (S-40, BR-05): list_staff for the Admin/Coach screen. Candidate 202612051530 on a DISPOSABLE database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, assistant, stranger, other] = [1, 2, 3, 4, 5, 6].map(id);
const [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const list = async (a = academy) => (await db.query<{ v: any }>(`select public.list_staff('${a}') v`)).rows[0].v as any[];
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612051510_staff_roles_matrix', '202612051530_list_staff']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
});
beforeEach(async () => {
  await db.exec('reset role; begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'owner@example.test',now(),false),($2,'admin@example.test',now(),false),($3,'coach@example.test',now(),false),($4,'assistant@example.test',now(),false),($5,'stranger@example.test',now(),false),($6,'other@example.test',now(),false)`, [owner, admin, coach, assistant, stranger, other]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, other]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Art Basics'),($3,$2,'Chess')`, [batchA, academy, batchB]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'admin@example.test','admin','{}')`, [academy]);
  await db.query(`select public.grant_staff_role($1,'coach@example.test','coach',$2::uuid[])`, [academy, [batchA, batchB]]);
});
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('list_staff', () => {
  it('owner sees active admins and coaches with email, role, batch names and id', async () => {
    const rows = await list(); expect(rows.map(r => [r.email, r.role]).sort()).toEqual([['admin@example.test', 'admin'], ['coach@example.test', 'coach']]);
    const c = rows.find(r => r.role === 'coach'); expect(c.batches.map((b: any) => b.name).sort()).toEqual(['Art Basics', 'Chess']); expect(c.id).toBeTruthy();
  });
  it('admin sees the list too; coach, assistant and strangers get nothing and learn nothing', async () => {
    await as(admin); expect((await list()).length).toBe(2);
    await as(coach); expect(await err(`select public.list_staff('${academy}')`)).toContain('Not available');
    await as(stranger); expect(await err(`select public.list_staff('${academy}')`)).toContain('Not available');
    await as(owner); expect(await err(`select public.list_staff('${foreign}')`)).toContain('Not available'); // another academy
  });
  it('a removed person disappears from the list', async () => {
    const c = (await list()).find(r => r.role === 'coach'); await db.query(`select public.revoke_staff_role('${c.id}')`);
    expect((await list()).map(r => r.role)).toEqual(['admin']);
  });
  it('anonymous and signed-out callers cannot run it', async () => {
    await db.exec(`reset role; set request.jwt.claim.sub=''; set role anon;`); expect(await err(`select public.list_staff('${academy}')`)).toMatch(/permission denied|Not available|Sign in/);
  });
});
