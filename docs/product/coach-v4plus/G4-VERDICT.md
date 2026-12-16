# G+4 "All packs and hardening": independent QA verdict

Status: AI-drafted 16 Dec 2026 by QA reviewer P206 (role Quinn QA), a fresh session that wrote none of this code (C6). Not separately approved by the founder. Reviewed root `v4plus/development` at `d155e4c9`. Criteria source: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md) section "G+4 All packs and hardening". Builder evidence (not a verdict): [G4-W5-GATE.md](G4-W5-GATE.md).

## Verdict: PASS WITH CONDITIONS
No blocking defect found. Every criterion holds on the evidence below. Four conditions must be carried into G+5 or the founder test (section 4); none is a reason to hold the gate.

## 1. Criteria
Method: derived from the roadmap text, then checked on the current root by running the cited tests, reading the code they cover, and 6 probes of my own (section 2).

| # | Roadmap criterion | What must be true | Evidence I ran or read | Status |
|---|---|---|---|---|
| 1 | 12 packs pass guards | At least 12 subject packs load with no fall-back and pass guards 1 to 6 (structure, copy, no promises or brands, physical safety, load validation) | `vitest run tests/v4plus/g4-*.test.ts`: 5 files, 46 passed. 15 codes (14 subjects + `general`) load with `fellBack` null. Probe P3 scanned every shown string of all 15 packs for outcome promises and brand or character names: 0 real hits (one false positive, "frozen pose" in yoga, is a plain word). Probe P4: every physical pack activity is supervised; 6 physical packs, 0 unsupervised activities. Read `guards.ts`: copy guard covers sales and fabrication words only; promise and brand checks live in the authoring test, so P3 was needed. | PASS |
| 2 | Hindi strings for the Phase 1 surfaces | Hindi exists for the Phase 1 surfaces (spec 1.09: language selects pack copy and share messages; missing falls back to English) | Probe P5: of 41 string-table keys only `share.pageInvite` equals English (F1); unknown key returns the key, never blank. Hindi share messages exist for all 7 formats (read `src/sharing/messages.ts`). Hero copy is language-aware. **Gap found:** Today feed cards (`TodayFeed`, `cardParts`), plan and roadmap studios and all pack copy contain no Devanagari and take no language; they are English only. Register row 1.09 is itself "Partial". | PASS for string table, hero, persona, assets and share messages. NOT RUN: native review. CONDITION C-1 |
| 3 | Today under 300 ms engine time, 20-batch fixture | Engine time, not paint | Re-ran with the budget forced to 0.5 ms: all 3 variants go red (23.8, 26.9, 30.8 ms), so the test can fail; at 300 ms it is green in the 46-test run. About 10x margin. Engine time only; sandbox, not a phone. | PASS (device timing NOT RUN) |
| 4 | axe clean on V4+ screens | No axe violations on V4+ screens | `vitest run -c vitest.component.config.mts tests/component/v4plus-g4-axe.test.tsx`: 5 passed. Covers 4 screens (coaching overview, plan studio drawing and gated, roadmap studio), WCAG A/AA zero, one best-practice finding F2 pinned. jsdom: no contrast, landmarks or focus. There are 26 V4+ screen files in space, experience, sharing, creative and possibilities; Today feed, insights, try-this, persona settings and sharing studio are not in the sweep. | PASS for the 4 screens in jsdom only. CONDITION C-2. Real-browser axe NOT RUN |
| 5 | Privacy audit of every outbound V4+ string | Nothing about a child can leave the app | Read `src/sharing/messages.ts`: link-only text, guard `shareGuard` blocks learner names and contacts. Probe P6: coach name or subject containing the child's name blocks the share (EN and HI). Grep of `src/space, experience, today, sharing, creative, possibilities, teaching, teachingpath, persona, analytics` for `Share.share`, `navigator.share`, `wa.me`, `mailto`, `fetch(`: none outside the two public page-link buttons. Push: `pushBody` reduces anything off the three fixed sentence shapes to the generic line; probe P1: a child-named line "Riya Sharma starts at 16:00." is cut to generic when the name is not an allowed batch name, and a newline or tail injection is cut. `handler.ts:36` passes the coach's batch names as the allow-list. | PASS. R4 accepted (below). Note: `FeesScreen` receipt share and `settings/deliver.ts` are V4, outside this gate, not reviewed |
| 6 | Analytics carry no child or page text | Closed payload | Read `toPayload`: 4 keys only, UUID-only `coachId`, closed lists for event, pack and card, own-key checks. Probe P2, 7 hostile payloads (child name as card, `constructor` and `__proto__` as pack, name as coachId, `toString` as event, UUID plus trailing name or newline): all null. Extra fields (`childName`, `pageText`) are dropped; output keys are exactly `coachId`, `event`. | PASS |

Also read, not a roadmap line: scale paths (100 per attendance read, 10k cap) 7 tests green; summary function NOT applied on `parentplus-dev` (founder confirmation pending), so the paged path runs.

## 2. Adversarial probes (my own, run on the root, scratch file removed, nothing committed)
| # | Probe | Result |
|---|---|---|
| P1 | Child name as batch name through `pushBody`: with no allow-list, a different allow-list, the coach's own batch name, and a newline or tail injection | Passes only when the name is the coach's own batch (R4, known). No allow-list at all lets it through too; the real handler always passes one. Others cut to generic. |
| P2 | 7 hostile analytics payloads and extra fields | All rejected or dropped. |
| P3 | Outcome promises and brand or character names across all 15 packs | Clean. |
| P4 | Physical packs: unsupervised activities; gated-looking skill words with no rule | None. |
| P5 | Missing or identical Hindi keys; unknown key | Only `share.pageInvite`; unknown key returns the key. |
| P6 | Child name in the coach name or subject on the share path, EN and HI; a lookalike letter in the learner name | Name cases blocked. The lookalike case passed, but only on the group format, which never prints the subject name, so it proves nothing about the lookalike guard. |

## 3. Re-run
Unit: 46 passed. Component axe: 5 passed. Forced-red timing: 3 of 3 red. `npm run check:docs`: 656 files, 0 problems. I did not re-run the full `npm run check` (the builder reports PASS; this change is docs only). Not independently re-run: the 22-file wider unit set.

## 4. Conditions and findings
- **C-1 (Hindi scope):** the criterion is met for the string table, hero, persona, assets and share. Today feed cards, studios and pack copy are English only. Decide: accept as "P4 later" (D-V4P-11) and say so in the founder test, or log a Hindi follow-up. Native review of the 10 listed keys: NOT RUN (founder).
- **C-2 (axe scope):** the roadmap says "V4+ screens"; 4 were swept in jsdom. Add the remaining screens to the sweep or run real-browser axe on the preview. NOT RUN.
- **C-3 (G+5 safety sign-off):** `reviewRequired` is set on skating and martial arts only; gymnastics, which the G+5 line names, has no flag, and nothing in `src` reads the flag (only its type). The "UI enforces reviewRequired" item in G+5 is therefore not yet true. Not a G+4 criterion; G+5 blocks on it.
- **Accepted, not blocking:** F1 (Hindi `share.pageInvite`, no screen uses it); F2 (PlanStudio heading order, best-practice only); R4 (push batch names, founder decision); R2 (10k cap silent).
- **NOT RUN:** real-browser axe, device timing, native Hindi review, real push on a phone, hosted apply of the overview summary.

## 5. Blocking items
None.
