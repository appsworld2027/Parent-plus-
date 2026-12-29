// Which changes made on this phone make the Home of before out of date. Then Home reads first, instead of showing what is no longer so.
import { onWrite, type Write } from '../../auth/writes';
import { seen } from '../shell/seen';

/** Database functions that only read. */
const READS = /^(get_|list_|my_|public_|preview_|possible_|invite_preview$|duplicate_hints$|academy_lookup$|announcement_audience$|coach_overview_summary$|coach_onboarding_get$|coach_home_ready$|fee_reconciliation$|assistant_(classes|class_roster|my_access)$|staff_(batch_list|role)$|student_safety_flags$|class_(memory|teaching|lessons|media_agreements)$|student_memory$|v6_(academy_members|child_spellings|given_back|message_words_to_ask|old_class_plans|page_extra|role_requests|waiting_for_owner|week_came|words_to_ask)$)/;
/** They change something Home never shows, or Home hears of it in another way: the marks (outbox/live.ts), End class (`over` in useToday.ts), a class's ages and kit (teachFacts.ts), the review, its ticks and recordings (memory). */
const ELSEWHERE = /^(save_class_attendance_checked|correct_class_attendance|end_class|save_class_(ages|kit)_checked|save_class_review|delete_class_review|set_activity_done|(save|change|delete)_capture|v6_settle_class_plan|v6_ordinary_words|v6_save_child_spelling|mark_.*|record_.*|coach_saved_item_mark|coach_reminder_prefs_save|.*(coach|provider)_(page|faq|listing|profile|photo).*|.*_push_subscription|(.*_)?(fee|invoice|upi|payment)s?(_.*)?|settle_my_turnoffs|sweep_trial_requests|issue_parent_link_invite|review_parent_connection_request|.*parent_(link|connection_request)|send_family_message)$/;
const TABLES = /^(coach_look|product_events|parent_.*|coach_private_lessons)$/;
/** Not on the list means that it counts: a new function costs one reading, never an old answer. */
export function changesHome({ name, rpc, body }: Write): boolean {
  if (!rpc) return !TABLES.test(name) && !(name === 'session_plans' && !body.includes('"source_plan_id"')); // the lesson the app keeps by itself is the one Home named
  if (name === 'coach_persona_save') return !/^\{"patch":\{"lastSeenAt":"[^"]*"\}\}$/.test(body); // Home's own note of this visit
  return !READS.test(name) && !ELSEWHERE.test(name);
}
onWrite(w => { if (changesHome(w)) seen.outdate('today '); });
