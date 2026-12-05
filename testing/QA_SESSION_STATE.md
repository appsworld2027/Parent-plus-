Founder directive (5 Dec 2026 19:12 IST, outranks AGENTS.md per its section 2): QA threads and QA orchestration are kept entirely separate from the build orchestrator P28 and its P-numbered session chain.

# QA session state (Q chain, the one QA record)

**Updated:** 5 Dec 2026 · **Base:** `MM/development` @ caf32927 · **Next Q index:** Q3

## Sessions
| # | Tag | Session title | Purpose | Note |
|---|---|---|---|---|
| Q1 | **Active** | `Claude QA \| Q1 \| QA Orchestrator` | Root of QA chain; integrator, test pack, dashboard | scheduled run |

Planned lanes (not yet started, see Blockers): Q2 Coach V1-V4 journeys · Q3 Coach V5-V8 · Q4 Parent app + parent-prd-trace · Q5 cross-cutting (a11y, responsive, prototype parity, timing). Independent reviewer: a fresh Q session that ran none of the tests.

## QA branch tree (parent MM/development; cap 5 active)
| Branch | Owner | Purpose | Start SHA | State |
|---|---|---|---|---|
| qa/test-pack-data | Q1 | QA-DEF-001: TEST_DATA.csv for 5 features so build-test-pack runs | f005c57f | PR open |
| qa/ai-qa-automation | earlier | PR #249 PRD trace + Parent scenarios | - | open, unmerged |
| qa/hosted-journey-assertion-repair-20261204 | earlier | PR #156 journey assertions | - | open, unmerged |
| qa/consolidated-20261203 | earlier | no open PR | - | unmerged, stale |
| qa/reports | earlier | no open PR | - | unmerged |
| qa/vercel-preview-ensure | earlier | merged into MM/development | - | merged (not counted) |

Active count: 5 of 5 (cap reached).

## Gate / run register
| Date | Run | Target | Result | Evidence |
|---|---|---|---|---|
| 5 Dec | build-test-pack.py (before fix) | local | FAIL: coach-w1-families has no TEST_DATA.csv | this file |
| 5 Dec | pytest scripts/tests/test_build_test_pack.py (new test, before fix) | local | FAIL as expected | - |
| 5 Dec | same, after fix | local | 4 passed | - |
| 5 Dec | build-test-pack.py (after fix) | local | 85 features, 3090 scenarios, 3326 fixtures, all NOT RUN | testing/test-pack |
| 5 Dec | CI on PR #257 @ e4f0c71 | GitHub Actions | 7/8 green; foundation 638 passed, 1 failed = SS-06 (known base failure, unrelated: PR changes data/test files only) | run 47527132386 |
| - | Hosted browser journeys (Parent, Coach) | Vercel preview of MM/development | NOT RUN | - |

## Defect register (summary)
| ID | Sev | Summary | Status |
|---|---|---|---|
| QA-DEF-001 | S3 (tooling) | build-test-pack.py aborts: 5 Coach features lack TEST_DATA.csv | Fixed; PR #257 merged into MM/development (SS-06 known base red accepted as pre-existing) |
| BASE-CI | S2 | CI foundation red on SS-06, S-05 B1/B2b/B3/B4, S-37 T2 (known 5 Dec) | Not yet triaged |

## Blockers
- Lane branches: qa/* cap is 5 and all 5 slots are used. Q2-Q5 each need a branch. Unblock by merging #249 and #156 (needs green checks) and retiring qa/consolidated-20261203 and qa/reports (branch deletion needs founder authorisation per BRANCH_MANAGEMENT.md).

## Next actions
1. DONE run 2: #257 merged. Rebuild pack on MM/development when next lane lands.
2. Get #249 and #156 green and merged; then start Q2-Q5 lanes on freed slots.
3. Record the exact MM/development SHA, ensure a READY Vercel preview, run qa-hosted-headless.yml.
4. Triage BASE-CI failures.

## Q2 · Coach V1-V4 journeys (`Claude QA | Q2 | Coach V1-V4 journeys`, child of Q1)
**Branch:** `qa/coach-v1-v4` · parent `MM/development` · start SHA `caf329270f25c77017a1aaefa5944aa64fba4038` · purpose: real-browser QA of Coach Plus V1-V4 (sign-in, Today, classes, attendance, voice feedback) · destination: PR into `MM/development`. Uses the 1 free qa/* slot (now 5 of 5).
**Preview under test:** MM/development @ caf32927 (the Vercel preview SHA recorded by Q1; not re-verified from this sandbox, which cannot reach vercel.app).

Spec: `e2e/qa-hosted/coach-v1-v4.spec.ts` (fictional fixture transport; picked up by the hosted full-suite step of `qa-hosted-write-journeys.yml` via `playwright.config.ts` `e2e/**/*.spec.ts`). Screenshots `<test_id>--<step>.png` under `qa-results/q2-coach-v1-v4/screenshots/` (local run copied to `testing/2026-12-05/Q2-coach-v1-v4-local/`).

| Test ID | Journey | Local web build (Chromium, fixture transport), 5 Dec | Hosted preview |
|---|---|---|---|
| Q2-V1-001 | Sign-in lands on Today | PASS (screenshot Q2-V1-001--01-today) | NOT RUN |
| Q2-V1-002 | Wrong password stays on sign-in, no raw error | PASS | NOT RUN |
| Q2-V3-001 | Schedule -> class -> attendance, nobody pre-marked | PASS | NOT RUN |
| Q2-V3-002 | Mark 3, save once, saved state shown | PASS (mutation check: forcing saveCalls 2 makes it fail) | NOT RUN |
| Q2-V3-003 | Unmarked children named, nothing saved | PASS | NOT RUN |
| Q2-V2-001 | Voice: upload, review per-child notes, send in-app only, no wa.me | PASS | NOT RUN |
Command: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=<chromium> npx playwright test e2e/qa-hosted` → 6 passed (36.8 s).

**REGISTER.csv / workbooks:** not changed. S-rows for V1-V4 are owned by the P30 test-author lane with evidence folders from its own runs; a local fixture run of different tests is not evidence for those rows, and no hosted run exists yet.

**Defects**
| ID | Sev | Summary | Status |
|---|---|---|---|
| QA-DEF-201 | S3 | Today shows two "My week" cards: one stuck on "Loading your week...", one loaded (Q2-V1-001--01-today, local build). Prototype v4 Today has one. | Open, suspected; confirm on hosted preview. Not fixed: build-lane ownership unknown (docs/product/coach-build/BRANCH_REGISTER.md absent). |
| QA-DEF-202 | S4 (fixture?) | Today shows "Families could not load" on the fixture backend. Likely fixture gap, not product. | Open, needs hosted confirmation |

**Blocker for hosted run:** `qa-hosted-headless.yml` is not on MM/development (only on qa/* branches), so a push does not trigger it; `qa-hosted-write-journeys.yml` runs only on `[run-dev-qa]` or dispatch and checks out `testing/qa-runs/requests/hosted-write.json` `target_sha` (now c16fe2a). Next: after this PR merges, update the request file to the merge SHA and its READY preview deployment ID, then dispatch with `allow_dev_mutations=true`.

**A13 report (Q2, run 1):** Done: lane branch, 6 V1-V4 browser journeys with screenshots, all passing on a local build; 2 defects logged. Not done: hosted preview run (blocked as above), prototype pixel comparison (manual read only), register/workbook updates (no qualifying evidence). Status: IN PROGRESS.
