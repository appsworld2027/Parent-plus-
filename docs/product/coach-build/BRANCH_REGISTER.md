# Branch and lane register (V4 build)

Owner: orchestrator session `PP-V4 · orchestrator`. Updated 4 Dec 2026. Parent of every lane branch: `MM/development`. Max ten active AI branches combined (founder directive 5 Dec 2026, fast-track) and at most five sessions visible. Each lane branch merges `MM/development` into itself at the start of each task and before its PR (never force-push). Integrator merges one PR at a time. Never delete a branch or close a PR without founder written authorisation.

## Roadmap at a glance
| Order | Phase | Lane | Depends on | Gate |
|---|---|---|---|---|
| 0 | V0 audit | L0 | none | G0 |
| 1 | V1 privacy, shell, v4 look, remove WhatsApp child hand-offs | L1 shell | G0 | G1 |
| 1b | Contracts: update delivery record, held update, notification payload (typed, in `src/contracts/`) | L0 | G0, merged first | none (merged with G1) |
| 2 | V2 voice | L2 voice | G1 + contracts | G2 |
| 2 | V5 money | L5 money | G1 | G5 |
| 2 | V6 growth | L6 growth | G1 | G6 |
| 3 | V3 families, parent receive path | L3 families | G2 (delivery) | G3 |
| 4 | V4 class day, daily loop | L4 class day | G1, G3 contract | G4 |
| 4 | V7 progress, tutor extras | L7 progress | G1, G2 | G7 |
| 5 | V8 hardening, release candidate | L8 hardening | G1 to G7 | G8 |

## Session plan (named; max five open)
Wave A after G1: `PP-V4 · orchestrator`, `PP-V4 · L2 voice`, `PP-V4 · L5 money`, `PP-V4 · L6 growth`, plus `PP-V4 · QA reviewer` (fresh context, started per gate, archived after). Wave B after G2: L3 families replaces L2 voice session. Wave C after G3: L4 class day and L7 progress replace finished lanes. A session is archived only after its work is committed, pushed and its handover verified on the remote.

## File ownership (two lanes never own the same file)
| Lane | Owns | Migration range (additive, `2026120_` prefix) |
|---|---|---|
| L0 orchestrator | `docs/product/**`, `testing/v4/REGISTER.csv`, `src/contracts/**`, `vitest`/`playwright` configs, `package.json`, CLAUDE.md | 0900-0999 |
| L1 shell | `src/ui/**`, `src/today/**`, `src/classshare/**`, `src/messages/**` (WhatsApp parts), `src/checkins/**` (WhatsApp parts), `src/quickstart/**`, `src/auth/**`, `src/onboarding/**`, theme tokens, navigation | 1000-1099 |
| L2 voice | `src/voice/**` (new), `src/observations/**`, `supabase/functions/transcribe/**`, `testing/v4/eval/**` | 1100-1199 |
| L3 families | `src/parent/**`, `src/roster/**` (family parts), `supabase/functions/notify-batch/**`, push delivery | 1200-1299 |
| L4 class day | `src/classes/**`, `src/followups/**`, `src/holidays/**`, `src/safety/**`, `src/messages/**` after L1 merged | 1300-1399 |
| L5 money | `src/fees/**`, UPI link module | 1400-1499 |
| L6 growth | `src/trials/**`, `src/visitors/**`, `src/coachpage/**`, `src/provider/**`, `src/staff/**` | 1500-1599 |
| L7 progress | `src/teachingpath/**`, `src/learning/**`, `src/reports/**`, `src/class-media/**`, `src/photos/**` | 1600-1699 |
| L8 hardening | `src/support/**`, `src/privacy/**`, `src/account/**`, `src/diagnostics.ts`, audit and export | 1700-1799 |
Shared files (navigation, theme, types, `supabase/migrations` numbering, test configs, `src/today/needsYou.ts` and `todayTiles.ts`) have one owner at a time: lanes request additions through L1 (UI) or L0 (contracts, configs). Lanes add tile or queue entries through the registry interface L1 exposes, not by editing the shared file.
Temporary ownership (6 Dec 2026, P96, lane L8): `App.tsx` settings mount only (S-45 `DataRequestsCard`), branch `ai/v8-s45-one-path-20261206`; lane L1 is idle, so no conflict. Ownership returns to L1 when that PR merges.
| L9 V4+ personalised space (13 Dec 2026, root `v4plus/development`) | `src/curriculum/**`, `src/persona/**`, `src/insights/**`, `src/teaching/**`, `src/possibilities/**`, `src/faq/**`, `src/identity/**`, `src/experience/**`, `src/space/**`, `tests/v4plus/**`, `testing/v4plus/**`, `docs/product/coach-v4plus/**`, `docs/engineering/coach-v4plus/**`; borrows `src/today/TodayTop.tsx`, `App.tsx`, `src/coachpage/**`, `src/teachingpath/**` one wave at a time | 1800-1899 |
Tests: each lane owns only its own files under `testing/v4/{unit,db,e2e}/<lane>/`. `e2e/acceptance/**` is never touched.


## Coordination note (4 Dec 2026)
Session `PP | Coach | wave-0 foundations | 04Dec` already runs W1 (voice: recorder, voice-draft function, voice DB, parent receive path). Lane L2 voice and the minimum parent receive path belong to it; the V4 orchestrator does not start them. V4 orchestrator takes V1 shell (after slots free), the V0 audit, gates, and the register. Before any task, check open PRs and branches to avoid duplicate work.

## Update 5 Dec 2026
Governance session unblocked V1 after merging #173 #174 #175 #176 #178 #137 #179. Voice (src/voice, src/observations, voice DB and function) belongs to session `Active | PP | Coach | W1 finish: voice feedback | 05Dec`; L1 does not touch it. Pack R-G2 allows fee reminders to one family, trial replies and invite links on WhatsApp; Q1/Q2 provisional defaults keep those 1:1 and progress-free.
## Branch register (updated 5 Dec 2026 by the orchestrator; tree and Active/Held tags also in docs/product/SESSION_STATE.md)
| Branch | Lane | Parent | Session | PR | Status |
|---|---|---|---|---|---|
| ai/coach-w0-*, docs/v4-roadmap-20261204, ai/v4-v0-audit, claude/sharp-hopper-nlzzzs | W0, L0 | MM/development | Coach wave-0 / V4 orchestrator | #169-#173, #177 | MERGED; removed by founder |
| ai/coach-w1-recorder, -voice-draft, -voice-db, -parent-receive | W1 | MM/development | Coach wave-0 and wave-1 build (Closed) | #174-#176, #178 | MERGED 5 Dec; removed by founder |
| qa/coach-keyboard-contract-20261203 | QA | MM/development | other tool | #137 | MERGED 5 Dec; removed |
| ai/docs-consolidation-20261205 | L0 docs | MM/development | Governance orchestrator | #179 | MERGED 73c222c; removed |
| ai/docs-founder-format-20261205 | L0 docs | MM/development | Governance orchestrator | #180 | ACTIVE |
| ai/coach-w1-finish-20261205 | L2 voice | MM/development (start 73c222c) | W1 finish (P29, child of orchestrator) | #184 #186 | MERGED (413f44f, 7bd6ca9, 5 Dec); 0 commits ahead; owns src/voice, src/observations, voice candidate and function, docs/product/coach-w1-voice-feedback |
| ai/coach-w1-gap-20261205 | L2 voice | MM/development (start a1dfded) | W1 / G2 gap: batch note for group remarks and coach-only safety flags (P35, child of orchestrator P28); destination MM/development by PR | #193 | MERGED (foundation success; lab and contract-lock red are known infra); owns src/voice, src/observations, voice-draft function, candidate 202612050030_voice_batch_safety.sql |
| ai/coach-w1-g2fix-20261205 | L2 voice | MM/development (start c523ed7) | G2 fixes after P37 FAIL (P38, child of orchestrator P28); destination MM/development by PR | #198 #214 | MERGED (ebd3f71, 58552c2); owns src/voice, src/observations, voice-draft and voice-retention functions, candidates 202612050040 and 202612050041 |
| ai/v4-v1-shell | L1 shell | MM/development (start SHA 73c222c) | V4 orchestrator L1 shell | #181 | ACTIVE |
| ai/v4-test-author-20261205 | L0 tests (testing/v4) | MM/development | P30 independent test author | #183 | MERGED 34e9e16 (was ACTIVE since 5 Dec @ 36c834c; purpose: scenario specs, REGISTER, eval set, G1/G2 checks; owns `testing/v4/**` and test-config include globs only; destination MM/development by PR) |
| qa/ai-qa-module | L9 QA (qa/ai-qa, tests/ai-qa-module.test.ts, docs/quality blocker register, qa-lab.yml status step) | MM/development (start SHA 7e95465) | independent AI QA role, founder request 5 Dec | tbd | ACTIVE. QA pool (separate limit of five, founder 5 Dec 10:07 IST). Sessions for QA work are named `Claude QA | <Purpose>` |
| ai/v4-contracts-20261205 | L0 contracts (src/contracts, tests/contracts-*, testing/v4/unit/contracts) | MM/development (start 413f44f) | P34 shared contracts lane (child of P28) | #188 | MERGED 473f3ee: purpose typed cross-lane contracts (update delivery, held update, notification payload); destination MM/development by PR |
| ai/v4-test-integrity-20261205 | L0 tests (`testing/v4/**`, test include globs, `scripts/check-v4-register.mjs`) | MM/development (start SHA c523ed7) | P45 test integrity lane (child of P28) | #200 (foundation, MERGED b877069); round 1 PR next | ACTIVE: purpose independent specs and tests for S-03..S-46, honest REGISTER; destination MM/development by PR |
| ai/v4-s44-v2-oracle-20261205 | S-44 oracle retarget (testing/v4/unit/hardening/S-44*, testing/v4/e2e/S-44*, REGISTER row) | MM/development (start SHA d10dc63) | P45, then P93 | #293 (closed, superseded by #294) | ALREADY INTEGRATED: every commit is in #294, squash-merged 4ad87d4; retire by rename (founder) |
| ai/v4-register-derive-20261206 | L0 tests (testing/v4/tools/derive-register.mjs, register-required-legs.json, testing/v4/unit/tools, REGISTER.csv, runs/2026-12-06-register) | MM/development (start SHA 0e0fc3c) | P93 register refresh (SESSION_STATE 2d item 6) | #304 | MERGED 20b88eb; retire by rename (founder) |
| ai/v4-register-refresh-2-20261206 | L0 tests (REGISTER.csv, runs/2026-12-06-register, G7 and branch rows) | MM/development (start SHA 20b88eb) | P93 re-derive after #299/#302 (P28) | own PR | ACTIVE until its PR merges; destination MM/development by PR |
| ai/v7-g7-close-20261206 | L7 G7 remainder (S-06 D1/D2, S-27 T9 child_cards, S-28 T4-T7, S-42 T7; migrations 202612061000) | MM/development (start SHA 4ad87d4) | P95 G7 close | #302 | MERGED c683221; fresh G7 review pending; retire by rename (founder) |
| ai/v4-classday-screens-20261206 | S-33/S-34 class-day screens | MM/development | P28 lane | #299 | MERGED 605aba0; retire by rename (founder) |
| ai/v5-money-20261205 | L5 money (src/fees, supabase/candidates/2026120514xx, testing/v4/{unit,db}/money) | MM/development (start 8611f17, 5 Dec 2026) | P36 V5 money lane (child of P28) | #194 | MERGED fe056ff (5 Dec); 0 unmerged commits; P36 closed; further V5 work by P40 on a new branch from MM/development |
| qa/hosted-journey-assertion-repair-split | QA | MM/development | P28 orchestrator | none | HELD: independent review FAIL (guard regression) |
| qa/hosted-journey-assertion-repair-20261204 | QA | MM/development | other tool | #156 | HELD (also edits protected contract-lock workflow) |
Active AI branches: 3, plus 2 held = 5 (P30 branch merged). Lane branches L3 to L8 are created only when a slot is free.
| ai/v7-progress-20261205 | L7 progress | MM/development (start c523ed7) | P44 V7 progress lane (child of P28) | none yet | ACTIVE: Teaching Path, card, home ideas, workshops, reports; owns src/teachingpath, learning, reports, class-media, photos, src/workshops; destination MM/development by PR |

## V4+ branch register (lane L9, P123)
| Branch | Parent | Purpose / start SHA | PR | Reviewed | Tests before / after | Status |
|---|---|---|---|---|---|---|
| `v4plus/development` | `MM/development` | V4+ root / 5f5b74fa | (P5) | n/a | V4+ tests 125/125 on 16b4994e | ACTIVE root @ bb1afc27 (P125, 14 Dec) |
| `v4plus/w0-foundation` | `v4plus/development` | W0 docs + engines / 5f5b74fa | #438 | independent review PASS 15/15, fixes in 320a82f3 | check PASS 320a82f3; CI foundation PASS; merged tree identical | MERGED 16b4994e; READY TO RETIRE (rename refused by auto mode) |
| `v4plus/w1-teaching` | `v4plus/development` | W0 follow-ups + W1 engines (planner, Try This, roadmap, theme/copy, experience engine, flag) / 578078e2 | #439 | independent review 3 rounds, final MERGE at c024dcf3 | before: V4+ 131/131; after: check PASS c024dcf3, V4+ 240/240 on d8f955d8; CI foundation PASS | MERGED d8f955d8; READY TO RETIRE |
| `v4plus/w3-0-page-snapshot` | `v4plus/development` | L5 W3.0 published snapshot (P127) / 9505ac88 | tbd | P126 | tbd | ACTIVE |
| `v4plus/w2-contracts` | `v4plus/development` | L4 W2.11/W2.13/W2.16 (P128) / 9505ac88 | tbd | P126 | tbd | ACTIVE |
| `v4plus/w2-persona-data` | `v4plus/development` | L3 W2.5/W2.6/W2.14 (P129) / 9505ac88 | tbd | P126 | tbd | ACTIVE |
| `v4plus/w2-today-ui` | `v4plus/development` | L1 W2.1–W2.3/W2.12 (P130) / f2784c0e | #449 | P126 MERGE | root check PASS bb1afc27 | MERGED bb1afc27; READY TO RETIRE |
| `v4plus/w2-today-ui-2` | `v4plus/development` | L1 M1–M3 follow-ups (P130) / bb1afc27 | tbd | P126 | tbd | ACTIVE |
| `v4plus/w4-engines` | `v4plus/development` | L6 W4 engines (P131) / 9505ac88 | tbd | P126 | tbd | ACTIVE |
| `v4plus/w2-m15-audit` | `v4plus/development` | L7 W2.10 (P132) / f2784c0e | #446 | P126 MERGE (22 mutations caught) | root check PASS ecd567e8 | MERGED ecd567e8; READY TO RETIRE |
| `v4plus/w5-packs` | `v4plus/development` | L7 W5 packs + W5.1 (P132) / ecd567e8 | tbd | P126 | tbd | ACTIVE |
| `v4plus/w2-studios` | `v4plus/development` | L2 W2.4/W2.7/W2.8 (P133) / 4070793a + L4 027ff2a6 | #452 | P126 FIX FIRST | tbd | ACTIVE |
| `v4plus/handover-p123` | `v4plus/development` | P123 handover + PROMPTS D/E | #444 | docs only, CI green | n/a | MERGED f2784c0e; READY TO RETIRE |
