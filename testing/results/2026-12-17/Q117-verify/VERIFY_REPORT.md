# Q117 independent verification of Q110, Q74, Q75, Q77 (build cfd8cd03, 17 Dec 2026)

## Limits (read first)
parentplus-dev Auth answered every signup and sign-in with 504 after 36 to 55 s for the whole verify window (6 attempts over about 30 min; wrong-password also timed out). I could not create qa-q117-* accounts, so NO signed-in UI or REST re-execution was possible. What I did: read-only SQL (pg_proc, schema_migrations, product_events, coach_pages, storage.buckets), edge function list, anonymous probes, real-browser signed-out checks (sign-in wait state, guest pages at 390/360/1280), source reads at cfd8cd03, 13 vitest tests, evidence-file existence checks. Most rows are therefore verifier_status NOT RUN with agrees Y meaning "plausible, not independently reproduced". 20% PASS sample (seed 117, 36 PASS rows, 7 picked): Q110-Q73-J6-11R, Q110-QA-DEF-6314, Q74-J4-01, Q74-J4-05, Q74-J4-08, Q75-PA4-02, Q75-PA4-03; only 6314 and J4-01 could be partly checked by source.

## Disagreements
1. Q110-QA-DEF-6324 (anon, parentJWT, otherCoachJWT) STILL FAILS: not reproducible now. Anon returns 401 NOT_ALLOWED with apikey only, apikey+bearer and no headers. voice-retention was redeployed as v5 at 07:33 UTC (migration 202612170100_voice_retention_secret); Q110 a1.mjs ran at 07:13 and the lane never re-ran it. Verdict is stale; the S2 should be re-graded fixed once a JWT re-run confirms. The proposed fix for it is no longer needed.
2. Q110-QA-DEF-6325 (fee 0 accepted) likely stale: live set_fee_plan now contains "new_fee_paise not between 1 and 10000000" (migration 202612170200_fee_plan_bounds, 07:37). Needs re-run, not executed by me.
3. Q110-QA-DEF-6332 (zero-width and look-alike names) may be stale: migration student_name_guard landed at 10:20 UTC. Q110-QA-DEF-6315 (no receipts): backend function list_parent_fee_receipts landed at 10:23 but cfd8cd03 has no caller (families.ts:70 still static), so it still fails on this preview; fix is in flight upstream.
4. Q110-QA-DEF-6308 (guest page FIXED): not reproduced. /c/brightmaths-rs-1216 and /c/qa-p198-clay at 390, 360 and 1280 all ended in "This page could not load" after 16 to 19 s. Verifier status BLOCKED(backend slow); treat FIXED as conditional on public_coach_page_v2 latency (Q110 ND-1), not as closed.
5. Q77-J7-05 is marked BLOCKED but carries measured data and a filed defect (D03); the status label is inconsistent.
6. Q77-J8-11 (auth 504) is an environment fault, not a product defect; I reproduced it. Keep it out of product defect counts.
7. Duplicates inflate counts: Q74-J4-14, Q75-PA4-13, Q110-ND-2, Q74-D03 are one defect (function list_pending_changes missing; confirmed by SQL). Q75-PA4-04 duplicates Q74-J4-07; Q75-PA4-05 duplicates Q74-J4-09.

## Confirmed by me
Q77 J7-02 (card value Today stored), J7-03 and J7-03R (only 5 of 13 events exist), J7-04 (16 shared pages, 0 page_published), J7-06 (2 user-days at the 200 cap), J8-01 (flag.ts), J8-04 (ARCHITECTURE.md:51 stale), J8-10 (reproduced live, plus 38 px sign-up toggles). Q110 6310 and 6313 and 6320 by source (6313: prefersOriginalLook is read only in PersonaSettings). Q74-J4-09 by source. Q110 6328 and 6344 (source-only PASS, evidence-weak). Backend: add_batch_students and record_manual_fee_payment have no capacity or admin branch (consistent with 6329, 6340).

## False positives or inflated
None proven. 6324 and 6325 are stale rather than false. Q77-J7-05 label. Q77-D03 stays PLAUSIBLE only.

## Evidence quality
Q74 PASS rows J4-01, 02, 05, 06, 10, 16 and J5-02, 04, 05, 09 rest on screenshots only. Q110 6307/6308/6311/6312/6335 are screenshot-only, 6344 and 6328 source-only. Every FAIL row I checked cites an existing evidence file or script output. Q110 FAIL rows 6322/6324/6341 cite "scripts/ (see actual)" with no log file.

## Proposed-fix review
- list_pending_changes (Q74-D03, Q110-ND-2): correct; apply candidate 202612161030 additively with C2 checkpoint. Also fix the client to show one calm retry message rather than a hard error.
- Q74-D02, D04, D06, D08 to D11, Q75-D5, D6, D7: reasonable, minimal, UI-only; D08 should hide the line, not reword. Q74-D09 (pickers) is bigger than minimal; the "Repeat until" wording alone is the minimal fix.
- Q77-D01: calling connectAnalytics once in the shell is minimal; guard against double subscription on re-mount and add a test that each of the 8 events is emitted by its real action.
- Q77-D02: IN lists generated from code is correct but needs a drift test; additive migration only.
- Q77-D04: correct. Q77-D05: docs only, safe. Q77-D06: investigation, not a fix; Auth 504 is confirmed.
- Q75-D1 (S2, coach cannot write feedback): not safe to implement as written. Q116 found the staff_coach_batches branches already exist; the likelier cause is a missing assignment row in my reading of the lane, so first check whether the QA coach was assigned to the batch before changing loadObservationContext. Not reproduced by me (auth). Keep S2 pending a re-run.
- Q75-D3: granting announcement_audience to the coach role is security-sensitive (C9): needs a failing-then-passing test that a coach of batch A cannot read audience of batch B.
- Q110 fixes for 6322/6327/6343: server-side content sniffing and EXIF stripping are correct; 6343 (60 s signed URL) is bearer-link by design, S2 looks inflated, suggest S3.
- Q110-ND-6 (hide dev strip): safe. Q110-ND-7 (gender required): a product decision, not a patch.

## Missed issues
- Sign-in wait state shows the switch-spaces notice (Q77-D04) AND tap targets of 38 px on the sign-up toggles; filed as Q117-D2.
- Retest lanes do not record backend version; three fixes landed after Q110 ran (Q117-D1).
- Auth outage means no lane can claim journey PASS for J-AO-6/8, J-PA-6/9; those remain NOT RUN across the program.

## Verdict per lane
- Q110: ACCEPT WITH CHANGES. Re-run the API rows 6324, 6325, 6332, 6315 against the current backend and re-grade; record backend versions; treat 6308 FIXED as conditional.
- Q74: ACCEPT WITH CHANGES. No contradiction found; dedupe J4-14 with the other lanes; PASS rows are screenshot-only and the 10 BLOCKED rows need a re-run when Auth recovers.
- Q75: ACCEPT WITH CHANGES. Re-run PA4-01 (S2) and PA4-10/11 with the coach correctly assigned before filing; merge duplicates.
- Q77: ACCEPT. DB and source findings reproduced; relabel J7-05; move J8-11 to environment.
