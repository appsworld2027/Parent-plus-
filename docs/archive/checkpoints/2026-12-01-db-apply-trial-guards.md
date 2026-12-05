# Hosted change record: 202612010003 trial guards (1 Dec 2026)
Written BEFORE applying. Target: parentplus-dev only. Source: supabase/candidates/202612010003_trial_guards.sql (merged in PR #88; independent review x2: APPROVE WITH FIXES, LOWs logged).
Pre-checks (read-only, hosted): the three functions exist with the OLD bodies (log_seat_reply still says 'No open seat offer', none has 'Propose a time first'); trial_requests has proposed_time, family_reply, seat_offered_at, enrolled_student_id; student_contacts exists; trial_requests holds 0 rows (no data affected).
Change: create or replace of decide_trial_request, log_seat_reply, enrol_trial_child (same signatures, SECURITY DEFINER, empty search_path), grants re-issued (revoke public/anon, grant authenticated). No table or column change. Rollback: re-run supabase/candidates/202611300070_trial_enrolment.sql.
Known limits (reviewer LOWs, not fixed): duplicate child possible if two requests for the same new child are enrolled at the same instant; phone digits compared exactly, so +91 prefix vs none counts as a different child.
Results: see the section below (filled after apply).

## Applied and verified (1 Dec 2026)
Migration `trial_guards_202612010003` returned success. Read-back: all three functions SECURITY DEFINER, empty search_path, anon and public cannot execute, authenticated can; the new guard texts are present in each function ('Propose a time first', 'No open offer', 'without a matching phone'). trial_requests rows: 0, so no data was touched. NOT RUN: a hosted behaviour test with a real owner login (disposable PGlite TG-01..15 cover it).
