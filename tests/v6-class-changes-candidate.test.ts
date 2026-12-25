// V6-R-20 to 23, OD-7, V6-FIX-12: supabase/candidates/202612231800_v6_class_changes.sql and 202612231810_v6_course_style.sql, on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner] = [1, 2, 3].map(id);
const [academy, foreign, batchA, batchB, batchF] = [11, 12, 31, 32, 33].map(id);
const [sessA, sessB, sessF, sessOff, sessFar] = [51, 52, 53, 54, 55].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const code = async (q: string) => { await db.exec('savepoint s'); try { await db.query(q); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612051820_cancel_day_notice_state', '202612231700_v6_class_runs', '202612131800_coach_persona', '202612231800_v6_class_changes', '202612231800_v6_class_changes', '202612231810_v6_course_style', '202612231810_v6_course_style', '202612231820_v6_moved_untold', '202612231820_v6_moved_untold']) await db.exec(cand(f)); // the last one twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess'),($4,$5,'Fictional Other')`, [batchA, academy, batchB, batchF, foreign]);
  const session = `insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3,now()+$4::interval,now()+$4::interval+interval '1 hour',$5)`;
  for (const [s, a, b, when, status] of [[sessA, academy, batchA, '-10 minutes', 'scheduled'], [sessB, academy, batchB, '-5 minutes', 'scheduled'], [sessF, foreign, batchF, '-10 minutes', 'scheduled'], [sessOff, academy, batchA, '2 hours', 'cancelled'], [sessFar, academy, batchA, '3 days', 'scheduled']]) await db.query(session, [s, a, b, when, status]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const past = id(56);
const plus = (when: string) => `now()+interval '${when}'`;
const move = (s: string, from = '2 days', to = '2 days 1 hour') => `select public.move_class('${s}', ${plus(from)}, ${plus(to)})`;
describe('cancelling and moving one date', () => {
  beforeEach(async () => { await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ($1,$2,$3,now()-interval '3 hours',now()-interval '2 hours','scheduled')`, [past, academy, batchA]); });
  it('OD-7: a class that is over, or was started, is neither cancelled nor moved', async () => {
    await as(owner); await db.query(`select public.start_class('${sessA}')`);
    for (const s of [past, sessA]) { expect(await code(`select public.cancel_class('${s}','Rain')`)).toBe('P0409'); expect(await code(move(s))).toBe('P0409'); }
  });
  it('cancel touches that date only and leaves families untold', async () => {
    await as(owner); await db.query(`select public.cancel_class('${sessFar}','Rain')`);
    expect(await rows(`select id, notice_state from public.class_sessions where status='cancelled' and id<>'${sessOff}'`)).toEqual([{ id: sessFar, notice_state: 'not_sent' }]);
  });
  it('a move keeps the class, changes that date only and leaves families untold until the notice is marked sent', async () => {
    await as(owner); await db.query(move(sessFar));
    const [r] = await rows(`select status, notice_state, starts_at = now()+interval '2 days' as moved from public.class_sessions where id='${sessFar}'`);
    expect(r).toEqual({ status: 'scheduled', notice_state: 'not_sent', moved: true });
    expect(await rows(`select public.mark_class_notice_sent('${sessFar}') as ok`)).toEqual([{ ok: true }]);
  });
  it('refuses a past time, an end before the start and a cancelled class', async () => {
    await as(owner);
    expect(await code(move(sessFar, '-1 hour', '1 hour'))).toBe('22023'); expect(await code(move(sessFar, '2 days', '1 day'))).toBe('22023'); expect(await code(move(sessOff))).toBe('P0409');
  });
  it('is only for the academy: another owner, a staff coach and nobody are refused', async () => {
    for (const u of [otherOwner, coach]) { await as(u); expect(await code(move(sessFar)), u).toBe('42501'); expect(await code(`select public.cancel_class('${sessFar}','Rain')`), u).toBe('42501'); }
    await as(null); expect(await code(move(sessFar))).toBe('42501');
  });
});
describe('a move families were not told about', () => {
  const restore = `update public.class_sessions set status='scheduled' where id='${sessFar}'`; // what save_class_session does
  const state = () => rows(`select status, notice_state from public.class_sessions where id='${sessFar}'`);
  it('is still untold after the class is cancelled and put back', async () => {
    await as(owner); await db.query(move(sessFar)); await db.query(`select public.cancel_class('${sessFar}','Rain')`); await db.exec('reset role'); await db.query(restore);
    expect(await state()).toEqual([{ status: 'scheduled', notice_state: 'not_sent' }]);
  });
  it('is settled once families are told, and a plain cancel put back owes nothing', async () => {
    await as(owner); await db.query(`select public.cancel_class('${sessFar}','Rain')`); await db.exec('reset role'); await db.query(restore); expect(await state()).toEqual([{ status: 'scheduled', notice_state: 'none' }]);
    await as(owner); await db.query(move(sessFar)); await db.query(`select public.mark_class_notice_sent('${sessFar}')`); await db.query(`select public.cancel_class('${sessFar}','Rain')`); await db.exec('reset role'); await db.query(restore);
    expect(await state()).toEqual([{ status: 'scheduled', notice_state: 'none' }]);
  });
});
describe('course style', () => {
  it('is kept for the coach alone, beside the other prefs, and only from the three V6 names', async () => {
    await as(owner); await db.query(`insert into public.coach_persona(user_id,prefs) values ('${owner}','{"lastSeenAt":"x"}')`);
    await db.query(`select public.save_course_style('exam')`);
    expect(await rows('select prefs from public.coach_persona')).toEqual([{ prefs: { lastSeenAt: 'x', courseStyle: 'exam' } }]);
    expect(await code(`select public.save_course_style('loud')`)).toBe('22023');
    await as(coach); expect(await rows('select prefs from public.coach_persona')).toEqual([]);
    await as(null); expect(await code(`select public.save_course_style('exam')`)).toBe('42501');
  });
});
