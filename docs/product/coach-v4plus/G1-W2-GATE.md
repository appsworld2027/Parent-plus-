# G+1 "Aha moment" gate: evidence pack (W2)

Status: AI-drafted 15 Dec 2026 (P138, at the request of orchestrator P125), not separately approved. Docs only: no code or register change.
Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md), section "G+1 Aha moment". Who may pass the gate: a fresh reviewer session that wrote none of the code (AGENTS.md C6, C11); the result is recorded in [SESSION_STATE.md](../SESSION_STATE.md).

## 1. In one paragraph (for the founder)
G+1 asks one question: when a new coach (Ananya for drawing, Neha for phonetics, Arjun for gymnastics) adds a first batch, does Today feel like *their* space right away, with nothing broken for coaches who have the new space switched off and nothing unsafe suggested for physical classes? Today the answer is **not yet**: the independent QA review (P145, section 2) passed 5 of the 10 checks and failed the gate. Two safety bugs in the studio and trial screens are being fixed (B1, B2), two pieces of evidence are still to be produced (B3, B4), and one item needs a person (B5). Section 3 lists what still blocks the gate. Section 4 is the one thing only a person can do: a qualified coach reads the three high-risk activity packs and signs them off.

## 2. Criteria and current evidence (independent QA review by P145)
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
| B1 | Studios use the one `fitsGate` rule, never throw during render, and the 655-check sweep is committed as a permanent test | Code, HIGH (safety) | P133 | IN REVIEW: PR #501 @ f320e690; P145's sweep on #501 shows every studio entry point clean (only the trialConcept throws remain, which are B2) |
| B2 | `trialConcept` never throws: a non-specific concept plus the "Supervise closely" reason | Code, HIGH | P131 | FIXED on #465 @ 8c86baa7, in P147 review; agreed shape `{ available: false, reason: /^Supervise/ }`; the permanent cross-surface sweep (engine + Today + trial) lands on top of #465 |
| B3 | First-batch "aha" Playwright spec, flag on, green | Evidence | P141 (spec), #466 (runner, merging) | IN PROGRESS |
| B4 | Screenshot comparison with the concept boards, differences recorded | Evidence | P141 | NOT STARTED |
| B5 | Recorded qualified-coach review of gymnastics, skating and martial arts (reviewer and date in each pack's `review`), plus UI enforcement of `reviewRequired` or an explicit decision for packs that are not bundled | Human | Founder | DECIDED 15 Dec: launch blocker (founder: "Block at launch only"); sign-off and UI enforcement of `reviewRequired` required before launch or any real family; does not block G+1 |
| Also | Refresh register rows 3.04–3.07 and 3.09 (stale Partial) | Docs | P144 | OPEN |

## 4. B5: what the qualified coach reads, and how to sign it off
**Founder decision (B5), 15 Dec 2026: "Block at launch only".** The read below is required before launch or any real family (launch blocker), not before G+1. Options offered were: arrange coaches now, or block at launch only.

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

**How to record the sign-off:** the coach replies with their name, qualification, date, the pack(s) read, "approved" or "approved with changes", and the list of changes. The AI then (1) makes the requested changes test-first, (2) records the review in each pack's `review` field (reviewer, date) and in this file, and (3) asks a fresh reviewer to re-check C8. Until then, C8 stays BLOCKED and G+1 cannot pass.

## 5. Source of the verdicts
Section 2 and the blocker list are the independent QA review by P145 (sent 15 Dec 2026 to P125 and P138), quoted with its evidence numbers; P145 confirmed the quotation is accurate (15 Dec, on 849e7813). Owners and status in section 3 are from orchestrator P125 on the same day. This document records them; it does not change the register or code.
