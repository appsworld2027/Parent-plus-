# Hosted change record: 202612010061 safety indicator and card (1 Dec 2026)
Written BEFORE applying. Target: parentplus-dev only. Source: supabase/candidates/202612010061_safety_indicator_and_card.sql (merged in PR #86; independent review: SQL OK, no leak found; two review rounds).
Pre-checks (read-only, hosted): student_safety_notes, academy_assistants, academy_assistant_batches, coach_private.active_assistant(uuid), enrolments and students.archived_at exist; student_safety_cards and the three functions do not exist yet.
Change: new table public.student_safety_cards (RLS on, client grants revoked except owner-read policy), functions save_student_safety_card, get_student_safety_card, student_safety_flags (all SECURITY DEFINER, empty search_path, revoked from public/anon, granted to authenticated). No existing object altered. Rollback: the notes at the end of the SQL file (drop the 3 functions and the table; only if no card data must be kept).
Results: see the section below (filled after apply).

## Applied and verified (1 Dec 2026)
Migration `safety_indicator_and_card_202612010061` returned success. Read-back: 3 functions SECURITY DEFINER, empty search_path, anon and public cannot execute, authenticated can; table student_safety_cards has RLS on, anon cannot select, authenticated cannot insert directly. No data changed. NOT RUN: hosted behaviour test with real owner, assistant and stranger logins (disposable PGlite tests SI-01..09 and SC-01..07 cover them).
