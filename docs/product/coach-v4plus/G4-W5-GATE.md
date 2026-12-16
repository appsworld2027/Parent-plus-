# G+4 "All packs and hardening" gate: evidence pack (W5)

Status: AI-drafted 16 Dec 2026 by lane P195 (role Dev), not separately approved. Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md), section "G+4 All packs and hardening". Shape follows [G3-W4-GATE.md](G3-W4-GATE.md). **This pack assembles evidence; it is not the gate verdict.** A fresh independent QA reviewer (C6) reads the diff and records PASS or FAIL per criterion. Branch `v4plus/lane-g4-evidence` (parent `v4plus/development`, started at 282d66cd). Additive only: new tests, this document and one register row; no product source, hosted or Supabase change.

## 1. In one paragraph (for the founder)
G+4 asks whether the finished V4+ build is safe and fast enough to integrate: all packs load and pass their guards, Hindi exists for the first screens, Today is quick, screens pass accessibility rules, nothing about a child can leave the app, and analytics hold no child or page text. Every criterion below now has a test that was run and read. Two small real gaps were found and are listed, not hidden (F1 one Hindi string with no screen using it, F2 one heading-level jump in the gated plan studio). Three things need a real browser, a real person or a real phone and are marked NOT RUN. Hindi quality needs a native speaker (founder), which no test can replace.

## 2. Criteria
| # | G+4 criterion | Evidence (all run on this branch) | Status |
|---|---|---|---|
| C1 | 12 packs present and pass guards | `tests/v4plus/g4-packs.test.ts` (18): 15 pack codes (14 subjects + the general fallback, so 2 more than the 12 required) each load through the real lazy loader with no fall-back, code matches, `packGuardErrors` and `packSafetyErrors` empty, 8+ activities and 4+ templates per subject, age bands and equipment on every physical activity. Existing: `expertise-packs*.test.ts`, `pack-safety.test.ts`, `pack-loader.test.ts`, `g1-safety-sweep.test.ts`. | PASS |
| C2 | Hindi strings for the Phase 1 surfaces | `g4-hindi.test.ts` (6): every one of 41 string-table keys has Devanagari Hindi different from English, placeholders survive, no stray braces or commas, native-review list valid (10 keys incl. 2 headline pairs). One key has no Hindi: `share.pageInvite` (F1; no screen uses it, proven by a source scan). Quality of the Hindi is **not** tested. | PASS for presence and safety; native review NOT RUN (founder) |
| C3 | Today under 300 ms of engine time on a 20-batch fixture | `g4-today-perf.test.ts` (4): 20 batches x 28 days (more than 200 sessions), 400 learners, 60-day history. Median of 9 runs after 3 warm-ups, three Today variants (coach, home tutor at class time with urgent work, academy owner with staff). Measured on this sandbox: 18.8 to 26.4 ms (see section 3), budget 300 ms. Existing `perf-budget.test.ts` still PASS (50 ms per engine, x2 CI margin). | PASS |
| C4 | axe accessibility on V4+ screens | `tests/component/v4plus-g4-axe.test.tsx` (5, axe-core 4.x, tags wcag2a/aa, wcag21a/aa, best-practice): coaching overview, plan studio (drawing and gated gymnastics), roadmap studio. Zero WCAG A/AA violations. One best-practice finding F2 (heading-order) on the gated plan studio, pinned exactly. Colour contrast and landmarks are not evaluated (no layout engine); theme contrast is measured by `theme.test.ts` (>= 4.5:1). Only 4 screens were swept, not every V4+ screen. | PASS for the screens swept (structural rules only); real-browser axe on all screens NOT RUN |
| C5 | Privacy: child content in-app only | `g4-privacy.test.ts` part A (5): scan of 16 V4+ source areas (more than 150 files) finds no wa.me, api.whatsapp, whatsapp://, mailto, sms or tel link builder; the only share-sheet calls are the two public page-link buttons; `childContentOutsideAppAllowed()` is false, `shareAllowed('child-report')` is false; all 7 share formats x English and Hindi are link-only and never carry a learner name. Existing: `WhatsAppGate*.test.tsx` (component), `sharing-guard-bypass.test.ts`, `sharing-messages.test.ts`. | PASS |
| C6 | Push text carries no child content | `g4-privacy.test.ts` part B (3): `pushBody` turns free text, a child name, a phone number or an unknown batch name into the generic "You have a reminder in Parent Plus." line; real reminders pass as one of three fixed sentence shapes and equal the in-app output; the push function source reads no child, attendance or feedback table. Existing: `coach-reminder-push-*.test.ts`. | PASS |
| C7 | Analytics events carry no child or page text | `g4-privacy.test.ts` part C (3): all 13 closed events keep exactly `event, coachId, pack, card` even when hostile extras (child name, page text, learner count, phone) are passed; the database row is exactly `user_id, event, pack, card`; free text in card or pack is rejected; the table candidate has only id, user_id, event, pack, card, at and short-code checks on pack and card. Existing: `analytics-*.test.ts`. | PASS |
| C8 | Performance and scale: overview attendance 100 per query | `g4-overview-scale.test.ts`: 250 classes read attendance in batches of 100, 100, 50 (never more than 100 ids); a 100-class batch with 4,500 marks is paged inside the query (5 reads of 1,000) so no mark is lost. | PASS |
| C9 | Performance and scale: 10k cap | Same file: 15,000 classes read in exactly 10 pages of 1,000, oldest first, newest not counted (as decided in D-V4P-L13-13); exactly 10,000 rows ends cleanly; 999 rows is one read. Behaviour beyond the cap is **silent truncation by design** (counts stop at 10,000; residual R2). | PASS (as designed) |
| C10 | Requirement 5.08 summary | Same file: with `coach_overview_summary` applied the loader makes ONE rpc call and zero table reads whatever the volume; PGRST202 or 42883 falls back to the paged reads; any other error or malformed result fails closed. SQL function validated on a disposable PGlite database by the existing `overview-summary-db.test.ts` (5 PASS). Register row 5.08 updated (tests list and scale note). **The function is NOT applied to `parentplus-dev`** (founder confirmation pending, SESSION_STATE); until then the paged path runs. | PASS in code and on a disposable database; hosted apply NOT RUN |

## 3. Evidence runs
| Run | Result |
|---|---|
| New G+4 files: `vitest run tests/v4plus/g4-*.test.ts` (packs 18, today-perf 4, overview-scale 7, hindi 6, privacy 11) | **46 passed, 0 failed** |
| New axe file: `vitest run -c vitest.component.config.mts tests/component/v4plus-g4-axe.test.tsx` | **5 passed, 0 failed** |
| 22 unit files (new g4 + perf-budget, packs, pack safety/loader, language, analytics, sharing, overview, theme, push) | **318 passed, 0 failed** |
| Today timings printed with `G4_TODAY_BUDGET_MS=0.5` (forced red) | coach 26.4 ms, home tutor 20.6 ms, owner 18.8 ms (median of 9) |
| `npm run check` (FULL) | **PASS**, exit 0, on this branch with the new files: typecheck clean; unit 506 files, 5641 passed + 2 expected fail; component 248 files, 1813 passed; docs 654 files, 1054 links, 0 problems; V4 register OK; V4+ register OK |

## 4. Red then green, and mutation checks
The tests assert behaviour that already existed, so most passed on first run; that is why each was also broken on purpose (all restored, nothing committed). Two tests were red for real first and were corrected.
| # | Change made | Result |
|---|---|---|
| R1 | Hindi test first written to demand Hindi for every key | RED: `share.pageInvite` has none (finding F1); test now pins it and proves no screen uses it |
| R2 | axe test first written with no exceptions | RED: `heading-order` on the gated plan studio (finding F2); test now pins it exactly |
| M1 | Today budget forced to 0.5 ms (`G4_TODAY_BUDGET_MS`) | 3 of 3 variants RED (26.4, 20.6, 18.8 ms); budget back to 300 ms GREEN |
| M2 | attendance batch 100 raised to 250 in `src/space/mount/service.ts` | 1 test RED |
| M3 | row cap 10,000 raised to 20,000 | 2 tests RED |
| M4 | `pushBody` lets the raw text through | 1 test RED |
| M5 | `toPayload` spreads the caller's extra fields | 1 test RED |
| M6 | Hindi string for `today.nextClass` removed | 1 test RED |
A pack-content mutation was tried (flipping a manifest flag) and stayed green because each pack file spreads its own manifest; it is not counted as evidence.

## 5. Findings, NOT RUN, residuals and risks
- **F1 (low, Hindi):** `share.pageInvite` ("See my classes and send an enquiry") has no Hindi and nothing renders it. Fix when it is first used: add the string and remove it from `KNOWN_UNTRANSLATED` in `g4-hindi.test.ts` (the test fails until you do). File owner: `src/identity/strings.ts` (not this lane).
- **F2 (low, accessibility best-practice):** with no plan (a gated pack) `PlanStudio` shows H3 sections as its first headings (the gated path renders no H1; the title appears only with a plan, line 55), so axe `heading-order` fires (`src/space/PlanStudio.tsx` lines 60 and 62). Not a WCAG A or AA failure. Fix: render a level-2 heading first; then delete the entry in `v4plus-g4-axe.test.tsx`. File owner: L2 studios (not this lane).
- **NOT RUN, real browser axe:** a full-page axe pass (contrast, landmarks, focus order) on the Vercel preview with the flag on. Reason: the V4+ Playwright suite has no axe step and this lane may not touch `testing/v4plus/e2e` or the preview. QA lane needed.
- **NOT RUN, native Hindi review:** founder or a native speaker must read the 10 listed keys and two headline pairs; no test can judge wording.
- **NOT RUN, hosted:** apply of `202612151970_overview_summary` on `parentplus-dev` and a fire-test of the summary call (founder confirmation pending). Real push delivery on a phone and real WhatsApp share sheet are NOT RUN.
- **NOT RUN, timing on a slow device:** Today was timed only in this sandbox, in engine time (not paint time). A low-end phone could be several times slower; the 15 to 20x margin makes a breach unlikely but it is unmeasured.
- **R1 (axe scope):** 4 screens were swept. The mounts that need a signed-in client (Today, Growth, Assets, Page editor) are not covered by this run.
- **R2 (10k cap):** a coach with more than 10,000 past classes sees milestone counts stop at 10,000 with no on-screen note. Accepted by D-V4P-L13-13 and shrinks once the summary function is applied (it has no cap in the query shape).
- **R4 (push batch names, QA-17 note):** the push guard accepts any of the coach's own batch names (`allowedBatchNames`, `rule.ts` pushBody). A 1:1 tutor whose batch is named after a child would show that name in a push (for example "Riya starts at 16:00."). The test covers unknown names only. Not a regression; decide at launch (product: warn when naming a batch, or send a generic body). Owner: founder decision.
- **R3 (static privacy scan):** it blocks link builders and share calls by pattern. A new outbound path written some other way would need a new check; QA should still read the diff of any new outbound string.
- **Deviation from the brief (declared):** the axe test is `tests/component/v4plus-g4-axe.test.tsx`, not `tests/v4plus/g4-*.test.ts`, because only the component Vitest config maps `react-native`. It is a new file; nothing else outside the owned list changed.

## 6. How to re-run
`npx vitest run tests/v4plus/g4-*.test.ts` · `npx vitest run -c vitest.component.config.mts tests/component/v4plus-g4-axe.test.tsx` · `G4_TODAY_BUDGET_MS=0.5 npx vitest run tests/v4plus/g4-today-perf.test.ts` (must go red) · `npm run check`.
