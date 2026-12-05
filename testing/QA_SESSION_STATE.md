Founder directive (5 Dec 2026 19:12 IST, outranks AGENTS.md per its section 2): QA threads and QA orchestration are kept entirely separate from the build orchestrator P28 and its P-numbered session chain.

# QA session state (Q chain, the one QA record)

**Updated:** 5 Dec 2026 · **Base:** `MM/development` @ f005c57f · **Next Q index:** Q2

## Sessions
| # | Tag | Session title | Purpose | Note |
|---|---|---|---|---|
| Q1 | **Active** | `Claude QA \| Q1 \| QA Orchestrator` | Root of QA chain; integrator, test pack, dashboard | scheduled run |
| Q3 | **Active** | `Claude QA \| Q3 \| Coach V5-V8 journeys` | Hosted browser journeys V5-V8 (families, fees/UPI, growth, progress, reports) | child of Q1, scheduled run |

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

## Q3 · Coach V5-V8 journeys (5 Dec 2026)
- Branch `qa/coach-v5-v8` · parent `MM/development` · start SHA caf32927 · purpose: hosted Playwright journeys for V5-V8 · destination MM/development by PR. Note: qa/* cap (5) was already full; lane started on the orchestrator's assignment.
- Specs: 9 journeys appended to `qa/hosted/write-journeys.spec.ts` (runs in `qa-hosted-write-journeys.yml`, run-scoped fictional data, parentplus-dev). Expected results taken from prototype v4 views before any run.
- Allowed read RPCs added: get_coach_families, fee_reconciliation, get_fee_payment_target, get_coach_teaching_path.

| Test id | Feature | Status | Evidence |
|---|---|---|---|
| coach-v5-families-X-001 | Families connected | NOT RUN (awaiting hosted run) | - |
| coach-v5-upi-X-001 | UPI id validation (negative) | NOT RUN | - |
| coach-v5-upi-X-002 | Save UPI, survives reload | BLOCKED by QA-DEF-301 | spec held |
| coach-v5-recon-X-001 | Reconciliation | NOT RUN | - |
| coach-v6-growth-X-001 | New in v3 menu entries | NOT RUN | - |
| coach-v6-classpage-X-001 | My Class Page | NOT RUN | - |
| coach-v6-feetypes-X-001 | Packs, terms and camps | NOT RUN | - |
| coach-v7-paths-X-001 | My Teaching Path page | NOT RUN | - |
| coach-v7-cards-X-001 | Child cards page | NOT RUN | - |
| coach-v8-reports-X-001 | Reports | NOT RUN | - |

Defects
| ID | Sev | Summary | Status |
|---|---|---|---|
| QA-DEF-301 | S2 (test tooling) | Hosted `qa_cleanup_parent_plus_run` does not delete `academy_payment_settings` or `fee_plan_versions` (FK to academies, no cascade; verified with pg_get_functiondef on parentplus-dev 5 Dec). Any QA run that saves UPI details or a fee plan version would fail cleanup. | Open; fix = additive update to the cleanup RPC |
| QA-DEF-302 | S3 (suspected, prototype parity) | Code routes menu rows My Teaching Path and Child cards to Students, My Class Page to Listing, Packs/terms/camps to Fees (`src/ui/menuRows.ts`), while prototype v4 has dedicated views. Hosted tests v6-classpage, v6-feetypes, v7-paths, v7-cards will confirm or clear it. | Suspected, needs hosted evidence |

A13 report (Q3): 9 journeys written and listed (playwright --list OK, tsc clean); 0 run on the hosted preview from this sandbox (vercel.app unreachable); results arrive via qa-hosted-write-journeys.yml after merge. REGISTER.csv and workbooks not changed: no evidence yet, so no PASS/FAIL can be written.
