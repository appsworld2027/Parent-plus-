Founder directive (5 Dec 2026 19:12 IST, outranks AGENTS.md per its section 2): QA threads and QA orchestration are kept entirely separate from the build orchestrator P28 and its P-numbered session chain.

# QA session state (Q chain, the one QA record)

**Updated:** 5 Dec 2026 · **Base:** `MM/development` @ f005c57f · **Next Q index:** Q2

## Sessions
| # | Tag | Session title | Purpose | Note |
|---|---|---|---|---|
| Q1 | **Active** | `Claude QA \| Q1 \| QA Orchestrator` | Root of QA chain; integrator, test pack, dashboard | scheduled run |
| Q5 | **Active** | `Claude QA \| Q5 \| Cross-cutting` | a11y, responsive, prototype parity, timing; BASE-CI triage | child of Q1; scheduled run 5 Dec |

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
| qa/cross-cutting | Q5 | Cross-cutting a11y/responsive/parity/timing spec + PROTOTYPE_PARITY.md + BASE-CI triage. Parent: MM/development. Destination: MM/development via one PR | caf32927 | PR open |

Active count: 5 of 5. Q5 took the slot of qa/test-pack-data, whose PR #257 is merged (branch kept; deletion needs founder authorisation).

## Gate / run register
| Date | Run | Target | Result | Evidence |
|---|---|---|---|---|
| 5 Dec | build-test-pack.py (before fix) | local | FAIL: coach-w1-families has no TEST_DATA.csv | this file |
| 5 Dec | pytest scripts/tests/test_build_test_pack.py (new test, before fix) | local | FAIL as expected | - |
| 5 Dec | same, after fix | local | 4 passed | - |
| 5 Dec | build-test-pack.py (after fix) | local | 85 features, 3090 scenarios, 3326 fixtures, all NOT RUN | testing/test-pack |
| 5 Dec | CI on PR #257 @ e4f0c71 | GitHub Actions | 7/8 green; foundation 638 passed, 1 failed = SS-06 (known base failure, unrelated: PR changes data/test files only) | run 47527132386 |
| - | Hosted browser journeys (Parent, Coach) | Vercel preview of MM/development | NOT RUN | - |
| 5 Dec | Q5 cross-cutting spec, 11 screens x 4 sizes + keyboard (local Chromium, fixture data) | caf32927 local | 11/12 tests ran to completion first pass; harness fixed; Parent Home/Explore unreachable at 1280x800 = QA-DEF-502 | testing/qa-x5/ |
| 5 Dec | Same spec against Vercel preview | qa-hosted-headless.yml after merge | NOT RUN (sandbox cannot reach vercel.app) | - |

## Defect register (summary)
| ID | Sev | Summary | Status |
|---|---|---|---|
| QA-DEF-001 | S3 (tooling) | build-test-pack.py aborts: 5 Coach features lack TEST_DATA.csv | Fixed; PR #257 merged into MM/development (SS-06 known base red accepted as pre-existing) |
| BASE-CI | S2 | CI foundation red on SS-06, S-05 B1/B2b/B3/B4, S-37 T2 (known 5 Dec) | Triaged by Q5: only SS-06 still fails at caf32927 (= QA-DEF-501). S-05 B1/B2b/B3/B4 and S-37 T2 failed only in run 47520239781 and pass in the 5 later runs (fixed on base). S-16 B1/B2 failed once each (runs 47523326824, 47524634389) then passed: flaky, watch |
| QA-DEF-501 | S2 | SS-06 (v4 S-46 T6): when a different coach signs in, `src/auth/AuthProvider.tsx` (effect "Unsent drafts belong to one coach", ~line 128) still **deletes** the first coach's attendance and observation drafts. The locked contract (8f884bd) requires parking them under `.parked.<owner>` keys for 7 days and handing them back on that coach's next sign-in. No parking code exists in `src/`. Product defect; build lane to fix; acceptance test unchanged | Open |
| QA-DEF-502 | S2 | Parent: at 1280x800 the Add child dialog's "Save child" button is at y≈847, outside the viewport, and the dialog does not scroll, so a first child cannot be saved (fine at 1280x1000, 768x1024, 390, 360) | Open; evidence testing/qa-x5/screenshots/QA-DEF-502--save-child-offscreen-1280x800.png |
| QA-DEF-503 | S2 (a11y) | axe `aria-required-children` (critical): Parent child selector `tablist` contains a plain button ("Add a child") that is not a tab, on Parent Home and Explore at all sizes | Open |
| QA-DEF-504 | S3 (a11y) | axe `label-content-name-mismatch` (serious): controls whose accessible name does not contain their visible text, on Coach Today (3-4 nodes), Schedule (1), Students (1), Parent Home (4), Explore (3) | Open |
| QA-DEF-505 | S3 | Floating "⚡" button overlaps the first bottom tab label (Today / Home) on Coach and Parent; not in prototypes | Open |
| QA-DEF-506 | S3 | "My week · Loading your week…" card above the title on Coach Schedule/Students/Fees/Post; not in prototype; stays loading under fixture data (confirm on hosted run) | Open |
| QA-DEF-507 | S3 | Coach Fees month chips show Nov · Dec · Jan (future month) vs prototype's two past months + current | Open |
| QA-DEF-508 | S3 | Coach Post layout and subtitle differ from v4 (draft card + Speak feedback first; WhatsApp subtitle vs "Nothing reaches a parent until you review…") | Open |

## Blockers
- Lane branches: qa/* cap is 5 and all 5 slots are used. Q2-Q5 each need a branch. Unblock by merging #249 and #156 (needs green checks) and retiring qa/consolidated-20261203 and qa/reports (branch deletion needs founder authorisation per BRANCH_MANAGEMENT.md).

## Next actions
1. DONE run 2: #257 merged. Rebuild pack on MM/development when next lane lands.
2. Get #249 and #156 green and merged; then start Q2-Q5 lanes on freed slots.
3. Record the exact MM/development SHA, ensure a READY Vercel preview, run qa-hosted-headless.yml.
4. Triage BASE-CI failures.

## Q5 A13 report (5 Dec 2026, cross-cutting)
- **Done:** `e2e/qa-hosted/cross-cutting.spec.ts` (11 main screens x 360x640, 390x844, 768x1024, 1280x800: axe WCAG 2.1 AA, horizontal overflow, unlabeled controls, small targets, load time; keyboard order on sign-in). Wired into `qa/hosted/playwright.config.ts`, so `qa-hosted-headless.yml` runs it against the preview (no workflow edit). Excluded from default `test:e2e`. Records findings; fails only if a screen is unreachable at every size.
- **Ran (local Chromium, fixture data, caf32927):** 42 of 44 screen x size audits completed; 2 unreachable = QA-DEF-502. Contrast: no `color-contrast` violations. No horizontal overflow at any size. No unlabeled controls. Keyboard: sign-in fully Tab-operable with visible focus.
- **Timing (local dev server, not production):** sign-in/signup 0.7-1.0 s; Coach tabs 1.2-1.8 s after login; Parent Home 1.5-1.8 s, Explore 1.8-2.6 s. First cold load 14.8 s (dev bundler compile, not representative). Hosted timing NOT RUN.
- **Parity:** `testing/PROTOTYPE_PARITY.md` (7 Coach + 2 Parent screens).
- **BASE-CI triage:** see BASE-CI and QA-DEF-501 above.
- **Not run:** hosted preview (sandbox blocked), deeper screens (Menu, Settings, Trials, Staff, Reports, Path, Parent Week/Together), screen readers, real devices. Independent review: pending (a fresh Q session).
- **Test check:** the spec's detection was shown by the 1280x800 Parent journey failing (control: same journey passes at 1280x1000).
