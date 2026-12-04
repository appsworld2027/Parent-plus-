# Hosted state of parentplus-dev (W0-T4)

Date: 4 Dec 2026. Evidence: read-only Supabase `list_migrations` on project `zcgcnycnanqkbdlwojln` (parentplus-dev), 47 entries, latest `20261203034537 qa_cleanup_parent_plus_run_dev_only`. Nothing was applied or changed.

Hosted versions are timestamped at apply time, so names are compared, not versions. Updates 001-014 sit in the `coach_private.schema_migrations` ledger, not in this list (see DATABASE_CHANGES.md).

## supabase/migrations (19 files) vs hosted
001-014 (ledger, not re-checked here); `parent_attendance_read` applied; `parent_quick_signals`, `student_safety_notes`, `feedback_reactions`, `reactions_coach_counts` applied.

## supabase/candidates (48 files) vs hosted
Applied (name present): verified_email_gate, provider_verification, provider_listing, provider_review_hardening, provider_verified_list, class_announcements, web_push, coach_plus_p5 (as gap_fixes), teaching_path, trial_requests, coach_page, security_hardening, page/area text screening (3 + wide separators), trial_enrolment, makeup_classes, venue_reschedule, followups, parent_messages, account_requests, account_closure_requests (account_closure), support_cases, academy_holidays, visitor_requests, staff_assistant_attendance, staff_assistant_invites, assistant_first_marks_only, independent_support_triage, parent_messages_inbox, trial_guards, coach_teaching_path_read, safety_indicator_and_card, safety_card_no_consent, enrolment_pause_resume.

NOT in the hosted list (not applied, or applied outside the migration ledger; confirm against DATABASE_CHANGES.md before use): `202612010071_fee_invoice_disputes`; workspace set `202611170015`-`0020` (foundation, authorization, roster, staff, attendance, feedback); `202611180021_learning_context`; `parent_attendance_api`, `parent_attendance_projection`, `workspace_account_eligibility`.

Extra hosted-only entries (no repo file): `push_endpoint_ssrf_guard`, `web_push_endpoint_hardening`, `web_push_rate_limit`, `teaching_path_review_fixes`, `coach_page_hardening`, `coach_page_contact_screening`, `coach_plus_p5_close_reason_bypasses`, `qa_cleanup_parent_plus_run_dev_only`.

## DEBT-16 re-check (4 Dec)
Already fixed in TECH_DEBT (e2e/support/academyDay.ts). The DB tests use fixed dates. Ran tests/roster-scan-database, coach-workflows-database, e2e-academy-day and component EnrolmentPause under TZ=UTC, Asia/Kolkata and Pacific/Kiritimati: 33/33 pass each. No failing 19:00 UTC run could be produced, so no code change was needed.
