// Places, ages and written days follow the academy's own day: supabase/candidates/202612231995_v6_academy_day_counts.sql on a DISPOSABLE in-memory database. Fictional names only.
// 01:30 on 24 December in India is still 23 December in UTC. DAY_RED=1 runs it without the file, to show what the database answers today.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.DAY_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, academy, batch, other, gone, tara, request, merge] = [1, 2, 11, 31, 32, 21, 22, 41, 51].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const one = async <T,>(sql: string) => Object.values((await db.query<Record<string, unknown>>(sql)).rows[0])[0] as T;
const NEW = ['202612231990_v6_academy_day', '202612231995_v6_academy_day_counts', '202612231995_v6_academy_day_counts']; // the last twice: re-runnable
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T20:00:00Z'));
  db = await supabaseDatabase();
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202611280031_student_safety_notes', '202612051200_families_held_left', '202612051202_left_ends_access_now', '202612051610_observation_other_child_guard']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290035_trial_requests', '202611290040_coach_page', '202611290050_security_hardening', '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300070_trial_enrolment', '202611300071_makeup_classes', '202611300073_followups', '202611300074_parent_messages', '202611300077_academy_holidays', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010001_independent_support_triage', '202612010002_parent_messages_inbox', '202612010003_trial_guards', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612010071_fee_invoice_disputes', '202612020010_enrolment_pause_resume', '202612040010_voice_notes', '202612051310_makeup_request_accept', '202612051320_announcement_delivery', '202612051400_money_v5', '202612051500_trial_seat_holds', '202612051510_staff_roles_matrix', '202612051540_trial_fixes', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit', '202612061000_child_cards', '202612061200_child_cards_withdraw_on_change', '202612061300_trial_last_seat', '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070300_trial_p116', '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612070600_staff_coach_attendance_writes', '202612070610_staff_coach_announcements', '202612070700_trial_confirmed_hold', '202612160400_coach_reminder_push', '202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161021_fb16_accept_invite_class_recheck', '202612161030_fb16_pending_changes', '202612161040_fb16_duplicates_claims', '202612161100_fb16_s3_coach_profile', '202612170300_student_name_guard', '202612171200_staff_coach_access', '202612211000_onboarding_v2', '202612231600_v6_invited', '202612231610_v6_invited_weekly', ...l5Candidates().filter(f => !f.startsWith('202612141827_')),
    '202612231920_v6_owner_review', '202612231930_v6_child_names', '202612231940_v6_private_words', '202612231960_v6_class_names_for_families', '202612231980_v6_back_and_paused', ...(RED ? [] : NEW)]) {
    try { await db.exec(cand(f)); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); }
  }
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.exec(`insert into public.academies(id,owner_id,name,timezone) values ('${academy}','${owner}','Fictional A','Asia/Kolkata');
    insert into public.batches(id,academy_id,name,capacity) values ('${batch}','${academy}','Fictional Clay',1),('${other}','${academy}','Fictional Paper',null);
    insert into public.students(id,academy_id,name,age_years) values ('${gone}','${academy}','Fictional Gone',14),('${tara}','${academy}','Fictional Tara',7);
    insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ('${academy}','${gone}','${batch}','2026-01-01','2026-12-23');`);
}, 90_000);
afterAll(async () => { await db?.close(); vi.useRealTimers(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const joins = (starts = '2026-01-01', ends: string | null = null, b = batch) => db.exec(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ('${academy}','${tara}','${b}','${starts}',${ends ? `'${ends}'` : 'null'})`);
describe('half past one at night in India, the day after a child’s last day', () => {
  it('the place of the child who left is free', async () => { expect(await one(`select coach_private.trial_seats_free('${batch}', null)`)).toBe(1); await joins(); expect(await one(`select coach_private.trial_seats_free('${batch}', null)`)).toBe(0); });
  it('a returning child whose old place has ended does not count it as their own when the class is full', async () => {
    await joins(); await db.exec(`insert into public.trial_requests(id,academy_id,batch_id,child_name,status,created_by) values ('${request}','${academy}','${batch}','Fictional Gone','accepted','${owner}')`);
    await expect(db.exec(`update public.trial_requests set status='enrolled', enrolled_student_id='${gone}' where id='${request}'`)).rejects.toThrow('No seat is free');
  });
  it('an invited coach reads the ages of the children who are in', async () => {
    await joins('2026-01-01', null); const token = 'fictional-token';
    await db.exec(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ('${academy}','${coach}','coach',array['${batch}']::uuid[],'${owner}');
      insert into public.academy_invites(academy_id,token_hash,created_by,expires_at,accepted_at,accepted_by) values ('${academy}','${createHash('sha256').update(token).digest('hex')}','${owner}',now()+interval '1 day',now(),'${coach}'); set request.jwt.claim.sub='${coach}'; set role authenticated;`);
    expect(await one(`select public.v6_invited_classes('${token}')`)).toEqual([expect.objectContaining({ name: 'Fictional Clay', age_min: 7, age_max: 7 })]);
  });
  it('merging two classes moves who is in, from today, and ends the old place today', async () => {
    await joins(); await db.exec(`insert into public.class_merges(id,academy_id,keep_batch_id,drop_batch_id) values ('${merge}','${academy}','${other}','${batch}'); select coach_private.fb16_apply_merge(m) from public.class_merges m where m.id='${merge}'`);
    expect((await db.query(`select student_id, batch_id, starts_on::text s, ends_on::text e from public.enrolments order by batch_id, student_id`)).rows).toEqual([
      { student_id: gone, batch_id: batch, s: '2026-01-01', e: '2026-12-23' }, { student_id: tara, batch_id: batch, s: '2026-01-01', e: '2026-12-24' }, { student_id: tara, batch_id: other, s: '2026-12-24', e: null }]);
  });
  it('merging into a class a child once left: they are back in it from today, and the days away are kept', async () => {
    await joins(); await joins('2026-01-01', '2026-12-10', other); await db.exec(`insert into public.class_merges(id,academy_id,keep_batch_id,drop_batch_id) values ('${merge}','${academy}','${other}','${batch}'); select coach_private.fb16_apply_merge(m) from public.class_merges m where m.id='${merge}'`);
    expect((await db.query(`select ends_on from public.enrolments where student_id='${tara}' and batch_id='${other}'`)).rows).toEqual([{ ends_on: null }]);
    expect((await db.query(`select to_jsonb(p)->>'away' away, paused_from::text f, paused_until::text u from public.enrolment_pauses p`)).rows).toEqual([{ away: 'true', f: '2026-12-11', u: '2026-12-23' }]);
  });
  it('holidays for the reminders are read two days either way of the academy’s day', async () => {
    await db.exec(`insert into public.academy_holidays(academy_id,on_date,name,created_by) select '${academy}', d::date, 'Fictional holiday', '${owner}' from generate_series(date '2026-12-20', date '2026-12-28', interval '1 day') d`);
    expect((await one<{ holidayDates: string[] }>(`select public.coach_reminder_inputs('${academy}')`)).holidayDates.sort()).toEqual(['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']);
  });
});
// push_targets is the first version here; 202611290050, not loaded in this test, replaced it with one that does not use the server's day.
it.skipIf(RED)('no other function in this database decides by the server’s day any more, and nobody new may call these', async () => {
  expect((await db.query(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') and prosrc ~* 'current_date' and proname <> 'push_targets'`)).rows).toEqual([]);
  const may = (who: string, f: string) => one<boolean>(`select has_function_privilege('${who}', '${f}', 'execute')`);
  for (const f of ['coach_private.trial_seats_free(uuid,uuid)', 'coach_private.trial_enrol_seat_guard()', 'coach_private.fb16_apply_merge(public.class_merges)', 'public.coach_reminder_inputs(uuid)']) for (const who of ['anon', 'authenticated']) expect(await may(who, f), `${who} ${f}`).toBe(false);
  expect([await may('anon', 'public.v6_invited_classes(text)'), await may('authenticated', 'public.v6_invited_classes(text)'), await may('service_role', 'public.coach_reminder_inputs(uuid)')]).toEqual([false, true, true]);
});
