# Database changes: what is installed on `parentplus-dev`

> **Drift check, 30 Nov 2026 (read-only, parentplus-dev):** the hosted migration list had 42 entries; this document describes fewer. Hosted objects with no source on `MM/development`: staff invite objects (migration `staff_assistant_invites`; source is on the unmerged branch `ai/g7-staff-roles-b2`, owned by that session), `push_allow` and `push_sends`, `rls_auto_enable` with trigger `ensure_rls`, and an undocumented Edge Function `clever-processor` (appears to copy `scan-roster`). `scan-roster` is not listed here either. Details: [v2 database review](../product/coach-plus/reconciliation/v2/database.md). Nothing was changed on the database.

Master list (created 30 Nov 2026). One database matters: Supabase project `parentplus-dev`, ref `zcgcnycnanqkbdlwojln` (source: [config/public-client.json](../../config/public-client.json), the same ref the deployed preview app uses). **Founder decision (30 Nov 2026, AGENTS.md Part 1 A): it is a development database and holds no real family or child data.**

How this was checked: the "Applied" table is the Supabase migration list read from the hosted project on 30 Nov 2026 (29 entries). The "Source" column links the file in this repository. Applied dates are the version prefix (UTC). Nothing was changed on the database by this page. Row contents were not inspected.

## Two ledgers
1. **Updates 001-014** (coach foundation to verified parent connections): files in [supabase/migrations/](../../supabase/migrations/), recorded in the in-database table `coach_private.schema_migrations` ([AGENTS.md](../../AGENTS.md), [docs/archive/docs/SUPABASE_SETUP.md](../archive/docs/SUPABASE_SETUP.md)). Not re-listed by the hosted migration list below; not re-verified on 30 Nov.
2. **Supabase migrations after 014**: the table below. The earlier statement "installed list stops at 014" was wrong.

## Applied after 014 (hosted migration list, 30 Nov 2026)
| Version | Name | Source in repository |
|---|---|---|
| 20261117090944 | parent_attendance_read | [supabase/migrations/20261117090944_parent_attendance_read.sql](../../supabase/migrations/20261117090944_parent_attendance_read.sql) |
| 20261127112525 | provider_verification_c1_2 | [candidates/202611270023_provider_verification.sql](../../supabase/candidates/202611270023_provider_verification.sql) |
| 20261127112552 | provider_listing_c1_3 | [candidates/202611270024_provider_listing.sql](../../supabase/candidates/202611270024_provider_listing.sql) |
| 20261127113302 | provider_review_hardening | [candidates/202611270025_provider_review_hardening.sql](../../supabase/candidates/202611270025_provider_review_hardening.sql) |
| 20261127143912 | provider_verified_list | [candidates/202611270026_provider_verified_list.sql](../../supabase/candidates/202611270026_provider_verified_list.sql) |
| 20261127144351 and 20261127144442 | parent_quick_signals (listed twice) | [migrations/202611270023_parent_quick_signals.sql](../../supabase/migrations/202611270023_parent_quick_signals.sql) |
| 20261127144401 | class_announcements | [candidates/202611270026_class_announcements.sql](../../supabase/candidates/202611270026_class_announcements.sql) |
| 20261128091841 | web_push | [candidates/202611280030_web_push.sql](../../supabase/candidates/202611280030_web_push.sql) |
| 20261128093927 | push_endpoint_ssrf_guard | no matching file name found; see [web-push checkpoint](../product/web-push/ACCEPTANCE.md) |
| 20261128111630 | student_safety_notes | [migrations/202611280031_student_safety_notes.sql](../../supabase/migrations/202611280031_student_safety_notes.sql) |
| 20261128111646 | feedback_reactions | [migrations/202611280032_feedback_reactions.sql](../../supabase/migrations/202611280032_feedback_reactions.sql) |
| 20261128112557 | reactions_coach_counts | [migrations/202611280033_reactions_coach_counts.sql](../../supabase/migrations/202611280033_reactions_coach_counts.sql) |
| 20261129071913 | web_push_endpoint_hardening | no matching file name found |
| 20261129072609 | teaching_path | [candidates/202611290034_teaching_path.sql](../../supabase/candidates/202611290034_teaching_path.sql) |
| 20261129072833 | web_push_rate_limit | no matching file name found |
| 20261129073422 | coach_page | [candidates/202611290040_coach_page.sql](../../supabase/candidates/202611290040_coach_page.sql) |
| 20261129073821 | teaching_path_review_fixes | no matching file name found; [P1 checkpoint](../product/checkpoints/2026-11-29-p1-teaching-path-b3.md) |
| 20261129074343 | trial_requests | [candidates/202611290035_trial_requests.sql](../../supabase/candidates/202611290035_trial_requests.sql) |
| 20261129074415 | coach_page_hardening | no matching file name found |
| 20261129130221 | coach_plus_p5_gap_fixes | [candidates/202611290034_coach_plus_p5.sql](../../supabase/candidates/202611290034_coach_plus_p5.sql) |
| 20261129133653 | coach_page_contact_screening | no matching file name found |
| 20261129134916 | coach_plus_p5_close_reason_bypasses | no matching file name found; [P5 checkpoint](../product/checkpoints/2026-11-29-coach-plus-p5.md) |
| 20261129141853 | coach_page_text_screening | [candidates/202611290060_page_text_screening.sql](../../supabase/candidates/202611290060_page_text_screening.sql) |
| 20261129142748 | coach_page_text_screening_2 | [candidates/202611290061_page_text_screening_2.sql](../../supabase/candidates/202611290061_page_text_screening_2.sql) |
| 20261129145158 | verified_email_gate | [candidates/202611270022_verified_email_gate.sql](../../supabase/candidates/) (named in the 29 Nov security checkpoint) |
| 20261129145305 | security_hardening | [candidates/202611290050_security_hardening.sql](../../supabase/candidates/202611290050_security_hardening.sql); [security apply checkpoint](../product/checkpoints/2026-11-29-coach-plus-security-apply.md) |
| 20261129152227 | area_text_screening | [candidates/202611290062_area_text_screening.sql](../../supabase/candidates/202611290062_area_text_screening.sql) |
| 20261129172943 | page_text_wide_separators | [candidates/202611290063_page_text_wide_separators.sql](../../supabase/candidates/202611290063_page_text_wide_separators.sql) |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | trial_enrolment | [candidates/202611300070_trial_enrolment.sql](../../supabase/candidates/202611300070_trial_enrolment.sql); adds columns to trial_requests, status `enrolled`, functions propose_trial_time, offer_trial_seat, log_seat_reply, enrol_trial_child, replaces decide_trial_request |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | makeup_classes | [candidates/202611300071_makeup_classes.sql](../../supabase/candidates/202611300071_makeup_classes.sql); table makeup_offers, functions offer_makeup, log_makeup_reply, complete_makeup |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | venue_reschedule | [candidates/202611300072_venue_reschedule.sql](../../supabase/candidates/202611300072_venue_reschedule.sql); tables batch_venue_notes, class_reschedules, function save_venue_note, trigger on class_sessions |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | followups | [candidates/202611300073_followups.sql](../../supabase/candidates/202611300073_followups.sql); table coach_followups, functions add_followup, close_followup |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | parent_messages | [candidates/202611300074_parent_messages.sql](../../supabase/candidates/202611300074_parent_messages.sql); tables family_messages, family_thread_states, family_thread_reports (no app access), helper coach_private.message_side, functions send/block/unblock/report |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | account_requests | [candidates/202611300075_account_requests.sql](../../supabase/candidates/202611300075_account_requests.sql); table account_requests (RLS owner read only), function request_account_action; verified RLS on, anon no select/execute, 0 rows; independent review of the SQL: no findings ([G6 review](../product/checkpoints/2026-11-30-g8-support-cases.md)) |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | support_cases | [candidates/202611300076_support_cases.sql](../../supabase/candidates/202611300076_support_cases.sql); table support_cases (RLS owner read only), functions open_support_case, close_support_case; applied after independent review findings were fixed (whitespace-only summaries refused); verified RLS on, anon no select or execute, 0 rows ([G8 checkpoint](../product/checkpoints/2026-11-30-g8-support-cases.md)) |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | academy_holidays | [candidates/202611300077_academy_holidays.sql](../../supabase/candidates/202611300077_academy_holidays.sql); table academy_holidays (RLS owner read only), functions add_academy_holiday, remove_academy_holiday; applied after independent review fixes (date range 2000-2100); verified RLS on, anon cannot execute ([G9 checkpoint](../product/checkpoints/2026-11-30-g9-pilot-polish.md)) |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | visitor_requests | [candidates/202611300078_visitor_requests.sql](../../supabase/candidates/202611300078_visitor_requests.sql); table visitor_requests (RLS verified-owner read only), functions submit_visitor_request (anon-executable, returns only true/false), mark_visitor_request_seen; applied after independent review fixes; verified RLS on, anon cannot select or mark, bad token returns false, 0 rows ([G9 checkpoint](../product/checkpoints/2026-11-30-g9-pilot-polish.md)) |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | account_closure_requests | [candidates/202611300075_account_closure.sql](../../supabase/candidates/202611300075_account_closure.sql); table account_closure_requests (read by owning coach only), functions request_account_closure, cancel_account_closure; records a request, deletes nothing. Read back: 2 functions, RLS on, anon cannot execute |
| 20261130 (applied via Supabase MCP, 30 Nov 2026) | account_requests | [candidates/202611300075_account_requests.sql](../../supabase/candidates/202611300075_account_requests.sql); table account_requests, function request_account_action. Checked on parentplus-dev after applying: RLS on, 0 rows, anon cannot execute, authenticated cannot insert directly |
| 20261130 (applied via Supabase MCP, 30 Nov 2026, project parentplus-dev) | staff_assistant_attendance | [candidates/202611300079_staff_assistant_attendance.sql](../../supabase/candidates/202611300079_staff_assistant_attendance.sql); G7 step 1; additive (3 tables, 7 public functions, 3 private helpers); hosted grants checked: anon cannot execute, authenticated can, tables have RLS and no client write grants; no data rows created. [checkpoint](../product/checkpoints/2026-11-30-g7-staff-step1.md) |
<<<<<<< HEAD
| 20261130 (applied via Supabase MCP, 30 Nov 2026, project parentplus-dev) | staff_assistant_invites | [candidates/202611300080_staff_assistant_invites.sql](../../supabase/candidates/202611300080_staff_assistant_invites.sql); G7 step 2; additive (2 tables, 4 public functions); hosted check: anon cannot execute, authenticated can; tables have RLS and no client grants (token hash unreadable). [checkpoint](../product/checkpoints/2026-11-30-g7-staff-step2.md) |
=======
| 20261201 (applied via Supabase MCP, 1 Dec 2026, project parentplus-dev) | assistant_first_marks_only | [candidates/202611300081_assistant_first_marks_only.sql](../../supabase/candidates/202611300081_assistant_first_marks_only.sql); DEF-B1 remediation: new version of one function (assistant saves first marks only); hosted check: anon cannot execute, authenticated can, function body contains the fix. [checkpoint](../product/checkpoints/2026-12-01-def-b1-assistant-first-marks.md) |
>>>>>>> origin/MM/development

"No matching file name found" means the repository holds that change inside another file or only in a checkpoint; it is a gap in the record, not evidence it is missing from the database. Edge Function `notify-batch` (source [supabase/functions/notify-batch/index.ts](../../supabase/functions/notify-batch/index.ts)) is deployed separately and is not in this list.

## Not applied (candidates only)
Workspace foundation candidates 015-021 and the account-eligibility / attendance projection files in [supabase/candidates/](../../supabase/candidates/) (workspace_account_eligibility.sql, parent_attendance_*.sql) are not in the hosted list. Source: [supabase/candidates/README.md](../../supabase/candidates/README.md).

## Original records (kept, not rewritten)
[docs/product/checkpoints/](../product/checkpoints/) (hosted-change entries), [2026-11-27-to-29-session-state-log.md](../product/checkpoints/2026-11-27-to-29-session-state-log.md) ("Hosted DB log"), [docs/product/coach-plus/DECISIONS_LOG.md](../product/coach-plus/DECISIONS_LOG.md).
