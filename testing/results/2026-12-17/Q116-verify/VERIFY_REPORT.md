# Q116 independent verification of Q69, Q70, Q72, Q82 (build cfd8cd0, 17 Dec 2026)

## Limits (read first)
parentplus-dev REST and auth returned 504 "upstream request timeout" (36 to 48 s) for most of this run; one signup (qa-q116-owner@example.test) and one wrong-password login did succeed. Signed-in journey re-execution (coach, admin, parent) was therefore NOT possible: the script scripts/r1.mjs (REST repro of Q70-D01/D02/D05, Q69-D-01/D-04) hung on login and was stopped. What I could do: (1) read-only SQL on schema_migrations and pg_proc, (2) real-browser checks on the live preview (no sign-in), (3) source reads at cfd8cd0, (4) evidence-file existence and plausibility checks on every FAIL, S1/S2 and 20% PASS sample (seed 116), (5) review of every proposed fix. Most rows are therefore verifier_status NOT RUN with "agrees Y" meaning "plausible on evidence and source, not independently reproduced". Nothing was written to the backend apart from the one qa-q116-owner account.

## Disagreements (detail in VERIFY.csv)
1. Q72-SU08 (PASS): the recorded actual is the network-failure text, not the wrong-password text the row expects. Re-run live: wrong password gives "Check your email and password, then try again. Reference PP-..." (HTTP 400), which passes. Behaviour fine, original proof invalid.
2. Q72-P01, P02, P05, P06, P11, P12, P13 (PASS): actual is the Coach sign-in screen, the same behaviour that row Q72-P14 and draft DD-01 call FAIL. Reproduced live (/c/!!bad and /c/ show sign-in). All P-rows cite evidence "evidence/none". The expected text ("friendly message or the normal home") was loose enough to pass what the lane then filed as S3. Re-grade these as FAIL under DD-01.
3. Q70-AS1-19 (PASS): expects a plain invite-unavailable message; actual is Today with no message. Sibling AS1-20 (same behaviour) is FAIL. Should be FAIL under D08.
4. Q69-J3-03 (PASS): "one record" claimed from "save buttons=1", no count and no evidence file. Downgrade to NOT RUN. Q70-AS1-10 and 25 Q72 PASS rows (G06, G13, E01 to E11, S02, S04, R01/R02, T01, SU02/03, A02) have no evidence path; actuals are script flags from mocked-backend runs. Mark as evidence-weak, not proven.
5. Q69-J2-12 (FAIL): expectation of 20 children contradicts the product cap (MAX_QUICK_CHILDREN = 12, src/quickstart/plan.ts:3, and the screen says "Add up to 12"). Not a valid FAIL.
6. Q69-J2-13, J2-06, J1-17 (FAIL): timings (60 s, 10 s, pending sign-in) were measured while the backend was 504ing (Q82 and Q72 both report it; I saw 36 to 48 s timeouts). These should be BLOCKED(backend) or re-run on a healthy backend; severity S3 for D-05/D-09/D-10 is inflated by environment.
7. Q70-D01 diagnosis (S2, coach cannot see safety note): live student_safety_flags already contains a staff-coach branch (staff_coach_batches, staff_coach_sees_student) and migration staff_coach_read_202612070320 is applied. The proposed fix ("let staff_role coach read ... add role check in the RPCs") describes work that exists. The symptom (AS3-13/14, safety unavailable) is plausible but the cause is more likely empty staff_coach_batches / assignment mapping, the same cause as D02's empty batch list. Not reproduced (backend). Treat D01 and D02 as one investigation, severity S2 stands as a symptom (a coach told "do not assume nobody has a safety note" while the card says "not provided" is a safety-copy risk worth keeping).
8. Q69-D-08 fix (hide "Not built yet" menu rows): src/ui/menuRows.ts:57 states these rows are deliberate (tag plus honest page). Fix reverses a recorded design choice; keep as an S4 product question, not a patch.

## Confirmed
- Q82-NF33-01 / Q82-D2: SQL on schema_migrations shows 202612161030/1040/1050 absent and public.list_pending_changes absent; five 17 Dec migrations (fee_conflict_retry_incident_20261217, 202612170110_stale_state_sqlstate, 202612170100_voice_retention_secret, 202612161021_fb16_accept_invite_class_recheck, 202612170200_fee_plan_bounds) hosted. Same root cause as Q69-D-01 and Q70-D06 (three lanes, one defect: dedupe to Q82-D2).
- Q82-NF19-02 / Q82-D1: offline sign-in shows the connection message twice (reproduced, evidence/Q116-NF19-02.png).
- Q72 DD-01 (malformed /c/ opens sign-in), DD-03 (web build never sets EXPO_PUBLIC_BUILD_SHA; only scripts/build-android-preview.py does), DD-04 (src/faq/compose.ts:35 builds separate Days and Times lists), Q69-J1-08 and J2-27 ("next module" at AuthGate.tsx:303, "later module" at RosterScreen.tsx:349).
- Q70-D05 admin refused on money writes: record_manual_fee_payment checks coach_private.owns_academy only. This is existing QA-DEF-6340 (S4, fail-closed). Q70 files it as new S3 though its own report cites 6340; mark as duplicate and keep only the copy/retry parts as new.

## Proposed-fix review
- Q82-D2 (apply or hold 1030/1040/1050, commit five candidate files, add a ledger check): correct and safe, additive. Add: do not copy applied SQL by hand, export from the project; this touches C2 so checkpoint first.
- Q72 DD-01: correct; the pathname-starts-with-/c/ guard in App.tsx near line 528 is the right place and minimal.
- Q72 DD-02: right idea but PublicView is a pure component taking state; the retry counter must live in PublicCoachPageV2 and PublicCoachPageV4, not in PublicView alone.
- Q72 DD-03: correct, set EXPO_PUBLIC_BUILD_SHA from VERCEL_GIT_COMMIT_SHA at web export time (no secret).
- Q72 DD-04: wrong file. It names src/coachpage/pageFacts.ts, which does not exist; the code is src/faq/compose.ts:35.
- Q70-D01: see 7, not safe to implement as written (would duplicate an existing role branch).
- Q70-D05: correct direction (extend owns_academy checks to staff_is_admin with fees_edit) but this is money and C9 security-sensitive: needs failing-then-passing tests for non-admin coach still refused; propose within QA-DEF-6340.
- Q69-D-08: reject (see 8). Q69-D-03 (cap batch fee, same limit as fee_plan_bounds): correct; the live fee_plan_bounds migration is the model.
- Others (D-02, D-04, D-06, D-07, D-09, D-10, Q70-D02 to D04, D07 to D12, Q82-D1): reasonable and minimal; not executed.

## False positives or inflated
Q69-J2-12 (invalid expectation), Q69-J2-13, J2-06, J1-17 (backend latency), Q70-D05 (duplicate), Q72 P-rows graded PASS (false negatives).

## Missed issues (what I saw that the lanes did not file)
- Offline and wrong-password both show the message twice (alert plus inline), already part of Q82-D1 but not in Q72.
- /c/<unknown slug> stays on "Loading..." for longer than 4 s when the backend is slow, with no timeout copy (Q72-ST01 recorded 10 s; I saw it stay on Loading at 4 s).
- No lane has a wrong-password row on the owner path besides Q72-SU08; Q69 has none that proves a wrong-password message.

## Verdicts
- Q69: ACCEPT WITH CHANGES. Defects D-01, D-03, D-04, D-06, D-07 credible. Re-grade J2-12 invalid, J2-13/J2-06/J1-17 as BLOCKED(backend), reject D-08 fix, add evidence to J3-03.
- Q70: ACCEPT WITH CHANGES. Strongest lane for safety and roles, but D01 root cause must be re-diagnosed before anyone takes the fix, D05 is a duplicate of QA-DEF-6340, AS1-19 should be FAIL, AS1-10 needs evidence.
- Q72: ACCEPT WITH CHANGES. Guest-page defects DD-01 to DD-07 stand; P01 to P13 grading is inconsistent with P14, SU08 proof invalid, DD-04 file path wrong, and 25 PASS rows lack evidence files. All guest rows ran against browser mocks, not the real data path.
- Q82: ACCEPT. Small lane, honest (8 BLOCKED(backend)); the one FAIL and the offline PASS were both reproduced. NF-20-02 PASS has a self-declared gap (pending spinner not seen) and should read PARTIAL, not PASS.

Files: /tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q116-verify/VERIFY.csv, scripts/, evidence/.
