# Q18-E independent review (Claude QA | Q23 | Independent reviewer, lane E)

- Reviewer: Claude Code Q23, a fresh helper of Q18 that ran none of the lane tests under review.
- Branch `qa/q18-review`, parent `ccr-864109a0-wy4gpp` @ fa10f56a. Product commit 605aba0f, preview `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`, backend parentplus-dev. Date 2026-12-06.
- Scope: lanes A, A2, B, B2, B3, C, D, D2 and S. Lane A3 (Q27, voice) is still running and is left out; its 128 pack rows are the only NOT RUN rows without a reason.
- Baseline order used: V4 prototype and founder decisions, then testing/v4 scenarios, then PRD, then code.

## Verdict: NOT READY for founder testing on the preview

Blocking defects: these are open S2 product defects, all confirmed from their evidence. Q23 re-ran four of them today and they still reproduce.
- QA-DEF-1903: a voice draft cannot be reached from Needs you.
- QA-DEF-2001: the parent has no UPI pay screen and no "I have paid" button.
- QA-DEF-2101: when the feed fails, an existing parent sees the create-family form. Reproduced.
- QA-DEF-2410: an accepted trial that holds the last seat cannot be enrolled.
- QA-DEF-502: at 1280x800, Save child is out of reach. Reproduced.
- QA-DEF-503: the Parent tablist structure fails axe at critical level.
- QA-DEF-902: owner menu entries open the wrong tabs. Reproduced; the My Class Page part is fixed.

Not blocking:
- QA-DEF-2802 is disputed (see below). It should be S3 launch hardening, and the evidence does not demonstrate it.
- QA-DEF-301 is QA cleanup tooling, not a product defect.

## Counts
| Check | Items | PASS | FAIL |
|---|---|---|---|
| Lane PASS rows sampled (evidence opened, 25 screenshots viewed, vitest JSON cross-checked) | 47 | 42 | 5 (false positives) |
| Lane FAIL rows, scripted check (reason, issue_id, evidence on disk) | 163 | 163 | 0 |
| Lane FAIL rows, evidence opened (17 screenshots plus JSON) | 22 | 15 | 7 (false negatives) |
| S1/S2 defects reviewed | 9 | 7 confirmed as filed | 2 severity disputes |
| Journeys re-run by Q23 | 7 rows | 2 PASS | 4 FAIL (defects reproduce), 1 NOT RUN |

**False positives: 5.** These are PASS rows whose evidence does not support them, or that contradict the baseline:
- coach-v3-menu-toast-SC-008 (B3)
- provider-profile-verification-CP2.3-N (B2)
- M2-18-SC-030 (D)
- login-academy-isolation-X-020 (S)
- venue-reschedule-history-Q7-001 (S)

**False negatives: 7.** These are FAIL rows whose evidence does not support them, or that contradict the baseline:
- core-academy-onboarding-X-009 (B2, QA-DEF-2403).
- The six QA-DEF-2802 rows in lane S: login-academy-isolation-X-019, login-recovery-X-022, login-session-stability-X-016, login-signin-verification-X-023, login-signout-change-password-X-020 and login-signup-password-rules-X-024.

**Evidence naming gap across lanes.** This is not counted as false positives, because the content mostly supports the rows.
- 107 UI PASS rows have only screenshots named after another test id: A2 27, B 17, B3 9, C 54. Example: core-roster-X-001 points to `Q20-EXP-tab-Students--phone.png`.
- The lane brief requires `<test_id>--<step>.png`, and `qa_report.py` shows no thumbnail for these rows.
- Fix: copy or link each screenshot under the row's own id, re-capture it, or change the status as the brief requires.

**Status rules.**
- Every lane results.csv and the pack use only PASS, FAIL, BLOCKED, NOT APPLICABLE and NOT RUN.
- Every non-PASS row in the lane files has a reason.
- Every PASS and FAIL row carries commit 605aba0f and date 2026-12-06.
- No evidence path is missing on disk.

**Browserless evidence.**
- Every browserless PASS that names test files names files that passed in the saved vitest JSON.
- All saved suites are green except Q18-B `vitest-v4-strict.json`. Its 3 failing files are S-05-S-06-teaching-path, S-27-monthly-card-thin-month and S-28-home-practice-ticked-skills. No PASS row cites them.
- Minor: lane A rows FP-05, MW-02 and MW-04 cite Plus4Cards.test.tsx but list only the unit JSON. The file passed in lane A's component JSON.

## Checked items
| Item | Lane | Verdict | Reason |
|---|---|---|---|
| login-session-stability-X-008 | A | PASS | Screenshot shows the sign-out sheet with "Keep editing"; the coach stays on Settings. |
| coach-plus-week-fees-unwell-MW-06 | A | PASS | Screenshot: My week shows "No classes this week." |
| coach-needs-you-SC-003 | A | PASS | Screenshot: Needs you shows "2 children need feedback". |
| coach-v3-topbar-today-tiles-SC-005 | A | PASS | today-tiles.test.ts passed in vitest-unit.json. |
| coach-plus-week-fees-unwell-MW-04 | A | PASS | my-week.test.ts and Plus4Cards.test.tsx passed (the component file is in the other JSON). |
| core-classes-attendance-X-020 | A2 | PASS | Screenshot: offline toast and "Draft saved on this device"; nothing is claimed as saved. |
| core-classes-attendance-X-007 | A2 | PASS | Midnight, month-end and hour-25 screenshots (under other ids; naming gap). |
| core-classes-attendance-X-041 | A2 | PASS | Screenshot: the 28 Nov class shows "0/0 marked. No active students are enrolled for this class date." |
| coach-v3-schedule-post-SCH-U-05 | A2 | PASS | schedule-view.test.ts passed. |
| attendance-tile-safety-badges-SC-011 | A2 | PASS | SafetyFlagsRefresh.test.tsx passed. |
| core-fees-X-044 | B | PASS | Screenshot: re-creating Dec invoices proposes 1 invoice only; fees3.json covers the double tap (naming gap). |
| core-roster-X-015 | B | PASS | Screenshot: age -3 refused with the plain message, input kept (naming gap). |
| restore-archived-X-001 | B | PASS | Screenshots of the empty archive and the archived list (naming gap). |
| coach-v3-students-parity-SC-005 | B | PASS | RosterStudents.interact.test.tsx passed. |
| coach-w3-money-SC-001 | B | PASS | upi-link, S-29 and UpiPayCard tests passed; none is among the 3 failing strict files. |
| provider-profile-verification-CP2.3-N | B2 | FAIL (FP) | Expected the exact text "Attach evidence before submitting." / "Name is required."; the screenshot shows "To submit: complete your profile; add your photo ID…" and field hints. The wording oracle is not met, so the row should be FAIL or QUESTION. |
| provider-profile-verification-X-001 | B2 | PASS | Screenshot: name, phone, about, sports and years fields; status "Not submitted". |
| trial-requests-X-003 | B2 | PASS | Screenshot: "Enter the child's name." |
| coach-plus-class-share-SC-008 | B2 | PASS | class-share.test.ts passed. |
| coach-plus-class-share-SC-023 | B2 | PASS | ClassCloseKit.interact passed; the row says the spec leg was not run. |
| coach-v3-menu-toast-SC-007 | B3 | PASS | The recorded menu root order matches the screenshot. |
| coach-v3-menu-toast-SC-008 | B3 | FAIL (FP) | The PASS records "Batches → Students tab; Updates → Post tab". That is the exact behaviour filed as open S2 QA-DEF-902; V4 gives each entry its own view, and V4 outranks the V3 oracle. |
| coach-v3-menu-toast-SC-013 | B3 | PASS | Toast not seen in about 20 sign-ins. Lane S says QA-DEF-1102 still reproduces; Q18 should reconcile. |
| safety-notes-V4-S-44 | B3 | PASS | Screenshots: urgent case listed; the failed-alert branch shows "Call them now… call 112" (fixture branch stated). |
| coach-v3-menu-toast-Q7-003 | B3 | PASS | The assistant sees only the assigned batch and Sign out (screenshot under another id). |
| academy-reports-SC-007 | B3 | PASS | G6 tests passed. |
| staff-roles-ST-011 | B3 | PASS | staff-assistant-database.test.ts passed. |
| parent-reactions-SC-001 | C | PASS | Screenshot: Thank you / Helpful / We will try this under the reviewed note. |
| parent-reactions-X-014 | C | PASS | Screenshot plus component JSON. |
| parent-prd-trace-X-142 | C | PASS | Reaction and message thread screenshots. |
| parent-messages-Q7-003 | C | PASS | MessageThread tests passed. |
| parent-reactions-X-026 | C | PASS | Unit JSON; the row names only a "browserless Vitest run", not a file (weak citation). |
| M2-18-SC-030 | D | FAIL (FP) | The only evidence is a screenshot of Today showing "Loading your week…" and no spotlight rows. The accessibility-tree names the row claims are not saved anywhere. |
| core-classes-attendance-X-028 | D | PASS | Saving by keyboard is shown; the Space key defect is filed separately. |
| parent-prd-trace-X-014 | D | PASS | axe screenshot. |
| M2-41-SC-045 | D | PASS | Screenshot of Fees; the axe count is only in the text (weak: save the axe JSON). |
| login-signin-verification-X-037 | D | PASS | Sign-in at 200% zoom with nothing clipped. |
| parent-prd-trace-X-132 | D2 | PASS | Cold-load screenshot and recorded timings; no budget assumed. |
| coach-w3-money-Q7-007 | D2 | PASS | Fees screenshots at 390 and 1280; no overflow. |
| parent-prd-trace-X-105 | D2 | PASS | Same evidence as X-132. |
| M2-18-SC-022 | D2 | PASS | spotlight.test.ts performance test passed (vitest-perf-rows.json). |
| M2-18-SC-024 | D2 | PASS | Same JSON. |
| provider-listing-publish-X-041 | S | PASS | tables-all-actors.json holds 395 actor/table probes, all with an empty leak list; screenshot of parent E at /coach. |
| core-roster-scan-Q7-001 | S | PASS | Same probes, and snapshot-diff explains every change. |
| provider-profile-verification-X-030 | S | PASS | probe-anon.json: permission denied on the exposed tables. |
| login-academy-isolation-X-020 | S | FAIL (FP) | The expected result includes "redirects stay inside the app", but the actual result says open redirects were not tested. Partial coverage cannot be PASS. |
| venue-reschedule-history-Q7-001 | S | FAIL (FP) | The steps require `<script>` and `' OR 1=1 --` in the venue and reschedule fields. misc-probe.json has only the oversized-input and cross-academy checks; the XSS probe was run on a student name. The plain-text part has no evidence. |
| FAIL scripted check, all lanes | all | PASS | All 163 FAIL rows have a reason, an issue_id and evidence that exists. |
| coach-w3-money-SC-029 (2001) | B | PASS | The parent home screenshot has no pay surface; the code mounts UpiPayCard only for the coach. |
| core-parent-workspace-X-017 (2101) | C | PASS | Screenshot shows the create-family form and the retry. |
| trial-enrolment-SC-012 (2410) | B2 | PASS | Screenshot: "Could not enrol…" under Accepted Ishita while her seat is held. |
| core-parent-workspace-X-025 (502) | D2 | PASS | Screenshot: the sheet is cut off at 800 px. |
| academy-reports-Q7-004 (2209) | D | PASS | At 200% zoom the header is truncated and the tab labels overlap. |
| coach-needs-you-CP7.1-H2 (1912) | A | PASS | A generic Post form opens, with no list of children. |
| core-academy-onboarding-X-009 (2403) | B2 | FAIL (FN) | The V4 top bar is `${academy} · ${role}` (prototype `.who` span), so the app's "AAAA… · Owner" (academy name) is by design. The coach's display_name was saved trimmed, which meets the expected result. QA-DEF-2403 should be closed as not a defect. |
| provider-profile-verification-X-005 (2405) | B2 | PASS | Screenshot: not-an-image.png attached as the photo ID. |
| support-cases-Q7-007 (2504) | B3 | PASS | Today still lists two urgent cases after they were closed. |
| coach-v3-nav-today-SC-011 (2901/2902) | D2 | PASS | Side-by-side shows no compass button and a "(" back glyph. |
| coach-w4-business-SC-028 (2413) | B2 | PASS | "Not built yet" page. |
| schedule-changes-X-002 (2602) | A2 | PASS | Toast: "Class restored. 1 family notice could not be sent." |
| child-progress-timeline-X-012 (503) | D | PASS | The axe finding is recorded and matches the C and Q22 diagnostics. |
| parent-attendance-X-010 (2103) | C | PASS | Screenshot: "02:54 UTC · scheduled". |
| child-card-CP9.1-H (902) | B3 | PASS | The Child cards menu entry opens Students. |
| coach-w1-voice-feedback-V4-S-24 (1903) | A | PASS | An empty Post form opens with no batch chosen. |
| 6 rows on QA-DEF-2802 | S | FAIL (FN) | Three reasons: (1) 50 sign-ins in a minute stay within Supabase's default per-IP limit (burst of 30, refill 1800/h, about 30 a minute), so getting no 429 does not show that limiting is missing. (2) Three of the rows (recovery, sign-out/change password, sign-up) were never exercised. (3) All six scenarios say "local or disposable backend only". The rows should be NOT RUN or QUESTION. |

## S1/S2 defects
| Defect | Product defect? | Severity | Reproduces from description | Q23 |
|---|---|---|---|---|
| QA-DEF-1903 | Yes | Agree S2 (recorded work becomes unreachable in a core V4 journey) | Yes; the steps are clear, and voice lane A3 owns the re-test | Evidence viewed |
| QA-DEF-2001 | Yes | Agree S2 (the S-29 parent leg is missing) | Yes | Partial re-run plus code check: no pay surface in the parent app |
| QA-DEF-2101 | Yes | Agree S2 (an existing family is offered a new-family form) | Yes | **Reproduced** (screenshots/core-parent-workspace-X-017--q23-01-feed-503.png) |
| QA-DEF-2410 | Yes | Agree S2 (the seat-hold promise breaks at the last seat; the workaround needs a capacity change) | Yes; needs a batch with capacity 4 | Not re-run (setup time); evidence viewed |
| QA-DEF-2802 | **Not demonstrated**; a configuration matter, not app code | **Disagree: should be S3 launch hardening.** Record the Supabase Auth rate-limit settings and add CAPTCHA or lockout before launch (DEBT-21 list). | The test design cannot show that limiting is absent | 20 wrong attempts all returned 400 and the real password was then accepted (no lockout); NOT RUN because of the 20-attempt cap |
| QA-DEF-301 | No; it is the QA cleanup RPC tooling | Disagree with S2 as a product defect: it is an S2 QA-tooling issue and does not block founder testing | n/a | Not re-run |
| QA-DEF-502 | Yes | Agree S2 | Yes | **Reproduced**: Save child sits at 847..893 in an 800 px window; the wheel has no effect and the click times out |
| QA-DEF-503 | Yes (accessibility structure) | Agree S2-a11y (axe critical on every signed-in Parent screen) | Yes | Evidence viewed |
| QA-DEF-902 | Yes | Agree S2 (four V4 views cannot be reached) | Yes | **Reproduced**: My Teaching Path, Child cards and Batches open Students; Packs opens Fees; My Class Page is fixed |

## Remark quality (REMARKS.csv, all 9 lanes)
**Coverage.**
- 960 remark lines cover 160 screens, and every screen has all 6 categories in every lane.
- Category names, impact and effort values are all valid.
- Every remark_evidence file exists, and the headers match the brief.

**Gaps.**
- 332 lines leave impact and effort empty. Most are positive or "no issue" notes: A 49, B 42, B3 22, C 36, A2 22, D 161.
- Depth is thin in D2 (203 of 240 lines say "no issue found", 85%) and in D (161 of 258, 62%).
- B2, C and S give real remarks on most lines.

**Sample of 20 real remarks.** 17 are well judged. Examples: B "invite/approve stays disabled with no hint" (Usability and flow, Medium/Small); A2 stale-device wording (Content and wording, Medium/Small). The 3 misfits:
- A "Travel warning appears at 29 minutes and not at 30" is filed under Performance and reliability. It confirms a functional boundary and is not a remark.
- B3 "Development checks visible" is folded into a Visual and prototype parity line. It belongs under Trust, privacy and safety.
- B2 "Not built yet uses version jargon" is correctly filed under Content and wording, but Low impact understates a dead menu entry. It is already filed as S3 QA-DEF-2413, so this is acceptable.

**Lane conflict to reconcile.** QA-DEF-1102 is "fixed" according to lanes A, B3 and D2 but "reproduces" according to lane S.

## Password scan (testing/archive/2026-12-06, e2e/qa-hosted)
No real account password literal was found; the lanes read passwords from env vars (Q19_PW, Q28_PW …). Literals that are present (values not reproduced here):
- `testing/archive/2026-12-06/Q18-S/scripts/authprobe.mjs` lines 4, 6, 9, 10 and 12: wrong-password, short-password and weak-password probes. The server accepted the weak password on line 9, so a fictional dev account exists whose password is committed in that file. Delete it with Q28's leftovers.
- `testing/archive/2026-12-06/Q18-S/scripts/ui-enum.mjs` line 14: a wrong-password prefix.
- `e2e/qa-hosted/parent-app.spec.ts` line 12 and `e2e/qa-hosted/q21-parent-lane-c.spec.ts` line 10: a fictional login for the fixture transport, with no backend account behind it.

## Journeys re-run by Q23 (results.csv)
Headless Chrome against the preview and the real parentplus-dev, run r1029. The password lived only in a shell env var.

| Journey | Result |
|---|---|
| Coach sign-up and Today | PASS |
| Parent sign-up, family and add child at 390 | PASS |
| QA-DEF-902 menu routes | FAIL (reproduces) |
| QA-DEF-2101 feed failure | FAIL (reproduces) |
| QA-DEF-502 Save child at 1280x800 | FAIL (reproduces) |
| QA-DEF-2001 parent pay screen | FAIL (supporting evidence only) |
| Sign-in burst (QA-DEF-2802) | NOT RUN by design: the 20-attempt cap is below the platform burst |

Script: `scripts/q23-journeys.mjs`. Run JSON: `run-coach.json`, `run-rate.json`, `run-parent.json`, `run-p1280.json`.

## Leftover fictional data
- `qa-q23-r1029-coach@example.test`: academy "Q23 Fictional Studio", no students.
- `qa-q23-r1029-parent@example.test`: family "Q23 Test family", child "Aarav Test". "Ria Test" was not saved.

The app offers no self-delete, so remove both with the QA cleanup.
