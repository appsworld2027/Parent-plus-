Founder directive (5 Dec 2026 19:12 IST, outranks AGENTS.md per its section 2): QA threads and QA orchestration are kept entirely separate from the build orchestrator P28 and its P-numbered session chain.

# QA session state (Q chain, the one QA record)

**Updated:** 6 Dec 2026 (Q18) · **Base:** `MM/development` @ 605aba0f · **Preview under test:** READY `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa` (githubCommitSha 605aba0f8dd6, verified via Vercel connector) at https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app · **Next Q index:** Q30 (Q18 orchestrator; lanes Q19-Q22, Q24-Q29; Q23 independent reviewer lane E). Q12 was reserved for a reviewer but never ran; Q14-Q17 and `qa/run-20261206-*` do not exist (checked 6 Dec), so nothing to reuse from them.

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

| Q13 | Done (6 Dec) | `Claude QA \| Q13 \| Consolidated QA report` | integrate lanes #281/#280/#272; build `scripts/qa_report.py` (per-scenario HTML + Excel); README 0.9 report rules | branch qa/qa-report |

### Q18 chain (P28 style)
| # | Tag | Session title (exact) | Type (session / helper agent) | Parent | Branch | Purpose | State / next step |
|---|---|---|---|---|---|---|---|
| Q18 | **active** | `Active \| Q18 \| QA Orchestrator` | session | - | ccr-864109a0-wy4gpp (integration, PR into MM/development) | full QA cycle on 605aba0f: lanes, integration, review, report | running |
|   Q19 | active | `Claude QA \| Q19 \| Coach V1-V4` | helper agent | Q18 | qa/q18-lane-a | lane A1: login, Today shell/nav/tiles, needs-you, end of day (394) | running |
|   Q20 | active | `Claude QA \| Q20 \| Coach V5-V8` | helper agent | Q18 | qa/q18-lane-b | lane B1: families, roster, fees, UPI, receipts, reminders, packs (420) | **done**, merged into integration (efeeda48): 117 PASS, 2 FAIL, 302 NOT RUN; QA-DEF-2001..2008 |
|   Q21 | active | `Claude QA \| Q21 \| Parent app` | helper agent | Q18 | qa/q18-lane-c | lane C: Parent app + family isolation + PRD trace (397) | running |
|   Q22 | active | `Claude QA \| Q22 \| Cross-cutting` | helper agent | Q18 | qa/q18-lane-d | lane D1: accessibility, keyboard, usability, device (321) | **done**, merged (2aca72ad): 14 PASS, 96 FAIL, 211 NOT RUN; QA-DEF-2201..2212 |
|   Q24 | active | `Claude QA \| Q24 \| Coach growth and trials` | helper agent | Q18 | qa/q18-lane-b2 | lane B2: business, onboarding, provider, coach page, class share, trials (493) | running |
|   Q25 | active | `Claude QA \| Q25 \| Coach progress, reports, menu` | helper agent | Q18 | qa/q18-lane-b3 | lane B3: path, child card, reports, menu, staff, safety, support, export, push (490) | running |
|   Q26 | active | `Claude QA \| Q26 \| Coach classes and attendance` | helper agent | Q18 | qa/q18-lane-a2 | lane A2: classes, schedule, attendance, announcements, reminders (411) | running |
|   Q27 | active | `Claude QA \| Q27 \| Coach voice and media` | helper agent | Q18 | qa/q18-lane-a3 | lane A3: voice feedback, observations, media, check-ins (128) | running |
|   Q28 | active | `Claude QA \| Q28 \| Security and role isolation` | helper agent | Q18 | qa/q18-lane-s | lane S: authorization, security, privacy rows of all coach features (389) | running |
|   Q29 | active | `Claude QA \| Q29 \| Parity, responsive, performance` | helper agent | Q18 | qa/q18-lane-d2 | lane D2: prototype parity, visual, responsive, compatibility, performance (247) | running |
|   Q23 | planned | `Claude QA \| Q23 \| Independent reviewer` | helper agent | Q18 | none (read-only, report into Q18) | lane E, after A-D | waiting |

Closed (history in Git): Q1 to Q11, Q13.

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

## Q18 QA Orchestrator (6 Dec 2026)
**Target:** `MM/development` @ `605aba0f8dd605a63aef99edbc566c8ca751b9f1`; preview READY `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa` (githubCommitSha verified, Vercel connector) https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app; backend parentplus-dev (`zcgcnycnanqkbdlwojln`, config/public-client.json). Sandbox reach: preview HTTP 200, Supabase auth health 200 (curl, 6 Dec). Browser: Playwright headless, `/usr/bin/google-chrome --no-sandbox`. `SUPABASE_DEV_QA_SECRET_KEY` is a GitHub secret, not in this sandbox: write cleanup goes through `qa-hosted-write-journeys.yml` or app-level deletes.
**Decisions (routine, Q18):**
- Taken Q18 (free); header said next Q12 although Q13 had run: stale, corrected.
- Pack completeness: S_TRACE covers S-01..S-46, every trace id exists in the pack. 12 rows lacked preconditions/input/expected: filled in `docs/product/{coach-plus-restyle,pause-resume,trial-guards}/SCENARIOS.csv`; 110 recorded pack results archived to `testing/2026-12-06/Q18-orchestrator/pack-results-archived-before-rebuild.csv` (the report overlays them); pack rebuilt: 86 features, 3,690 scenarios, 0 rows missing preconditions, data, steps or expected.
- `npm run qa:ai:coverage`: 87 PRD sub-features, 60 traced to a feature folder, 27 (P1.1-P11.3 Parent side) traced only by the AI-drafted `parent-prd-trace` slug (242 rows), which the tool excludes by design. Counted as covered-by-draft; lane C refines them hands-on and marks ORACLE-MISSING where PRD + Aurora prototype do not settle a row.
- Lane split by `testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv` (disjoint). First cut A/B/C/D; re-cut the same day after the founder raised the branch cap to 20 and asked for rigorous, complete testing: A1 394, A2 411, A3 128, B1 420, B2 493, B3 490, C 397, D1 321, D2 247, S 389 (ten lanes, within the ten-active-children cap). Lanes write their own `testing/2026-12-06/Q18-<lane>/` folder and only their rows in the pack.
- Branch cap: rename to `Delete/...` refused (HTTP 403, gh api proxy). Merged and retirable: qa/ai-qa-automation, qa/coach-v1-v4, qa/coach-v5-v8, qa/cross-cutting, qa/parent-app, qa/qa-report, qa/test-pack-data. Unmerged stale: qa/consolidated-20261203, qa/reports, qa/hosted-journey-assertion-repair-20261204 (founder rename). Founder (6 Dec, chat): up to 20 branches allowed. Q18 opens 10 lane branches; integration rides on the session branch `ccr-864109a0-wy4gpp`, not a fifth qa/* branch.
- Nested sessions: run as helper agents (Agent tool) in clones `/home/claude/qa-q<n>`; no scheduler.
- Liveness: all ten lanes pushed real results within 30 minutes. 6 Dec ~06:00 UTC eight lanes stopped on the account usage limit (HTTP 429, reset 06:50 UTC); clones and pushed work intact. Resumed 09:33 UTC in two waves of four (Q19, Q21, Q28, Q26, then Q24, Q25, Q29, Q27) to stay under the limit, pushing every 15 minutes.
- Credential hygiene (6 Dec): lanes Q19, Q20, Q21, Q26 committed the password of their fictional parentplus-dev run accounts into run scripts (already pushed; no force-push, so history keeps them). Q18 rotated every affected working account to a random password stored nowhere (Q19 a1/b1/c1 by the lane, d2 by Q18; Q20 r1 coach/parent; Q21 six accounts; Q26 r1 coach) and replaced the literals in HEAD with env vars (`Q19/Q20/Q21/Q26_TEST_PASSWORD`). Old values verified refused (HTTP 400). No session tokens were committed. Fixture-spec credentials (`parent@example.test`) do not sign in on DEV. Leftover accounts are removed by the cleanup workflow.
- Integration: lane scenarios.csv conflicts are resolved row by row (keep the side that changed the row; if both, the stronger evidence). B1 + D1: 0 rows changed on both sides. `npm run check` on the integrated branch passed.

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
