// QA-DEF-13751: a message about a class and its mark are one step. supabase/candidates/202612251800_v6_tell_class_families.sql and 202612252200_v6_tell_class_families_once.sql on a DISPOSABLE in-memory database. Fictional names only.
// What a parent reads is read as the parent does (get_parent_announcements).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, parent, stranger, academy, batch, other, mira, kabir, family, child, enrol, session, staff] = [1, 2, 3, 11, 31, 32, 21, 22, 51, 52, 71, 41, 4].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const one = async (q: string) => Object.values((await rows(q))[0])[0];
const admin = async (q: string) => { await db.exec('reset role'); await db.exec(q); };
const code = async (go: () => Promise<unknown>) => { await db.exec('savepoint v'); try { await go(); return ''; } catch (e) { return String((e as { code?: string }).code); } finally { await db.exec('rollback to savepoint v'); } };
const messages = async () => { await as(parent); return (await rows('select body from public.get_parent_announcements() order by body')).map(r => r.body); };
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T06:30:00Z')); // noon in India: no test crosses midnight
  db = await supabaseDatabase();
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202612051610_observation_other_child_guard', '202611280031_student_safety_notes', '202612051200_families_held_left', '202612051202_left_ends_access_now']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  const run = async (f: string) => { try { await db.exec(cand(f)); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); } };
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300071_makeup_classes', '202611300073_followups', '202611300074_parent_messages', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010001_independent_support_triage', '202612010002_parent_messages_inbox', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612020010_enrolment_pause_resume', '202612051310_makeup_request_accept', '202612051320_announcement_delivery', '202612051400_money_v5', '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit', '202612061000_child_cards', '202612061200_child_cards_withdraw_on_change', '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements', '202612170300_student_name_guard', '202612171200_staff_coach_access', ...l5Candidates().filter(f => !f.startsWith('202612141827_')),
    '202612231920_v6_owner_review', '202612231930_v6_child_names', '202612231940_v6_private_words', '202612231960_v6_class_names_for_families', '202612231980_v6_back_and_paused']) await run(f);
  for (const f of ['202612051820_cancel_day_notice_state', '202612231700_v6_class_runs', '202612231800_v6_class_changes', '202612231820_v6_moved_untold', '202612251600_v6_back_on_untold', '202612251800_v6_tell_class_families', '202612251800_v6_tell_class_families', ...(process.env.TELL_ONCE_RED ? [] : ['202612252200_v6_tell_class_families_once', '202612252200_v6_tell_class_families_once']), ...(process.env.SAME_MESSAGE_RED ? [] : ['202612254330_v6_same_message_once', '202612254330_v6_same_message_once'])]) await run(f); // the last ones twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [parent, 'p'], [stranger, 's'], [staff, 'c']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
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
    set session_replication_role = origin;
    insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values ('${session}','${academy}','${batch}',now()+interval '2 days',now()+interval '2 days 1 hour','scheduled');
    delete from public.batch_announcements;`);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batch]); await db.exec('reset role');
}, 90_000);
afterAll(async () => { await db?.close(); vi.useRealTimers(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const cancel = () => rows(`select public.cancel_class('${session}','Rain')`), back = () => rows(`select public.save_class_session('${academy}','${session}','${batch}',(select starts_at from public.class_sessions where id='${session}'),(select ends_at from public.class_sessions where id='${session}'),'','scheduled')`);
const starts = async () => new Date(await one(`select starts_at from public.class_sessions where id='${session}'`) as Date).toISOString();
const tell = async (became: string, message: string, key: number, begins?: string) => (await db.query('select * from public.tell_class_families($1,$2,$3,$4,$5)', [session, became, begins ?? await starts(), message, id(key)])).rows[0];
const state = async () => { await db.exec('reset role'); const [r] = await rows(`select status, notice_state from public.class_sessions where id='${session}'`); await as(owner); return `${r.status} ${r.notice_state}`; };
describe('telling families about a class', () => {
  beforeEach(async () => { await as(owner); });
  it('the message reaches them and the class is marked, in one step', async () => { await cancel(); expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: false, recipients: 1, told: true }); expect(await state()).toBe('cancelled sent'); expect(await messages()).toEqual(['Off']); });
  it('put back on after that, the class still has to be told: also when nobody heard the answer', async () => { await cancel(); await tell('cancelled', 'Off', 901); await back(); expect(await state()).toBe('scheduled not_sent'); expect(await tell('scheduled', 'On again', 902)).toMatchObject({ told: true }); expect(await state()).toBe('scheduled sent'); expect(await messages()).toEqual(['Off', 'On again']); });
  it('sent again under the same key: once for families', async () => { await cancel(); await tell('cancelled', 'Off', 901); expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: true, recipients: 1, told: true }); expect(await messages()).toEqual(['Off']); });
  it('a message that was stored before its mark got lost is marked by the second try', async () => { await cancel(); await db.query('select * from public.send_batch_announcement($1,$2,$3)', [batch, 'Off', id(901)]); expect(await state()).toBe('cancelled not_sent'); expect(await tell('cancelled', 'Off', 901)).toMatchObject({ duplicate: true, told: true }); expect(await state()).toBe('cancelled sent'); });
  it('no family is connected: the message is kept, but the class is not marked as told (QA-DEF-14600); once one is, a new message is', async () => {
    await admin(`set session_replication_role = replica; update public.parent_coach_links set active=false; set session_replication_role = origin`); await as(owner); await cancel(); expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: false, recipients: 0, told: false }); expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: true, recipients: 0, told: false }); expect(await state()).toBe('cancelled not_sent');
    await admin(`set session_replication_role = replica; update public.parent_coach_links set active=true; set session_replication_role = origin`); await as(owner); expect(await tell('cancelled', 'Off', 902)).toEqual({ duplicate: false, recipients: 1, told: true }); expect(await state()).toBe('cancelled sent');
  });
  it('a refused message marks nothing', async () => { await cancel(); expect(await code(() => tell('cancelled', 'Off {why}', 901))).toBe('22023'); expect(await state()).toBe('cancelled not_sent'); expect(await messages()).toEqual([]); });
  it('the class is something else by now: families never hear what is no longer true, and the newer change stays untold', async () => {
    const before = await starts(); await cancel(); await back(); expect(await code(() => tell('cancelled', 'Off', 901))).toBe('P0409'); await rows(`select public.move_class('${session}', now()+interval '3 days', now()+interval '3 days 1 hour')`);
    expect(await code(() => tell('scheduled', 'Now on the second day', 902, before))).toBe('P0409'); expect(await messages()).toEqual([]); expect(await state()).toBe('scheduled not_sent');
  });
  it('an older message, asked for again after a newer change, marks nothing', async () => { await cancel(); await tell('cancelled', 'Off', 901); await back(); expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: true, recipients: 1, told: false }); expect(await state()).toBe('scheduled not_sent'); });
  it('only the owner: a coach of the class, a parent, a stranger and a visitor are refused, and nothing is sent', async () => {
    await cancel(); const begins = await starts(); for (const u of [staff, parent, stranger, null]) { await as(u); expect(await code(() => tell('cancelled', 'Off', 901, begins)), String(u)).toBe('42501'); } expect(await messages()).toEqual([]); expect(await state()).toBe('cancelled not_sent');
  });
  const aged = async (key: number, minutes: number) => { await admin(`update public.batch_announcements set created_at = now() - interval '${minutes} minutes' where request_key='${id(key)}'`); await as(owner); }; // one test is one transaction: every message would have the same time
  it('two phones tell the same cancellation, each with its own key: families have it once (review P266)', async () => {
    await cancel(); await tell('cancelled', 'Off', 901); expect(await tell('cancelled', 'Off today', 902)).toEqual({ duplicate: true, recipients: null, told: true }); expect(await messages()).toEqual(['Off']); expect(await state()).toBe('cancelled sent');
  });
  it('cancelled and told, back on and told, cancelled again: the first message tried again does not count for the second cancellation (review P266)', async () => {
    await cancel(); await tell('cancelled', 'Off', 901); await aged(901, 20); await back(); await tell('scheduled', 'On again', 902); await aged(902, 10); await cancel();
    expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: true, recipients: 1, told: false }); expect(await state()).toBe('cancelled not_sent');
    expect(await tell('cancelled', 'Off once more', 903)).toEqual({ duplicate: false, recipients: 1, told: true }); expect(await state()).toBe('cancelled sent'); expect(await messages()).toEqual(['Off', 'Off once more', 'On again']);
  });
  it('the key of a message to another class is refused, and marks nothing (review P266)', async () => { await cancel(); await db.query('select * from public.send_batch_announcement($1,$2,$3)', [other, 'Bring paint', id(901)]); expect(await code(() => tell('cancelled', 'Off', 901))).toBe('P0409'); expect(await state()).toBe('cancelled not_sent'); });
  it('counts the children who are in the class on its own day: one who has left by then does not stand in for one who starts (review P267)', async () => {
    await admin(`insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ('${id(72)}','${academy}','${kabir}','${batch}', current_date + 1); update public.enrolments set ends_on = current_date where id='${enrol}'`); await as(owner); await cancel();
    expect(await tell('cancelled', 'Off', 901)).toEqual({ duplicate: false, recipients: 0, told: false }); expect(await state()).toBe('cancelled not_sent');
  });
  it('without a key nothing is sent', async () => { await cancel(); expect(await code(() => db.query('select * from public.tell_class_families($1,$2,$3,$4,null)', [session, 'cancelled', null, 'Off']))).toMatch(/P0409|22023/); expect(await messages()).toEqual([]); });
});
// 202612254330_v6_same_message_once.sql. Two real connections at one moment: testing/v6/p322/race.mjs.
describe('the same words to the same class within a minute are one message (QA-DEF-6207)', () => {
  beforeEach(async () => { await as(owner); });
  const send = async (key: number, words = 'Bring crayons', to = batch) => (await db.query<{ announcement_id: string; duplicate: boolean; recipients: number }>('select * from public.send_batch_announcement($1,$2,$3)', [to, words, id(key)])).rows[0];
  const count = async (q: string) => { await db.exec('reset role'); const n = Number(await one(q)); await as(owner); return n; };
  const aged = async (key: number, seconds: number) => { await admin(`update public.batch_announcements set created_at = now() - interval '${seconds} seconds' where request_key='${id(key)}'`); await as(owner); };
  it('a second phone gets the answer of the first, and nothing is counted against the limit', async () => {
    const first = await send(901); expect(first).toMatchObject({ duplicate: false, recipients: 1 }); await aged(901, 59);
    expect(await send(902, '  Bring crayons ')).toEqual({ ...first, duplicate: true }); expect(await messages()).toEqual(['Bring crayons']); expect(await count(`select count(*) from public.broadcast_log where batch_id='${batch}'`)).toBe(1);
  });
  it('another coach of the class is a second phone too', async () => { const first = await send(901); await as(staff); expect(await send(902)).toEqual({ ...first, duplicate: true }); });
  it('after a minute it is a new message', async () => { await send(901); await aged(901, 60); expect(await send(902)).toMatchObject({ duplicate: false, recipients: 1 }); expect(await messages()).toEqual(['Bring crayons', 'Bring crayons']); });
  it('other words, or another class, are messages of their own', async () => { await send(901); expect(await send(902, 'Bring crayons.')).toMatchObject({ duplicate: false }); expect(await send(903, 'Bring crayons', other)).toMatchObject({ duplicate: false }); });
  it('cancelled, back on and cancelled again within a minute: families read the second cancellation', async () => {
    await cancel(); await tell('cancelled', 'Off', 901); await aged(901, 40); await back(); await tell('scheduled', 'On again', 902); await aged(902, 20); await cancel();
    expect(await tell('cancelled', 'Off', 903)).toEqual({ duplicate: false, recipients: 1, told: true }); expect(await messages()).toEqual(['Off', 'Off', 'On again']);
  });
  it('a message that reached nobody does not stand in for one that can', async () => {
    await admin(`set session_replication_role = replica; update public.parent_coach_links set active=false; set session_replication_role = origin`); await as(owner); expect(await send(901)).toMatchObject({ recipients: 0 });
    await admin(`set session_replication_role = replica; update public.parent_coach_links set active=true; set session_replication_role = origin`); await as(owner); expect(await send(902)).toMatchObject({ duplicate: false, recipients: 1 });
  });
  it('the same words are no way in: a parent, a stranger and a visitor are refused as before', async () => { await send(901); for (const u of [parent, stranger, null]) { await as(u); expect(await code(() => send(902)), String(u)).toBe('42501'); } });
  it('the earlier door still refuses the same words within a day', async () => { const post = () => rows(`select public.post_batch_announcement('${batch}','Bring an apron')`); await post(); expect(await code(post)).toBe('23505'); });
  it('a function that is not the known one stops the file, and nothing changes', async () => {
    const is = `select md5(prosrc) from pg_proc where oid='public.send_batch_announcement(uuid,text,uuid)'::regprocedure`; await admin(`create or replace function public.post_batch_announcement(target_batch uuid, message text) returns uuid language sql as 'select null::uuid'`);
    const before = await one(is); await db.exec('savepoint v'); await expect(db.exec(cand('202612254330_v6_same_message_once'))).rejects.toThrow('not as 202612070610 leaves it'); await db.exec('rollback to savepoint v'); expect(await one(is)).toBe(before);
  });
});
