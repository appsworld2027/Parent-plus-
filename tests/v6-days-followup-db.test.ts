// Follow-up to 202612231980 after its second review: supabase/candidates/202612231996_v6_days_followup.sql on a DISPOSABLE in-memory database. Fictional names only.
// With 202612231999_v6_days_after_leaving.sql on top (AFTER_RED=1 leaves that one out).
// DAYS_RED=1 runs it without either file, to show what the database answers today.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.DAYS_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, parent, stranger, academy, batch, other, mira, kabir, family, child, enrol] = [1, 2, 3, 11, 31, 32, 21, 22, 51, 52, 71].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const one = async (q: string) => Object.values((await rows(q))[0])[0];
const admin = async (q: string) => { await db.exec('reset role'); await db.exec(q); };
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;
const add = (kids = [mira], b = batch) => one(`select public.add_batch_students('${academy}','${b}',array['${kids.join("','")}']::uuid[])`);
const code = async (go: () => Promise<unknown>) => { await db.exec('savepoint v'); try { await go(); return ''; } catch (e) { return String((e as { code?: string }).code); } finally { await db.exec('rollback to savepoint v'); } };
const pausedOn = async (day: string) => { await db.exec('reset role'); return one(`select coach_private.enrolment_paused_on('${enrol}', ${day})`); };
const messages = async () => { await as(parent); return (await rows('select body from public.get_parent_announcements() order by body')).map(r => r.body); };
const pushed = async () => { await db.exec('reset role'); return (await rows(`select endpoint from public.push_targets('${batch}')`)).length; };
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T06:30:00Z')); // noon in India: no test crosses midnight
  db = await supabaseDatabase();
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202612051610_observation_other_child_guard', '202611280031_student_safety_notes', '202612051200_families_held_left', '202612051202_left_ends_access_now']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  const run = async (f: string) => { try { await db.exec(cand(f)); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); } };
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300071_makeup_classes', '202611300073_followups', '202611300074_parent_messages', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010001_independent_support_triage', '202612010002_parent_messages_inbox', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612020010_enrolment_pause_resume', '202612051310_makeup_request_accept', '202612051320_announcement_delivery', '202612051400_money_v5', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit', '202612061000_child_cards', '202612061200_child_cards_withdraw_on_change', '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements', '202612170300_student_name_guard', '202612171200_staff_coach_access', ...l5Candidates().filter(f => !f.startsWith('202612141827_')),
    '202612231920_v6_owner_review', '202612231930_v6_child_names', '202612231940_v6_private_words', '202612231960_v6_class_names_for_families', '202612231980_v6_back_and_paused', ...(RED ? [] : ['202612231996_v6_days_followup', '202612231996_v6_days_followup', ...(process.env.AFTER_RED === '1' ? [] : ['202612231999_v6_days_after_leaving', '202612231999_v6_days_after_leaving'])])]) await run(f); // both twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [parent, 'p'], [stranger, 's']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.exec(`insert into public.academies(id,owner_id,name) values ('${academy}','${owner}','Fictional Art House');
    insert into public.students(id,academy_id,name) values ('${mira}','${academy}','Mira'),('${kabir}','${academy}','Kabir');
    insert into public.batches(id,academy_id,name) values ('${batch}','${academy}','Beginners'),('${other}','${academy}','Painters');
    insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ('${enrol}','${academy}','${mira}','${batch}','2020-01-01');
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${family}','${parent}','Fictional Parent','Fam'); insert into public.family_children(id,family_id,name) values ('${child}','${family}','Mira');
    insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values ('${parent}','https://fcm.googleapis.com/fictional','${'k'.repeat(87)}','${'a'.repeat(22)}');
    set session_replication_role = replica;
    insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,status,link_id,invite_id,parent_name,child_name) values ('${id(91)}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test','approved','${id(81)}','${id(92)}','Fictional Parent','Mira');
    insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ('${id(81)}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test',now(),'${owner}','${id(91)}');
    insert into public.batch_announcements(academy_id,batch_id,body,created_by,created_at) values ('${academy}','${batch}','Before',  '${owner}', now()-interval '3 days'),('${academy}','${batch}','Now','${owner}',now());
    set session_replication_role = origin;`);
}, 90_000);
afterAll(async () => { await db?.close(); vi.useRealTimers(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const left = (days: number) => admin(`update public.enrolments set ends_on=${TODAY}-${days} where id='${enrol}'`);

const cls = (n: number, days: number, status = 'scheduled', b = batch) => admin(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ('${id(200 + n)}','${academy}','${b}',now()+make_interval(days => ${days}),now()+make_interval(days => ${days}, hours => 1),'${status}')`);
const paused = (from: string, until: string) => admin(`insert into public.enrolment_pauses(academy_id,enrolment_id,paused_from,paused_until) values ('${academy}','${enrol}',${from},${until})`);
const signals = async () => { await as(parent); return (await rows('select session_id from public.get_parent_today_signals()')).length; };
const late = (n = 1) => code(async () => { await as(parent); await db.query(`select public.send_parent_signal('${id(200 + n)}','${mira}','running_late')`); });
/** Noon in India on 23 December is the usual clock; these run in New York. */
const inNewYork = async (at: string, go: () => Promise<void>) => { vi.setSystemTime(new Date(at)); try { await db.exec(`rollback; begin; update public.academies set timezone='America/New_York' where id='${academy}'`); await go(); } finally { vi.setSystemTime(new Date('2026-12-23T06:30:00Z')); } };
describe('today’s class for the parent is the academy’s today', () => {
  it('19:00 in New York is already tomorrow in India: the class of this evening is there, and the parent can say they are late', () => inNewYork('2026-12-24T00:00:00Z', async () => {
    await admin(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ('${id(201)}','${academy}','${batch}','2026-12-24T00:30:00Z','2026-12-24T01:30:00Z'),('${id(202)}','${academy}','${batch}','2026-12-24T15:00:00Z','2026-12-24T16:00:00Z')`);
    await admin(`update public.enrolments set ends_on='2026-12-23' where id='${enrol}'`); // the last day is today
    expect(await signals()).toBe(1); expect(await late(1)).toBe(''); expect(await late(2)).toBe('42501');
  }));
  it('in India nothing changes', async () => { await cls(1, 0); await cls(2, 1); expect(await signals()).toBe(1); expect(await late(1)).toBe(''); expect(await late(2)).toBe('42501'); });
  it('a paused child has no class today: nothing to be late for', async () => { await cls(1, 0); await paused(TODAY, 'null'); expect(await signals()).toBe(0); expect(await late(1)).toBe('42501'); });
  it('a stranger may send nothing', async () => { await cls(1, 0); expect(await code(async () => { await as(stranger); await db.query(`select public.send_parent_signal('${id(201)}','${mira}','running_late')`); })).toBe('42501'); });
});
it('messages of a finished pause stay when a new pause starts; those of the new pause wait', async () => {
  await admin(`insert into public.batch_announcements(academy_id,batch_id,body,created_by,created_at) values ('${academy}','${batch}','First pause','${owner}',now()-interval '5 days')`);
  await paused(`${TODAY}-6`, `${TODAY}-4`); expect(await messages()).toEqual(['Before', 'First pause', 'Now']);
  await paused(TODAY, 'null'); expect(await messages()).toEqual(['Before', 'First pause']);
});
it('two pauses that touch count as one', async () => { await paused(`${TODAY}-4`, `${TODAY}-1`); await paused(TODAY, 'null'); expect(await messages()).toEqual([]); });
it('a child who left this class while paused, and is still in another: what was said during the pause does not appear afterwards; what they were there for stays', async () => {
  await db.exec('reset role'); await as(owner); await add([mira], other);
  await db.exec('savepoint a'); await paused(`${TODAY}-4`, `${TODAY}-2`); await left(2); expect(await messages()).toEqual([]); // 'Before' was sent three days ago
  await db.exec('rollback to savepoint a'); await paused(`${TODAY}-4`, `${TODAY}-3`); await left(2); expect(await messages(), 'one day in class after the pause').toEqual(['Before']);
  await db.exec('rollback to savepoint a'); await left(2); expect(await messages(), 'never paused').toEqual(['Before']);
});
it('a note held for a parent who never connected ends when the child has left and returns, through the same class or another; not while the child is still in one', async () => {
  const held = async (go: () => Promise<unknown>, gone: boolean) => { await db.exec('savepoint h'); try {
    await admin(`set session_replication_role = replica; update public.parent_coach_links set active=false; insert into public.observations(id,academy_id,author_id,batch_id,status,note,audience,recorded_at) values ('${id(301)}','${academy}','${owner}','${batch}','recorded','Mira drew.','student',now()); insert into coach_private.feedback_review_requests(id,academy_id,body) values ('${id(302)}','${academy}','{}'); insert into public.parent_feedback_handoffs(request_id,academy_id,observation_id,observation_revision,student_id,media_ids,snapshot,reviewed_by,state) values ('${id(302)}','${academy}','${id(301)}',1,'${mira}','{}','{"note":"Mira drew."}','${owner}','awaiting_parent_link')${gone ? `; update public.enrolments set ends_on=${TODAY}-3 where id='${enrol}'` : ''}; set session_replication_role = origin`);
    await as(owner); await go(); await db.exec('reset role'); return await one('select state from public.parent_feedback_handoffs'); } finally { await db.exec('rollback to savepoint h'); } };
  expect([await held(() => add([mira]), true), await held(() => add([mira], other), true), await held(() => add([mira], other), false)]).toEqual(['cancelled', 'cancelled', 'awaiting_parent_link']);
});
