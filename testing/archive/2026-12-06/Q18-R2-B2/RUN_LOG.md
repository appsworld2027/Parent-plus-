# Claude QA | Q41 | Coach growth and trials (R2) — run log
- **Session**: Claude QA | Q41 | Coach growth and trials (R2) (brief written as Q36; renamed Q41 by Q18; folder `Q18-R2-B2`, defect prefix QA-DEF-36xx kept).
- **Branch** `qa/q18-r2-b2`; parent `ccr-864109a0-wy4gpp` (Q18 integration); starting SHA b1ff547f; purpose: round-2 execution of lane RB2 rows (310 rows in R2_LANE_ROWS.csv); destination: merged into the parent by Q18.
- **Target**: MM/development @ df501d016bc8cc68154e77939e5735f4c1d037e6, preview READY dpl_EWbeB35HCjg37HooM7o2tdiR3T8n https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app, backend parentplus-dev. Production not touched.
- **Browser**: Playwright node scripts (`scripts/`) with /usr/bin/google-chrome headless --no-sandbox, 390x844 (1280x800 for second devices); time zone emulation Pacific/Kiritimati for device-zone probes. Faults injected with `page.route` (HTTP 500/503 and lost response via `route.fetch` + abort) and `context.setOffline`.
- **Accounts**: every script signs up its own fictional coach `qa-q36-<run>-coach@example.test`; passwords generated in-process (crypto.randomBytes), never printed or written. Sessions are per browser tab (sessionStorage), so each script keeps everything for one account in one process.

## Results (310 rows)
PASS 52 · FAIL 2 · NOT RUN 256 (+ QA-DEF-2410 retest, see below). Order followed: P0 first, then P1; P2 not reached.
- Hosted hands-on PASS: onboarding X-014/016/018; quick start X-017/021; class close kit X-001/002/010/012/015/018; Spotlight X-002/006/008; My Class Page X-030/057; trial requests X-018/020/023.
- Local runs at df501d01 (saved in `vitest/`): `playwright-fixture-specs.json` (e2e/quick-start, class-safety, trial-requests, acceptance/coach-spotlight: 27 passed, 1 timeout SC-01, which passed on rerun `playwright-class-safety-SC01-rerun.json`); `vitest-unit-db.json` 18 files 281/281; `vitest-component.json` 8 files 55/55. Locked acceptance spec only run, not modified.
- FAIL: trial-requests-X-021 (QA-DEF-3601), coach-plus-class-share-X-003 (QA-DEF-3602).
- NOT RUN reasons: partial time/clock probes (X-019/X-010/X-026: device-zone leg passed, midnight/month-end need a controlled clock); S-18 order needs back-dated notes; X-033 inconclusive; X-041 race not reached; X-021 onboarding probe ran signed out; all remaining rows "round 2 budget" with their round-1 reason kept.

## Screens reviewed (6 remark categories each, REMARKS.csv)
Workspace setup · Today: Start with one class · Class attendance + One-minute class close · Today: Spotlight · My Class Page (unverified coach) · Batch: Trial requests.

## Timings, console, network
Sign-up to workspace ~3.6 s; quick start create 10-12 s (8 sequential calls); notes load failure shown after ~15-20 s (client fetch budget). Console errors only for the forced faults; no page errors. Unverified coach `save_coach_page` answers 403 (shown as "not saved").

## Fixtures and permission notes
- Supabase connector (parentplus-dev, own fictional rows only): read-only counts to verify duplicates (academies r2d, r4a); for the QA-DEF-2410 retest `batches.capacity` set to 4 on the Q41 "Q41 Seat test" batch because the app has no capacity field.
- Attempt to run a long-lived local job runner holding passwords in memory was refused by the sandbox; replaced by one self-contained script per account.

## Re-checks
See DEFECTS.md "Known defects re-seen" and the QA-DEF-2410 retest section below.

## QA-DEF-2410 retest (requested by Q18): PASS
Batch "Q41 Seat test" (academy r6a) capacity 4 (set by SQL, no app field) with 3 enrolled (Kiara, Ria, Aarav); trial Ishita Test logged, time proposed, Accept -> "A seat is held for 48 hours" (last seat), Family said yes, Enrol -> enrol_trial_child 200, "Ishita Test is enrolled in Q41 Seat test as a new child record."; DB: capacity 4, 4 enrolments, request status enrolled. Evidence: testing/archive/2026-12-06/Q18-R2-B2/screenshots/QA-DEF-2410--01-accepted-last-seat-held.png, testing/archive/2026-12-06/Q18-R2-B2/screenshots/QA-DEF-2410--03-after-enrol.png, logs/s6a.log. Side note: the batch roster under the card still omits the newly enrolled child until reload (QA-DEF-2412 still reproduces).

## Leftover fictional data (kept per founder decision 6 Dec)
- Auth users: qa-q36-{r2a,r2b,r2c,r2d,r3a,r3b,r4a,r5a,r6a}-coach@example.test (r2b/r2c have academies only).
- Academies "Q41 Fictional Clay Studio <run>": r2a 1f498b61…, r2b 932ee1bb…, r2c 6e31def2…, r2d f9a06c3a… (batch Q41 Pinch pots, 5 students, 1 class), r3a c57eaa45…, r3b c54f2326… (same shape, attendance saved), r4a aed3afea… (2 observations; trial requests Ishita Test declined, Rohan Test x2 requested), r5a 98775345…, r6a (batch Q41 Seat test 8b21b6c8…, capacity 4, 4 enrolments incl. Ishita Test).
- Fictional children: Kiara, Ria, Aarav, Esha, Dev per quick-start academy; trial children Ishita Test, Rohan Test; fictional phones 9000000202/203.
- npm run check: exit 0 (typecheck, unit, component, check:docs 0 problems, v4-register OK); logs/npm-run-check.log.
