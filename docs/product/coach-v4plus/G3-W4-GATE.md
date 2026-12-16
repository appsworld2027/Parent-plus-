# G+3 "Long-term intelligence" gate: evidence pack (W4)

Status: AI-drafted 16 Dec 2026 by the independent G+3 reviewer (role Quinn/Rex), not separately approved. Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md), section "G+3 Long-term intelligence". The reviewer wrote no product code and edited no product file or SESSION_STATE.md (docs only; the integrator records the result). Shape follows [G2-W3-GATE.md](G2-W3-GATE.md).

## 1. In one paragraph (for the founder)
G+3 asks: can the coach's "what could I do next" tools (opportunities, free windows, growth simulator, milestones, next plan, feedback helpers) ever promise income, invent demand, show a child's data or fake an achievement? On root `v4plus/development` @ 97a54134 every criterion has executed evidence below, including mutation checks where the key guard was broken in a throwaway worktree and a test went red each time. **Verdict: G+3 PASSED**, with residuals (section 5): one definitional note on the 30-day rule, no browser journey for the Growth studio, simulator and feedback studio (they are proven reachable by static trace and mount component tests), and the usual NOT RUN items (hosted fire-tests, real devices).

## 2. Evidence run on root 97a54134
| Run | Result |
|---|---|
| `npm run check` (FULL: typecheck, unit, component, docs, V4 and V4+ registers) | **PASS**, exit 0 (unit 5478 passed + 2 expected fail in 488 files; component 1769 passed in 241 files; docs 0 problems, 1050 links; V4+ register OK: 173 rows, W4 37 of 37 Done) |
| 24 unit and 15 component test files cited by the 37 W4 register rows (`vitest run`, both configs) | **39 files, 523 tests passed, 0 failed** (299 unit + 224 component). All test paths and code paths in the 37 rows exist. |
| Extra: `possibilities-claims.test.ts` (137) and the five mount tests (growth, growth-card, studios, overview, schedule-change; 36) | all passed |
| V4+ Playwright, flag ON (`testing/v4plus/e2e/playwright.config.ts`) | **32 passed, 0 failed** |
| Playwright flag OFF (`e2e/acceptance` + `e2e/coach-page.spec.ts`) | **175 passed, 1 skipped** (pre-existing conditional skip), 0 failed |
| Mutation checks (section 4) | **9 of 9 went RED**, each restored afterwards (worktree under the scratchpad, never committed) |

## 3. Criteria
| # | G+3 criterion | Evidence on 97a54134 | Verdict |
|---|---|---|---|
| C1 | Opportunities are labelled "to consider" and never claim demand | `src/possibilities/opportunities.ts` sets `label: 'to consider'`; `copyClaimError` runs on every shown string (non-Latin digits, shared claim list for people counts, demand, praise, rating, urgency, English/Hindi/Hinglish and folded look-alikes, then unbacked numbers). Tests: `possibilities-claims.test.ts` (137), `possibilities-opportunities.test.ts` (rows 6.02-6.10), build-time pack lint over all packs, component `v4plus-growth-studio.test.tsx`. Mutations M1, M2 red. | PASS |
| C2 | Whole-fact guard: a backed value (coach's own fee) is allowed, an unbacked number or promise is not | "facts first, then claims" test (P147 round 3) in `possibilities-claims.test.ts`; M2 (unbacked-number check removed) turns 3 tests red; M1 (claim guard removed) turns 12 red. | PASS |
| C3 | Simulator labelled illustrative, inputs bounded, rupee formatting correct | `simulator.ts`: `label: 'illustrative'`, footer "Scenario calculation only. Not actual enrolments, income or profit.", `SIM_LIMITS` clamp and name adjusted inputs, `formatINR`; tests `possibilities-simulator.test.ts` (19), component `v4plus-growth-simulator.test.tsx`. Mutations M5 (bounds widened: 2 red), M6 (footer blank: 1 red). | PASS |
| C4 | Growth scenarios: honest ranges, labelled assumptions, no guarantee wording | Unknown learners and fee are labelled `assumption` with the note "Batches and class time come from your schedule. Learners per batch and fee are assumptions..." (test lines 105-109); one fixed fee range per fee list (max 3, `ignored` counted); no demand forecast ("hypothetical gross only"). Claim guard also covers simulator copy. | PASS |
| C5 | Saved scenarios owner-only | `possibilities-scenarios-db.test.ts` (PGlite, disposable): owner reads own, another coach cannot read, change, delete or save as owner; DB limits (20 scenarios, value checks). Mutation M9 (RLS `using (true)`) turns it RED. Service test `possibilities-scenarios-service.test.ts`. | PASS |
| C6 | Dismissed suggestions do not return for 30 days | Try This ideas marked "not relevant": `DISMISS_HIDE_DAYS = 30` (`src/teaching/preferences.ts`), `preferences-learning.test.ts`; mutation M8 (3 days) RED. Today discovery cards (incl. the 3.10 teaser): "Not now" 7 days, "Show fewer like this" 30 (row 3.13, `today-discovery.test.ts`). | PASS (see residual R1) |
| C7 | Next plan follows the last approved plan | `continuity.ts` `nextSuggestion` (rows 11.12, 13.09): same pack only, advances week/template after the last approved, roadmap continues from completed sessions; `continuity.test.ts` (12) and mount test. Mutation M7 RED. | PASS |
| C8 | Feedback chips follow the session objective and never leave the app | `feedback-chips.test.ts`, `feedback-assistant.test.ts`: chips outside the pack's `known` areas are dropped (fail closed), draft stays `status: 'draft'`, `requiresApproval: true`; other-child names warned (M4: 5 red). Static grep: no `wa.me`, WhatsApp, `Linking`, `Share`, `mailto` or `fetch` in `src/observations` chips/assistant/studio, `src/learning`, `src/possibilities`, `src/insights`; `home-practice.test.ts` asserts no WhatsApp and no other child. | PASS |
| C9 | Milestones only from real events | `milestones.ts` uses completed sessions already taught and parents actually connected, never projections or "x% to next". M3 (the `completed` filter removed) turns a test RED. Rows 5.07, 15.09. | PASS |
| C10 | No child data in W4 engines | Possibilities and insights take schedule, counts and pack data only; `namesOtherChild` uses the shared name key; report preview and parent preview show approved in-app items of that child only (`report-preview.test.ts`, `home-practice.test.ts`). | PASS |
| C11 | Static reachability: each W4 UI mounted from the app | Trace below (section 3.1). | PASS |
| C12 | Flag ON and OFF smoke | Flag ON 32/32, flag OFF 175 passed + 1 skipped (section 2). No flag-ON journey drives Growth, simulator, schedule-change or the feedback studio (residual R2). | PARTIAL (browser coverage of W4 screens) |
| C13 | Register honesty, sample of at least 12 of 37 rows | Section 3.2. | PASS |

### 3.1 Static reachability (App.tsx to screen)
- Today: `src/experience/TodayFeed.tsx` mounts `PossibilitiesTeaserCard` (3.10).
- `App.tsx` line 75/314 imports and renders `StudioHost` (Today screen, `studio` route); `src/space/mount/StudioMount.tsx` routes `growth` to `GrowthStudio` (6.01-6.10, with `FreeWindows`, `OpportunityCard`), `simulator` to `Simulator` (7.01-7.08), `scheduleChange` to `ScheduleChangeV4plus` (4.07, 4.10), `insights` to `CoachingOverview` (5.07-5.09, 15.09), `plan` and `roadmap` to `PlanStudio` and `RoadmapStudio` (11.12, 13.09). Entry from Schedule is `SpaceTimeEntry` (App.tsx, `setStudio({ kind: 'scheduleChange' })`); from Today by `open:possibilities`, `open:insights`.
- Feedback: `ObservationsScreen.tsx` (Post screen in App.tsx) mounts `FeedbackStudioMount`, which mounts `FeedbackStudio`, `ReportPreviewStudio`, `HomePracticeCard`, `WeeklyPlanCard`, `ParentPreviewCard` (14.02-14.08, 15.03).
- Roster: `App.tsx` passes `BatchTemplateTools`, `BatchTemplatePicker`, `BatchTemplateApplyList` into `RosterScreen` (15.08).
- Row 1.08 (preferences) feeds `rankByPreference` in Try This ranking (engine only, no screen).
- Mount component tests exist and pass: `v4plus-mount-growth`, `-growth-card`, `-studios`, `-overview`, `-schedule-change`.

### 3.2 Register honesty sample (all 37 rows checked for path existence; 14 sampled in depth)
All 37 rows: every `code_paths` and `test_paths` file exists, and every row id is cited by at least one cited test file. Depth sample (row, test that names it, result): 6.03/6.04/6.07 (`describe('6.03, 6.04, 6.07 pack programme ideas')`), 6.01 (`describe('6.01 unscheduled windows')`), 4.07 (`describe('4.07 replacement suggestions')`), 5.09 (`5.09 time-saving estimator`), 15.09/5.07 (`milestones from real events only`), 14.05 (`homePractice (14.05)`), 14.07 (`14.07 report preview`), 7.08 (`7.08 save scenario service` and DB), 1.08 (`preference learning (1.08)`), 13.09 (`the next roadmap continues from completed sessions`), 3.10 (`today-discovery` teaser order and position), 15.08 (batch-templates tests exist, ids cited by file). All 14 are honestly Done at unit/component level. Honesty note: Done means built, tested and mounted; none of the W4 rows has a browser journey or a hosted fire-test.

## 4. Mutation checks (throwaway worktree, never committed)
| ID | Break | Tests run | Result |
|---|---|---|---|
| M1 | claim guard returns null | claims + opportunities | 12 failed |
| M2 | unbacked-number check removed | claims + opportunities | 3 failed |
| M3 | milestones count non-completed classes | progressive-dashboard | 1 failed |
| M4 | `namesOtherChild` returns false | feedback-assistant, feedback-chips | 5 failed |
| M5 | simulator batch limit 20 to 2000 | possibilities-simulator | 2 failed |
| M6 | simulator footer blank | simulator + component | 1 failed |
| M7 | continuity ignores last approved | continuity | 1 failed |
| M8 | dismissal hide days 30 to 3 | preferences-learning | 1 failed |
| M9 | growth_scenarios RLS `using (true)` | scenarios-db | 1 failed |

## 5. Not run, residuals and risks
- **R1 (definition):** "dismissed suggestions do not return for 30 days" holds for Try This ideas (30) and "Show fewer" cards (30); "Not now" on Today discovery cards, including the 3.10 teaser, is 7 days by the earlier decision 3.13 (tested). Treated as met because the criterion's subject is suggestions; the founder may want teaser "Not now" at 30 days (one constant).
- **R2:** no Playwright journey reaches the Growth studio, simulator, schedule-change preview or feedback studio; evidence is mount component tests plus the static trace. A throwaway axe run on these screens was NOT RUN (needs an authenticated coach fixture beyond this gate's budget); axe on V4+ screens is a G+4 criterion.
- NOT RUN: hosted fire-tests on `parentplus-dev` (apply of the 202612141850 growth_scenarios candidate; the DB tests ran on PGlite), real devices, founder test rows for W4.
- Gate B5 (qualified-coach sign-off for high-risk packs) stays a launch blocker (G+5), not a G+3 criterion.

## 6. Verdict
**G+3: PASSED** (16 Dec 2026), on root 97a54134. All criteria PASS except C12, PARTIAL only for browser coverage of the W4 screens (residual R2), which the gate text does not require beyond flag on/off smoke. Blockers: none. Independence: reviewer wrote no product code; mutation worktree removed.
