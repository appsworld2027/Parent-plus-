# G+1 "Aha moment" gate: evidence pack (W2)

Status: AI-drafted 15 Dec 2026 (P138, at the request of orchestrator P125), not separately approved. Docs only: no code or register change.
Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md), section "G+1 Aha moment". Who may pass the gate: a fresh reviewer session that wrote none of the code (AGENTS.md C6, C11); the result is recorded in [SESSION_STATE.md](../SESSION_STATE.md).

## 1. In one paragraph (for the founder)
G+1 asks one question: when a new coach (Ananya for drawing, Neha for phonetics, Arjun for gymnastics) adds a first batch, does Today feel like *their* space right away, with nothing broken for coaches who have the new space switched off and nothing unsafe suggested for physical classes? The table in section 2 shows what has been built and tested for each part of that promise. Section 3 lists what still blocks the gate. Section 4 is the one thing only a person can do: a qualified coach reads the three high-risk activity packs and signs them off.

## 2. Criteria and current evidence
Verdict words: PASS (independent QA reviewed it and agreed), BUILT (code and tests merged, independent gate review not yet recorded), OPEN (not finished), PENDING (P145's verdict to be added; see section 5).

| # | G+1 criterion (from the roadmap) | Evidence: PR and tests | Verdict |
|---|---|---|---|
| C1 | First-batch journey for Ananya (drawing), Neha (phonetics), Arjun (gymnastics), component and browser tests | #449 (Today UI), #478 (mount 1: persona settings + SpaceTodayTop); `tests/component/v4plus-today-mount.test.tsx`, `v4plus-mount-today.test.tsx`, `tests/v4plus/pipeline-first-value.test.ts`; browser: `testing/v4plus/e2e/` | PENDING |
| C2 | Today shows hero, next class, Try This, roadmap teaser, page teaser and glance in the concept-board order, urgent class work above all | #449; `tests/v4plus/lifecycle-matrix.test.ts` (one case per lifecycle row and coach type), `tests/component/v4plus-today-hero.test.tsx` | PENDING |
| C3 | Every card has empty, loading and error states | `tests/component/v4plus-today-states.test.tsx`, `v4plus-today-loader.test.tsx` (L1 follow-up M2) | PENDING |
| C4 | Flag off = V4 unchanged (full Playwright green) | #449: flag OFF 74/74 Playwright including the locked acceptance tests, flag ON 25/25 (P126 review, 14 Dec) | PASS (P126, #449) |
| C5 | Screenshots compared with the concept boards; differences recorded | Differences recorded per lane in PR bodies and [05-DECISIONS.md](05-DECISIONS.md) (D-V4P-L1-01..06, D-V4P-L4b-03) | PENDING |
| C6 | Contrast AA (≥ 4.5:1) for the three themes | `tests/v4plus/theme.test.ts` (measured contrast for every accent); axe clean on #449 | PASS (P126, #449) |
| C7 | Physical-safety gate proven for gymnastics | #457 (merged 14 Dec): age band and equipment are a hard gate in the planner and Try This; `tests/v4plus/safety-gate.test.ts`, `tests/v4plus/studio-model.test.ts` (roadmap rows re-checked), `tests/component/v4plus-today-safety.test.tsx`, `tests/v4plus/pack-safety.test.ts` | PENDING |
| C8 | Every pack with `review.reviewRequired` (skating, martial arts) has a recorded review by a qualified human coach (D-V4P-L7-10) | Not done: needs a person. See section 4 (item B5). Gymnastics is included in the same read because its pack also says "pending qualified-coach review". | OPEN (B5) |

## 3. Blockers
| ID | Blocker | Owner | Status |
|---|---|---|---|
| B1 | _to be filled from P125 / P145 (section 5)_ | | |
| B2 | | | |
| B3 | | | |
| B4 | | | |
| B5 | Qualified-coach review of the gymnastics, skating and martial arts packs (section 4) | Founder, to find a qualified coach; the coach does the read | OPEN: nobody assigned yet |

## 4. B5: what the qualified coach reads, and how to sign it off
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

**How to record the sign-off:** the coach replies with their name, qualification, date, the pack(s) read, "approved" or "approved with changes", and the list of changes. The AI then (1) makes the requested changes test-first, (2) records the review in each pack's `review` field (reviewer, date) and in this file, and (3) marks C8 done. Until then, C8 stays OPEN and G+1 cannot pass.

## 5. Open inputs for this document
P145's per-criterion verdicts (C1–C3, C5, C7) and the B1–B4 blockers were not found in the repository or PR texts on 15 Dec; requested from P125. They will be added here in the same PR.
