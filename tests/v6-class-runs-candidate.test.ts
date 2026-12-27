// V6-ACT-40, V6-ACT-41 storage: supabase/candidates/202612231700_v6_class_runs.sql and 202612251900_v6_class_run_near_its_time.sql, on a DISPOSABLE in-memory database. Fictional data only.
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
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612231700_v6_class_runs', '202612231700_v6_class_runs', '202612231710_v6_class_runs_move', '202612231710_v6_class_runs_move', '202612051820_cancel_day_notice_state', '202612231800_v6_class_changes', ...(process.env.CLASS_RUN_RED ? [] : ['202612251900_v6_class_run_near_its_time', '202612251900_v6_class_run_near_its_time'])]) await db.exec(cand(f)); // each twice: re-runnable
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

describe('starting and ending a class', () => {
  it('records the start once; a second tap keeps the first time', async () => {
    await as(owner); await db.query(`select public.start_class('${sessA}')`);
    const first = (await rows(`select started_at, ended_at from public.class_runs where session_id='${sessA}'`))[0];
    expect(first.ended_at).toBeNull();
    await db.query(`select public.start_class('${sessA}')`);
    expect((await rows(`select started_at from public.class_runs`))).toEqual([{ started_at: first.started_at }]);
  });
  it('ends a started class once', async () => {
    await as(owner); await db.query(`select public.start_class('${sessA}')`); await db.query(`select public.end_class('${sessA}')`);
    const first = (await rows(`select ended_at from public.class_runs`))[0];
    expect(first.ended_at).not.toBeNull();
    await db.query(`select public.end_class('${sessA}')`);
    expect(await rows(`select ended_at from public.class_runs`)).toEqual([first]);
  });
  it('ends a class that ran on time without Start being tapped, dated from its planned start', async () => {
    await as(owner); await db.query(`select public.end_class('${sessA}')`);
    const [r] = await rows(`select r.started_at = s.starts_at as planned, r.ended_at is not null as ended from public.class_runs r join public.class_sessions s on s.id = r.session_id`);
    expect(r).toEqual({ planned: true, ended: true });
  });
  it('a started class can still be moved to another batch, and keeps its start', async () => {
    await as(owner); await db.query(`select public.start_class('${sessA}')`);
    await db.exec('reset role');
    expect(await code(`update public.class_sessions set batch_id='${batchB}', starts_at = starts_at + interval '1 minute' where id='${sessA}'`)).toBe('');
    expect(await rows(`select batch_id from public.class_runs where session_id='${sessA}'`)).toEqual([{ batch_id: batchB }]);
  });
  it('refuses a cancelled class and a class days away, with P0409', async () => {
    await as(owner);
    for (const s of [sessOff, sessFar]) for (const f of ['start_class', 'end_class']) expect(await code(`select public.${f}('${s}')`), `${f} ${s}`).toBe('P0409');
    expect(await rows('select * from public.class_runs')).toEqual([]);
  });
});

describe('only near its time (QA-DEF-14608, 14613)', () => {
  const at = (from: string) => db.exec(`reset role; update public.class_sessions set starts_at = now() + interval '${from}', ends_at = now() + interval '${from}' + interval '1 hour' where id='${sessA}'`);
  it.each([['2 hours', 'P0409'], ['31 minutes', 'P0409'], ['29 minutes', ''], ['-59 minutes', ''], ['-12 hours', ''], ['-14 hours', 'P0409']])('a class that begins in %s', async (from, answer) => {
    await at(from); await as(coach); for (const f of ['start_class', 'end_class']) expect(await code(`select public.${f}('${sessA}')`), f).toBe(answer);
  });
  it('a coach who presses Start hours early leaves the class to the owner, who can still move and cancel it', async () => {
    await at('5 hours'); await as(coach); await code(`select public.start_class('${sessA}')`); await code(`select public.end_class('${sessA}')`); await as(owner);
    expect(await code(`select public.move_class('${sessA}', now()+interval '6 hours', now()+interval '7 hours')`)).toBe(''); expect(await code(`select public.cancel_class('${sessA}','Rain')`)).toBe('');
  });
  it('holds the class while it is started, so a cancellation under way is seen; only for who may run it', async () => {
    const body = String((await rows(`select prosrc, provolatile from pg_proc where proname='class_run_session'`))[0].prosrc); expect(body).toMatch(/staff_can_write_feedback\([^)]*\) for share/);
  });
});

describe('who may', () => {
  it('a coach-role staff member for the assigned batch only', async () => {
    await as(coach);
    expect(await code(`select public.start_class('${sessA}')`)).toBe('');
    expect(await code(`select public.start_class('${sessB}')`)).toBe('42501');
    expect(await code(`select public.end_class('${sessF}')`)).toBe('42501');
  });
  it('another academy sees and changes nothing; a visitor is refused', async () => {
    await as(owner); await db.query(`select public.start_class('${sessA}')`);
    await as(otherOwner);
    expect(await rows('select * from public.class_runs')).toEqual([]);
    expect(await code(`select public.end_class('${sessA}')`)).toBe('42501');
    await as(null);
    expect(await code('select * from public.class_runs')).toBe('42501');
    expect(await code(`select public.start_class('${sessA}')`)).toBe('42501');
  });
  it('nobody writes the table directly', async () => {
    await as(owner);
    expect(await code(`insert into public.class_runs(session_id,academy_id,batch_id) values ('${sessA}','${academy}','${batchA}')`)).toBe('42501');
    await db.query(`select public.start_class('${sessA}')`);
    expect(await code(`delete from public.class_runs`)).toBe('42501');
  });
});
