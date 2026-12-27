// QA-DEF-13740: supabase/candidates/202612251600_v6_back_on_untold.sql, on a DISPOSABLE in-memory database. Fictional data only.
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

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612051820_cancel_day_notice_state', '202612231700_v6_class_runs', '202612131800_coach_persona', '202612231800_v6_class_changes', '202612231800_v6_class_changes', '202612231810_v6_course_style', '202612231810_v6_course_style', '202612231820_v6_moved_untold', ...(process.env.BACK_RED ? [] : ['202612251600_v6_back_on_untold', '202612251600_v6_back_on_untold'])]) await db.exec(cand(f)); // the last one twice: re-runnable. BACK_RED=1 shows the fault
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

/** What the app does, one step after the other, as the owner. `past`: the class is put at a time that is over. */
const steps: Record<string, string> = {
  cancel: `select public.cancel_class('${sessFar}','Rain')`, tell: `select public.mark_class_notice_sent('${sessFar}')`, move: `select public.move_class('${sessFar}', now()+interval '2 days', now()+interval '2 days 1 hour')`,
  back: `select public.save_class_session('${academy}','${sessFar}','${batchA}',(select starts_at from public.class_sessions where id='${sessFar}'),(select ends_at from public.class_sessions where id='${sessFar}'),'','scheduled')`,
  day: `select public.cancel_classes_for_day('${academy}', (select (starts_at at time zone 'Asia/Kolkata')::date from public.class_sessions where id='${sessFar}'))`,
};
const after = async (...did: string[]) => { await as(owner); for (const d of did) await db.query(steps[d]); const [r] = await rows(`select status, notice_state from public.class_sessions where id='${sessFar}'`); return `${r.status} ${r.notice_state}`; };
describe('a class that is put back on: do families still have to hear it?', () => {
  it.each([
    ['yes: they were told it was cancelled', ['cancel', 'tell', 'back'], 'scheduled not_sent'],
    ['no more: they have been told that it is on', ['cancel', 'tell', 'back', 'tell'], 'scheduled sent'],
    ['no: they never heard of the cancellation', ['cancel', 'back'], 'scheduled none'],
    ['yes: put back without a word, cancelled again without a word, put back', ['cancel', 'tell', 'back', 'cancel', 'back'], 'scheduled not_sent'],
    ['no: told of both, then cancelled again without a word', ['cancel', 'tell', 'back', 'tell', 'cancel', 'back'], 'scheduled none'],
    ['yes: moved after they were told it was cancelled', ['cancel', 'tell', 'back', 'move'], 'scheduled not_sent'],
    ['no: that move was told', ['cancel', 'tell', 'back', 'move', 'tell', 'cancel', 'back'], 'scheduled none'],
    ['yes: a move they were not told of, as before', ['move', 'cancel', 'back'], 'scheduled not_sent'],
    ['no: a move they were told of, as before', ['move', 'tell', 'cancel', 'back'], 'scheduled none'],
    ['yes: a whole day was cancelled and told', ['day', 'tell', 'back'], 'scheduled not_sent'],
    ['a second cancellation still waits to be told', ['cancel', 'tell', 'back', 'cancel'], 'cancelled not_sent'],
  ] as [string, string[], string][])('%s', async (_, did, state) => { expect(await after(...did)).toBe(state); });
  it('a class that was cancelled and told before this change counts too', async () => {
    await after('cancel', 'tell'); await db.exec('reset role'); await db.query('alter table public.class_sessions disable trigger class_notice_reset'); await db.query(`update public.class_sessions set cancel_told = false where id='${sessFar}'`); await db.query('alter table public.class_sessions enable trigger class_notice_reset');
    expect(await after('back')).toBe('scheduled not_sent');
  });
  it('a class whose time is over owes nobody a message', async () => {
    await after('cancel', 'tell'); await db.exec('reset role'); await db.query(`update public.class_sessions set starts_at = now()-interval '3 hours', ends_at = now()-interval '2 hours' where id='${sessFar}'`); await db.query(`update public.class_sessions set status = 'scheduled' where id='${sessFar}'`);
    expect(await rows(`select status, notice_state from public.class_sessions where id='${sessFar}'`)).toEqual([{ status: 'scheduled', notice_state: 'none' }]);
  });
  it('changes to the room or the marks leave it as it is', async () => { await after('cancel', 'tell', 'back'); await db.exec('reset role'); await db.query(`update public.class_sessions set room = 'Hall' where id='${sessFar}'`); expect(await rows(`select notice_state from public.class_sessions where id='${sessFar}'`)).toEqual([{ notice_state: 'not_sent' }]); });
  it('other classes are not touched, and nobody else may mark it', async () => {
    await after('cancel', 'tell', 'back'); await db.exec('reset role'); expect((await rows(`select distinct notice_state from public.class_sessions where id<>'${sessFar}'`))).toEqual([{ notice_state: 'none' }]);
    await as(coach); await db.query(steps.tell); await as(otherOwner); await db.query(steps.tell); await db.exec('reset role'); expect(await rows(`select notice_state from public.class_sessions where id='${sessFar}'`)).toEqual([{ notice_state: 'not_sent' }]);
  });
});
