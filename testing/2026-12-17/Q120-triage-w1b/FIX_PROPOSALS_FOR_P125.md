# Fix proposals for P125 (Q120 triage of W1b/W2, build cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0)

Written for an engineer. Source: DEFECTS_W1B.csv (ids QA-DEF-6345 to QA-DEF-6442, QA-ENV-01 to 05). Groups are by root cause and in priority order; the number is the rank of the item (the 25 items cover every P0 and P1 defect and the P2 families). Each item lists the defect ids, the change and the guarding test. Product-decision items are marked and should be taken as PROVISIONAL per AGENTS.md C11. Older W1a items still failing (6309, 6313, 6315, 6317, 6318, 6322, 6326, 6329 to 6331, 6336 to 6343 and others) are in RETEST_STATUS.csv with Q110's own fix proposals and are not repeated here; the stale ones (6324, 6325, 6332) need a re-run on the current backend before anyone fixes them. The verifiers (Q116 to Q119) reviewed the lanes' fixes; where one was wrong it is corrected below (marked CORRECTED) and logged in REJECTED.csv.


## A. Dev backend and ledger (ops first, unblocks every re-run)

**1. QA-ENV-02, QA-DEF-6347**
- Change: C2 checkpoint, then apply supabase/candidates 202612161030, 1040, 1050 to parentplus-dev (additive; DATABASE_CHANGES rows). Export, do not hand-copy, the five already-hosted migrations (fee_conflict_retry_incident_20261217, 202612170110_stale_state_sqlstate, 202612170100_voice_retention_secret, 202612161021_fb16_accept_invite_class_recheck, 202612170200_fee_plan_bounds) into candidates with ledger rows. In the client, treat PGRST202/404 on list_pending_changes in src/spaces/changes.ts as 'not available' (empty list, no red error, no 'Checking what needs you'). Expected effect: the Staff screen error and the 404 on every coach load disappear (CONFIRMED cause). Whether it also fixes staff feedback is NOT known: no verifier could test it (see item 3).
- Guarding test: Hosted smoke: list_pending_changes returns 200 [] for a fresh owner; component test with a rejecting RPC shows 'Nothing to confirm'; CI script comparing list_migrations names to candidates and ledger.

**2. QA-ENV-01, QA-ENV-03, QA-ENV-04, QA-ENV-05**
- Change: Investigate parentplus-dev Auth/REST 504s: purge old auth.sessions/refresh_tokens, check pool size and the create_academy plan and validate_academy_timezone trigger under load. Run at most 3 QA lanes against dev at a time. Each retest lane records max(schema_migrations.version) and edge-function versions at start and end. Install WebKit and Firefox in the QA sandbox (free). Re-run the attendance-save hang (QA-ENV-03) on a quiet database with a single lane before treating it as a product bug.
- Guarding test: Health gate before any QA wave: 20 sequential sign-ins, p95 under 3 s; lane template has the version fields.


## B. Staff role is not wired through the client (one investigation, S2 and S3 symptoms)

**3. QA-DEF-6345, QA-DEF-6346**
- Change: RE-DIAGNOSE FIRST. Q116/Q117 found staff_coach_batches / staff_coach_sees_student and migration staff_coach_read_202612070320 already live, so check whether the QA coach had an assignment row. If rows exist, read batches through staff_batch_list in src/observations/service.ts loadObservationContext and the Students batch list (as src/classes/service.ts does); map a 403 on save_observation to 'Your role cannot do this'. For safety: never show 'not provided' for a load failure. Do not add duplicate role branches in the RPCs.
- Guarding test: Service test: coach assigned to A not B gets A only; RPC test: assigned coach reads the safety card, unassigned gets unavailable; hosted: coach saves an observation for an assigned child.

**4. QA-DEF-6354, QA-DEF-6355, QA-DEF-6381**
- Change: Gate owner-only cards and buttons with can(role, cap); treat 403/42501 as a permanent refusal ('Only the owner can do this', no Retry); map grant_staff_role errors to three plain messages; in-app invitation banner and 'access ended' screen for staff; hide owner-only coach types and show the 'academy manages the page' note.
- Guarding test: Component tests per role and per grant_staff_role error code.

**5. QA-DEF-6352, QA-DEF-6394, QA-DEF-6353**
- Change: Allow announcement_audience for a coach scoped to own batches (C9); admin money refusal stays QA-DEF-6340 (extend owns_academy to staff_is_admin with fees_edit, failing-then-passing tests that a non-admin coach is still refused); coach message visibility is a product decision, recommend the coach sees own-batch messages.
- Guarding test: RPC tests: coach A reads audience of batch A (200) and batch B (403); non-admin coach still refused on fee RPCs.


## C. Money correctness

**6. QA-DEF-6348, QA-DEF-6349, QA-DEF-6409, QA-DEF-6410**
- Change: Provisional product decision, logged: invoices created in the current month get due_on = max(10th, today + 7 days), existing invoices untouched, due date and first-month rule shown on the create sheet. Bound the batch default fee to 1..10000000 paise as in migration 202612170200_fee_plan_bounds; 'Set a monthly fee first' when the fee is 0; confirm button reads like the invoice action.
- Guarding test: RPC test: create on the 17th gives due_on >= the 24th and next month stays the 10th; validator test (0, 1, 10000000, 10000001).

**7. QA-DEF-6435, QA-DEF-6440**
- Change: Parent Fees: payee, UPI id with Copy, amount and two steps, raw upi:// only behind the button; hide the parent 'Pay by UPI' panel from the coach view and when the balance is 0.
- Guarding test: Component tests: no 'upi://' in visible text; coach role has no pay panel.


## D. One loading/error pattern for slow backends (sign-in, public page, feedback, editor)

**8. QA-DEF-6356, QA-DEF-6441**
- Change: One auth fix in AuthGate and the shared request-error mapper: 15-20 s deadline with one automatic retry and a Retry button, offline vs 5xx wording (neutral, do not blame the service or the user), message rendered once, 'Signing you in...' instead of the 'Save or close your current form' notice (also fixes the notice on Home with no form open), toggle names.
- Guarding test: Component tests with delayed, 504 and offline auth mocks; one role=alert node; no space-lock notice while auth is pending.

**9. QA-DEF-6411**
- Change: While auto-confirm is on show 'You can sign in now' and drop the resend timer; keep the e-mail text only when confirmation is really required (re-enable at launch, DEBT-21).
- Guarding test: Component test: auto-confirm on -> no resend timer.

**10. QA-DEF-6357, QA-DEF-6432**
- Change: Shared LoadState: skeleton with role=status, automatic single retry, Retry button, 10 s timeout copy. Apply to Post update (load context and history independently so the form renders), Make it yours, page editor, Batches list and the parent family load (retry twice before the error).
- Guarding test: Component test with delayed/rejecting RPCs: skeleton, form renders when history rejects, Retry re-runs the loader.

**11. QA-DEF-6358, QA-DEF-6359**
- Change: PublicCoachPageV2 and V4: keep the retry counter in the loaders (not in the pure PublicView), 10 s timeout copy, alert role and a Try again button. Separately profile public_coach_page_v2 (chained page_token_for_ref, snapshot, photo checks, trial_seats_free) and serve the cached coach_page_snapshots row.
- Guarding test: Component test: hung RPC -> timeout copy plus Try again; hosted timing: 20 calls, p95 under 2 s on a quiet backend.

**12. QA-DEF-6360, QA-DEF-6361**
- Change: App.tsx: any /c/ path (case-insensitive) whose ref cannot be parsed renders the not-available page, not AuthGate. Set EXPO_PUBLIC_BUILD_SHA from VERCEL_GIT_COMMIT_SHA in the web export (no secret).
- Guarding test: Tests for /c/, /c/ab, 65 chars, underscore, /C/X; exported bundle contains the short SHA.


## E. Parent app truth

**13. QA-DEF-6364, QA-DEF-6365**
- Change: Hide the Schedule tab until it is fed from get_parent_attendance_sessions; give each Today class card its start time and an 'ended' badge, compute upcoming/running/ended from now, hide Running late / Missing today once ended (closes QA-DEF-6318); same component work as QA-DEF-6315/6317 Receipts and balance (Q110 retest).
- Guarding test: Component tests: distinct titles for two same-day sessions; no signal buttons for an ended session; no Schedule stub when sessions exist.

**14. QA-DEF-6366, QA-DEF-6438, QA-DEF-6439, QA-DEF-6430, QA-DEF-6380, QA-DEF-6367**
- Change: Route the coach needs-you message row to the existing thread with a reply box and derive the 'Connected' block from approved rows; add Message coach / Ask for a make-up on absent rows; optimistic append and disabled send while loading; one count source for the updates banner and the list; route parent accounts to the parent app after sign-in; show the family form inside its sheet.
- Guarding test: One component test each.


## F. Coach onboarding and feedback flow

**15. QA-DEF-6350, QA-DEF-6371, QA-DEF-6351, QA-DEF-6372**
- Change: Persist the Quick-start batchId so 'tap again' resumes (the 12-child cap is by design, REJ-12); pre-tick the only batch and confirm saving a child into no batch; cancel notice says 'sent to N of M families' and lists unconnected children; publish_coach_page returns live:false with a reason and the editor says 'Not visible yet: verification pending'.
- Guarding test: Service test: resume at child 5 without a duplicate refusal; RPC test live:false for an unverified coach.

**16. QA-DEF-6368, QA-DEF-6369, QA-DEF-6420, QA-DEF-6370**
- Change: Studio 'Review' opens the existing Review and share panel; hide the V4 observation form behind Advanced when the studio is on, chips from the subject pack; simulator echoes clamped values and says 'Up to 20 batches / 40 learners / Rs 50,000'.
- Guarding test: Component tests.


## G. Accessibility batch (one PR, shared components)

**17. QA-DEF-6374, QA-DEF-6387, QA-DEF-6373, QA-DEF-6376, QA-DEF-6389, QA-DEF-6388**
- Change: CORRECTED: explicit aria-checked on RosterScreen.tsx:344 (not accessibilityState) plus a labelled radiogroup, and sweep SelectField.tsx:11 and ProfileFields Chip (9 role=radio sites); Space handler on the shared checkbox Pressable (RNW accepts Space only for button elements/role); confirm step before parent reject and Reject after Approve; aria-labelledby on parent sheets; Modal pattern for the cancel-class panel with focus return; aria-disabled instead of disabled so focus is not lost.
- Guarding test: axe: aria-required-attr and aria-dialog-name = 0 on Add a student and parent sheets; keyboard tests: Space ticks, Escape closes, focus stays on trigger.

**18. QA-DEF-6375, QA-DEF-6403, QA-DEF-6391, QA-DEF-6390, QA-DEF-6404, QA-DEF-6406, QA-DEF-6401**
- Change: App shell role=main/navigation, skip link, H1 for screen titles and aria-level 2 for card titles; document.title per screen; label-in-name helper accessibleName(visible, context); header/tab-bar layout at 200 percent zoom; roving tabindex for attendance chips; distinct names for the two 'Add' buttons; 'Male'/'Female' radio names.
- Guarding test: axe over Today, Students, Fees, guest page: landmark, heading and label rules = 0; visual test at 195x422.

**19. QA-DEF-6442, QA-DEF-6378, QA-DEF-6377**
- Change: Always-mounted live region and no duplicate inline message; shared Field passes accessibilityInvalid and aria-describedby and focuses the first invalid field; Assets refusal names the field.
- Guarding test: Component tests: live region exists before the message; submit with an invalid field focuses it.

**20. QA-DEF-6395, QA-DEF-6396**
- Change: minHeight 44 with hitSlop on the shared Button, Chip, Input and auth toggles (38 px sign-up toggles), Retry cards, Add to My Week, 'I cannot teach today', guest Trial/Waitlist; fontScale-aware text.
- Guarding test: Playwright sweep at 390 and 360 over sign-in, Today, parent Home, guest page.


## H. Copy and consistency (cheap, ship together)

**21. QA-DEF-6397, QA-DEF-6398, QA-DEF-6402, QA-DEF-6429**
- Change: grep src for user-visible 'module', 'v3', 'proposed', 'Development preview', 'record <id>', test-mode invitation text (AuthGate.tsx:303 and RosterScreen.tsx:349 included); one plural helper; menu 'Not built yet' stays a product question (REJ-14); support contact on forgot-password.
- Guarding test: Grep-based test that user strings contain none of the internal words; unit test for the plural helper.

**22. QA-DEF-6399, QA-DEF-6428**
- Change: One date formatter (attendance day format) for feedback, notices and messages, and date/time inputs on web; one setup checklist card on first run instead of eight prompts.
- Guarding test: Unit tests for the formatter; component test: empty academy shows one checklist card.


## I. Performance budgets (after the backend is healthy)

**23. QA-DEF-6393, QA-DEF-6392, QA-DEF-6382**
- Change: Lazy-load src/space/*, page editor, reports and subject packs; CI budget just under today (2.5 MB raw) and ratchet; one shared data load for Today tiles using coach_overview_summary and reserved tile space; indexes class_sessions(academy_id, starts_at) and attendance(academy_id, session_id), rolling-window summary, keyset pagination, Today degrades to the V4 view instead of failing.
- Guarding test: CI bundle budget; Playwright: under 40 requests and CLS under 0.1 at 500 students; overview under 3 s at 15,000 classes.


## J. Analytics and Hindi (later)

**24. QA-DEF-6385, QA-DEF-6386, QA-DEF-6421, QA-DEF-6422**
- Change: Call connectAnalytics once per signed-in coach in the shell (guard double subscription) with a test per event; replace the pack/card regexes in product_events with IN lists generated from PACKS and CARD_REGISTRY plus a drift test; session-level card_shown dedupe; update ARCHITECTURE.md section 4 and the seed README.
- Guarding test: Test per event emits one row; DB test refuses a non-registry card.

**25. QA-DEF-6363, QA-DEF-6362, QA-DEF-6383, QA-DEF-6384, QA-DEF-6425, QA-DEF-6426, QA-DEF-6400**
- Change: Devanagari keywords in the FAQ matcher and a contact intent; per-timing FAQ join 'Sat 10:00, Tue 17:00' in src/faq/compose.ts:35; QR caption wrapped by grapheme; name the field when a Hindi PDF is refused (embedding a Devanagari font reverses D-V4P-L9-04: product decision); hint under the Hindi picker; lang attributes; make gender optional (product decision, flag to PM).
- Guarding test: Unit tests for each.


---
Items: 25. Re-run order once QA-ENV-01 is fixed: Q115 (60 rows), Q114b (23 features), money and parent flows (J-AO-5, J-HT-9, J-PA-6/9), staff journeys with a correctly assigned coach, Q82 NF-19..25 signed-in, charters CH-28/30/31/45/46/54 and CH-03/16/23/25/27, Q72 real-data guest rows, then WebKit and Firefox.
