> Review evidence from one read-only agent, 30 Nov 2026 (baseline v2). A snapshot, not a decision: see [README](README.md) for what was applied. Findings are from reading unless it says executed.

# Database review: parentplus-dev (zcgcnycnanqkbdlwojln), 30 Nov 2026
Read-only: catalog SELECTs, aggregate counts, MCP list/get/advisor calls. No RPC executed; no defect reproduced.
Checkout: ai/coach-plus-prototype-realignment.

## 1. Drift
Functions: compared whitespace-insensitive body hashes, latest repo definition against hosted (migrations + applied candidates).
- 11 raw differences all match once SQL comments are removed and \uXXXX escapes decoded.
- No repo function is missing from hosted (dropped decide_provider_profile/3 is expected).
- Hosted only: create_assistant_invite, list_assistant_invites, redeem_assistant_invite, revoke_assistant_invite, push_allow, rls_auto_enable (+ event trigger ensure_rls).
Tables: all repo-created tables exist. Hosted only: academy_assistant_invites, academy_assistant_invite_batches, push_sends.
Migration staff_assistant_invites (20261130175156) is not found in this checkout, `git log --all -S` on local refs, or DATABASE_CHANGES.md. Unfetched remote branches not checked. Find its source before changing staff SQL.
Ledgers: Supabase list has 42 entries. coach_private.schema_migrations has 15 (001-014 + 20261117090944).
RLS: on for every public table. The three RLS-off public relations are views with security_invoker=true. They carry authenticated SIUD grants (hygiene; tighten to SELECT). coach_private.provider_admins has RLS off, only postgres grants listed.
Grants: save_attendance(2), save_class_attendance(3) not executable by authenticated. Anon definer RPCs: get_shared_coach_page, submit_visitor_request. coach_private.page_text_ok and unshare_page_on_unverify also have anon EXECUTE (hygiene).
Storage: three buckets, all private.
Edge: notify-batch v4 verify_jwt on, matches repo by visual comparison. scan-roster v2 verify_jwt false (matches config.toml; handler checks token and ownership); deployed minified, equivalence by reading only. clever-processor v1: undocumented, not in repo as a function; its source is a copy of the scan-roster bundle, verify_jwt on, uses the same secrets and quota RPC.
DATABASE_CHANGES.md: says 29 hosted entries (now 42); omits staff_assistant_invites, scan-roster, clever-processor; account_requests is listed twice (hosted also has two entries: 112113, 115101); 30 Nov rows lack versions; several rows have no source file.

## 2. Advisors
Security:
- INFO rls_enabled_no_policy x12 (deny-all; includes family_thread_reports, invite tables, push_*): https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy
- WARN anon SECURITY DEFINER x2 (intended public RPCs): https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable
- WARN authenticated SECURITY DEFINER x105 (RPC design; each needs its own check; not all bodies reviewed): https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable
- WARN leaked password protection off: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
Performance: 106 unindexed FKs (https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys), 10 auth_rls_initplan (?lint=0003), 12 unused indexes (?lint=0005), 2 multiple permissive policies (?lint=0006).

## 3. Phases (E existing / M missing / C conflicts with prototype)
Based on prototype journey/seed data, the static matrix and hosted columns. Not every prototype view was read in full.
1 Join. E auth, profiles, academies, create_academy, verified-email helper. M none found.
2 First 10 min. E students, batches, enrolments, student_safety_notes, provider_profiles/documents, roster scan. M structured safety card (contact, pickup, parent agreed). C profile lacks type/area/ages/mode; status set narrower (expired/suspended).
3 Teaching. E batch_teaching_paths, publish_teaching_path, get_parent_teaching_paths. M server drafts; unshare. Coach read policy exists, so DEF-A2 is client side.
4 Get found. E coach_pages, provider_listings, visitor_requests. M capacity, trial terms, cancellation, visitor batch/age/waitlist, trial link.
5 Trials. E trial_requests, 6 RPCs, parent link tables. M batches capacity, slot, confirmation, expiry/cancel, duplicate match. C accept without confirmation.
6 Plan. E class_sessions, batch_venue_notes, class_reschedules, academy_holidays. M own slots, venue entity/end date, multi-academy (015-021 unapplied). C holidays not tied to cancellation.
7 Run class. E attendance, attendance_history, save/correct RPCs, observations. M topics, sign levels. C assistant overwrite; assistant roster has no safety.
8 Share. E observations, class_media, consents, handoffs, announcements. M class info sheet fields, skills/home/milestone. C consent model is photos/videos/sharing, prototype private/group.
9 Progress. E source data. M card approval, home idea, stale state.
10 Fees. E fee_invoices, payments, reversals. M packs/terms/camps, effective-dated plans, credit, dispute.
11 Changes. E cancel_class, reschedules, makeup_offers, broadcast_log. M unsent notice state, make-up expiry/parent view.
12 Families. E family_messages, thread states/reports, followups, announcements, end_enrolment. M unread, report triage, pause/transfer, followup record link, recipient state.
13 Grow. E assistant tables and RPCs, invites (hosted). M Coach/Admin roles. 
14 Trust. E support_cases, account_closure_requests, account_requests. M case owner/history/reopen, preferences. C two closure mechanisms.

## 4. Defects against hosted definitions (not executed)
- B1 CONFIRMED: assistant_save_attendance does ON CONFLICT DO UPDATE, no changed-mark check (only revision/context/3-day window). Trigger records history with reason from an unset setting (null). Owner save_attendance does refuse.
- B2 CONFIRMED for app users: family_thread_reports RLS on, 0 policies, no anon/authenticated grants; only report_family_thread references it among functions in pg_proc; no public-schema trigger. Service-role/console/external process not excluded.
- B3 DB part CONFIRMED: no read/unread column or notification trigger; only send_family_message references family_messages in pg_proc source (read policy is via message_side). UI not re-checked.
- B4 CONFIRMED: send checks link.active and block only; end_enrolment does not touch links.
- NEW (reading): message_side ignores active and does not call parent_link_ok, so a disconnected parent who owns the family still passes the read policy for old messages. Decide if intended.
- A1 CONFIRMED: assistant roster returns id, name, mark only.
- A3 CONFIRMED (schema): visitor_requests has no batch/age/trial link.
- A4 CONFIRMED: decide_trial_request needs no time/reply; enrol_trial_child accepts status accepted.
- A11 CONFIRMED: always inserts a new student; phone stored only with guardian name.
- A12 CONFIRMED: offer_trial_seat has no ordering or one-offer check.
- A7 schema consistent (academy_holidays separate); client not re-checked. B9 CONFIRMED both tables exist.
- A2, A5, A6, A9, B5, B6, B11 are client side: not verified. B10 hosted grant_assistant matches repo; behaviour not re-reviewed.
Row counts: trial_requests, family_messages, family_thread_reports, support_cases, academy_assistants all 0.

## 5. Changes, in order
0. Commit SQL for hosted-only objects; correct DATABASE_CHANGES.md; build a full-chain replay test.
1. B1: replace assistant_save_attendance body (same signature) to refuse changed saved marks.
2. Messaging: read-state table/RPC; report -> owner-visible case with next action; enrolment check in send; decide old-message access.
3. Trials: batches capacity (nullable), slot/confirmation/expiry columns, replace decide/enrol (existing-child match), ordered offer, visitor link.
4. Structured safety card; assistant exposure decision.
5. Profile/listing/info-sheet fields; wider statuses.
6. Class topics/levels, card approvals, unsent-notice state, follow-up links.
7. Holiday-cancel link, own slots, venues; pause/transfer (check enrolment uniqueness allows rejoin).
8. Fee plan versions, packs, credit/dispute; case history, preferences.
9. Staff roles; multi-academy only after separate validation of 015-021.
Indexes/RLS initplan fixes alongside.
Destructive: no table/column/data removal identified as required. Widening CHECK constraints (e.g. trial status expired) needs DROP+ADD CONSTRAINT; replacing functions changes behaviour. Optional and destructive, only with authorization: delete clever-processor, retire account_requests.

## Not checked
Full column/constraint/index/policy parity with repo (only objects, function bodies, selected policies/constraints); function signatures defaults, SET options and grants versus repo intent; auth settings beyond advisor; function secrets; logs; Edge byte equality; candidates 015-021 and projection files line review; large legacy bundles (setup_after_001, update_*.sql) not read line by line; many SQL files were compared by script rather than read in full; no tests or replay run.
