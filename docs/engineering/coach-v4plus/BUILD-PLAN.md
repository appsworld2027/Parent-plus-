# Coach Plus V4+ — Build plan (the file Claude Code executes)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../../product/coach-v6/README.md](../../product/coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status: AI-drafted 13 Dec 2026, an approved plan for execution under AGENTS.md A5 (wave files are approved plans; do not re-plan). Read first: AGENTS.md, `docs/product/SESSION_STATE.md` (V4+ section), [ARCHITECTURE.md](ARCHITECTURE.md), the module rows in [03-MODULE-SPECS.md](../../product/coach-v4plus/03-MODULE-SPECS.md).

## 1. How every task runs
0. Pick the task from [REQUIREMENTS-REGISTER.csv](../../product/coach-v4plus/REQUIREMENTS-REGISTER.csv) (status `To do` or `Partial`, wave = current); update those rows' status and paths in the same PR as the code (`npm run check:v4plus-register` enforces the register and the "IDs:" line of each wave below).
1. Branch from current `v4plus/development` as `v4plus/w<N>-<short>`; record it in `docs/product/coach-build/BRANCH_REGISTER.md` (lane L9).
2. Write the failing test named in the task; run it; see it fail for the right reason.
3. Implement the smallest change; run the test; then `npm run check`.
4. Component tests for UI; Playwright spec in `testing/v4plus/e2e/` for journeys (flag on).
5. PR into `v4plus/development`; fresh independent reviewer checks the diff against the acceptance rows; merge; re-run `npm run check` on the root; update `docs/product/SESSION_STATE.md` V4+ section.
6. Status words: PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN.

## 2. Waves
### W0 — Foundations engines (P0) · branch `v4plus/w0-foundation`
| Task | Files (owned) | Tests | Done when |
|---|---|---|---|
| W0.1 Docs set | `docs/product/coach-v4plus/**`, `docs/engineering/coach-v4plus/**` | `npm run check:docs` | 0 problems |
| W0.2 Pack types, registry, guards | `src/curriculum/types.ts`, `registry.ts`, `guards.ts` | `tests/v4plus/expertise-packs.test.ts` | guards reject banned words, contact, unsafe physical activity |
| W0.3 Launch packs | `src/curriculum/packs/{drawing,phonetics,gymnastics,general}.ts` | same | each pack passes all guards and minimum content |
| W0.4 Classifier | `src/curriculum/classify.ts` | `tests/v4plus/expertise-classifier.test.ts` (≥ 40 cases) | 1.02–1.04 |
| W0.5 Persona derivation | `src/persona/derive.ts` | `tests/v4plus/persona.test.ts` | 1.01, 1.05, 1.06 |
| W0.6 Weekly pattern + schedule observations | `src/insights/pattern.ts`, `schedule.ts` | `tests/v4plus/schedule-insights.test.ts` | 4.01–4.06, 4.08, 4.09, 4.11 |
| W0.7 Glance | `src/insights/glance.ts` | `tests/v4plus/glance.test.ts` | 5.01–5.04 incl. 9 / 39 / 468 |
| W0.8 Next session | `src/teaching/nextSession.ts` | `tests/v4plus/next-session.test.ts` | 11.01 |
| W0.10 Module boundary guard | `tests/v4plus/module-boundaries.test.ts` | same | V4+ modules import each other only through `index.ts`/`types.ts`; engines import no supabase/React |
| W0.9 Persona migration (candidate) | `supabase/candidates/20261213_1800_coach_persona.sql` | `tests/v4plus/coach-persona-db.test.ts` (PGlite) | owner-only RLS proven; anon denied |

IDs: 1.01, 1.02, 1.03, 1.04, 1.06, 4.01, 4.02, 4.03, 4.04, 4.05, 4.06, 4.09, 4.11, 5.01, 5.02, 5.03, 5.04, 11.01, 14.01, 16.12 (W0 total 20, all Done; status per ID in [REQUIREMENTS-REGISTER.csv](../../product/coach-v4plus/REQUIREMENTS-REGISTER.csv))
Moved on review (14 Dec): 4.08 → W2.16 (the national holidays list is not wired into schedule observations yet).

### W0 review follow-ups (carry into W1, from the independent review of PR #438)
Decide and test: an `admin` role with staff → coach type (spec 1.05 says owner only); a fortnightly batch that alternates weekdays counts as one class a week in the glance; holiday conflicts beyond the 28-day window (look 90 days ahead); qualified-coach review of the gymnastics pack before G+1.
Status (P124, 13 Dec): first three DONE in W1 (D-V4P-14, D-V4P-15; `tests/v4plus/w0-followups.test.ts`). Gymnastics review OPEN: needs a qualified human coach; it gates G+1, not building.

### W1 — Aha moment engines (P1) · branch `v4plus/w1-teaching`
W1.1 Planner (`src/teaching/planner.ts`, 11.02–11.09, 11.11) · W1.2 Try This (`tryThis.ts`, 12.01–12.08) · W1.3 Roadmap (`roadmap.ts`, 13.01–13.07) · W1.4 Theme and hero copy (`src/identity/theme.ts`, `copy.ts`, 2.01, 2.04–2.07, 2.10, contrast test) · W1.5 Dynamic Experience Engine (`src/experience/`: `context.ts` CoachContext with provenance and lifecycle, `registry.ts` card definitions, `decide.ts` eligibility/relevance/priority/frequency, `compose.ts`, `events.ts`; 3.01–3.14 incl. operational priority, dismissals, independent card failure) · W1.6 Flag (`src/space/flag.ts`).
APIs built in W1 (for W2): `buildPlan`, `editStage`, `reusePlan`, `addActivityToPlan`, `pickTryThis`, `markIdea`, `savedIdeas`, `buildRoadmap`, `editRoadmap`, `planForRoadmapSession` (`src/teaching`); `themeFor`, `themePreview`, `heroCopy`, `illustrationKey`, `contrastRatio` (`src/identity`); `buildContext`, `composeFeed`, `decide`, `dismissCard`, `CARD_REGISTRY`, `createEventBus` (`src/experience`); `personalisedSpaceEnabled` (`src/space`). W2 renders `Feed` cards and wires services (persona, saved items, plans, NeedsYou counts into `operational`).
IDs: 2.05, 2.07, 3.11, 3.12, 11.02, 11.03, 11.04, 11.05, 11.06, 11.07, 12.01, 12.03, 12.04, 12.05, 13.01, 13.02, 13.03, 13.04, 13.06, 16.04 (W1 total 20, all Done at engine level in the register)
Moved on review (14 Dec): 11.08 and 16.03 → W2.16 (`groupSize` unused and untested; pack and freshness not shown to change the recommendation score).

### W2 — Aha moment UI (P1) · branch `v4plus/w2-today`
UI reference: compare every screen with the V4+ prototype `docs/product/coach-v4plus/prototype/coach-plus-prototype-v4plus.html` (same copy, states, order and personalisation); record any difference in the PR.
W2.1 Avatar library (`src/identity/avatars/*.tsx`, 3 styles × launch props) · W2.2 `PersonalHero`, `NextClassCard`, `TryThisCard`, `RoadmapTeaser`, `PageTeaser`, `GlanceCard`, `ObservationsCard` (`src/experience/`) · W2.3 Mount in `TodayTop.tsx` behind the flag · W2.4 Studios: plan screen, Try This screen, roadmap screen, insights screen (`src/space/`) · W2.5 Persona settings (1.10, 2.08) · W2.6 Services: persona, saved items, session plans (+ migrations 1810, 1820) · W2.7 Teaching path bridge (13.08) · W2.8 Page draft prefill (8.01, 8.04, 8.10, 8.11) · W2.9 Playwright `testing/v4plus/e2e/first-batch-aha.spec.ts` for Ananya, Neha, Arjun · W2.10 M15 audit row per item.
Added 13 Dec from [MODULE-CONTRACTS.md](MODULE-CONTRACTS.md) (each test-first; process in [AI-BUILD-LOOP.md](AI-BUILD-LOOP.md)):
| Task | Files (owned) | Tests | Done when |
|---|---|---|---|
| W2.11 Module contracts | `src/curriculum/resolve.ts` (`resolveCurriculum`, exported from `index.ts`); new event types in `src/experience/events.ts` (`RosterChanged`, `RoadmapApproved`, `PlanApproved`, `FeedbackApproved`, `CurriculumUpdateAccepted`, ids only); `src/experience/pipelines.ts` (`runFirstValue`); `curriculum_version` stored with the approved teaching path (W2.7 bridge) | `tests/v4plus/contracts/{curriculum,teaching,experience,identity,persona}.contract.test.ts` (import only `index.ts`); `tests/v4plus/pipeline-first-value.test.ts` | contracts in MODULE-CONTRACTS section 2 hold; `missing` names absent inputs; an approved assignment keeps its version until the coach accepts an update; a failing optional stage never fails the batch save; running Pipeline A twice gives the same result |
| W2.12 Lifecycle × card matrix | `src/experience/registry.ts`, `compose.ts`, `context.ts` (cards `welcomeBack`, `progress`, `travel`, `team`; stage heroes for class time, class complete, welcome back) | `tests/v4plus/lifecycle-matrix.test.ts` (one case per row of MODULE-CONTRACTS section 6, plus the coach-type differences) | the feed order matches the matrix, or the PR records each deliberate difference |
| W2.14 Coach types (5) | `src/persona/` (declared `coachType`: independent, home tutor, part-time, academy owner, academy coach; maps to `coachModel` in `src/experience/context.ts`); stored as declared `prefs.coachType` in `coach_persona.prefs` (candidate 1800; no new column) | `tests/v4plus/persona.test.ts`, `tests/v4plus/lifecycle-matrix.test.ts` coach-type cases | each of the 5 types is stored as declared, never inferred; it maps to the right `coachModel`; Today shows the prototype's coach-type differences (travel card for home tutor, team card for owner, read-only page for academy coach, shorter Today for part-time); W2.12 lifecycle rule matches `context.ts` (active < 56 days since first class taught, established ≥ 56, returning ≥ 14 days unused) |
| W2.13 Boundary test extension | `tests/v4plus/module-boundaries.test.ts` | same | the test fails when a `src/` folder is in neither its V4 list nor its V4+ list, so a new module cannot skip the rules; V4 files may import V4+ modules only through `index.ts`/`types.ts`; single and double quotes and `import()` parsed; `*.tsx` in V4+ modules import no Supabase client (rule 6) |
| W2.15 Performance gates (**DONE 14 Dec**, brought forward after CI `browserless-report` failed on 7c956977) | `tests/v4plus/perf-budget.test.ts`, `tests/v4plus/local-parts-cache.test.ts`, `src/classes/model.ts` (`localParts` reuses one `Intl.DateTimeFormat` per time zone) | same | DONE: every W0/W1 engine measures < 50 ms on 20 batches × 28 days ([ARCHITECTURE.md section 17](ARCHITECTURE.md#17-scalability-and-performance)). Evidence 14 Dec: schedule observations 143.6 → 10.1 ms, context + feed 163.4 → 11.7 ms, glance 10.1 → 1.0 ms; the margin went from ×4 to ×2 (shown failing at ×2 before the fix); `localParts` output unchanged in 6 time zones incl. DST edges. Every new engine adds its case in the same PR |
| W2.16 W1 review gaps | `src/insights/schedule.ts` (+ `src/classes/nationalHolidays.ts` read only), `src/teaching/planner.ts`, `src/experience/decide.ts` | `tests/v4plus/w1-gaps.test.ts` | 4.08: the national holidays list is flagged along with academy holidays; 11.08: `groupSize` changes the template choice (or is removed from `PlanInput` and the spec, with a recorded decision); 16.03: a test proves freshness changes the score and the live order (done, #451); a pack signal waits for per-card packs in the registry and the feedback signal for W4, so 16.03 stays Partial (D-V4P-L4-03) |

IDs: 1.05, 1.07, 1.10, 2.01, 2.02, 2.03, 2.04, 2.06, 2.08, 2.10, 3.01, 3.02, 3.03, 3.04, 3.05, 3.06, 3.07, 3.09, 3.13, 3.14, 4.08, 5.05, 5.06, 8.01, 8.04, 8.10, 8.11, 11.08, 11.09, 11.10, 11.11, 12.06, 12.07, 12.08, 13.05, 13.07, 13.08, 13.10, 15.01, 15.02, 15.04, 15.05, 15.06, 15.07, 16.01, 16.03 (W2 total 46; most are Partial: engine Done in W0/W1, screen, storage or wiring here)

### W3 — Identity and connections (P2) · branch `v4plus/w3-identity`
UI reference: compare with the V4+ prototype (sharing studio, public page, FAQ, enquiry).
**W3.0 (privacy-critical, first task of W3) Published snapshot for the coaching page.** Today `save_coach_page` updates the row that guests read, so an edit is public the moment it is saved (MODULE-CONTRACTS section 5.2). Add an additive published-snapshot record; `save_coach_page` writes the draft only; a new `publish_coach_page` function runs the server-side validator (contact details, street address and landmarks, claims, every roster child's name token; the prototype README "Validator limits" list becomes test cases) and copies the draft to the snapshot; `public_coach_page_v2` and every parent surface read only the snapshot; a roster change re-runs the validator over published text and removes failing fields; parent connections and shared feedback are per child. Tests (PGlite, test first): `tests/v4plus/coach-page-snapshot-db.test.ts`: save on a shared page leaves the guest view unchanged until publish; publish with a child's name, phone or street address is refused with field errors; adding a roster child named in published text removes that field; feedback approved for one child is never visible to another child's parent. Done when all pass and C9 security review records residual risk · W3.1 Page v2 fields + `public_coach_page_v2` (migration 1830, reading the W3.0 snapshot) · W3.2 Public page redesign with theme, programmes, timings · W3.3 FAQ engine + editor + public chips (migration 1840) · W3.4 QR + round-trip test · W3.5 Asset templates (card, DP, group icon, welcome, status, poster) + PNG export · W3.6 Brochure PDF and welcome kit · W3.7 Sharing studio + share messages · W3.8 Enquiry wiring to visitor requests · W3.9 Playwright: publish → open as guest → ask FAQ → send request → coach inbox.
IDs: 2.09, 3.08, 8.02, 8.03, 8.05, 8.06, 8.07, 8.08, 8.09, 8.12, 8.13, 8.14, 9.01, 9.02, 9.03, 9.04, 9.05, 9.06, 9.07, 9.08, 9.09, 9.10, 9.11, 9.12, 9.13, 9.14, 10.01, 10.02, 10.03, 10.04, 10.05, 10.06, 10.07, 10.08, 10.09, 10.10, 10.11, 10.12, 10.13, 16.05, 16.06, 16.07, 16.08, 16.09, 16.10 (W3 total 45)

### W4 — Long-term intelligence (P3) · branch `v4plus/w4-possibilities`
Opportunities + free windows (M6), simulator + saved scenarios (M7), preference learning (1.08), continuity (11.12, 13.09), replacement slots and scenario preview (4.07, 4.10), progressive dashboard (5.07–5.09), feedback chips and home practice (M14), batch templates (15.08).
IDs: 1.08, 3.10, 4.07, 4.10, 5.07, 5.08, 5.09, 6.01, 6.02, 6.03, 6.04, 6.05, 6.06, 6.07, 6.08, 6.09, 6.10, 7.01, 7.02, 7.03, 7.04, 7.05, 7.06, 7.07, 7.08, 11.12, 13.09, 14.02, 14.03, 14.04, 14.05, 14.06, 14.07, 14.08, 15.03, 15.08, 15.09 (W4 total 37)

### W5 — Packs, language, hardening (P4) · branch `v4plus/w5-packs`
Nine packs (football, dance, music, chess, maths, storytelling, yoga, handwriting, tuition); Hindi strings for P1 surfaces (1.09); analytics (16.11); performance test on 20-batch fixture; axe on V4+ screens; privacy sweep of every outbound string; webpage aggregates (10.14).
W5.1 Lazy pack loading: a pack loader registry (code → dynamic `import()`), only `general` in the first bundle, the coach's packs fetched on first use and kept for the session ([ARCHITECTURE.md 17.1, 17.7](ARCHITECTURE.md#17-scalability-and-performance); today `src/curriculum/index.ts` imports every pack eagerly). Test: `tests/v4plus/pack-loader.test.ts` (unknown code → `general`; a loaded pack passes the guards; a failed load falls back to `general`).
IDs: 1.09, 10.14, 12.02, 16.02, 16.11 (W5 total 5; 12.02 and 16.02 finish here: nine later packs and the per-pack content review checklist)

### W6 — Integration (P5)
Sync `MM/development` into the root; full `npm run check` + Playwright; PR `v4plus/development` → `MM/development`; Vercel preview; founder test rows (`<!-- feature:coach-v4plus -->`).
IDs: none (integration of every ID above; no requirement is finished only in W6)

## 3. Parallel lanes (founder 13 Dec: orchestrated inside one Claude Code session; no scheduled tasks)
The Claude Code session is the orchestrator. Parallel lanes and independent reviews run as subagents (Agent tool) with disjoint files; the orchestrator merges one PR at a time. On a session switch, write the handover into SESSION_STATE.md and give the founder the paste prompt below.
W1 engines and W3.3/W3.4 engines touch disjoint files and may run in parallel. UI waves W2 and W3 share `App.tsx` and `TodayTop.tsx`: one at a time. At most ten active branches in the repository (BRANCH_MANAGEMENT.md).

## 4. Paste prompt for the next Claude Code session
```
Read AGENTS.md, docs/product/SESSION_STATE.md (section "V4+"), docs/engineering/coach-v4plus/BUILD-PLAN.md.
Continue Coach Plus V4+ on the root branch v4plus/development (parent MM/development).
Take the first wave in BUILD-PLAN section 2 whose tasks are not PASS in SESSION_STATE, branch v4plus/w<N>-<short> from v4plus/development,
build test-first, run npm run check, open a PR into v4plus/development, get a fresh independent review, merge, update SESSION_STATE, continue with the next wave.
Do not edit e2e/acceptance/**. Fictional data only. No paid services.
```
