# Checkpoint: Track B, parent messages inbox (DEF-B2, B3, B4, B12)

Role: Dev/Rex. Branch `ai/parent-messages-inbox`, parent `origin/MM/development`, start SHA `1b7df9277f7cd2d4656af81975f382db0895ae95`. Purpose: reproduce each defect with a failing test first, then fix. Used: writing-plans, test-driven-development, systematic-debugging, verification-before-completion. Independent review: PENDING (implementer is not the reviewer). Cezar not run.

## Defects (red first, then green)
| Defect | Reproduced by | Red evidence | Fix |
|---|---|---|---|
| DEF-B12 | `parent-messages-inbox-candidate.test.ts` "DEF-B12 ... after the link ends the parent reads nothing" | parent read 1 row after disconnect (expected 0) | new `coach_private.message_read_side` (parent needs an active link) used by both read policies. The 074 test that asserted parent history stays readable still exists against the old SQL; MS-04 text updated |
| DEF-B4 | "DEF-B4 ... closed for both sides once the last batch ends" | send after the last batch ended succeeded (expected refused) | `coach_private.message_open` checked in `send_family_message`; open unless the child has enrolments and none is current today (academy time zone) |
| DEF-B3 | "DEF-B3 coach inbox ..." (5 tests) | functions and table missing | `family_thread_reads`, `mark_family_thread_read`, `list_message_inbox`; app: `src/messages/inbox.ts`, `inboxToday.tsx` (`CoachMessagesToday`), mark-read on open in `MessageThread` |
| DEF-B2 | "DEF-B2 reports ..." (5 tests) + `messages-inbox.test.ts` receipt tests | `submit_family_thread_report` missing | follows the founder-approved independent triage: parent reports reach the support queue (candidate 202612010001, unchanged). Added duplicate-safe `submit_family_thread_report(link, reason, request_key)` returning a `PP-XXXXXXXX` reference; app confirms only after the reference returns; failed submit keeps text and retries with the same key |
Mutation checks (behaviour broken, tests fail): `nextAction` forced to reply wording failed `messages-inbox`; `message_open` forced true failed two candidate tests.

## Database change list for the controller (NOT applied; disposable PGlite only)
File `supabase/candidates/202612010002_parent_messages_inbox.sql`, needs 202611270022, 202611290034, 202611300074, 202612010001 first. Rollback notes are at its end. Nothing is dropped or deleted.
1. New function `coach_private.message_read_side(uuid)` (SECURITY DEFINER, search_path empty, revoked from public/anon, execute to authenticated).
2. Policies `family_messages_read`, `family_thread_states_read` recreated to use it.
3. New function `coach_private.message_open(uuid)` (same grants).
4. `public.send_family_message(uuid,text)` replaced (adds the message_open check; otherwise identical).
5. New table `public.family_thread_reads` (RLS on, all grants revoked, written only by the function).
6. New `public.mark_family_thread_read(uuid)`, `public.list_message_inbox()` (limit 100, 140-character preview, caller's own threads only), `public.submit_family_thread_report(uuid,text,uuid)`; execute to authenticated only.
7. `family_thread_reports`: new column `request_key uuid` and unique index `(reporter_user, request_key)` where not null.
Review points: SECURITY DEFINER bodies use `auth.uid()` and fail closed; `list_message_inbox` returns nothing for anon; support queue output columns are unchanged. The old `report_family_thread` stays (unused by the app).

## Wiring for the controller (Track A files)
Mount `CoachMessagesToday` from `src/messages/inboxToday.tsx` in Today: props `onOpen(linkId, studentId)` (open that student's profile thread, `CoachThread`), optional `limit`, `client`, `refreshKey` (change it after returning from a thread to reload). Founder test row 103 depends on this wiring and on applying the candidate.

## Not done / open
Parent-side unread badge in the Parent app; where a coach's report about a parent is read; independent-support review screen and operator provisioning; push/email alerts; preview walk; device; hosted DB; independent review.

## Review round 1 (APPROVE WITH FIXES), fixed in the next commit
F1 grants now sit directly after each function. F2 closed only when the child has enrolments and none is current or future, or the student is archived (tests added, red first). F3 report key resets on reason change and on cancel (test added, mutation-checked). F5 test: same key on a different link raises 42501 (mutation-checked).
Known follow-ups, not done: F4, F6, F7 (as listed in the review, not re-stated here), F8 the old `report_family_thread` is still granted to authenticated and stores reports without a key; revoke it once the controller confirms nothing calls it.

## Hosted database change record (controller, 1 Dec 2026) - written BEFORE applying
Founder said "ok go ahead" to applying the dependency chain in order. Target: `parentplus-dev` (zcgcnycnanqkbdlwojln) only.
Pre-checks (read-only): hosted `message_side` and `send_family_message` are identical to candidate 074; `family_messages` and `family_thread_reports` hold 0 rows; `caller_email_verified`, `academy_assistants`, `academies.timezone`, `enrolments`, `students.archived_at` exist; `list_parent_support_reports` and `family_thread_reads` do not. `coach_private.schema_migrations` stops at 20261117090944 although later objects exist (ledger is stale, not authoritative).
Order: (1) 202612010001 independent support triage (additive: 3 tables, 4 functions, no operator enrolled); (2) 202612010002 parent messages inbox (reviewed, fixes ec2aa81). Both additive; rollback notes in the files. Results are recorded below after apply.
