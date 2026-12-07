// QA-DEF-5211 (S2) and QA-DEF-5203: the attendance read timed out (57014) because the RLS policy called the SECURITY DEFINER
// function coach_private.owns_academy(academy_id) once PER ROW (EXPLAIN on parentplus-dev, 7 Dec: 26,344 rows filtered, 25.3 s
// for "select * from attendance limit 5" by a user with no rows). Candidate 202612070500 keeps the same rule but evaluates the
// caller's academies once (set form). DISPOSABLE in-memory Postgres (PGlite) only; fictional data; candidate NOT APPLIED.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, unverified, stranger, otherOwner] = [1, 2, 3, 4].map(id);
const [academy, unverifiedAcademy, otherAcademy] = [11, 12, 13].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const n = async (sql: string) => Number((await db.query<{ n: number }>(sql)).rows[0].n);

async function seedAcademy(acad: string, ownerId: string, base: number) {
  const [batch, kid1, kid2, session] = [base + 1, base + 2, base + 3, base + 4].map(id);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [acad, ownerId, `Fictional ${base}`]);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3)', [batch, acad, 'Fictional Clay']);
  await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3),($4,$2,$5)', [kid1, acad, 'Fictional Ria', kid2, 'Fictional Dev']);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')", [acad, kid1, batch, kid2]);
  await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,'2026-01-05T10:00:00Z','2026-01-05T11:00:00Z')", [session, acad, batch]);
  await db.query("insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values($1,$2,$3,$4,'present'),($1,$2,$5,$4,'absent')", [acad, session, kid1, batch, kid2]);
}

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202611290034_coach_plus_p5.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611270022_verified_email_gate.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612070500_attendance_rls_set_form.sql', 'utf8'));
  await db.query('insert into auth.users(id,email_confirmed_at) values($1,now()),($2,null),($3,now()),($4,now())', [owner, unverified, stranger, otherOwner]);
}, 120_000);
beforeEach(async () => {
  await db.exec('reset role; begin');
  await seedAcademy(academy, owner, 100);
  await seedAcademy(unverifiedAcademy, unverified, 200);
  await seedAcademy(otherAcademy, otherOwner, 300);
});
afterEach(async () => { await db.exec('reset role; rollback'); });
afterAll(async () => { await db?.close(); });

describe('QA-DEF-5211 attendance RLS in set form (same rule, evaluated once)', () => {
  it('ARS-01 a verified owner reads only their own attendance and history rows', async () => {
    await as(owner);
    expect(await n('select count(*)::int as n from public.attendance')).toBe(2);
    expect(await n(`select count(*)::int as n from public.attendance where academy_id <> '${academy}'`)).toBe(0);
    expect(await n('select count(*)::int as n from public.attendance_history')).toBe(2);
  });
  it('ARS-02 fail-closed: an unverified owner and a user with no academy read nothing', async () => {
    await as(unverified);
    expect(await n('select count(*)::int as n from public.attendance')).toBe(0);
    expect(await n('select count(*)::int as n from public.attendance_history')).toBe(0);
    await as(stranger);
    expect(await n('select count(*)::int as n from public.attendance')).toBe(0);
    expect(await n('select count(*)::int as n from public.attendance_history')).toBe(0);
  });
  it('ARS-03 the policies no longer call owns_academy per row; the plan has no per-row owns_academy filter', async () => {
    const quals = (await db.query<{ t: string; q: string }>("select tablename as t, qual as q from pg_policies where schemaname='public' and tablename in ('attendance','attendance_history')")).rows;
    expect(quals.length).toBe(2);
    for (const r of quals) { expect(r.q).toMatch(/owned_academy_ids\(\)/); expect(r.q).not.toMatch(/owns_academy\(academy_id\)/); }
    await as(stranger);
    const plan = (await db.query<{ 'QUERY PLAN': string }>('explain select * from public.attendance limit 5')).rows.map((r) => r['QUERY PLAN']).join('\n');
    expect(plan).not.toMatch(/owns_academy\(academy_id\)/);
  });
  it('ARS-04 the owner academy list is executable by signed-in users only, and empty without a session', async () => {
    const grants = (await db.query<{ anon: boolean; auth: boolean }>("select has_function_privilege('anon','coach_private.owned_academy_ids()','execute') as anon, has_function_privilege('authenticated','coach_private.owned_academy_ids()','execute') as auth")).rows[0];
    expect(grants).toEqual({ anon: false, auth: true });
    await db.exec("reset role; set request.jwt.claim.sub=''; set role authenticated;");
    expect(await n('select count(*)::int as n from coach_private.owned_academy_ids()')).toBe(0);
    expect(await n('select count(*)::int as n from public.attendance')).toBe(0);
  });
  it('ARS-05 the export order (academy, session, student) has an index', async () => {
    const defs = (await db.query<{ d: string }>("select indexdef as d from pg_indexes where schemaname='public' and tablename='attendance'")).rows.map((r) => r.d);
    expect(defs.some((d) => /\(academy_id, session_id, student_id\)/.test(d))).toBe(true);
  });
  it('ARS-06 writes keep the same rule: the policy WITH CHECK uses the same set form', async () => {
    const r = (await db.query<{ c: string | null }>("select with_check as c from pg_policies where schemaname='public' and tablename='attendance' and policyname='academy_access'")).rows[0];
    expect(r.c).toMatch(/owned_academy_ids\(\)/);
  });
});
