Founder directive (5 Dec 2026 19:12 IST, outranks AGENTS.md per its section 2): QA threads and QA orchestration are kept entirely separate from the build orchestrator P28 and its P-numbered session chain.

# QA session state (Q chain, the one QA record)

**Updated:** 5 Dec 2026 · **Base:** `MM/development` @ f005c57f · **Next Q index:** Q2

## Sessions
| # | Tag | Session title | Purpose | Note |
|---|---|---|---|---|
| Q1 | **Active** | `Claude QA \| Q1 \| QA Orchestrator` | Root of QA chain; integrator, test pack, dashboard | scheduled run |

Planned lanes (not yet started, see Blockers): Q2 Coach V1-V4 journeys · Q3 Coach V5-V8 · Q4 Parent app + parent-prd-trace · Q5 cross-cutting (a11y, responsive, prototype parity, timing). Independent reviewer: a fresh Q session that ran none of the tests.

## QA branch tree (parent MM/development; cap 5 active)
| Branch | Owner | Purpose | Start SHA | State |
|---|---|---|---|---|
| qa/test-pack-data | Q1 | QA-DEF-001 fix (PR #257 merged 5 Dec 14:02 UTC); now carries QA record updates | f005c57f | merged; reused for QA record |
| qa/ai-qa-automation | earlier | PR #249 PRD trace + Parent scenarios | - | open, unmerged |
| qa/hosted-journey-assertion-repair-20261204 | earlier | PR #156 journey assertions | - | open, unmerged |
| qa/consolidated-20261203 | earlier | no open PR | - | unmerged, stale |
| qa/reports | earlier | no open PR | - | unmerged |
| qa/vercel-preview-ensure | earlier | merged into MM/development | - | merged (not counted) |

Active count: 4 of 5 unmerged after #257 merged (1 slot free).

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
| BASE-CI | S2 | CI foundation red on SS-06, S-05 B1/B2b/B3/B4, S-37 T2 (known 5 Dec) | SS-06 still red on #257 run 47527132386 (parked drafts 0 at login-session-stability.spec.ts:216); not caused by #257 (data/docs only); root cause not yet traced |

## Blockers
- Lane branches: qa/* cap is 5 and all 5 slots are used. Q2-Q5 each need a branch. Unblock by merging #249 and #156 (needs green checks) and retiring qa/consolidated-20261203 and qa/reports (branch deletion needs founder authorisation per BRANCH_MANAGEMENT.md).

## Next actions
1. DONE run 2: #257 merged. Rebuild pack on MM/development when next lane lands.
2. Get #249 and #156 green and merged; then start Q2-Q5 lanes on freed slots.
3. Record the exact MM/development SHA, ensure a READY Vercel preview, run qa-hosted-headless.yml.
4. Triage BASE-CI failures.
