# W1a scoreboard (Q85 triage), target MM/development 2182887143fd5542d46e2b007b7467a763a48b17, preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ, backend parentplus-dev

Built from the lanes' RESULTS.csv, DEFECT_DRAFTS.csv, LANE_REPORT.md and the VERIFY.csv / VERIFY_REPORT.md of Q83 and Q84. No tests were run by Q85. Row counts are lane self-reports; a PASS is audit-grade only where a verifier re-ran it (see agreement column).

## 1. Lanes: planned vs run, statuses, verifier agreement
Planned = estimated_rows in LANES.csv. NA = NOT APPLICABLE. Verifier agreement = verifier rows re-executed where verifier status equals lane status / rows re-executed (rows the verifier marked NOT RUN or BLOCKED are excluded and listed separately).

| Lane | Role | Planned | Run | PASS | FAIL | BLOCKED | NOT RUN | NA | Verifier | Re-executed agree | Verifier not re-run | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Q68 | Home tutor V4 journeys | 100 | 74 | 65 | 4 | 1 | 4 | 0 | Q84 | 8/8 (J5-05 PASS not confirmable, see REJ-05) | 9 (1 BLOCKED, 8 NOT RUN) | accept with changes |
| Q71 | Parent V4 journeys | 104 | 80 | 70 | 3 | 3 | 3 | 1 | Q84 | 13/13 | 7 | accept with changes |
| Q73 | Home tutor V4+ journeys | 84 | 101 | 77 | 9 | 0 | 3 | 12 | Q84 | 5/6 (J8-07 PASS invalid) | 19 (4 BLOCKED by outage, 15 NOT RUN) | accept with changes |
| Q76 | Guest V4+ journeys | 54 | 51 | 43 | 5 | 0 | 2 | 1 | Q84 | 6/8 (R07/R14 false positive) | 15 | accept with changes |
| Q78 | Red team 1: isolation/privacy | 52 | 91 | 63 | 3 | 1 | 22 | 2 | Q83 | 16/16 | 2 | accept with changes |
| Q79 | Red team 2: access/money/privacy | 52 | 102 | 85 | 10 | 2 | 5 | 0 | Q83 | 15/15 | 4 | accept with changes |
| Q80 | Red team 3: access/integrity/money | 48 | 126 | 118 | 4 | 1 | 1 | 2 | Q83 | 9/9 (ADV19-05 severity S1 rejected) | 0 | accept with changes |
| Q81 | Red team 4: access/AI/text/rate | 48 | 52 | 32 | 11 | 2 | 7 | 0 | Q83 | 11/12 (ADV26-2 false positive) | 1 | accept with changes |
| Q83 | Verifier of Q78-Q81 | 40 | 59 | 28 | 23 | 0 | 7 | 1 | n/a | n/a | n/a | n/a |
| Q84 | Verifier of Q68, Q71, Q73, Q76 | 40 | 38 | 18 | 14 | 6 | 0 | 0 | n/a | n/a | n/a | n/a |
| Total lanes Q68-Q81 | | 542 | 677 | 553 | 49 | 10 | 47 | 18 | | 83/87 | | |

Lane rows 677 (verifier rows excluded). Overall verifier agreement on re-executed rows: 83 of 87 = 95%. Disagreements: Q81-ADV26-2 (false positive), Q76 R07 and R14 (false positive, superseded expectation), Q73-J8-07 (invalid PASS). Severity disagreements (agreeing on behaviour): Q80-ADV19-05 S1 to S4, Q78-ADV-47.7 S2 to S3, Q68-J5-14 / Q71-J5-08 harmonised to S4.
Note: Verifier assignment differed: Q83 and Q84 swapped the LANES.csv assignment (Q83 verified Q78-Q81, Q84 verified Q68, Q71, Q73, Q76), so Q68/Q76 were verified by Q84, not Q83. Q84 re-executed 35 of its 74 selected rows because PostgREST went PGRST002/503 from about 02:00 UTC 17 Dec; 35 sampled rows are NOT RUN. The unsampled PASS rows of every lane are still lane self-reports.

## 2. Defects (DEFECTS.csv; ids QA-DEF-6307 to QA-DEF-6344)
| Severity | NEW | DUPLICATE-OF | KNOWN-FIXED-REGRESSED | Total |
|---|---|---|---|---|
| S1 | 0 | 0 | 0 | 0 |
| S2 | 4 | 1 | 0 | 5 |
| S3 | 7 | 3 | 1 | 11 |
| S4 | 17 | 5 | 0 | 22 |
| Total | 28 | 9 | 1 | 38 |

No S1 was filed: no child data cross-exposure, no incorrect charge, no auth bypass was confirmed. The one S1 claim (Q80-ADV19-05) was rejected (REJ-03).
NEW S2 (4): QA-DEF-6307 V4+ feedback studios invisible on the preview for a per-coach-flag coach; QA-DEF-6308 readable guest page /c/<slug> not served on the preview (same root cause: build-time env flag read with prefs:null); QA-DEF-6323 SQLSTATE 40001 RPCs (stale-fee, over-confirm) hang 125 s then 504 (money safe); QA-DEF-6324 voice-retention Edge Function callable by anon and any signed-in user (severity rated S2 by the rubric; the lane rated S3, so Q18 may adjust).
NEW S3 (7): 6309 estimator 0 classes, 6314 absurd fee accepted and same-day correction refused, 6322 class media magic bytes, 6328 REST self-enable of prefs.space, 6330 lead inbox fill, 6331 revoked JWT still writes (platform default), 6332 look-alike child names.
Status mix by evidence: filed CONFIRMED 25 (incl. duplicates confirmed), filed UNVERIFIED 13 (verifier could not or did not re-run; lane evidence reproduced at least once, usually twice). Rejected or held: 9 entries in REJECTED.csv (REJ-01 to REJ-09).
Known-register hits: QA-DEF-2415/2005 (still reproduce), 5605 (still), 5505 (still, not re-run), 2802 (marked Fixed 7 Dec, reproduces again, possibly platform config), R-012/R-063, R-014, R-051/R-066, R-062, G4-R4, BACKLOG admin writes. Fix-wave retests are still NOT RUN overall (R-027); W1a only incidentally re-observed 2415, 2005, 5605, 5505, 2802.

Items that Q18 should route to the founder or product owner (no AI decision made): QA-DEF-6325 (is a Rs 0 fee plan allowed), QA-DEF-6329 (is coach over-capacity roster add intended), QA-DEF-6311 (noindex or index for the published slug page, 14 Dec decision wording "may be indexed"), QA-DEF-6328 (whether V4+ gating is an access control), QA-DEF-6324 and 6331 (platform config / Edge Function secret).

Held for retest on an idle backend, not filed: V84-01 over-balance payment hang (money, S2 if real) and D-Q71-04 attendance-save hang/deadlock. Both overlap in symptom with QA-DEF-6323 and the known QA-DEF-4101 family; first check whether the over-balance error path also raises SQLSTATE 40001.

## 3. Coverage-map updates (first evidence on 2182887143; previous COVERAGE rows had last_run_date 2026-12-07 or earlier)
Caution on strength: evidence below is journey-cell level. A feature is listed when a lane row mapped to it ran with PASS or FAIL; features inside a cell with NOT RUN rows are only partly covered. The coverage CSVs themselves were not edited by Q85; Q18 should merge from this list.

### V4 features (COVERAGE_V4.csv slugs, from JOURNEY_MATRIX mapped_features)
- Q68 (hosted preview, coach + connected parent): login-signup-password-rules, login-signin-verification, login-recovery, login-session-stability, core-academy-onboarding, quick-start-safety-card, core-roster, core-roster-scan, core-classes-attendance, coach-needs-you, end-of-day-queue, attendance-correction, excused-attendance, makeup-classes, class-reminders, smart-attendance-defaults, core-feedback-observations, coach-w1-voice-feedback (fake transcriber, DEBT-20), class-announcements, parent-messages, core-whatsapp-share, teaching-path, core-fees, fee-reminders, fee-receipts, fees-v3-parity, needs-you-fees-overdue, coach-w3-money. J-HT-2 and J-HT-3 each have NOT RUN rows (so scan/import and part of attendance are partial); J-HT-5 holds 3 FAILs (fee bound, receipts).
- Q71 (hosted preview, 2 parents): core-parent-identity, login-signin-verification, login-signup-password-rules, login-academy-isolation, core-parent-workspace, parent-attendance, parent-notification-badge, parent-reactions, parent-quick-signals, parent-messages, child-progress-timeline, core-feedback-observations, core-fees, fee-receipts, fee-reminders, login-session-stability, web-push (one BLOCKED, real push not testable), parent-prd-trace. Retests incidentally: QA-DEF-502 PASS (J-PA-2), QA-DEF-5605 still FAIL.
- Features with a FAIL on first current evidence: fee-receipts, core-fees (6314, 6315, 6316, 6317), quick-start-safety-card/core-roster (2415 duplicate), core-feedback-observations (5605).

### V4+ register ids (COVERAGE_V4PLUS.csv)
Hosted preview evidence (flag on by coach_persona.prefs.space, set by SQL for the lane's own coach), Q73: 7.01, 7.03, 7.04, 7.05 (partial: hidden-when-0 not done), 7.07, 7.08, 5.09 (FAIL), 8.01-8.04, 8.07, 8.10-8.13, 9.01, 9.05, 9.09-9.13, 10.08, 10.11, 10.14 (one count read), 1.08, 1.09 (Hindi stored; headline English), 1.10, 2.10 (FAIL until reload), 9.14, 16.09; 13.10 (hosted and local); NOT RUN: 14.05, 16.10.
Local env-on build only (static export of the same code, not the preview), so NOT hosted-preview evidence: Q73 14.02, 14.03, 14.04, 14.06, 14.07, 14.08, 15.03 (J4-02..J4-16, 24 PASS rows); Q76 25 PASS rows covering 10.01, 10.04, 10.05, 10.07, 10.09, 10.10, 10.12, 10.14, 8.02, 8.03, 8.05, 8.06, 8.07, 8.12, 8.14, 9.10, 16.07 and D-V4P-13. On the hosted preview these studios and guest page FAIL (QA-DEF-6307, 6308).
Decision-ids touched: D-V4P-03 (FAIL on preview, see 6308, 6311), D-V4P-L10-04 (known, 6338).
Not mapped in any W1a cell (so no new hosted evidence from W1a): 1.01-1.07, 2.01-2.09, 3.x, 4.x, 5.01-5.08, 6.x, 11.x, 12.x, 13.01-13.09 (Q73 exercised parts of the feedback flow but mapped only 13.10), 15.x except 15.03, 16.01-16.06, 16.08 and everything above 16. Per LANES.csv, Q73 had planned only J-HT-4/5/6/8 V4+.

### Adversarial plan ids (ADVERSARIAL_PLAN.csv)
Plan ids with at least one executed row: 50 (ADV-01, ADV-02, ADV-03, ADV-04, ADV-05, ADV-06, ADV-07, ADV-08, ADV-09, ADV-10, ADV-11, ADV-12, ADV-13, ADV-14, ADV-15, ADV-16, ADV-17, ADV-18, ADV-19, ADV-20, ADV-21, ADV-22, ADV-23, ADV-24, ADV-25, ADV-26, ADV-27, ADV-28, ADV-29, ADV-30, ADV-31, ADV-32, ADV-33, ADV-34, ADV-35, ADV-36, ADV-37, ADV-38, ADV-39, ADV-40, ADV-41, ADV-42, ADV-43, ADV-44, ADV-45, ADV-46, ADV-47, ADV-48, ADV-49, ADV-50). With a FAIL row: ADV-08, ADV-09, ADV-11, ADV-19, ADV-21, ADV-24, ADV-25, ADV-26, ADV-27, ADV-31, ADV-36, ADV-40, ADV-42, ADV-46, ADV-47, ADV-50. Partly NOT RUN/BLOCKED without a FAIL: ADV-01, ADV-02, ADV-04, ADV-05, ADV-06, ADV-07, ADV-10, ADV-14, ADV-22, ADV-23, ADV-28, ADV-29, ADV-30, ADV-33, ADV-34, ADV-41, ADV-45, ADV-49. All executed rows PASS: ADV-03, ADV-12, ADV-13, ADV-15, ADV-16, ADV-17, ADV-18, ADV-20, ADV-32, ADV-35, ADV-37, ADV-38, ADV-39, ADV-43, ADV-44, ADV-48 (lane PASS only; sampled rows were re-run by Q83, others are not independently verified). Compound plan_refs like ADV-45/18 are counted under their first id.

## 4. What W1a did NOT cover (from LANES.csv)
Not run at all (no output directory exists): 
- Q67 Preflight engineer (retarget decision, sign-in probe, 8 standing hosted-headless FAILs triage, R-058 freeze routing). The founder seed accounts were deliberately not used, so seeded-account sign-in is untested.
- Q69 Owner/Home tutor V4: J-HT-9-V4, J-AO-1..5-V4. Q70 Owner/Staff V4: J-AO-9-V4, J-AS-1,3,4,5,9-V4. Q72 Guest/Platform V4: J-GU-1-V4, J-GU-9-V4, J-SU-9-V4.
- Q74 Owner V4+: J-AO-4,5,6,8-V4+. Q75 Staff/Parent V4+: J-AS-8-V4+, J-PA-4,6,9-V4+. Q77 Platform support V4+: J-SU-7,8-V4+.
- Q82 Resilience, data and privacy non-functional: NF-19 to NF-25, NF-32, NF-33.
Consequence: Q83 and Q84 could not verify Q70, Q72, Q74, Q82 (Q83) and Q69, Q75, Q77 (Q84), and no multi-academy, staff-role journeys, owner journeys (V4 and V4+), V4 guest page, platform support journeys, parent V4+ journeys or the non-functional lanes have current-build evidence.

Run but incomplete:
- Q68: 4 NOT RUN, 1 BLOCKED (J-HT-2/J-HT-3 gaps); Q71: 3 NOT RUN, 3 BLOCKED, 1 NA (real push, offline paths); Q73: 14.05 positive home practice, 7.05 hidden at 0 hours, 8.06/8.07 programme showcase and batch timings on public page, gallery/photo upload, 16.10 entitlements; Q76: J-GU-6/J-GU-9 anonymous RPC re-runs; Q78: 22 NOT RUN (7 in ADV-22, others are script defects superseded by b/c rows plus the storage-handoff and UI parts); Q79: 5 NOT RUN, 2 BLOCKED; Q81: 7 NOT RUN, 2 BLOCKED (ADV-28/29 AI and prompt rows partly BLOCKED, ADV-33/34 not run).
- Verification gaps: Q83 left UI rows, storage handoff, V4+ UI journeys, AI/voice/FAQ rows and growth scenarios NOT RUN; Q84 left 4 Q73 FAILs unverified (J5-13R, J6-11, J6-11R, J8-11R), Q76 anonymous RPC re-runs and J-GU-6-R14 (outage). 13 filed defects are UNVERIFIED for that reason; they need a Q110-style retest or a W2 verifier once PostgREST is stable.
- Evidence hygiene debts (reported by verifiers, lane files not changed by Q85): Q78 11 PASS rows empty evidence; Q79 and Q80 PASS evidence is "script output line" with raw outputs never saved; Q73 7 empty-evidence PASS rows, 2 missing files, 4 FAIL rows without reason; Q76 9 empty-evidence PASS rows; Q71 J5-08 FAIL missing reason; Q73 J8-07 original PASS invalid (REJ-08); Q76 R07/R14 and DD-02 to be withdrawn (REJ-01); Q81 ADV26-2 to NOT APPLICABLE (REJ-02); Q80 ADV19-05 severity to S4.
- Environmental limits: the V4+ flag was set by SQL for each lane's own coach (the preview has no build-time flag), the real push, WhatsApp, payments, native Hindi review and real devices were not touched, voice runs against the fake transcriber (DEBT-20), all red-team rate/brute-force tests came from one sandbox IP, and sign-up auto-confirm (DEBT-21) is still on.
- Also not done in W1a: fix-wave retests (R-001 to R-010, R-027) and the 8 standing hosted-headless FAILs (R-057), which Q67 and the W3 retest lane (Q110) own.
