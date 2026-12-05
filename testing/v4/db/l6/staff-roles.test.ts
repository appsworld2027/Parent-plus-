// V6 lane L6: S-40 + permission matrix for Owner, Admin, Coach, Assistant. Candidates 202612051510 (matrix) + 202611300079/81 (assistant) on a DISPOSABLE database.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../../../../tests/support/supabaseDatabase';
import { CAPABILITIES, MATRIX, ROLES, can, canGrant, sees, type Role } from '../../../../src/staff/roles';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, admin, coach, assistant, stranger, other, anon] = [1, 2, 3, 4, 5, 6, 7].map(id);
const [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id);
const who: Record<Role, string> = { owner, admin, coach, assistant };
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
const admin0 = () => db.exec('reset role');
const err = async (sql: string) => { await db.exec('savepoint s'); try { await db.query(sql); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const val = async (sql: string) => (await db.query<{ v: any }>(sql)).rows[0].v;
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612051510_staff_roles_matrix', '202612051560_staff_owner_only']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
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

describe('S-40 four-role permission matrix (database)', () => {
  for (const role of ROLES) it(`S-40 ${role}: every capability matches the matrix, allowed and denied`, async () => {
    await as(who[role]); expect(await val(`select public.staff_role('${academy}') v`)).toBe(role);
    for (const cap of CAPABILITIES) expect(await val(`select public.staff_can('${academy}','${cap}') v`), `${role} ${cap}`).toBe(can(role, cap));
  });
  it('S-40 the code matrix and the database matrix are identical, and unknown capabilities are denied for all', async () => {
    await admin0(); const rows = (await db.query<{ role: Role; capability: string }>('select role, capability from coach_private.role_capabilities')).rows;
    for (const r of ROLES) expect(rows.filter(x => x.role === r).map(x => x.capability).sort(), r).toEqual([...MATRIX[r]].sort());
    for (const r of ROLES) { await as(who[r]); expect(await val(`select public.staff_can('${academy}','make_coffee') v`)).toBe(false); }
  });
  it('S-40 assistant: first-time attendance only; fees, correction and parent messages denied', async () => {
    await as(assistant);
    for (const cap of ['attendance_correct', 'fees_view', 'fees_edit', 'message_parents', 'roster_edit', 'staff_assistants', 'class_page_publish']) expect(await val(`select public.staff_can('${academy}','${cap}') v`), cap).toBe(false);
    expect(await val(`select public.staff_can('${academy}','attendance_first') v`)).toBe(true);
    // direct table access is closed too: no fees, no students
    for (const t of ['students', 'fee_invoices', 'batches']) { const e = await err(`select count(*) from public.${t}`); if (e === '') expect(await val(`select count(*)::int v from public.${t}`), t).toBe(0); else expect(e, t).toMatch(/permission denied|does not exist/); }
  });
  it('S-40 strangers, other academy owners, parents and anonymous callers get no role and no capability', async () => {
    for (const u of [stranger, other, anon]) { await as(u); expect(await val(`select public.staff_role('${academy}') v`)).toBeNull(); expect(await val(`select public.staff_can('${academy}','roster_view') v`)).toBe(false); }
    await as(null); expect(await err(`select public.staff_can('${academy}','roster_view')`)).toMatch(/permission denied/);
  });
  it('S-40 D-04 (founder, 5 Dec): only the owner manages staff; admin, coach and assistant grant nothing; direct API calls are denied', async () => {
    await as(admin); expect(await err(`select public.grant_staff_role('${academy}','stranger@example.test','admin','{}')`)).toMatch(/Only the owner manages staff/);
    expect(await err(`select public.grant_staff_role('${academy}','stranger@example.test','coach','{${batchB}}')`)).toMatch(/Only the owner manages staff/);
    for (const u of [coach, assistant, stranger]) { await as(u); expect(await err(`select public.grant_staff_role('${academy}','other@example.test','coach','{${batchA}}')`), u).toMatch(/Not available/); }
    await as(owner); expect(await err(`select public.grant_staff_role('${academy}','other@example.test','owner','{}')`)).toMatch(/admin or coach/);
    for (const [r, t, ok] of [['owner', 'admin', true], ['owner', 'coach', true], ['owner', 'assistant', true], ['owner', 'owner', false], ['admin', 'coach', false], ['admin', 'admin', false], ['admin', 'assistant', false], ['coach', 'coach', false], ['assistant', 'coach', false]] as const) expect(canGrant(r, t), `${r}->${t}`).toBe(ok);
  });
  it('S-40 the owner cannot be made staff, nobody grants themselves, anonymous and unverified accounts are refused, other academies untouched', async () => {
    await as(owner); expect(await err(`select public.grant_staff_role('${academy}','owner@example.test','admin','{}')`)).toMatch(/cannot be added/);
    expect(await err(`select public.grant_staff_role('${academy}','anon@example.test','admin','{}')`)).toMatch(/cannot be added/);
    expect(await err(`select public.grant_staff_role('${academy}','nobody@example.test','admin','{}')`)).toMatch(/cannot be added/);
    expect(await err(`select public.grant_staff_role('${foreign}','stranger@example.test','admin','{}')`)).toMatch(/Not available/);
    await as(admin); expect(await val(`select public.staff_role('${foreign}') v`)).toBeNull();
  });
  it('S-40 a coach needs 1 or more real batches of this academy; a role change takes effect on the very next request', async () => {
    await as(owner); expect(await err(`select public.grant_staff_role('${academy}','stranger@example.test','coach','{}')`)).toMatch(/batches/);
    expect(await err(`select public.grant_staff_role('${academy}','stranger@example.test','coach','{${id(99)}}')`)).toMatch(/batches/);
    const sid = (await db.query<{ id: string }>(`select id from public.academy_staff where user_id='${coach}' and revoked_at is null`)).rows[0].id;
    await db.query(`select public.revoke_staff_role('${sid}')`);
    await as(coach); expect(await val(`select public.staff_role('${academy}') v`)).toBeNull(); expect(await val(`select public.staff_can('${academy}','attendance_first') v`)).toBe(false);
  });
  it('S-40 D-04 an admin removes nobody (not a coach, not an admin); a coach cannot remove anyone; the owner can', async () => {
    const ids = (await db.query<{ id: string; role: string }>('select id, role from public.academy_staff where revoked_at is null')).rows; const a = ids.find(x => x.role === 'admin')!.id, c = ids.find(x => x.role === 'coach')!.id;
    await as(coach); expect(await err(`select public.revoke_staff_role('${c}')`)).toMatch(/Not available/);
    await as(admin); expect(await err(`select public.revoke_staff_role('${a}')`)).toMatch(/Only the owner manages staff/); expect(await err(`select public.revoke_staff_role('${c}')`)).toMatch(/Only the owner manages staff/);
    await as(owner); expect(await err(`select public.revoke_staff_role('${c}')`)).toBe('');
  });
  it('S-40 staff rows are readable by the owner and the person themselves only', async () => {
    await as(owner); expect(await val('select count(*)::int v from public.academy_staff')).toBe(2);
    await as(coach); expect(await val('select count(*)::int v from public.academy_staff')).toBe(1);
    await as(stranger); expect(await val('select count(*)::int v from public.academy_staff')).toBe(0);
  });
  it('S-40 coach and assistant see only assigned batches; owner and admin see all (code rule)', () => {
    expect(sees('assistant', [batchA], batchA)).toBe(true); expect(sees('assistant', [batchA], batchB)).toBe(false); expect(sees('coach', [batchA], batchB)).toBe(false);
    expect(sees('admin', [], batchB)).toBe(true); expect(sees('owner', [], batchB)).toBe(true);
  });
});
