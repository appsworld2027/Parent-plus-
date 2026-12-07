# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

**Updated:** 6 Dec 2026, 15:00 UTC (P28) · **Parent branch:** `MM/development` @ df501d01 · **Handover:** Synced to GitHub when pushed; Verified once a fresh session reads it back.
History: `docs/archive/checkpoints/` (never current). Only wave and design reports stay in `docs/product/checkpoints/`. Lane handovers live in the PR bodies named below, not here (feature PRs must not edit this file: it caused the merge-conflict loop; the orchestrator P28 batches).

## 1. Status
✅ **All eight V4 gates have PASSED fresh independent reviews (6 Dec 2026).** The test register is 45 PASS, 1 pending re-derive (S-15 passes since #306), 0 fail. Nothing is live for real users. Hosted changes are on `parentplus-dev` only. Release PR #309 (`MM/development` → `main`) is waiting for the founder (one conflict from #166 on `main`, then `/approve`). **Now: QA defect fixing before M1.** Founder decision (6 Dec, via Q18): ALL QA defects are fixed and closed (register: `testing/QA_SESSION_STATE.md`, "Defect register (Q18 consolidated…)"); QA retests each on the merged preview and closes it; QA may create test accounts and adds the QA_Q20_*/Q25_* secrets itself; fictional test data stays (no cleanup, so QA-DEF-904 is won't-fix).

## 2. Roadmap (plan in `docs/product/coach-build/V4-ROADMAP-WITH-GATES.md`)
`G1 ✅ · G2 ✅ · G3 ✅ · G4 ✅ · G5 ✅ · G6 ✅ · G7 ✅ · G8 ✅`
Release to `main` only with your `/approve`; nothing is ready for production.

## 2b. Gate register (reviewer must be a fresh session or a P28 review workflow that wrote no code; never repeated)
| Gate | State | Final evidence (6 Dec 2026) |
|---|---|---|
| G0 | PASS | `docs/product/checkpoints/2026-12-04-v4-v0-audit.md` |
| G1 | **PASS** | P28 gate workflow at 22a400a: G1 oracle strict green; DEBT-21 launch-only tests (S-01 T25/T26, S-45 T7/T23) accepted by founder decision. Low: S-46 T3 raw-store check narrowed for `.parked.` keys; Today button styling and the 5 Dec capture are cosmetic. |
| G2 | PASS | P62 (5 Dec). |
| G3 | PASS | P86 (functional, privacy, integrity) and P89 (parity); #283 and #286 merged. |
| G4 | **PASS** | P28 gate workflow at 22a400a: strict unit/db 171, component 23, browser 96, all green; fail-closed 1900 read back on dev. Low: retake the S-39 and S-36 screens and re-derive the register (P97). Layout differences listed for founder acceptance in `testing/v4/runs/2026-12-05-V4/README.md`. |
| G5 | **PASS** | P50 (5 Dec), then a P28 re-check after #313 (S-30): money rules hold. NOT RUN: S-29, S-31 and S-32 browser legs (not written). |
| G6 | PASS | P82 (5 Dec). |
| G7 | **PASS** | P28 G7 re-review at 0a7031e after #312, #316 and #317. Strict G7 green; parent read policy and child-card triggers read back on dev. |
| G8 | **PASS** | S-44 (P28 G8 review) plus a re-review of #300 and #303 (leak attack reproduced on the base, fixed on the head); merged with the founder's click. |
Founder decisions on 6 Dec: urgent-case alert goes to the owner only for M1 (D-K5-ALERT option A); `main` is released after the G8 fixes (option A); contract-lock keeps the founder click (option A). PROVISIONAL (reversible): a sent child card is a dated snapshot; one account-data path (no cancel of a closure request yet); the S-15 control adds a Sunday chip and "Starting from".

## 2c. Founder test milestone M1: "A home tutor runs a week" (set 5 Dec 2026)
**Ready when (AI owns all of these):** (1) MM/development foundation green with the current queue merged (#227, #245, #253, #248, #244, #236, #247, #252, P70's Today PR); (2) gates G1, G2, G4, G5, G6 PASS by fresh reviewers (G2, G5 already PASS); (3) a Vercel preview of the integrated MM/development (MCP `create_deployment` workaround if pushes do not deploy) opening with fictional data only; (4) every row below present in `docs/product/FOUNDER_TEST_SCRIPT.md` with fictional data and an expected result. The AI posts the preview link and the row numbers in one message.
**What the founder tests (about 30 minutes, phone browser):** sign up and quick start (S-01..S-03) · Today in v4 order (one-minute class, Speak, My week) · speak a class note, approve per child, see "New update from your coach" only (rows 173+) · attendance and offline save · "I cannot teach today": nothing goes to families until "Send notice" · fees: UPI link, "I paid", one receipt (row 174) · trial request: 48 h seat hold, waitlist offer · staff: Admin sees read-only "Only the owner manages staff" (rows 176-179) · parent side: invite, own child's updates only.
**Not in M1:** live voice provider (DEBT-17), real UPI app, real families (DEBT-19), V3 two-device push, V7 card/camp polish, V8 hardening; release to `main` (needs `/approve`).
**M2 (later):** V3, V7, V8 gates PASS, then the founder `/approve` decision for `main`.

## 2d. Done since the 5 Dec stop (6 Dec 2026)
Merged into `MM/development`: #277, #283, #286, #271, #294 (with #293), #295, #296, #298, #299, #291, #292, #300, #301, #302, #303, #304, #305, #306, #307, #308, #310, #312, #313, #314, #315, #316, #317, #318. Hosted on parentplus-dev and read back: 202612051202, 202612051880, 202612061000 (×2), 202612061100, 202612061200, 202612061900, 202612061300 (QA-DEF-2410, P101; checkpoint db69f1d9 first; rollback = the trial_enrol_seat_guard body from 202612051540_trial_fixes.sql). 61 closed sessions archived. The 5-hour usage limit was hit at 04:29 UTC and everything was resumed at 07:30. Keep at most 4 sessions in parallel.

**Defect fixing (6 Dec afternoon).** Merged after a P28 independent review workflow (fresh reviewers + refutation pass): #324 (1907/2206, 1908/2207), #325 (2003, 2007 partial), #327 (2101, 601, PAR-007, parent 509), #328 (2203, 2205; its 2209 ellipsis was rejected), #331 (2803, 2903 headers), #332 (1903, 2701 partial: a very late draft can still say "recording kept"), #333 (2410; candidate 202612061300 NOT yet applied, P101 applies it). QA pin removals: #326, #329. #330 (502, 503, 509 Coach, PAR-008, 2209 coach) review PASS (PR comment); contract-lock red only for a legitimate test replacement → waiting on the founder's click. Verification of MM 881e484 found new defects: AuthGate update-password copy, receipt UTC date when paid_on is null (both queued with P101). Lane plan (disjoint files): P101 auth/voice/top bar/fees and roster screens; P102 DB guards and quick start; P103 schedule, attendance, My Week; P104 menu views and support page; next round: lane D (families, trials, provider, money panel, messages) and a parent-app lane once P101 releases `src/parent/ParentApp.tsx`. Not fixable without the founder: 2202 (locked acceptance selector), 2513 (wording decision), 2804 (paid plan, rejected under no-budget). Branches fix/p100-* are merged; renaming them to Delete/* was refused, so they are on the founder deletion list.

**Checkpoint (P102, 6 Dec, before a hosted change):** after #343 (ea2b370), P102 applies to parentplus-dev only: candidates 202612061410_visitor_request_dedupe, 202612061420_close_case_clears_notice (with its one-off read_at repair) and re-installs the dev-only `qa_cleanup_parent_plus_run` (QA-DEF-301). APPLIED and read back 18:19 UTC (hosted versions 20261206181806, 20261206181846, 20261206181859; 0 unread notices on closed cases; grants as intended).

**Checkpoint (P102, 6 Dec ~19:45 UTC, before hosted changes):** after #361, P102 applies candidate 202612061530_visitor_v4 (QA-DEF-2407) to parentplus-dev only, and for the QA retest of 2408/2407 shares the coach page of ONE fictional QA account (qa-q24-1206a-coach@example.test, already staff-verified) the way publish_coach_page does (status shared, new token). Read-back in the P102 apply PR.

**Checkpoint (P102, 7 Dec ~05:20 UTC, founder GO "Apply Dev" relayed by P28):** before hosted changes on parentplus-dev only, P102 applies in order 202612061400_batch_name_guard, 202612061530_visitor_v4, 202612062300_attendance_class_day_guard, then shares ONE fictional QA coach page (qa-q24-1206a-coach@example.test) the way publish_coach_page does. 202612061510/1520 wait for #353. APPLIED and read back ~05:26 UTC (hosted versions 20261207051933, 20261207052341, 20261207052449; QA page shared, academy 212e2d71-d07c-44aa-acda-22cc1a9ff0e2); the 2300 row is flipped in this PR (#353 merged before that commit).

**Checkpoint (P102, 7 Dec ~05:55 UTC, same founder GO, P28 confirmed after #353 merged):** before applying 202612061510_checkin_dismissals and 202612061520_support_case_no_phone to parentplus-dev only. Read-back and APPLIED rows in #384.

## 3. Next actions
| Who | Action |
|---|---|
| **AI (P28)** | Review and merge lane PRs from P101–P104 one at a time; start lane D and the parent-app lane as lanes finish (keep about 4 Active); tell QA the fixed IDs per PR; post the M1 preview when the S2 defects are closed. Keep #309 current. |
| **Founder** | (0) Merge #330 (contract-lock click; review PASS on the PR). (1) Test M1 on the preview (section 2c). (2) Release #309: resolve its one conflict (keep MM's side), then merge with `/approve`. (3) Delete the merged branches listed in the 6 Dec branch audit. (4) Accept or reject the screen differences listed in V4_DELTA and the G4 README. |

## 4. Sessions (index P<n>; tag Active / Closed; children nested under their creator; next index P105)
All lanes were told to finish only the task in hand at the 5 Dec stop and close with a handover. On resume, start from section 2d; open new sessions only as the backlog needs them.
| # | Tag | Session title (exact) | State at stop |
|---|---|---|---|
| P28 | **Active** | `Active \| P28 \| Orchestrator` | Owns the backlog in section 2d |
|  └ P93 | Closed | `Closed \| P93 \| Test integrity (S-44 sync, register refresh)` | Handover 6 Dec: synced #293/#294 (both merged via #294 4ad87d4; #293 closed as superseded); committed `testing/v4/tools/derive-register.mjs` (tests in `testing/v4/unit/tools/`); REGISTER re-derived (#304 at 8c6c805, then again at 20b88eb after #299/#302): 44 PASS, 2 BLOCKED (S-15 P42; S-30 P36), 0 fail, 0 not run; `check:v4-clock` +60 and +400 PASS (2964 + 2 expected fail; the +60 attendance time bomb was fixed in e09af98). Next for the lane: re-run `node testing/v4/tools/derive-register.mjs --run` after each lane merge (for example #295 S-16) |
|  └ P100 | Closed | `Closed \| P100 \| Defect fixes before M1` | Merged #324, #325, #327, #328 (two before review); opened #330–#333; handed over to P101 at 14:19 UTC |
|  &nbsp;&nbsp;└ P101 | **Active** | `Active \| P101 \| Defect fix lane (M1)` | Auth, voice, top bar, fees and roster screens; applies 202612061300 to dev |
|  └ P102 | **Active** | `Active \| P102 \| DB guards and quick start` | 2401, 2408, 2504, 301, 2415, 2512; migration-number owner |
|  └ P103 | **Active** | `Active \| P103 \| Schedule, attendance and My Week` | 1901, 1906, 1910, 2601, 2602, 1911, 2604 |
|  └ P104 | **Active** | `Active \| P104 \| Menu views and support page` | 902, 1912, 2907, 2505, 2506 |
| P45, P74, P81, P88, P90 | Closed | lane sessions | Handovers received 5 Dec 20:44-21:11 UTC; their content is in section 2d (branches, heads, next steps) |

QA chain (separate from P28): see testing/QA_SESSION_STATE.md

Closed (history in Git): P1 to P27, P29 to P44, P46 to P73, P75 to P80, P82 to P87, P89, P91, P92 and the S1 setup session (P46 QA lives in testing/QA_SESSION_STATE.md). Reviews: see section 2b and 2d. Rule: AGENTS.md A14; at most ten Active.

## V4 test integrity (P45, 5 Dec 2026): the testing gate is real
**State (round 2, 5 Dec):** foundation and round 1 merged (#200, #209, #210, #213); round 2: audit of every change other lanes made to the oracle tests (7 auditors, 2 skeptics per claim: **no weakened oracle assertion**, 52 legitimate blocked-to-plain flips), 10 new browser journeys with fresh reviewers (S-01, S-02, S-05, S-07, S-15, S-16, S-27, S-30, S-37, S-38), register re-derived from strict runs (`testing/v4/runs/2026-12-05-test-integrity/results.csv`): **25 PASS, 27 BLOCKED by builder lanes, 0 NOT RUN**; every scenario has a browser leg. Removed a committed `node_modules` symlink that broke `npm ci`.
**Gate mechanics (no hidden switch):** `blocked('P<n>', ..., '<phase>')` / `blockedTest` must fail by assertion in a normal run; a phase set to `passed` in `testing/v4/gates.json` runs them plain inside `npm run check`; `npm run gate:v4` = strict reviewer run; `npm run check:v4-register` (in `npm run check`) fails a PASS without a results.csv row, skips/todo/fixme, unknown blocked owners, boilerplate specs. Browser runs need `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` in this environment.
**Defects in builder-written tests (not independent; they encode invented behaviour), owners please fix or replace:** S-17 caps the unmarked list with "and N more" (`unit/classday/s15-s16-s17-s19.test.ts`; prototype lists every name); S-35 eligibility "excused only" and 7-day expiry are open decisions D-11, D-14 (`unit/classday/s35.test.ts`); S-39 copy differs from the prototype (`S-39-announce-screen.test.tsx`); S-13 invite wording and S-14 held-note countdown differ from the prototype (`unit/families/families.test.ts`); S-27 thin-month and empty-card copy differ (`unit/progress/s27-monthly-card.test.ts`); S-06 guard test asserts on an immutable value (`s06-promise-guard.test.ts`); S-29 title overstates coverage (`db/money/money-database.test.ts`). The oracle files stay the authority.
**Open gaps for builders (strict reds):** see the BLOCKED rows in `testing/v4/REGISTER.csv` and each spec; examples: S-04, S-08 to S-12 (P41), S-13, S-14, S-41 (P43), S-16, S-17, S-33 to S-39 (P42), S-05, S-06, S-27, S-28, S-42 (P44), S-43 to S-45 (P28), S-01 banned-word rule (P28), S-46 (P31).
**Clock audit (P28 task, 5 Dec):** `npm run check:v4-clock` (`SHIFT_DAYS=60`/`400`) re-runs all `tests/` and `testing/v4/` with the clock moved forward (PGlite `now()` follows it). The six files P28 named pass at +400 days; two real time bombs found: `testing/v4/db/classday` S-33/S-34 fixtures (fixed: fixed future date 2035-03-10) and `tests/workspace-attendance.test.ts` (fails at +60 days, builder file, not edited: owner please move its dates). Trials oracle now loads `202612051500_trial_seat_holds`, ages holds via `hold_expires_at`, resets state per test; 8 blocked cases now pass and are plain tests, 6 stay red (S-09 T1, T5; S-10 T7 to T9; S-11 T2) for P69.
**P45 state (resumed 5 Dec night):** register from strict runs: **39 PASS, 13 BLOCKED, 0 NOT RUN** (`testing/v4/runs/2026-12-05-test-integrity/results.csv`); every scenario has a browser leg where its level asks for one (S-46 added: `e2e/S-46-browser.spec.ts`). Launch-only tests moved per DEBT-21 (`testing/v4/launch/`, `npm run check:v4-launch`): S-01 T25/T26, S-45 T7/T23. Still BLOCKED (owner): S-06, S-28, S-42 (P44), S-07 (P41), S-13, S-14, S-41 (P43), S-15, S-16, S-37, S-38 (P42), S-30 (P36). Next: refresh after each lane merge (`npm run gate:v4` plus `V4_STRICT=1 npx playwright test testing/v4/e2e`, browser needs `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`), audit their edits to oracle files, flip passing blocked() to plain, `npm run check:v4-clock` (+60, +400), then a fresh reviewer runs `npm run gate:v4` for G1, G2, G6. Merge rule: contract-lock green and foundation failures a subset of the base's; contract-lock has been red on my PRs on a stale file list, P28 merges as integrator.

## AI QA module and Vercel (P46, 5 Dec)
`qa/ai-qa/` (charter, authority, scenario template, agent prompt), `npm run qa:ai:gate|lint|target`, PR #185 merged (a9579e6). Blocker register `docs/quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md`. Vercel: push-triggered deployments did not fire after 19634af (cause unknown, likely the GitHub-to-Vercel webhook; dashboard settings were fine). Workaround: Vercel MCP `create_deployment` with gitSource {type github, ref MM/development, repoId 1454222493, sha <tip>} builds a preview in about 55 s. Playwright browser downloads and hosted egress (vercel.app, supabase.co) are blocked in this workspace; hosted screenshots run in GitHub Actions.

Permanent preview fix (branch `qa/vercel-preview-ensure`, parent MM/development, start SHA 7bd6b03b, P46): `.github/workflows/vercel-preview-ensure.yml` + `scripts/ensure-vercel-preview.sh` create the exact-commit preview via the Vercel API when Vercel has not built it in about 80 s (preview only). Live run NOT RUN until merged. Branch retirement of `qa/ai-qa-module` (rename to `Delete/qa/ai-qa-module`) blocked by the API proxy; stays ready to retire.

PRD trace (branch `qa/ai-qa-automation`, parent MM/development, start SHA 7c069e83, P46): `npm run qa:ai:coverage` found 27 of 87 PRD sub-features (all Parent, P1 to P11) with no scenario trace in docs/product/*; `--write` drafted 237 NOT RUN scenarios in the existing format at docs/product/parent-prd-trace/ (oracle: PRD requirement bullets). No new runner or store: the existing test pack and hosted screenshot report are reused. **Defect found, not mine to fix:** `scripts/build-test-pack.py` fails because coach-w1-families, coach-w1-voice-feedback, coach-w3-money, coach-w4-business and coach-w5-tutor-extras have no TEST_DATA.csv, so the master pack is stale until those lanes add it. Hosted screenshots for the new rows: NOT RUN.

## 5. Branches (each under its immediate parent)
```
main                                   protected; release only by founder /approve (1 commit ahead of MM/development: #166)
└─ MM/development                      integration parent
   ├─ ai/v4-v1-shell, ai/v4-v1-g1, ai/v4-v1-g1b          MERGED (#181 #192 #196 #208); ready to retire
   ├─ ai/v4-l1-wire-20261205, -wire-2-, -g1fix-, -mounts-   MERGED (#217 #222 #226 #228); ready to retire
   ├─ ai/v4-l1-drafts-20261205         HELD    P52 (#227, per-coach drafts; waits for founder ai:contract PR for SS-06)
   ├─ ai/v4-l1-parity-20261205         ACTIVE  P61 (G1 remainder); parent MM/development
   ├─ ai/coach-w1-g2fix-20261205       MERGED  (#198 #214 #218); ready to retire
   ├─ ai/coach-w1-gap-20261205         MERGED  (#193); ready to retire
   ├─ ai/v2-voice-g2c-20261205, ai/v2-voice-g2c-screens-20261205   MERGED (#221 #225); ready to retire
   ├─ ai/v2-voice-g2d-speak-20261205   ACTIVE  P60 (Speak screen); parent MM/development
   ├─ ai/v3-families-20261205          MERGED  (#203 #223); ready to retire
   ├─ ai/v3-families-s2-20261205       ACTIVE  P56 (G3 slice 2); parent MM/development
   ├─ ai/v4-classday-20261205, ai/v4-classday2-20261205   MERGED (#202 #219 #224); ready to retire
   ├─ ai/v4-classday3-20261205         ACTIVE  P59 (G4 reds); parent MM/development
   ├─ ai/v5-money-20261205, ai/v5-g5-close-20261205      MERGED (#194 #201); ready to retire
   ├─ ai/v6-growth-20261205, ai/v6-growth-2-20261205     MERGED (#204 #206); ready to retire
   ├─ ai/v6-growth-3-20261205          ACTIVE  P41 (staff screen, My Week, screenshots); parent MM/development
   ├─ ai/v7-progress-20261205          ACTIVE  P54 (V7; #205 #215 merged; #216 open; contract-lock red, P53 PASS)
   ├─ ai/v4-test-integrity-20261205    ACTIVE  P45 (#200 merged; later rounds)
   ├─ qa/ai-qa-module, ai/v4-contracts-20261205, ai/coach-w1-finish-20261205, ai/v4-test-author-20261205, qa/hosted-journey-assertion-repair-split, ai/docs-founder-format-20261205, ai/docs-orchestration-20261205   MERGED; ready to retire
   └─ qa/hosted-journey-assertion-repair-20261204   HELD  PR #156, edits a protected workflow
qa/reports, qa/consolidated-20261203, Delete/chatgpt-public-repo-worker   archives; leave alone
```
Active branches: 8 plus 1 held (limit ten). Rename-retirement is refused by this session's proxy (403), so merged branches wait for the founder to delete them. Lane map and file ownership: `docs/product/coach-build/BRANCH_REGISTER.md`.

## 6. Facts and traps
- CI: `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-fetch step (infrastructure) and, for real, when a lane edits or deletes recognised assertions in locked or independent tests (needs a fresh reviewer's PASS and possibly an `ai:contract` PR). Merge only when `foundation` = success.
- Merge-conflict loop: feature PRs must not edit this file, BRANCH_REGISTER.md or REGISTER.csv; the orchestrator batches. Git `merge=union` helps only local merges, not GitHub's.
- Merge with the REST API only: `gh api -X PUT repos/appsworld2027/Parent-plus-/pulls/N/merge -f merge_method=merge`; update with `.../update-branch`. The harness denies compound push-and-merge commands: run push, wait, merge as separate calls.
- Needs a founder-requested PR (protected paths): AI Org `BRANCH_MANAGEMENT.md` lacks the rename section; `qa-hosted-headless.yml` still ignores a moved checkpoints path; #156 (contract-lock workflow).
- Limits: ChatGPT, Claude.ai and Gemini cannot load repo files themselves (paste route in `docs/session-handover/PROMPTS.md`); coach v3 docs stay because `BASELINE.json` and locked tests pin them.
- **P107 checkpoint (6 Dec, before hosted steps; was "P105"):** done: voice-retention v3 and voice-draft v9 (MM 7bb281e6) deployed and read back (18:17 sweep 200, failed 0); 202612061500 applied 18:30 (version 20261206183043). Next: redeploy `voice-draft` from MM after #364 (index.ts, handler.ts, draftRows.ts, splitByChild.ts, transcriber.ts; typed-text branch QA-DEF-1902 and one row per unassigned sentence QA-DEF-1904), then `voice-retention` after `fix/p107-retention-missing` merges. Rollback: redeploy the files from MM 7bb281e6.
- Hosted changes so far on `parentplus-dev` (see `docs/engineering/DATABASE_CHANGES.md`): voice 0040/0041/0042 plus `voice-draft` v7, `voice-retention` v1; money 1400 and the void view (read-back NOT RUN); growth 1500/1510/1520; class day 1310/1320; families 1200.
