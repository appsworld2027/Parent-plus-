# G+1 "Aha moment" gate: evidence pack (W2)

Status: AI-drafted 15 Dec 2026 (P138, at the request of orchestrator P125), not separately approved. Re-run verdict added 15 Dec by P145 (section 2A), with register rows 3.04 and 3.06 set to Done on its evidence.
Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md), section "G+1 Aha moment". Who may pass the gate: a fresh reviewer session that wrote none of the code (AGENTS.md C6, C11); the result is recorded in [SESSION_STATE.md](../SESSION_STATE.md).

## 1. In one paragraph (for the founder)
G+1 asks one question: when a new coach (Ananya for drawing, Neha for phonetics, Arjun for gymnastics) adds a first batch, does Today feel like *their* space right away, with nothing broken for coaches who have the new space switched off and nothing unsafe suggested for physical classes? **Yes: G+1 passed on 15 Dec** (root 1fd0f1c3, section 2A). The paragraph below describes the re-run before the last test fix (B6) merged. The safety bugs are fixed (B1, B2), the browser journey and the screen comparison exist (B3, B4), coaches with the new space switched off see V4 unchanged, and the founder moved the qualified-coach review to launch (B5). One thing still stops the gate being marked passed: two browser tests on root fail because the fake backend they use was not taught about a table added on 15 Dec (B6). That is a test-harness gap, not an app bug: with a one-line fixture change both pass. The gate passes when that fix merges and the V4+ browser suite runs green. Section 4 is still needed before launch: a qualified coach reads the three high-risk activity packs and signs them off.

## 2A. Re-run verdict (independent QA review by P145, 15 Dec 2026)
**G+1 PASSED (P145, independent QA, 15 Dec 2026) on root `v4plus/development` @ 1fd0f1c3.** All 10 criteria PASS. B6 is fixed (#513), the post-merge CI `v4plus-e2e` on 1fd0f1c3 shows 32 passed, and the tested tree (819248d4 + #512 + #513) gave V4+ 32/32 and flag-off Playwright 690 passed (3 pre-existing skips); full `npm run check` PASS. B5 stays a launch blocker: a qualified-coach sign-off for gymnastics, skating and martial arts before launch or any real family.

**Verdict: G+1 NOT YET PASSED. 9 of 10 criteria PASS. The only blocker is B6, a test-fixture gap (evidence, not product). The gate passes when B6 merges and the V4+ browser suite runs 32/32.** Root reviewed: `v4plus/development` @ 819248d4. P145 wrote none of the code reviewed.

Evidence run by P145 on 819248d4 (local Chromium path override only):
- `npm run check`: unit 5254 passed + 2 expected fail; component 1551 passed; docs 0 problems; V4 and V4+ registers OK. This includes the permanent sweep `tests/v4plus/g1-safety-sweep.test.ts` (#508).
- Full Playwright, root config, flag env unset: 690 passed, 3 skipped. The skips are the pre-existing conditional ones: ui-parity capture, and fixme SU-12 in acceptance.
- V4+ browser suite (`testing/v4plus/e2e/playwright.config.ts`, flag on): 30 passed, 2 failed (MOUNT-01 and VIS-09, see B6). With a one-line fixture route added locally (not pushed), both pass: 2/2.
- P145's own cross-surface sweep (engine, studios, Today, trial, roadmap rows), separate from #508: clean, 652 checks. Gymnastics is the only physical pack the app loads today.

| # | G+1 criterion | Evidence on 819248d4 | Verdict |
|---|---|---|---|
| C1 | First-batch journey for Ananya, Neha, Arjun: component and browser | `testing/v4plus/e2e/first-batch-aha.e2e.ts` (#471, #502): V4P-W2-E2E-01 to 22, all PASS, flag on | PASS |
| C2 | Today order; urgent class work above all | Browser: E2E-01 asserts the M3 feed order; E2E-22 puts the urgent item above the hero. Component tests as before | PASS |
| C3 | Empty, loading and error states | `tests/component/v4plus-today-states.test.tsx`; E2E-11/12 (no class days) | PASS |
| C4 | Flag off = V4 unchanged, full Playwright including locked acceptance | 690 passed, 3 pre-existing skips | PASS |
| C5 | Screenshots compared with the concept boards, differences recorded | [G1-VISUAL-COMPARISON.md](G1-VISUAL-COMPARISON.md) (#502). The two bugs it found are fixed (#510): VIS-06, Try This opens the card's own idea ("Texture rubbing hunt"); VIS-07, a holiday class shows struck through as "(Christmas Day, skipped)" with no plan button. Re-captured by P145 on #510 | PASS |
| C6 | Contrast AA for the three themes | `tests/v4plus/theme.test.ts`, in the green check | PASS |
| C7 | Physical-safety gate end to end | Studios on the engine's one rule (#501); trialConcept never throws (#465); the permanent sweep (#508) and P145's sweep are both clean; E2E-21 (Arjun, 60 days) PASS | PASS |
| C8 | Qualified-coach review of the high-risk packs | Founder decision 15 Dec: "Block at launch only" ([05-DECISIONS.md](05-DECISIONS.md)). This is a launch blocker, recorded, and does not block G+1 | PASS (moved to launch by founder decision) |
| C9 | Register honesty (W2: 46 rows) | Done rows spot-checked are honest. 3.04 and 3.06 are set to Done in this PR (studios mounted #487; E2E-04/06 PASS). The remaining W2 Partial rows give their reasons. LOW: the 3.01 and 3.02 notes still say "Today celebration UI is lane L1", which is stale since #454; their status stays Partial pending the owner's re-check | PASS |
| C10 | Privacy A8 (W2 scope) | Today is in-app only; teaching-path shares carry themes only, refuse unsafe rows and skip holidays; asset and FAQ entries are owner/admin only; the overview is owner/admin only (D-V4P-L1-10) | PASS |

**B6 (evidence, test harness only): teach the fake backend `provider_profiles`.** #477 made the persona settings screen load `provider_profiles.name` for the display-name check (`src/persona/service.ts` `loadNameContext`). The shared fake backend `e2e/support/backend.ts` has no route for that table, so the read fails, the screen fails closed with "Could not load your learners. Try again.", and MOUNT-01 and VIS-09 cannot reach "Make it yours". Fix: in `e2e/support/backend.ts`, before the `/students` branch, add `} else if (url.pathname.endsWith('/provider_profiles')) data = null;` (or a fictional row), then re-run the V4+ browser suite. P145 checked this locally: both specs pass. The app behaves correctly against the real database; failing closed when the read fails is the intended behaviour.

## 2. First review, 14 Dec (independent QA review by P145; superseded by section 2A)
**Verdict: G+1 FAIL** (P145, independent QA; root reviewed 9ff478a6, 14 Dec 2026; criteria from 02-ROADMAP-WITH-GATES section G+1, BUILD-PLAN W2 and D-V4P-L7-10). Words: PASS, FAIL, BLOCKED (needs a person), PARTIAL FAIL.

| # | G+1 criterion | Evidence (as reviewed by P145) | Verdict |
|---|---|---|---|
| C1 | First-batch journey for Ananya (drawing), Neha (phonetics), Arjun (gymnastics): component and browser tests | Component tests use the three fixtures. The W2.9 Playwright spec `testing/v4plus/e2e/first-batch-aha.spec.ts` does not exist; root had no runner config for `testing/v4plus/e2e` (#466 adds it; on root 64d838b5 with that config, mount-persona-settings and mount-studios: 3 passed). | FAIL (B3) |
| C2 | Today order: hero, next class, Try This, roadmap teaser, page teaser, glance; urgent class work above all | Component evidence: `tests/component/v4plus-today-hero.test.tsx`, `v4plus-today-mount.test.tsx`, `v4plus-today-loader.test.tsx` (reviewed on #454). No browser evidence yet (see C1). | PASS (component) |
| C3 | Every card has empty, loading and error states | `tests/component/v4plus-today-states.test.tsx` (D-V4P-L1-07) | PASS |
| C4 | Flag off = V4 unchanged, full Playwright including the locked acceptance tests | Root config, flag env unset, on 9ff478a6: **690 passed, 3 skipped**. The skips are pre-existing conditional ones (ui-parity capture; fixme SU-12 in acceptance). Local Chromium path override only. | PASS |
| C5 | Screenshots compared with the concept boards; differences recorded | No comparison record in `docs/` or `testing/`. The prototype QA script checks the prototype, not the app. | FAIL (B4) |
| C6 | Contrast AA (≥ 4.5:1) for the three themes | `tests/v4plus/theme.test.ts`, part of the green full check | PASS |
| C7 | Physical-safety gate end to end (engine, studios, Today, packs, trial) | Sweep test: gymnastics × age {unknown, 3-5, 6-8, 9-12, 13+} × kit {unknown, [], [open floor], [open floor, mats], full}, **655 checks** against the engine's `fitsGate` (#457); gymnastics is the only physical pack bundled. Engine (`chooseTemplates`, `safePlan`, `pickTryThis`): clean. Today (`todaySafePack`): clean. Studios (`src/space/studio.ts` uses its own `ideaFits`/`fitsSafety`, not `fitsGate`): (a) `tryThisPack` offers gy-a-balance, gy-a-tuck, gy-a-stretch-story (mat activities) for unknown age + [open floor space], an unsafe offer, and the "gated kit = ground ∩ stated" rule is not applied; (b) same case, `studioPlan` throws during render (`PlanStudio.tsx:31`), so the plan studio crashes; (c) `roadmapRowPlan` throws during render (`RoadmapStudio.tsx:36`), so the roadmap studio crashes. Trial (6.05, `trialConcept`) throws for unknown age + [open floor], for 3-5, 6-8 and 9-12 with [open floor] only, and for 13+ with any kit; `GrowthStudio.tsx:30` calls it during render, so it crashes. | FAIL (B1, B2) |
| C8 | High-risk packs (skating, martial arts) and gymnastics reviewed by a qualified human coach (D-V4P-L7-10; BUILD-PLAN W0 follow-up) | Every pack's `review` field reads "AI-drafted … pending" or "needs qualified human coach review before G+1". UI enforcement of `reviewRequired` is absent. Skating and martial arts are not bundled today (`getPack` falls back to general), so the current risk is low. | DECIDED 15 Dec: launch blocker, not a G+1 blocker (founder: "Block at launch only") |
| C9 | Register honesty (45 W2 rows: 21 Done, 22 Partial, 2 To do) | Done rows spot-checked are honest (1.07, 1.10, 2.08, 2.10, 3.03, 3.14, 5.05/5.06, the 15.x rows). Rows 3.04–3.07 and 3.09 are stale Partial: their reason ("opens the V4 class screen until the plan studio exists") no longer holds since #487. The missing W2.9 spec is not shown in the register. | PARTIAL FAIL |
| C10 | Privacy A8 (W2 scope) | Today feed is in-app only; teaching-path sharing carries themes only and refuses unsafe rows (#487); page-draft rows 8.x are Partial/To do; asset surfaces belong to G+2. | PASS |

## 3. Blockers (from P145's review; owners and status from orchestrator P125, 15 Dec)
| ID | Blocker | Kind | Owner | Status |
|---|---|---|---|---|
| B1 | Studios use the one `fitsGate` rule, never throw during render, and the 655-check sweep is committed as a permanent test | Code, HIGH (safety) | P133 | DONE: #501 and #508 on root (P145 re-run, 819248d4) |
| B2 | `trialConcept` never throws: a non-specific concept plus the "Supervise closely" reason | Code, HIGH | P131 | DONE: #465 on root; covered by the #508 sweep |
| B3 | First-batch "aha" Playwright spec, flag on, green | Evidence | P141 | DONE: #471 and #502; W2.9 specs PASS on 819248d4 |
| B4 | Screenshot comparison with the concept boards, differences recorded | Evidence | P141 | DONE: G1-VISUAL-COMPARISON.md (#502); VIS-06 and VIS-07 fixed (#510) |
| B6 | Fake backend lacks `provider_profiles`, so MOUNT-01 and VIS-09 fail on root (section 2A) | Evidence (test harness) | P148 | DONE: #513; V4+ suite 32/32 (CI on root 1fd0f1c3) |
| B5 | Recorded qualified-coach review of gymnastics, skating and martial arts (reviewer and date in each pack's `review`), plus UI enforcement of `reviewRequired` or an explicit decision for packs that are not bundled | Human | Founder | DECIDED 15 Dec: launch blocker (founder: "Block at launch only"); sign-off and UI enforcement of `reviewRequired` required before launch or any real family; does not block G+1 |
| Also | Refresh register rows 3.04–3.07 and 3.09 (stale Partial) | Docs | P144, P145 | 3.05 and 3.09 Done (#506); 3.04 and 3.06 Done (this re-run); 3.07 stays Partial (page draft prefill, W2.8) |

## 4. B5: what the qualified coach reads, and how to sign it off
**Founder decision (B5), 16 Dec 2026, CONFIRMED (supersedes "Block at launch only" of 15 Dec):** gymnastics, skating and martial arts are fully usable by every coach with a visible non-blocking notice "Draft content: not yet reviewed by a qualified coach. Use your own judgement and supervise children."; all content safety guards stay. The read below is a launch reminder (TECH_DEBT.md, "Founder reminders before launch", FR-01), not a gate and not a block on real coaches or families.

**Who:** one or more qualified coaches: a gymnastics coach for the gymnastics pack, a roller-skating coach for skating, a martial arts instructor for martial arts. They do not need the app; the founder can send them this section and the text of the three files (the AI can export them as plain text or PDF on request).

**Why:** the app suggests class plans and daily activities for these subjects. The AI wrote them and the app blocks anything unsafe for the class's age and kit, but a person who teaches the subject must confirm the content is safe and sensible for children before real coaches use it.

**What to read (exact files and sections):**
| Pack | File | Read these parts |
|---|---|---|
| Gymnastics | `src/curriculum/packs/gymnastics.ts` | `sessionTemplates` (lines 24–67: 7 class plans, e.g. "Rolling safely", "Jump and land", "Little strength circuit"); `activities` (lines 68–85: short daily ideas); `roadmaps` (lines 86–99: the month plans for ages 3–5 and 6–12); `welcomeKit` (line 106: what children bring) |
| Skating | `src/curriculum/packs/skating.ts` | `sessionTemplates` (lines 23–54: posture, falling safely, gliding, stopping, gentle turns); `activities` (lines 55–65); `roadmaps` (lines 66–74); `welcomeKit` (line 79: skates, helmet, guards) |
| Martial arts | `src/curriculum/packs/martial_arts.ts` | `sessionTemplates` (lines 23–54: stance, punches and blocks in the air, kicks in the air, breakfalls on mats, a short form); `activities` (lines 55–65); `roadmaps` (lines 66–74); `welcomeKit` (line 79) |
| Safety rules for all three | `src/curriculum/packs/safety.ts` | gymnastics lines 10 and 16–20 (inverted skills 8+, rolls and landings 5+ on mats, trampoline 6+ with a spotter); skating lines 25–30 (skating 5+ with full protective kit, backwards 7+, speed and slopes 8+, jumps and tricks 10+ with a spotter); martial arts lines 31–37 (strikes into the air 6+ on mats, throws 12+ with a spotter, sparring 12+ with pads and mouth guard, head contact never) |

**Checklist for each pack (tick or write a note):**
- [ ] Every class plan is safe for the age bands it lists (3–5, 6–8, 9–12).
- [ ] The equipment listed for each plan is what a class really needs; nothing needed for safety is missing.
- [ ] Warm-up comes first and is long enough; the cool-down is sensible.
- [ ] No step asks children to do something that needs a spotter or more skill than the age band has.
- [ ] The safety rules (minimum age, required kit, the simpler "instead" activity) are right; tell us any number you would change.
- [ ] Martial arts only: no sparring, throws or contact for children in the pack; techniques go into the air or into a coach-held pad.
- [ ] Skating only: flat ground only; no jumps, ramps, tricks, spins, speed or slopes.
- [ ] The welcome kit list is complete (for skating: helmet, knee, elbow and wrist guards).
- [ ] Wording is clear for a parent and a coach; nothing promises results.

**How to record the sign-off:** the coach replies with their name, qualification, date, the pack(s) read, "approved" or "approved with changes", and the list of changes. The AI then (1) makes the requested changes test-first, (2) records the review in each pack's `review` field (reviewer, date) and in this file, and (3) asks a fresh reviewer to re-check C8. Until then, launch stays blocked (the founder moved C8 from G+1 to launch on 15 Dec).

## 5. Source of the verdicts
Section 2 and the blocker list are the independent QA review by P145 (sent 15 Dec 2026 to P125 and P138), quoted with its evidence numbers; P145 confirmed the quotation is accurate (15 Dec, on 849e7813). Owners and status in section 3 are from orchestrator P125 on the same day. This document records them; it does not change the register or code.
