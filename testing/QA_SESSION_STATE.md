Founder directive (5 Dec 2026 19:12 IST, outranks AGENTS.md per its section 2): QA threads and QA orchestration are kept entirely separate from the build orchestrator P28 and its P-numbered session chain.

# QA session state (Q chain, the one QA record)

**Updated:** 5 Dec 2026 (Q6) · **Base:** `MM/development` @ 8caff921 · **Preview under test:** READY `dpl_BKaPeJpxmZSNtvBfE2jU3m9vJbdV` (githubCommitSha 8caff921c288, verified via Vercel API) at https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app · **Next Q index:** Q12 (Q12 = independent evidence reviewer)

## Sessions
| # | Tag | Session title | Purpose | Note |
|---|---|---|---|---|
| Q1 | Done | `Claude QA \| Q1 \| QA Orchestrator` | first root; QA-DEF-001 fix (#257) | superseded by Q6 |
| Q2 | Done | `Claude QA \| Q2 \| Coach V1-V4 journeys` | e2e/qa-hosted/coach-v1-v4.spec.ts | PR #263 |
| Q3 | Done | `Claude QA \| Q3 \| Coach V5-V8 journeys` | 9 hosted write journeys | PR #262 |
| Q5 | Done | `Claude QA \| Q5 \| Cross-cutting` | a11y/responsive/timing spec, parity, BASE-CI triage | PR #267 |
| Q6 | **Active** | `Claude QA \| Q6 \| QA Orchestrator` | root of QA chain; integrator, lanes, dashboard | scheduled run 5 Dec |
| Q7 | Done (in-session subagent) | `Claude QA \| Q7 \| Lane A scenario completeness` | V4 + PRD coverage by test type; S-xx trace | branch qa/test-pack-data |
| Q8 | Done | `Claude QA \| Q8 \| Lane B Coach V1-V4` | hands-on hosted | branch qa/coach-v1-v4 (run 2) |
| Q9 | Done (5 Dec) | `Claude QA \| Q9 \| Lane C Coach V5-V8` | hands-on hosted + lane browserless | branch qa/coach-v5-v8, section below |
| Q10 | Done (in-session subagent) | `Claude QA \| Q10 \| Lane D Parent app` | hands-on hosted | branch qa/parent-app (slot freed by #249 merge) |
| Q11 | Done (5 Dec) | `Claude QA \| Q11 \| Lane E cross-cutting` | a11y, responsive, parity, performance | branch qa/cross-cutting; see Q11 section |

| Q13 | **Active** | `Claude QA \| Q13 \| Consolidated QA report` | integrate lanes #281/#280/#272; build `scripts/qa_report.py` (per-scenario HTML + Excel); README 0.9 report rules | branch qa/qa-report |

(Q4 was planned by Q1 and never started.) Independent reviewer before any readiness claim: a fresh Q session that ran none of the tests (Q12).

## QA branch tree (parent MM/development; cap 5 active)
| Branch | Owner | PR | State |
|---|---|---|---|
| qa/ai-qa-automation | Lane A tooling | #249 | merged = retired |
| qa/coach-v5-v8 | Q9 | #262, #281 | merged (#281 by Q13, 6 Dec) = retired |
| qa/cross-cutting | Q11 | #267, #280 | #280 open; Q13 merged MM in (80a76aa4, kept Q9 and Q11 defect rows) |
| qa/coach-v1-v4 | Q8 | #263, #279 | merged = retired |
| qa/test-pack-data | Q7 + this record | #259 | merged = retired |
| qa/hosted-journey-assertion-repair-20261204 | earlier | #156 | stale (488 behind); left for founder |
| qa/consolidated-20261203, qa/reports | earlier | none | stale; **founder: rename to `Delete/qa/...`** (rename API refused to the session, HTTP 403) |
| qa/vercel-preview-ensure | earlier | - | merged = retired |
| qa/parent-app | Q10 | #272 | merged (by Q13, 6 Dec) = retired |
| qa/qa-report | Q13 | this PR | parent MM/development @ 8b80dca2; report generator + README 0.9 |

## Integration (Q6)
- Merged MM/development into #262, #263, #267, #249 (0 conflicts); lane notes moved from their QA_SESSION_STATE edits into this file so the PRs no longer conflict.
- `qa/hosted/playwright.config.ts` now runs `qa/hosted/headless-live.spec.ts` + every spec in **`e2e/qa-hosted/`** (the standard QA spec folder; read-only, fixture-backed). Root config ignores that folder (from #267).
- Independent review (fresh subagent, ran no tests, 5 Dec): #249 approve with note (AGENTS.md row had 3 cells; fixed 96b342a2), #262 approve (new RPC allow-list entries are reads; UPI save test held for QA-DEF-301), #267 approve with notes (findings are recorded, not asserted: NOT pass evidence), #263 approve with note (merge after #267). Order: #249, #262, #267, #263, #259.

## Gate / run register
| Date | Run | Target | Result | Evidence |
|---|---|---|---|---|
| 5 Dec | Q6 hosted Playwright (headless Chrome, cloud session) | preview 8caff921 | **34/34 passed**: cross-cutting 12, headless-live 16, coach-v1-v4 6 (fixture transport; page/bundle from Vercel) | testing/2026-12-05/Q6-hosted/ |
| 5 Dec | CI foundation on base 8caff921 | Actions run 47534701497 | 637 passed, 2 failed: SS-06, S-16 B1 | job 145719426224 |
| earlier | Q2 local 6/6, Q5 local 42/44 audits, Q3 9 journeys listed, not run | local | see PRs | PR bodies |

## Defect register
| ID | Sev | Summary | Hosted 5 Dec | Status |
|---|---|---|---|---|
| QA-DEF-501 | S2 | SS-06: second coach sign-in deletes first coach's drafts instead of parking them 7 days (`src/auth/AuthProvider.tsx`) | CI base red | Open, build-lane fix (locked acceptance test) |
| QA-DEF-201/506 | S2 | Coach Today/tabs render two "My week" cards (one stuck "Loading your week…"); same root makes S-16 B1 fail CI (strict mode: "My week" resolves to 2 h1) | **Confirmed**, Q2-V1-001--01-today.png | Open; raised from S3 (breaks CI, duplicate h1) |
| QA-DEF-502 | S2 | Parent 1280x800: Add child "Save child" off-screen, dialog does not scroll | **Confirmed** (P03/P04 1280x800 unreachable) | Open |
| QA-DEF-503 | S2 a11y | axe aria-required-children (critical): Parent child tablist holds a non-tab button | **Confirmed**, 6 | Open |
| QA-DEF-504 | S3 a11y | axe label-content-name-mismatch (serious), Coach + Parent | **Confirmed**, 17 | Open |
| QA-DEF-509 | S3 a11y | targets under 24 px: Parent Home 5, Explore 1, Coach Today 1 | measured | Open |
| QA-DEF-202 | S4 | "Families could not load" on Today under fixture transport | seen, fixture-backed | Open, likely fixture gap |
| QA-DEF-301 | S2 tooling | `qa_cleanup_parent_plus_run` misses academy_payment_settings, fee_plan_versions | - | Open; additive RPC fix |
| QA-DEF-302 | S3 | Menu rows route to existing tabs instead of v4 dedicated views | **Confirmed by Q9** | See QA-DEF-902 |
| QA-DEF-505 | S3 | ⚡ overlaps first tab | no ⚡ on 48a0139b (Q11) | **No longer reproduces**; regression check pinned |
| QA-DEF-507 | S3 | Fees month chips Nov·Dec·Jan (v4: Oct·Nov·Dec) | still reproduces (Q11) | Open |
| QA-DEF-508 | S3 | Post layout vs v4 | copy now matches v4; layout still differs (Q11) | Open (layout only) |

Hosted timing (load after navigation): 0.6-1.3 s on every screen and size. No horizontal overflow, no unlabeled controls, keyboard sign-in fully operable.

## Q9 Lane C: Coach V5-V8 (5 Dec, scheduled run)
**Target:** `MM/development` @ 48a0139b (tip). Preview READY `dpl_A7cJbLRWfQpWQeyVY3eaP6VBQxp5` (githubCommitSha 48a0139b, Vercel API) at https://parent-plus-varcel-q40h15zo4-appsworld2027.vercel.app; backend parentplus-dev. Headless Chrome (/usr/bin/google-chrome), cloud session. Run id `q9172720`. Evidence: `testing/2026-12-05/Q9-coach-v5-v8/`.

| Layer | Result |
|---|---|
| Q3 signed-in write journeys, first real-backend run | 10 run (9 Q3 + 1 pinned by Q9): **5 PASS** (families, invalid UPI refused, reconciliation, New-in-v3 menu list, reports), **5 FAIL** (class page, packs/terms/camps, teaching path, child cards → QA-DEF-902; My week loading → QA-DEF-201). `HOSTED-JOURNEYS.csv` |
| Lane browserless (mapped files) | vitest 235/235 + component 35/35 pass (`vitest-lane.json`, `vitest-component.json`) |
| Pack rows (99: coach-w3-money, coach-w4-business, coach-w5-tutor-extras, S-43/44/45) | **57 PASS, 4 FAIL, 1 BLOCKED, 37 NOT RUN** (`Q9-results.csv`, written to the pack tester columns) |
| Expert remarks | 5 in `REMARKS.csv` |

| ID | Sev | Summary | Evidence | Suspected file | Status |
|---|---|---|---|---|---|
| QA-DEF-901 | S4 test | Q3 write-journey guard aborted two new read RPCs (`my_staff_academy` from #253, `get_my_provider_listing`), so onboarding and My Class Page ran with a forced error. Both are STABLE SECURITY DEFINER SELECTs scoped to `auth.uid()` (checked on DEV). | diagnostics/core-academy-onboarding-*.json | qa/hosted/write-journeys.spec.ts | **Fixed in this PR** (allowlist, test only) |
| QA-DEF-902 | S2 | Owner menu "My Teaching Path" and "Child cards" open the Students tab, "My Class Page" opens Provider listing, "Packs, terms, camps" opens Fees. Expected: own views V.paths, V.cards, V.classpage, V.feetypes (prototype v4). Steps: sign in as coach → ☰ → tap entry. | screenshots/coach-v6-classpage-X-001--attempted-failure-0-1.png, …feetypes…, …paths…, …cards… | src/ui/menuRows.ts lines 68-73 (`TARGETS`) | Open, P28 fix track |
| QA-DEF-201 (confirmed again) | S2 | My week card stays on "Loading your week…" for 30 s+ on every coach screen although every request returns 200; pinned as `coach-v6-myweek-X-001`. | explore/Q9-EXP-today--after-30s.png, explore/explore.json | src/today/MyWeekCard.tsx | Open |
| QA-DEF-904 | S3 tooling | Run cleanup not completed. The DEV SQL connector asked for a live confirmation before deleting and nobody was there to answer; the role switch to call `qa_cleanup_parent_plus_run` was refused. Leftover fictional rows: academy `292e5ea4-14ed-4564-b872-3b5593b841df` (QA-q9172720-Academy, two batches, one student), family `91f45d93-4a99-4857-b211-a015164d0df7`, Auth users `qa-{coach,parent,staff}-q9172720@example.test` (cc91c239…, 3605c8b4…, 04f39d13…). No payment settings or fee plan versions were written (UPI save not run), so QA-DEF-301 tables are clean. | this section | - | Open: next run with the service key (hosted workflow `cleanup`) removes them |

Known gaps confirmed, not new: S-44 "Call them now" (P28) and S-28 ideas only from ticked skills (P44): blocked tests still fail by assertion.
NOT RUN (37): generic Q7 probes needing a second academy, large data, screen reader, two devices or held writes; SC-027 needs a phone; SC-028/029 need a saved UPI id (held by QA-DEF-301).
Used: verification-before-completion (checks run and read before reporting). Not used: writing-plans/TDD (no product code; QA only).

## Q6 run 1 outcome (5 Dec)
- Nested sessions could not be created: a scheduled run may not create scheduled tasks without the founder's approval in a live turn. Lanes A and D ran as subagents in Q6; B, C, E carried by merged #263/#262/#267 plus Q6's hosted run.
- **Merged into MM/development:** #249 (e9fc5605), #262 (85d2ace8), #267 (08b7922a), #263 (5ae719ee). CI on each: only SS-06 (and S-16 on #267) = known base failures. Opened #272 (qa/parent-app).
- **Lane A (Q7):** pack 3,327 → 3,675 scenarios, 86 features, feature x 17 test types: 325 empty cells → 0 (20 N/A with reasons, testing/2026-12-05/Q7-not-applicable.csv). testing/test-pack/S_TRACE.csv traces all S-01..S-46 (23 new spec rows from testing/v4/scenarios). Caveat: the 325 gap rows use a standard wording per test type; refine against prototype before filing defects. pytest 6/6, vitest ai-qa-module 22/22. Workbooks per feature not regenerated.
- **Lane D (Q10):** e2e/qa-hosted/parent-app.spec.ts, 13 journeys on preview 5ce2e185 (latest READY; no Vercel build for later QA-only merges): 11 PASS, 2 FAIL pinned with test.fail (QA-DEF-502, new QA-DEF-601 S3: empty child name also shows "Retry family connection"). Mutation check recorded.
- **Dashboard:** testing/2026-12-05/QA_Executive_Dashboard.html + .xlsx (scripts/qa_dashboard.py). Hosted 47 run, 45 pass (96%), open S2 5, S3 7, S4 1. **Founder-testing readiness: NOT READY** (open S2: QA-DEF-501, 201, 502, 503, 301).
- Not done: defect fixes (501/201/502 are product code for the build lane or a fix lane next run), Q3 write journeys hosted run, Q12 independent evidence review, per-feature workbook regeneration.

## Founder asks (batched)
1. Retire `qa/consolidated-20261203` and `qa/reports` (and, if wanted, `qa/hosted-journey-assertion-repair-20261204`) by renaming to `Delete/qa/...`: the rename API is refused to agents.

## Next actions
1. Merge #249 → #262 → #267 → #263 → #259 when CI shows only SS-06 / S-16 B1 (known base failures; independent review recorded above).
2. Lanes Q7-Q11 run; each records here on its own branch section.
3. After lanes: rebuild pack, dashboard (HTML + Excel) under testing/2026-12-05/, Q12 independent evidence review.

## Q11 Lane E cross-cutting (5 Dec 2026)
**Target:** `MM/development` @ `48a0139b7a8feecab9eb4098151fddac67073c60`; preview READY `dpl_A7cJbLRWfQpWQeyVY3eaP6VBQxp5` (githubCommitSha verified via Vercel connector). Headless Chrome in the cloud session, fixture transport, fictional data, no backend writes. Evidence: `testing/2026-12-05/Q11-cross-cutting/`.

**Runs:** `e2e/qa-hosted/cross-cutting.spec.ts` 12/12 passed (11 screens × 4 sizes, findings recorded); new `e2e/qa-hosted/q11-cross-cutting.spec.ts` 13 tests: 8 pass, 5 pinned defects fail as expected (test.fail).
**Pack rows (accessibility, performance, responsive, visual, device: 399):** PASS 114 · FAIL 104 · NOT RUN 181 (row needs feature-specific steps or a deeper screen). `Q11-results.csv`. Mapping is screen-level (feature → screen sweep); NOT RUN rows keep their reason.

**Re-checks of open defects:** 502 still reproduces (Parent Home/Explore unreachable at 1280x800) · 503 still reproduces (aria-required-children, critical, 2 nodes each Parent screen) · 504 still reproduces (label-content-name-mismatch: Coach Today 5, Schedule 1, Students 1, Parent Home 4, Explore 3) · **505 no longer reproduces** (no ⚡ button) · 507 still reproduces (Nov·Dec·Jan) · 508 copy fixed, layout gap remains · 509 still reproduces (Coach Today 1, Parent Home 5). 506/201 duplicate "My week" loading card still seen on every Coach tab.

**Measured:** no colour-contrast violations, no horizontal overflow, no unlabeled controls at any size; reach-to-screen 0.5-1.5 s; tab switch 44-247 ms with 0 requests; keyboard-only sign-in (Enter submits) and tab activation work, focus ring visible. Slow network (400 kbps, 400 ms): sign-in usable after 16.5 s; one 1.76 MB JS bundle (479 KB compressed) serves both apps.

| ID | Sev | Summary | Status |
|---|---|---|---|
| QA-DEF-1101 | S3 perf | Single 1.76 MB (479 KB br) JS bundle for Coach and Parent, no code splitting; sign-in usable only after 16.5 s on a 400 kbps / 400 ms link (DCL 10.6 s). Evidence Q11-PERF-01/02 | Open, build lane |
| QA-DEF-1102 | S4 | "Signed in · Opening your workspace" toast stays over the Coach header after the workspace is open (covers bell/menu row on 390x844). Evidence Q11-PAR-01--app-coach-*.png | Open |

**Not run:** screen reader (no AT in sandbox), real devices, deeper screens (Menu, Settings, Trials, Staff, Reports, Path, Parent Week/Together), hosted write journeys. Self-run: independent review pending (Q12).

## Q8 Lane B Coach V1-V4 — A13 report (5 Dec 2026)
- **Commit/preview:** 48a0139b, READY dpl_A7cJbLRWfQpWQeyVY3eaP6VBQxp5 (exact tip, verified via Vercel).
- **Ran:** 69 V4 browser tests (S-01, S-02, S-16..S-21, S-23..S-26) + 9 qa-hosted journeys (3 new, real parentplus-dev auth, read-only) — all as expected. Evidence testing/2026-12-05/Q8-coach-v1-v4/.
- **Statuses:** 10 S-ids PASS, S-01 and S-16 BLOCKED (P28, P42 known red reproduced). Untraced V1-V4 pack rows NOT RUN.
- **Defects:** none new. **Remark:** duplicate sign-in error + full-width Show password (Low/Small).
- **Limits:** signed-in journeys use fixture transport (labelled); no real signed-in writes (needs write workflow + secret).

## Q13 Consolidated QA report — A13 (6 Dec 2026)
- **Integrated:** #281 (ceb33ef8), #272 (8b80dca2), #280 (8f15e831; Q13 merged MM in, kept Q9 + Q11 defect rows). Lab on #280 failed once on a missing Vercel status (infra) and passed on re-run.
- **Report:** `python3 scripts/qa_report.py` → testing/reports/2026-12-05/QA_Report.html + .xlsx. 302 of 3,675 executed: PASS 190, FAIL 109, BLOCKED 3, NOT RUN 3,373. Readiness **NOT READY** (open S2: QA-DEF-201/506, 301, 501, 502, 503, 902).
- **Screenshot gap:** 10 UI PASS rows without a test_id-named screenshot (Q8 V4 rows S-02, S-17..S-21, S-23..S-26; evidence run.txt). Per README 0.3 these need screenshots or re-status to BLOCKED by the next lane run. 6 PASS rows rest on browserless Vitest only.
- **Verified:** headless Chrome render (0 broken images, filters work), Excel 253 + 9 + 12 images anchored on their own rows, pytest 15/15.

## Q15 Coach V5-V8 hands-on (6 Dec 2026)
**Target:** `MM/development` @ 4ad87d4e; preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` (cdj7uzp24, githubCommitSha verified via Vercel connector); backend parentplus-dev (bundle checked). Branch `qa/run-20261206-coach-v5v8` (no PR). Evidence `testing/2026-12-06/Q15-coach-v5v8/` (RUN_LOG.md, results.csv, REMARKS.csv, DEFECTS.md).
- **Rows (134):** PASS 80 · FAIL 18 · NOT RUN 36 (coach-w1-families, coach-w3-money, coach-w4-business, coach-w5-tutor-extras + 10 S-traced V4/V8 rows). Real sign-up accounts (run q159a0a5), real UI writes; browserless strict suites at 4ad87d4e for Unit/Database rows.
- **Write journeys:** 24 run, 14 passed; 5 failed only on the guard allow-list / text drift (QA-DEF-1501, guard edit refused to the session, needs the guard owner), 3 by QA-DEF-902, 2 skipped by prerequisite.
- **New defects:** S2 QA-DEF-1504 (parent has no pay screen / I have paid), 1507 (Coach-role staff gets empty owner-like workspace), 1512 (workshop cancel never reaches family); S3 1502, 1503, 1505, 1506, 1508, 1510, 1511, 1514, 1516; S4 1501 (test), 1509, 1513, 1515.
- **Re-checks:** 201/506 fixed; 902 partly fixed (My Class Page own view; Teaching Path, Child cards, Packs/terms/camps still mis-routed); 507 and 1102 still reproduce; 301 not re-checkable (this run wrote those tables).
- **Remarks:** 24 screens × 6 categories (144 rows) in REMARKS.csv; one remark on 28 pack rows.
- **Cleanup:** not done (no service key); leftovers listed in RUN_LOG.md section 7. `qa_report.py` not run by this lane (orchestrator consolidates).
## Q16 Parent app (6 Dec 2026)
**Target:** `MM/development` @ 4ad87d4e, preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` (commit verified via Vercel API), parentplus-dev, real backend, headless Chrome, run `q169ag99`. Branch `qa/run-20261206-parent` (no PR). Evidence `testing/2026-12-06/Q16-parent/` (results.csv, REMARKS.csv, DEFECTS.md, RUN_LOG.md).
- **Rows (154 written to the pack):** PASS 65 · FAIL 8 · BLOCKED 45 (mostly parent features not built: fees/UPI "I have paid", calendar, discovery, trials, account deletion, preferences) · NOT RUN 36 (second academy, forced load failures, controlled clock). Other parent rows stay NOT RUN.
- **Layer 2:** 18 screens × 6 categories = 108 remark rows (47 issues, 61 "no issue found").
- **New defects:** QA-DEF-1601 S3 (plan end-before-start shows server-failure copy), 1602 S3 (parent attendance in UTC), 1603 S3 a11y (Enter does not submit Parent sign-in), 1604 S3 (coach profile loses "Disconnect Parent access" after reload), 1605 S3 (feedback card lacks coach, class, scope).
- **Re-checks:** 502, 503, 504, 509, 601 (wider), 1101 all still reproduce.
- **Cleanup not done** (service role refused); leftovers listed in Q16 RUN_LOG.md.

## Run 2 (6 Dec 2026): Q14 to Q17 helper agents, integrated by the founder's Claude Code session
**Target:** `MM/development` @ 4ad87d4e, preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` (https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app), backend parentplus-dev, real backend (no fixture transport), headless Chrome in the cloud session. No scheduler (founder, 6 Dec 08:27 IST): lanes ran as helper agents inside one Claude Code session, each in its own clone.

| Lane | Branch @ SHA | Rows run | PASS | FAIL | BLOCKED | N/A | Screens reviewed (6 categories each) | Remarks (issues) |
|---|---|---|---|---|---|---|---|---|
| Q14 Coach V1-V4 | qa/run-20261206-coach-v1v4 @ c6ab08c1 | 82 | 51 | 11 | 11 | 9 | 18 | 62 |
| Q15 Coach V5-V8 | qa/run-20261206-coach-v5v8 @ a96d3cfc | 134 | 80 | 18 | 0 | 0 | 24 | 108 |
| Q16 Parent app | qa/run-20261206-parent @ 071982f6 | 154 | 65 | 8 | 45 | 0 | 18 | 47 |
| Q17 Cross-cutting | qa/run-20261206-crosscut @ 42dc7290 | 102 | 39 | 63 | 0 | 0 | 29 | 67 |

Integration: qa/run-20261206-integration. 25 rows run by both Q17 and an area lane keep the area lane's pack result; Q17's own result for them stays in `testing/2026-12-06/Q17-crosscut/results.csv`. Not done: cleanup of fictional data (no service key; leftovers listed in each lane's RUN_LOG.md), screen reader, real devices, 500-row data, second academy probes. Q15's fix to the write-journey guard allow-list (QA-DEF-1501) was refused by the session permission check and needs the guard owner.

### Run 2 defect register (latest status wins over earlier tables)
| ID | Sev | Summary | Retest 6 Dec | Status |
|---|---|---|---|---|
| QA-DEF-201/506 | S2 | Two "My week" cards, one stuck loading | does not reproduce on real backend (Q14, Q15, Q17) | Fixed (verified 6 Dec, 4ad87d4e) |
| QA-DEF-505 | S3 | ⚡ overlaps first tab | gone (Q17) | Fixed |
| QA-DEF-1102 | S4 | Sign-in toast stays over Coach header | Q17: gone by 6 s; Q14, Q15: still reproduces | Open (disputed; independent review to settle) |
| QA-DEF-509 | S3 a11y | targets under 24 px | Coach fixed (Q14, Q17); Parent Home 4-5 still | Open (Parent only) |
| QA-DEF-902 | S2 | Menu v3 rows open existing tabs | My Class Page fixed; Teaching Path, Child cards, Packs still wrong (Q15) | Open (partly fixed) |
| QA-DEF-1402 | S2 | Sign-up with an existing email says "Check your connection"; 422 reveals the account exists (`src/auth/AuthGate.tsx`) | Q14 | Open |
| QA-DEF-1405 | S2 | Auth accepts a 14-character password when the app is bypassed (likely Auth minimum length on parentplus-dev) | Q14 | Open |
| QA-DEF-1504 | S2 | Parent app has no invoice, UPI link or "I have paid" (S-29 parent side); also seen by Q16 | Q15, Q16 | Open |
| QA-DEF-1507 | S2 | Staff with Coach role sees an empty workspace and owner actions (server refuses writes) | Q15 | Open |
| QA-DEF-1512 | S2 | Workshop cancel says "1 family told in the app" but the parent sees nothing | Q15 | Open |
| QA-DEF-1401/1603/1704 | S3 a11y | Enter does not submit sign-in or sign-up, Coach and Parent (`src/auth/AuthGate.tsx`) | Q14, Q16, Q17 | Open |
| QA-DEF-1403 | S3 | My Week has no "Add your own slot"; overlapping classes never flagged | Q14 | Open |
| QA-DEF-1404 | S3 a11y | Contrast: "Completed" pill 1.48:1, upload input 1.16:1 | Q14 | Open |
| QA-DEF-1406 | S4 | Future class shows "Completed" and counts toward attendance % | Q14 | Open |
| QA-DEF-1407 | S4 | Wording: "1 items", picker hints, holiday name, "Not built yet" | Q14 | Open |
| QA-DEF-1408 | S4 | Academy name over 100 characters silently cut | Q14 | Open |
| QA-DEF-1409 | S3 | "Voice note drafts to review" opens Post, not drafts | Q14 | Open |
| QA-DEF-1410 | S3 | One-minute class close has no Share step | Q14 | Open |
| QA-DEF-1501 | S4 test | Write-journey guard allow-list misses 4 calls; 2 test texts stale (`qa/hosted/write-journeys.spec.ts`) | Q15 | Open (tooling, needs guard owner) |
| QA-DEF-1502 | S3 | Second fee version on the same start date fails; saved versions not listed | Q15 | Open |
| QA-DEF-1503 | S3 | Receipts show raw UTC timestamps and internal ids | Q15 | Open |
| QA-DEF-1505 | S3 | Workshop form shows raw database errors | Q15 | Open |
| QA-DEF-1506 | S3 | Workshop enrol list empty after reload | Q15 | Open |
| QA-DEF-1508 | S3 | My Class Page fails until a provider profile exists | Q15 | Open |
| QA-DEF-1509 | S4 | Trial phone "12" accepted | Q15 | Open |
| QA-DEF-1510 | S3 a11y | Critical axe error on Staff role selector | Q15 | Open |
| QA-DEF-1511 | S3 | Reports has attendance only | Q15 | Open |
| QA-DEF-1513 | S4 | Invite button greyed with no reason | Q15 | Open |
| QA-DEF-1514 | S3 | Invite differs from v4: parent pastes a 64-character code | Q15, Q16 | Open |
| QA-DEF-1515 | S4 | Boundary messages give the wrong reason; class page text stops at 600 silently | Q15 | Open |
| QA-DEF-1516 | S3 | Waitlist and seats "Not built yet" | Q15 | Open |
| QA-DEF-1601 | S3 | Plan end before start shows server-failure and "Retry family connection" (`src/parent/service.ts`) | Q16 | Open |
| QA-DEF-1602 | S3 | Parent attendance shows times in UTC (`src/parent/ParentAttendance.tsx`) | Q16 | Open |
| QA-DEF-1604 | S3 | Coach "Disconnect Parent access" gone after reload (`src/roster/ParentLinkCard.tsx`) | Q16 | Open |
| QA-DEF-1605 | S3 | Parent feedback card misses coach name, class and audience (PRD P7.2) | Q16 | Open |
| QA-DEF-1701 | S3 | 1280x800 and 200% zoom: bottom tabs below the fold (same cause as 502) | Q17 | Open |
| QA-DEF-1702 | S3 a11y | Parent child-colour radios lack aria-checked; child sheet unnamed | Q17 | Open |
| QA-DEF-1703 | S3 | Schedule reminder button overflows at 360/390 px and 200% (`src/classes/ClassesScreen.tsx`) | Q17 | Open |
| QA-DEF-1705 | S4 | Offline follow-up says "You may have 200 open already" (`src/followups/rules.ts`) | Q17 | Open |
| QA-DEF-1706 | S3 | Parent Refresh gives no offline feedback | Q17 | Open |
| QA-DEF-1707 | S4 | Existing parent sees the create-family form for 0.6 s on sign-in | Q17 | Open |
| QA-DEF-1708 | S4 | Chevrons render like ( ) in Bricolage | Q17 | Open |
| QA-DEF-1709 | S3 a11y | ☰ labelled "support and diagnostics" opens the Menu; v4 compass missing (`src/ui/CoachTopBar.tsx`) | Q17 | Open |
| QA-DEF-1710 | S3 | Forgot password says "Never share it with your coding partner" | Q17 | Open |
