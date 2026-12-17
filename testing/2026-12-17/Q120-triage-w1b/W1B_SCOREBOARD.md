# W1b/W2 scoreboard (Q120 triage), target MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev

Built from the lanes' RESULTS.csv, DEFECT_DRAFTS.csv, LANE_REPORT.md, Q110 RETEST.csv and the VERIFY.csv / VERIFY_REPORT.md of Q116, Q117, Q118 and Q119, plus the W1a register (Q85, QA-DEF-6307..6344) and QA_SESSION_STATE.md. No tests were run by Q120 and the backend was not touched. Row counts are lane self-reports; a PASS is audit-grade only where a verifier re-executed it.

## 0. Read this first
- The dev backend (Auth and REST) returned 504 or timed out for most of 17 Dec from about 08:30 UTC. Every verifier (Q116 to Q119) states that signed-in re-execution was not possible. So of 602 verifier row-judgements only 83 are real re-executions (PASS/FAIL); 172 are "plausible on evidence and source, not reproduced"; 109 are BLOCKED(backend) agreements. Lane PASS rows that were not re-run are lane self-reports.
- Lane directory names Q114 and Q115 are swapped against their content: `Q114-residual-sweep-v4plus-w2` is the V4 feature sweep (J-RES-V4, 34 rows) and `Q115-residual-sweep-v4-w2` is the V4+ resilience sweep (J-RES-V4+, 60 rows). This file follows the content, not the directory name.
- Q115 contributes zero product coverage (60 of 60 BLOCKED(backend)) and must not be counted.
- Q110 retested the 38 W1a defects as the lane's own work; it was not independently verified as a whole (see RETEST_STATUS.csv). Three of its verdicts (6324, 6325, 6332) are stale or may be stale because the backend changed after it ran.

## 1. Lanes: rows, statuses, verifier agreement
Rows = RESULTS.csv rows of the lane. Verifier "re-executed agree" = verifier rows with status PASS/FAIL where the verifier agrees with the lane / such rows. "Plausible only" = verifier NOT RUN but judged consistent on evidence/source. Q118 and Q119 NOT RUN rows carry agrees = NA or "-" (no judgement), so their "plausible only" is 0 or small by construction. "Disagree" = rows where the verifier marked agrees = N (including evidence-weak downgrades from reading evidence, not only re-runs; Q72 is high because Q116 re-graded 7 P-rows and 25 PASS rows with no evidence file).

| Lane | Role | Rows | PASS | FAIL | BLOCKED | NOT RUN | NA | Verifier | Verifier rows | Re-executed agree | Plausible only | Verifier BLOCKED | Disagree |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Q69 | Owner journeys V4 | 80 | 41 | 21 | 16 | 2 | 0 | Q116 | 29 | 3/4 | 20 | 0 | 6 |
| Q70 | Owner and staff journeys V4 | 59 | 32 | 19 | 4 | 3 | 1 | Q116 | 28 | 5/6 | 19 | 0 | 4 |
| Q72 | Guest and platform V4 | 84 | 57 | 16 | 8 | 2 | 1 | Q116 | 58 | 3/11 | 22 | 0 | 33 |
| Q74 | Owner journeys V4+ | 36 | 13 | 13 | 10 | 0 | 0 | Q117 | 36 | 3/3 | 23 | 10 | 0 |
| Q75 | Staff and parent journeys V4+ | 28 | 6 | 10 | 10 | 2 | 0 | Q117 | 28 | 2/2 | 14 | 12 | 0 |
| Q77 | Platform support V4+ (analytics, flag) | 27 | 6 | 7 | 13 | 0 | 1 | Q117 | 27 | 12/12 | 1 | 12 | 1 |
| Q82 | Resilience, data, privacy NF | 14 | 5 | 1 | 8 | 0 | 0 | Q116 | 3 | 2/2 | 1 | 0 | 0 |
| Q93 | Accessibility | 88 | 38 | 43 | 2 | 4 | 1 | Q118 | 88 | 8/10 | 0 | 2 | 2 |
| Q94 | Performance and compatibility | 35 | 6 | 20 | 3 | 5 | 1 | Q118 | 35 | 3/3 | 0 | 3 | 0 |
| Q95 | i18n and resilience | 20 | 5 | 13 | 0 | 2 | 0 | Q118 | 20 | 4/4 | 0 | 0 | 0 |
| Q96 | Exploratory UX | 20 | 3 | 10 | 6 | 1 | 0 | Q118 | 20 | 8/8 | 0 | 6 | 0 |
| Q97 | Exploratory UX (parent) | 65 | 41 | 18 | 1 | 4 | 1 | Q119 | 65 | 7/8 | 4 | 1 | 1 |
| Q98 | Exploratory flow | 26 | 10 | 6 | 1 | 9 | 0 | Q119 | 26 | 1/2 | 9 | 1 | 1 |
| Q110 | Retest of the 38 W1a defects | 45 | 11 | 34 | 0 | 0 | 0 | Q117 | 45 | 5/6 | 35 | 1 | 5 |
| Q114 | Residual sweep, V4 features (dir name says v4plus) | 34 | 3 | 6 | 1 | 24 | 0 | Q119 | 34 | 2/2 | 24 | 1 | 0 |
| Q115 | Residual sweep, V4+ (dir name says v4) | 60 | 0 | 0 | 60 | 0 | 0 | Q119 | 60 | 0/0 | 0 | 60 | 0 |
| Total lanes | | 721 | 277 | 237 | 143 | 58 | 6 | | 602 | 68/83 | 172 | 109 | 53 |

Verifier own rows (RESULTS.csv of Q116 to Q119, excluded from the table above): Q116 5 rows {'FAIL': 3, 'PASS': 1, 'BLOCKED': 1}; Q117 5 rows {'FAIL': 2, 'PASS': 1, 'BLOCKED': 2}; Q118 25 rows {'PASS': 5, 'FAIL': 20}; Q119 6 rows {'FAIL': 2, 'PASS': 3, 'BLOCKED': 1}.

Executed = PASS + FAIL = 514 of 721 lane rows (143 BLOCKED, 58 NOT RUN, 6 NOT APPLICABLE). Verifier agreement on genuine re-executions: 68 of 83 (82%). Because that sample is small and weighted toward unauthenticated screens and source reads, it is NOT evidence that the other PASS rows are right.

Disagreements and re-grades that Q18 should apply to the lane files: Q72 P01, P02, P05, P06, P11, P12, P13 PASS to FAIL (coach sign-in screen shown, same as P14); Q72-SU08 PASS proof invalid (network text, not wrong-password text); Q70-AS1-19 PASS to FAIL; Q69-J3-03 PASS to NOT RUN; Q69-J2-12 FAIL invalid (cap is 12); Q69-J2-13, J2-06, J1-17 FAIL to BLOCKED(backend); Q93-FLOW-01 PASS to FAIL (money, S3); Q93-NF05-05 FAIL false in stated form; Q98-FEE-03 FAIL to PASS; Q97-FR-02 PASS to FAIL; Q82-NF20-02 PASS to PARTIAL; Q77-J7-05 BLOCKED label inconsistent; Q110 6324 verdict stale.

## 2. Defects (DEFECTS_W1B.csv; ids QA-DEF-6345 onward)
Lanes filed 157 drafts. After merging duplicates across lanes: 98 QA-DEF entries and 5 ENVIRONMENT rows (QA-ENV-01..05); 13 claims, fixes or gradings are in REJECTED.csv (REJ-10..REJ-22; the earlier register used REJ-01..REJ-09).

| Severity | NEW | STILL-FAILS-RETEST (older ids) | DUPLICATE-OF | Total |
|---|---|---|---|---|
| S1 | 0 | 0 | 0 | 0 |
| S2 | 2 | 0 | 0 | 2 |
| S3 | 40 | 7 | 0 | 47 |
| S4 | 48 | 0 | 1 | 49 |
| Total | 90 | 7 | 1 | 98 |

No S1 was filed: no child data exposure, wrong charge or auth bypass was confirmed in W1b/W2. Verifier status of the 98 entries: CONFIRMED 37 (reproduced, or confirmed by SQL or source read; "in part" marks partial confirmation), UNVERIFIED 61 (every one is still filed; reason in the verifier_verdict column, mostly that no verifier could sign in).

Priority for P125: P0 now = 5 (QA-ENV-01, QA-ENV-02, QA-DEF-6345, QA-DEF-6346, QA-DEF-6347); P1 this batch = 29; P2 later = 69.

S2 (2, both NEW and both UNVERIFIED): QA-DEF-6345 coach-role staff see an empty batch list (cannot write feedback, Students shows 0 batches); QA-DEF-6346 coach-role staff cannot see a child's safety note. Q116 and Q117 both warn the lane's proposed fix describes work that already exists in SQL, so root cause must be re-diagnosed (likely a missing staff_coach_batches assignment) before anyone changes RPCs.
Money-relevant S3: QA-DEF-6348 invoices created after the 10th are Overdue at once and bill a full month (Q118 upgraded it from the lanes' S4); QA-DEF-6349 batch fee accepts Rs 9,99,99,999.
Older ids still failing (7): 2203, 2210, 6201, 2209, 504, 2904, 1101 (accessibility and performance family). Duplicate of existing: QA-DEF-6340.
ENVIRONMENT rows (not product defects, owner P125/ops): QA-ENV-01 backend Auth/REST 504; QA-ENV-02 migrations 1030/1040/1050 unapplied plus 5 undocumented hosted migrations; QA-ENV-03 attendance save hang (REJ-06 family, contention); QA-ENV-04 retest verdicts go stale (process); QA-ENV-05 WebKit and Firefox not installed.

## 3. Retest of the 38 earlier defects (RETEST_STATUS.csv)
FIXED 7 (6307, 6308 conditional, 6312, 6314, 6323 one half only, 6335, 6344 source-only); STILL FAILS 29; NOT REPRODUCIBLE 2 (6311, 6328); NOT RETESTED 0 as a whole, but the confirm_upi_claim half of 6323 was not retested. Of the 29, 6324 (voice-retention open to anon), 6325 (Rs 0 fee) and 6332 (look-alike names) are likely stale and need a re-run; 6343 (signed media URL, S2) is by design a bearer link and probably S3. S2 retests: 6307 FIXED, 6308 FIXED (conditional), 6323 FIXED (half), 6324 STILL FAILS (stale), 6343 STILL FAILS.

## 4. Coverage gained in this batch (first evidence on cfd8cd03)
- V4 owner journeys on the hosted preview (Q69, 80 rows): J-AO-1 sign-up, set-up, isolation, sign out, second device, recovery; J-AO-2 batches, students, classes, staff by e-mail; J-AO-3 staff coach marks attendance and owner corrects it; J-AO-4 invite parent, redeem, approve, announcement reaches parent (cross-role PASS).
- Staff roles (Q70, 59 rows): J-AS-1 add and remove staff, two-academy person; J-AS-3 coach Today, Students, attendance, safety; J-AS-4 coach and admin feedback and announcement; J-AS-5 admin and coach Fees and Settings; stale attendance save (two devices).
- Guest and platform V4 (Q72, 84 rows, browser mocks for the backend, not the real data path): guest page states, malformed links, FAQ, enquiry form, support diagnostics.
- V4+ owner (Q74, 36 rows): Today default-on, feedback studio, per-child drafts, cross-child name refusal, review gate, parent receives only own child's text; possibilities simulator (25 boundary inputs); RLS on scenarios.
- V4+ staff and parent (Q75, 28 rows, partial): coach persona, feedback, announcement, parent requests, parent reactions and messages.
- V4+ platform (Q77): analytics privacy by SQL (product_events), flag and entitlement code and 6 vitest files (31 tests).
- Non-functional: accessibility axe and keyboard (Q93, 88 rows) with retests of 504, 2202, 2203, 2205, 2209, 2210, 6201; performance, bundle, public page, 15,040-class fixture (Q94); Hindi, QR, PDF, roster sort (Q95); resilience pre-auth (Q82: offline, double-click, NF-32 static scan, NF-33 migration drift).
- Exploratory (Q96 first-run, Q97 parent app and message loop with privacy checks CH-34 and CH-36, Q98 coach-to-parent flows); Q110 retest of all 38 W1a defects.
- Parent privacy held (Q97): draft note never reached the parent through 7 tables and the announcements RPC; family B sees nothing of family A; all unavailable invite states give one generic message. No privacy or money leak was found in W1b/W2.

## 5. STILL NOT COVERED or BLOCKED(backend): must be re-run on a healthy backend
Re-run order is suggested in FIX_PROPOSALS_FOR_P125.md (QA-ENV-01 first). None of the following may be reported PASS.
- **V4+ resilience sweep Q115: all 60 rows BLOCKED(backend)** (ids 1.01, 2.01-2.09, 3.06-3.13, 4.04-4.11, 6.02-6.09, 8.05, 9.02-9.08, 11.03-11.11, 12.02-12.08, 13.02-13.06, 14.01, 15.09, 16.03-16.05). Scripts lib.js and run.sh are ready; plan: Mon/Wed/Fri batch via UI, then Today cards, Insights, Possibilities, Page editor, Sharing studio, Plan studio, Try This, Roadmap, Settings/persona.
- **V4 residual sweep Q114: 23 features (N01..N23) plus rows 09 and 10 NOT RUN** (schedule, attendance, pause/resume, leave-batch, safety, follow-ups, kind check-ins, class share, week/fees, spotlight, menu, post contract, topbar tiles, business screens). Needs the Q114b re-run; accounts qa-q114-coach and qa-q114-parent already exist.
- **Money and parent flows:** J-AO-5 (Q69 J5-01..05 NOT RUN; Q74 money walk partial), J-HT-9 failure and recovery (Q69 J9-01..05 NOT RUN), J-AO-6 and J-AO-8 (Q74 J6-01..03, J8-01..02 BLOCKED), J-PA-6 guest page and enquiry and J-PA-9 unpublish and revoke (Q75 PA6, PA9 BLOCKED), parent claim paid and coach confirm and receipt on V4+ (Q98 FEE-06 NOT RUN; 6323 confirm_upi_claim half), make-up and cancel flows, parent connection reject/approve on the real path, real push and WhatsApp and payments (hard rule, never in scope).
- **Staff journeys:** Q70 AO9-04/05, AS4-07/08 and AS9-01..03 NOT RUN; Q75 AS8-04..07 (staff persona, share) and PA4-14..17 BLOCKED; admin role on V4+; the two S2 staff defects are unverified.
- **Q82 NF-19 to NF-25 signed-in parts and NF-32 signed-in part (Q82-NF19-01 .. NF25-01, NF32-02) BLOCKED(backend):** offline/recovery, double submit, session expiry, stale state, rate limits, data retention and privacy signed in. Pending-state UI was never verified.
- **Charters:** CH-28, CH-30, CH-31 (Q97 NOT RUN), CH-45, CH-46, CH-50, CH-54 (Q98 NOT RUN; CH-50 partly covered by QA-DEF-6339), CH-03, CH-16, CH-23, CH-25, CH-27 (Q96 BLOCKED).
- **Real data path for guests:** Q72 B01..B08 (published page by token and slug, unpublish then old link, real enquiry submit and inbox, rate limit, support case with context, stale revision, operator view, server head of a real slug) BLOCKED; all other Q72 guest PASS rows ran against browser mocks.
- **Cross-browser and devices:** WebKit and Firefox (QA-ENV-05, Q94-NF16-01 BLOCKED); 360 and 1280 px spot checks absent in Q96, Q98, Q97 partly; Hindi at 320 px and Hindi in PDF/parent app (Q95 NF26-01 push permission and service worker offline, NF31-05); flag-off Today (build-time env), fee-heavy scale (no invoice fixture), NF-12 at 1024 (Q94 NF09-01/04, NF10-03/04, NF12-02/06, EX-02); a11y signed-in rows (Q93 NF02-14/15, NF03-09/10, NF04-10, NF06-06) and about 125 Q118 NOT RUN signed-in re-executions.
- **Re-runs needed for verdicts that are stale or unproven:** Q110 6324, 6325, 6332, 6315 (backend changed after it ran), 6323 confirm half, 6308 FIXED (conditional on page latency), attendance save hang (QA-ENV-03), Quick start timing and Q69/Q74 sign-in timings, Q93/Q94/Q97 load-time rows (shared backend degraded), Q75-PA4-01 and Q70-AS3/AS4 staff rows with the coach correctly assigned, Q77-D03 event inflation, Q98 unreproduced lead (attendance 'saved' text with 0 rows) and Q114 lead (Students/Fees/Menu 'Please wait for the save to finish').
- **Never covered by any W1b/W2 lane (carry over from W1a):** V4+ register ids 1.01-1.07, 2.01-2.09, 3.x, 4.x, 5.01-5.08, 6.x, 11.x, 12.x, 13.01-13.09, 15.x except 15.03, 16.01-16.06, 16.08 on the hosted preview; Q67 (not covered in W1a either); real-family data (hard rule); production host crawler behaviour (6311).

Statuses here are lane and verifier results, not a readiness claim.
