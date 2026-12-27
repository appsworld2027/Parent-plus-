// An academy with one child, one connected parent, one class on the public page and every database file of the names rule, for the tests of that rule. A DISPOSABLE in-memory database, fictional names only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { expect } from 'vitest';
import { l5Candidates } from '../v4plus/coachpage-candidates';
import { supabaseDatabase } from './supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
export const [owner, parent, academy, shown, hidden, mira, left, family, child, link] = [1, 2, 11, 31, 32, 21, 22, 51, 52, 81].map(id);
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8'), mig = (f: string) => readFileSync(`supabase/migrations/${f}.sql`, 'utf8');
/** `files`: the files under test, in order, after 202612231991. */
export async function namesDatabase(files: string[]): Promise<{ db: PGlite; token: string }> {
  const db: PGlite = await supabaseDatabase();
  const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`), one = async (q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, any>>(q, p)).rows[0] ?? {})[0] as any;
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202611280031_student_safety_notes', '202612051200_families_held_left', '202612051610_observation_other_child_guard']) await db.exec(mig(f));
  const run = async (f: string) => { try { await db.exec(cand(f)); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); } };
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290035_trial_requests', '202611290040_coach_page', '202611290050_security_hardening',
    '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300070_trial_enrolment', '202611300073_followups', '202611300078_visitor_requests', '202611300079_staff_assistant_attendance', '202611300074_parent_messages', '202612010002_parent_messages_inbox', '202612010003_trial_guards', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent',
    '202612010071_fee_invoice_disputes', '202612051400_money_v5', '202612051500_trial_seat_holds', '202612051510_staff_roles_matrix', '202612051540_trial_fixes', '202612051550_class_page_child_names', '202612061000_child_cards', '202612061300_trial_last_seat', '202612061410_visitor_request_dedupe', '202612061530_visitor_v4', '202612070320_staff_coach_read', '202612070330_staff_admin_read',
    '202612131800_coach_persona', ...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c', '202612141830_coach_persona_name_check', '202612141831_coach_persona_own_name', '202612141840_coach_faq', '202612141860_teaching_path_curriculum_version', '202612141875_page_daily_stats',
    '202612151910_faq_by_ref', '202612151911_page_event_by_ref', '202612160300_photo_guard', '202612160800_ensure_coach_page_draft', '202612160910_fb16_s2_a', '202612160911_fb16_s2_b', '202612160912_fb16_s2_c', '202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161050_fb16_page_venue', '202612161100_fb16_s3_coach_profile', '202612171000_fb16_ux_profile_extras',
    '202612231000_content_library', '202612231300_v6_profile', '202612171200_staff_coach_access', '202612231920_v6_owner_review', '202612231930_v6_child_names', '202612231940_v6_private_words', '202612231960_v6_class_names_for_families', '202612231970_v6_plan_names', '202612232120_v6_parent_page', '202612232160_v6_guest_page_only_shown', '202612231991_v6_one_name_rule']) await run(f);
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [parent, 'p']]) { await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]); await db.query(`insert into public.profiles(id,display_name) values ($1,'Fictional Coach') on conflict do nothing`, [u]); }
  await db.exec(`insert into public.academies(id,owner_id,name) values ('${academy}','${owner}','Fictional Art House');
    insert into public.students(id,academy_id,name) values ('${mira}','${academy}','Mira'); insert into public.batches(id,academy_id,name) values ('${shown}','${academy}','Beginners'),('${hidden}','${academy}','Quiet group');
    update public.batches set show_on_page=true where id='${shown}';
    insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${academy}','${mira}','${shown}','2020-01-01');
    insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) values ('${academy}','${shown}',now()+interval '1 day',now()+interval '25 hours'),('${academy}','${hidden}',now()+interval '1 day',now()+interval '25 hours');
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${family}','${parent}','Fictional Parent','Fam'); insert into public.family_children(id,family_id,name) values ('${child}','${family}','Mira');
    set session_replication_role = replica;
    insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,status,link_id,invite_id,parent_name,child_name) values ('${id(91)}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test','approved','${link}','${id(92)}','Fictional Parent','Mira');
    insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ('${link}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test',now(),'${owner}','${id(91)}');
    set session_replication_role = origin;`);
  await as(owner); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', '']);
  const p = await one('select public.publish_coach_page()'); expect(p.published, JSON.stringify(p)).not.toBe(false);
  for (const file of files) { await db.exec('reset role'); await run(file); }
  await db.exec('reset role'); return { db, token: await one('select token from public.coach_pages where user_id=$1', [owner]) as string };
}
