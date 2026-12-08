// P122 (fix #421 review, C9): attendance reads must not call a SECURITY DEFINER function once PER ROW for ANY role.
// The review found that the APPLIED staff policies (candidates 202612070320 staff_coach_read, 202612070330 staff_admin_read, live on
// parentplus-dev since 7 Dec 23:00 UTC) still call coach_private.staff_coach_batches(academy_id) / staff_is_admin(academy_id) per row,
// and Postgres ORs permissive policies, so the export scan stayed slow. This file loads the APPLIED chain (migrations, then the
// candidates in the order they were applied: ... 0320, 0330, 0600), then 0500 + 0510, and checks:
//   1. no policy on attendance / attendance_history calls a coach_private function with a row column as its argument;
//   2. behavioural equivalence, reads AND writes, for owner, coach (assigned / unassigned / no batch / revoked / archived batch /
//      other academy), admin (active / revoked), assistant, parent, stranger, unverified owner and anon: the result of every probe
//      on the "before" database (applied chain) equals the result on the "after" database (applied chain + 0500 + 0510);
//   3. the expected access itself (fail-closed for everyone outside the rule).
// DISPOSABLE in-memory Postgres (PGlite) only; fictional data; candidates NOT APPLIED.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const U = {
  owner: id(1), coach: id(2), coachB: id(3), coachNone: id(4), coachRevoked: id(5), admin: id(6), adminRevoked: id(7),
  assistant: id(8), parent: id(9), stranger: id(10), unverified: id(11), otherOwner: id(12), coachElsewhere: id(13),
};
const [academy, foreign, unverifiedAcademy] = [101, 102, 103].map(id);
const [batchA, batchB, batchArch, batchF, batchU] = [201, 202, 203, 204, 205].map(id);
const [sA1, sA2, sB1, sArch1, sF1, sU1, sA3] = [301, 302, 303, 304, 305, 306, 307].map(id);
const [sessA, sessB, sessArch, sessF, sessU, sessA2] = [401, 402, 403, 404, 405, 406].map(id);
const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, '.000Z');
const T0 = new Date(Math.floor((Date.now() - 60_000) / 1000) * 1000), T1 = new Date(T0.getTime() + 3_600_000);
const ctxA2 = `${batchA}|${iso(T0)}|${iso(T1)}|scheduled`;
const family = id(501), child = id(502);

const APPLIED_CANDIDATES = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push',
  '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202611300079_staff_assistant_attendance',
  '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612020010_enrolment_pause_resume',
  '202612051320_announcement_delivery', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once',
  '202612051860_announcement_send_rate_limit', '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard',
  '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612070600_staff_coach_attendance_writes'];
const NEW_CANDIDATES = ['202612070500_attendance_rls_set_form', '202612070510_attendance_staff_rls_set_form'];

async function build(withFix: boolean) {
  const db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of [...APPLIED_CANDIDATES, ...(withFix ? NEW_CANDIDATES : [])]) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [k, u] of Object.entries(U)) {
    await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,false)', [u, `${k}@example.test`, k === 'unverified' ? null : new Date().toISOString()]);
  }
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional F'),($5,$6,'Fictional U')`,
    [academy, U.owner, foreign, U.otherOwner, unverifiedAcademy, U.unverified]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$2,'Fictional Old'),($5,$6,'Fictional Far'),($7,$8,'Fictional Unv')`,
    [batchA, academy, batchB, batchArch, batchF, foreign, batchU, unverifiedAcademy]);
  const kids: [string, string, string][] = [[sA1, academy, batchA], [sA2, academy, batchA], [sA3, academy, batchA], [sB1, academy, batchB], [sArch1, academy, batchArch], [sF1, foreign, batchF], [sU1, unverifiedAcademy, batchU]];
  for (const [s, a, b] of kids) {
    await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Kid')`, [s, a]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01')`, [a, s, b]);
  }
  const sessions: [string, string, string][] = [[sessA, academy, batchA], [sessB, academy, batchB], [sessArch, academy, batchArch], [sessF, foreign, batchF], [sessU, unverifiedAcademy, batchU]];
  for (const [s, a, b] of sessions) await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now()-interval '1 minute',now()+interval '1 hour')`, [s, a, b]);
  const marks: [string, string, string, string][] = [[sessA, academy, sA1, batchA], [sessA, academy, sA2, batchA], [sessB, academy, sB1, batchB], [sessArch, academy, sArch1, batchArch], [sessF, foreign, sF1, batchF], [sessU, unverifiedAcademy, sU1, batchU]];
  for (const [s, a, k, b] of marks) await db.query(`insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'present')`, [a, s, k, b]);
  const staff: [string, string, string, string[], boolean][] = [
    [academy, U.coach, 'coach', [batchA, batchArch], false], [academy, U.coachB, 'coach', [batchB], false], [academy, U.coachNone, 'coach', [], false],
    [academy, U.coachRevoked, 'coach', [batchA, batchB], true], [academy, U.admin, 'admin', [], false], [academy, U.adminRevoked, 'admin', [], true],
    [foreign, U.coachElsewhere, 'coach', [batchF], false]];
  for (const [a, u, role, batches, revoked] of staff) {
    await db.query(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by,revoked_at) values ($1,$2,$3,$4::uuid[],$5,$6)`,
      [a, u, role, batches, a === foreign ? U.otherOwner : U.owner, revoked ? new Date().toISOString() : null]);
  }
  await db.exec(`reset role; set request.jwt.claim.sub='${U.owner}'; set role authenticated;`);
  await db.query('select public.save_class_session($1,$2,$3,$4::timestamptz,$5::timestamptz,$6,$7)', [academy, sessA2, batchA, iso(T0), iso(T1), 'Room 1', 'scheduled']);
  await db.exec('reset role');
  await db.query('update public.batches set archived_at = now() where id = $1', [batchArch]);
  const asst = (await db.query<{ id: string }>(`insert into public.academy_assistants(academy_id,user_id,granted_by,expires_at) values ($1,$2,$3,now()+interval '1 day') returning id`, [academy, U.assistant, U.owner])).rows[0].id;
  await db.query('insert into public.academy_assistant_batches(assistant_id,academy_id,batch_id) values ($1,$2,$3)', [asst, academy, batchA]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, U.parent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [child, family]);
  // A verified, coach-approved parent link for sA1 (invite -> request -> approved link), as the app creates it.
  const invite = (await db.query<{ id: string }>(`insert into coach_private.parent_link_invites(academy_id,student_id,code_hash,created_by,guardian_email) values ($1,$2,'fictional-hash',$3,'parent@example.test') returning id`, [academy, sA1, U.owner])).rows[0].id;
  const req = (await db.query<{ id: string }>(`insert into public.parent_connection_requests(academy_id,student_id,family_id,child_id,parent_user_id,invite_id,guardian_email,parent_name,child_name,status,reviewed_at,reviewed_by)
    values ($1,$2,$3,$4,$5,$6,'parent@example.test','Fictional Parent','Fictional Kid','approved',now(),$7) returning id`, [academy, sA1, family, child, U.parent, invite, U.owner])).rows[0].id;
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id)
    values ($1,$2,$3,$4,$5,'parent@example.test',now(),$6,$7)`, [academy, sA1, family, child, U.parent, U.owner, req]);
  return db;
}

type Who = keyof typeof U | 'anon';
const WHO: Who[] = [...(Object.keys(U) as (keyof typeof U)[]), 'anon'];
async function become(db: PGlite, who: Who) {
  if (who === 'anon') await db.exec(`reset role; set request.jwt.claim.sub=''; set role anon;`);
  else await db.exec(`reset role; set request.jwt.claim.sub='${U[who]}'; set role authenticated;`);
}
async function attempt(db: PGlite, sql: string, params: unknown[] = []): Promise<string> {
  await db.exec('savepoint p');
  try {
    const r = await db.query<Record<string, unknown>>(sql, params);
    const out = r.rows.length ? JSON.stringify(r.rows) : `rows=${r.affectedRows ?? 0}`;
    await db.exec('rollback to savepoint p; release savepoint p');
    return out;
  } catch (e) {
    await db.exec('rollback to savepoint p; release savepoint p');
    return `error ${(e as { code?: string }).code ?? ''}`;
  }
}
const PROBES: [string, string, unknown[]][] = [
  ['read attendance', 'select student_id, batch_id from public.attendance order by student_id', []],
  ['read history', 'select student_id, version from public.attendance_history order by student_id, version', []],
  ['read export shape', 'select academy_id, session_id, student_id, status from public.attendance order by academy_id, session_id, student_id limit 1000', []],
  ['insert own academy', `insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'late')`, [academy, sessA, sA3, batchA]],
  ['insert other academy', `insert into public.attendance(academy_id,session_id,student_id,batch_id,status) values ($1,$2,$3,$4,'late') `, [foreign, sessF, sF1, batchF]],
  ['update academy A', `update public.attendance set status='late' where academy_id=$1`, [academy]],
  ['update batch A', `update public.attendance set status='late' where batch_id=$1`, [batchA]],
  ['update other academy', `update public.attendance set status='late' where academy_id=$1`, [foreign]],
  ['delete academy A', 'delete from public.attendance where academy_id=$1', [academy]],
  ['save marks via app function (sessA2, empty)', 'select public.save_class_attendance_checked($1,0,$2,$3::jsonb) as revision', [sessA2, ctxA2, JSON.stringify([sA1, sA2, sA3].map(k => ({ student_id: k, status: 'present' })))]],
  ['update history', `update public.attendance_history set reason='Fictional reason' where academy_id=$1`, [academy]],
  ['insert history', `insert into public.attendance_history(academy_id,session_id,batch_id,student_id,version,new_status) values ($1,$2,$3,$4,9,'late')`, [academy, sessA, batchA, sA1]],
];
async function observe(db: PGlite) {
  const out: Record<string, string> = {};
  await db.exec('begin');
  for (const who of WHO) {
    await become(db, who);
    for (const [name, sql, params] of PROBES) out[`${who} | ${name}`] = await attempt(db, sql, params);
  }
  await db.exec('rollback; reset role');
  return out;
}

let before: PGlite;
let after: PGlite;
let seenBefore: Record<string, string>;
let seenAfter: Record<string, string>;
beforeAll(async () => {
  [before, after] = await Promise.all([build(false), build(true)]);
  seenBefore = await observe(before);
  seenAfter = await observe(after);
}, 300_000);
afterAll(async () => { await before?.close(); await after?.close(); });

const rowsOf = (s: string) => (s.startsWith('[') ? (JSON.parse(s) as { student_id: string }[]).map(r => r.student_id) : s);

describe('ARC set form across the applied chain (0320, 0330, 0600, then 0500 + 0510)', () => {
  it('ARC-01 no policy on attendance or attendance_history calls a coach_private function with a row column (per-row call)', async () => {
    const r = (await after.query<{ t: string; p: string; q: string | null; c: string | null }>(
      "select tablename t, policyname p, qual q, with_check c from pg_policies where schemaname='public' and tablename in ('attendance','attendance_history')")).rows;
    expect(r.map(x => `${x.t}.${x.p}`).sort()).toEqual(['attendance.academy_access', 'attendance.staff_admin_read', 'attendance.staff_coach_read',
      'attendance_history.attendance_history_coach_read', 'attendance_history.staff_admin_read']);
    for (const x of r) for (const expr of [x.q, x.c]) {
      if (!expr) continue;
      expect(expr, `${x.t}.${x.p}`).not.toMatch(/coach_private\.\w+\(\s*[^)\s]/);
      for (const call of expr.match(/coach_private\.\w+\(\)/g) ?? []) expect(expr, `${x.t}.${x.p} ${call}`).toMatch(/SELECT/);
    }
  });
  it('ARC-02 the plan for an assigned coach and an admin has no per-row SECURITY DEFINER call on either table', async () => {
    await after.exec('begin');
    for (const who of ['coach', 'admin', 'stranger'] as const) {
      await become(after, who);
      for (const t of ['attendance', 'attendance_history']) {
        const plan = (await after.query<{ 'QUERY PLAN': string }>(`explain select * from public.${t} order by academy_id limit 5`)).rows.map(x => x['QUERY PLAN']).join('\n');
        expect(plan, `${who} ${t}`).not.toMatch(/staff_coach_batches\(|staff_is_admin\(|owns_academy\(/);
      }
    }
    await after.exec('rollback; reset role');
  });
  it('ARC-03 the "before" database still has the per-row staff calls (proves this file tests the applied chain)', async () => {
    const q = (await before.query<{ q: string }>("select string_agg(qual, ' ') q from pg_policies where schemaname='public' and tablename in ('attendance','attendance_history')")).rows[0].q;
    expect(q).toMatch(/staff_coach_batches\(academy_id\)/);
    expect(q).toMatch(/staff_is_admin\(academy_id\)/);
  });
  it('ARC-04 every read and write probe gives the same result before and after, for every role', () => {
    expect(Object.keys(seenAfter)).toHaveLength(WHO.length * PROBES.length);
    expect(seenAfter).toEqual(seenBefore);
  });
  it('ARC-05 reads follow the rule: owner all of A; coach assigned live batches only; admin all of A; everyone else nothing', () => {
    const a = (who: Who) => rowsOf(seenAfter[`${who} | read attendance`]);
    const h = (who: Who) => rowsOf(seenAfter[`${who} | read history`]);
    expect(a('owner')).toEqual([sA1, sA2, sB1, sArch1]);
    expect(h('owner')).toEqual([sA1, sA2, sB1, sArch1]);
    expect(a('coach')).toEqual([sA1, sA2]); // batchArch is assigned but archived: hidden
    expect(a('coachB')).toEqual([sB1]);
    expect(a('coachElsewhere')).toEqual([sF1]);
    expect(a('admin')).toEqual([sA1, sA2, sB1, sArch1]);
    expect(h('admin')).toEqual([sA1, sA2, sB1, sArch1]);
    for (const who of ['coach', 'coachB'] as Who[]) expect(h(who)).toBe('rows=0'); // coaches never had a history policy
    for (const who of ['coachNone', 'coachRevoked', 'adminRevoked', 'assistant', 'parent', 'stranger', 'unverified'] as Who[]) {
      expect(a(who), who).toBe('rows=0');
      expect(h(who), who).toBe('rows=0');
    }
    expect(a('anon')).toMatch(/^error 42501|^rows=0$/);
  });
  it('ARC-06 writes: direct table writes are refused for every role (writes go through the app functions); the save function admits owner and assigned coach only', () => {
    for (const who of WHO) {
      for (const p of ['update academy A', 'update batch A', 'update other academy', 'delete academy A', 'update history']) {
        expect(seenAfter[`${who} | ${p}`], `${who} ${p}`).toMatch(/^rows=0$|^error /);
      }
      for (const p of ['insert own academy', 'insert other academy', 'insert history']) expect(seenAfter[`${who} | ${p}`], `${who} ${p}`).toMatch(/^error /);
    }
    const save = (who: Who) => seenAfter[`${who} | save marks via app function (sessA2, empty)`];
    expect(save('owner')).toBe('[{"revision":1}]');
    expect(save('coach')).toBe('[{"revision":1}]');
    for (const who of WHO.filter(w => w !== 'owner' && w !== 'coach')) expect(save(who), who).toMatch(/^error /);
  });
  it('ARC-07 the new set helpers run for signed-in users only and return nothing without a session', async () => {
    const g = (await after.query<Record<string, boolean>>(`select
      has_function_privilege('anon','coach_private.staff_coach_batch_keys()','execute') ca, has_function_privilege('authenticated','coach_private.staff_coach_batch_keys()','execute') cu,
      has_function_privilege('anon','coach_private.staff_admin_academy_ids()','execute') aa, has_function_privilege('authenticated','coach_private.staff_admin_academy_ids()','execute') au`)).rows[0];
    expect(g).toEqual({ ca: false, cu: true, aa: false, au: true });
    await after.exec(`begin; reset role; set request.jwt.claim.sub=''; set role authenticated;`);
    expect((await after.query('select * from coach_private.staff_coach_batch_keys()')).rows).toEqual([]);
    expect((await after.query('select * from coach_private.staff_admin_academy_ids()')).rows).toEqual([]);
    await after.exec('rollback; reset role');
  });
});
