# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

**Updated:** 5 Dec 2026, 10:20 UTC · **Parent branch:** `MM/development` @ 7bd6b03 · **Handover:** Synced to GitHub when pushed; Verified once a fresh session reads it back.
History: `docs/archive/checkpoints/` (never current). Only wave and design reports stay in `docs/product/checkpoints/`. Lane handovers live in the PR bodies named below, not here (feature PRs must not edit this file: it caused the merge-conflict loop; the orchestrator P28 batches).

## 1. Status
🛠️ **Build is running in parallel lanes under the orchestrator P28.** Merged today: framework, W1, shared contracts, test integrity foundation (#200), V5 money (#194, #201), V6 growth (#204, #206), V4 class day (#202), V3 families slice 1 (#203), V7 progress (#205, #215), V1 shell fixes (#208), G2 voice fixes (#198, #214, #218), S-21 T8 fix (#212). **Gate G5 PASSED.** G1 has failed three reviews and G2 three; fixes are in progress. Nothing is live for real users; hosted changes are on the dev project `parentplus-dev` only.

## 2. Roadmap (plan in `docs/product/coach-build/V4-ROADMAP-WITH-GATES.md`)
`W0 ✅ · V1 ⚠️ · V2 ⚠️ · V3 🛠️ · V4 🛠️ · V5 ✅ · V6 🛠️ · V7 🛠️ · V8 ⏳`
Release to `main` only with your `/approve`; nothing is ready for production.

## 2b. Gate register (reviewer must be a fresh session, never repeated)
| Gate | Phase | State | Evidence |
|---|---|---|---|
| G0 | V0 audit | PASS | `docs/product/checkpoints/2026-12-04-v4-v0-audit.md` |
| G1 | V1 shell | **FAIL x3** (P39 x2, P51 at c97142c); P52 merged #217 #222 #226 #228 (S-33 U3-U6 pass, Admin/Coach academy source, voice safety glance, My week labels); P61 finishing; fourth fresh reviewer next | Open: S-46 T6 (#227 green, held by locked e2e/acceptance SS-06 which contradicts v4 S-46 T6: needs a founder-requested ai:contract PR), Today parity with v4 (one-minute card, order) or a PM exception record, S-01/S-02 browser legs, S-34 DB leg, mounts for other lanes; the earlier claim that `check:v4-strict` passes is false (other lanes' blocked items) |
| G2 | V2 voice | **FAIL x3** (P33, P37, P55 at 92c78a2); #221 (DB cross-child guard, nothing-to-send) and #225 (screen cases, copy) merged; P60 builds the dedicated v4 Speak screen; fourth fresh reviewer next | P55 open items now fixed except layout: Speak screenshots show copy and rules match v4, LAYOUT does not (Needs-assigning card with Send-to select, delivery pills, group-note card). Oracle files edited blocked()->it() only (reviewer must confirm). NOT RUN: seeded sweep, cron, live provider (needs `VOICE_FAKE_TRANSCRIBER=true`), signed-in DB-guard call |
| G3 | V3 families | IN PROGRESS (P56) | #203 and #223 merged (InviteScreen, PviewScreen, ParentInbox). Open: connect-time push (migration + notify-batch deploy), two-device run, screenshots, mounts (P61), fresh reviewer |
| G4 | V4 class day | IN PROGRESS (P59) | #202, #219, #224 merged. Open: 29 strict-red tests (S-16 T7-9, S-17 T14, S-33 D4-6, S-34 D5, S-35 T8-10, S-36 T2-5, S-37 T14-15, S-38 T9, S-39 T6-8/U3-5; some already closed by P59), browser legs S-15/16/37/38, screenshots, fresh reviewer |
| G5 | V5 money | **PASS** (P50 independent, 5 Dec, at 43c49bc) | 86 unit/db/oracle + 19 component PASS; no auto-refund; RLS fail-closed; follow-ups: parent mount of UpiPayCard (L3), Needs-you tile (L4), re-capture screenshots without the "Signed in" toast, bulk-billing UI test; NOT RUN: hosted read-back of `money_v5_void_balance_202612051410` (founder SQL prompt), e2e fees, real UPI app. Note for founder: fee reminders and receipts go by WhatsApp with the child's name and amount (W0-T3 default "keep fee reminders") |
| G6 | V6 growth | IN PROGRESS (P41) | #204, #206 merged; candidates 1500/1510/1520 applied and read back; open: staff screen, My Week wiring, rental-end field, screenshots, hosted smoke, fresh reviewer |
| G7 | V7 progress | IN PROGRESS (P54) | #205, #215 merged; #216 open (foundation success; contract-lock red for the deleted S-05 test; P53 independent PASS) waits on a founder decision; workshop migration 202612051600 APPLIED on parentplus-dev and read back; SkillsChecklist built; open: portfolio/clips, screenshots, fresh reviewer |
| G8 | V8 release candidate | NOT STARTED | after G1..G7 |
Phase 1b contracts (P34): `src/contracts/` UpdateDeliveryRecord, HeldUpdate (30 days), NotificationPayload (body exactly "New update from your coach"); tests in `tests/contracts-*.test.ts`; independent review PASS.

Provisional product decisions (open to reversal by the founder):
| Date | By | Decision |
|---|---|---|
| 5 Dec | P35 | Group remark = BATCH-scoped draft item, never names a child. Options: attach to every child (noisy), drop (loses content), **batch item (chosen)** |
| 5 Dec | P35 | Safety remark = coach-only FLAG, never sent to parents. Options: auto-notify (rejected), ignore (rejected), **coach-only flag (chosen)** |
| 5 Dec | P41 | Seat hold 48 h, trial expiry 7 days, capability matrix does not widen owns_academy, rental warning 45 days |
| 5 Dec | P43 | Held updates kept as expired; invites stay single-use codes bound to a verified email (no join link; S-13 T12 stays blocked); left child: feedback reads stop at once, attendance and quick-signal reads at next sweep |
| 5 Dec | P31 | Family notice says "unavailable" (no reason); same-name children kept with a warning; Spotlight card keeps its locked copy (v4 "Run one-minute class" pending G1 decision) |
| 5 Dec | P54 | A monthly card already sent to a parent cannot be withdrawn yet (needs an RPC) |

## 2c. Founder test milestone M1: "A home tutor runs a week" (set 5 Dec 2026)
**Ready when (AI owns all of these):** (1) MM/development foundation green with the current queue merged (#227, #245, #253, #248, #244, #236, #247, #252, P70's Today PR); (2) gates G1, G2, G4, G5, G6 PASS by fresh reviewers (G2, G5 already PASS); (3) a Vercel preview of the integrated MM/development (MCP `create_deployment` workaround if pushes do not deploy) opening with fictional data only; (4) every row below present in `docs/product/FOUNDER_TEST_SCRIPT.md` with fictional data and an expected result. The AI posts the preview link and the row numbers in one message.
**What the founder tests (about 30 minutes, phone browser):** sign up and quick start (S-01..S-03) · Today in v4 order (one-minute class, Speak, My week) · speak a class note, approve per child, see "New update from your coach" only (rows 173+) · attendance and offline save · "I cannot teach today": nothing goes to families until "Send notice" · fees: UPI link, "I paid", one receipt (row 174) · trial request: 48 h seat hold, waitlist offer · staff: Admin sees read-only "Only the owner manages staff" (rows 176-179) · parent side: invite, own child's updates only.
**Not in M1:** live voice provider (DEBT-17), real UPI app, real families (DEBT-19), V3 two-device push, V7 card/camp polish, V8 hardening; release to `main` (needs `/approve`).
**M2 (later):** V3, V7, V8 gates PASS, then the founder `/approve` decision for `main`.

## 2d. Paused 5 Dec 2026, 21:19 IST (handover by P28)
**Merged today after the founder's approval (21:00 IST):** #227 S-46 drafts, #248 S-05, #252 S-34 notice flow, #260 Today/unwell/mounts (P80 sixth G1 review: no code defects), #265 S-45, #266 V3 connect push, #268. Gates: G2 PASS, G5 PASS; G1 passes once S-01 T25/T26 move to the launch set (founder decision: easy sign-up until launch, DEBT-21) and Today screens are re-captured; G4 FAIL x2 (5 fixes with L4); G6 fixes reviewed (#245, #253 need a re-merge of MM/development); G3 needs the two-device run; G7 needs the v4 monthly card, mounts and screenshots; V8: S-43, S-45 merged, S-44 #273 open.
**Founder:** turn off 'Confirm email' (Supabase Auth > Sign In / Providers > User Signups) on `parentplus-dev`; approve the Supabase prompt in the P76 session after P76 re-applies the adjusted S-45 migration.
**Resume order (AI):** merge #269 (decision record), #245 then #253 (P69 re-merges), #236 replacement (L4 F2); P45 moves S-01 T25/T26 and S-45 T7/T23 to `testing/v4/launch/`; L1 re-captures Today and mounts Workshops/Skills/Portfolio; L4 G4 fixes then third G4 review; new G3 successor (two-device run, screens); L7 v4 monthly card; L8 S-44 and adjusted S-45 + hosted apply; then G1/G4/G6/G7 final reviews and the M1 preview (section 2c).
**Paused lanes (Active, resume these):** P28 orchestrator, P45 test integrity, P54 L7, P69 L6, P70 L1, P74 L4, P76 L8; QA pool sessions are separate.

## 3. Next actions
| Who | Action |
|---|---|
| **AI tool (orchestrator P28)** | Merge green PRs one at a time; P61 finishes G1 then fourth G1 review; P60 builds the Speak screen then fourth G2 review; P56 builds G3 slice 2; P59, P41, P54 finish G4, G6, G7 then each gets a fresh reviewer; keep this record current in batched docs PRs. |
| **Founder** | (1) In the Supabase dashboard for `parentplus-dev` add Edge Function secret `VOICE_FAKE_TRANSCRIBER` = `true` (test flag). (2) Decide #216: merge over the red `contract-lock` (recommended; P53 independent PASS, foundation success) / send an `ai:contract` PR / hold. (3) Decide SS-06: ask the AI to prepare an `ai:contract` PR changing e2e/acceptance SS-06 to the v4 7-day draft lock (recommended; unblocks #227) / leave it. (4) Optional: keep the denylist for the coach free-text note (recommended) or remove the note field; keep the child's name in fee WhatsApp texts?; delete merged branches. |

## 4. Sessions (index P<n>; tag Active / Closed; children nested under their creator; next index P62)
| # | Tag | Session title (exact) | Purpose | Note |
|---|---|---|---|---|
| P28 | **Active** | `Active \| P28 \| Orchestrator` | Framework, merges, session lifecycle, registers | child of P26 |
| P61 | **Active** | ↳ `Active \| P61 \| L1 Shell Parity` | G1 remainder: mounts, Today parity, S-01/S-02/S-34 legs; owns src/today, App.tsx | successor of P52; branch ai/v4-l1-parity-20261205 |
| P60 | **Active** | ↳ `Active \| P60 \| V2 Speak Screen` | Dedicated v4 Speak screen (G2 layout) | successor of P57; branch ai/v2-voice-g2d-speak-20261205 |
| P56 | **Active** | ↳ `Active \| P56 \| V3 Families Slice 2` | Connect push, two-device run, screenshots (G3) | successor of P43; branch ai/v3-families-s2-20261205 |
| P54 | **Active** | ↳ `Active \| P54 \| V7 Progress Successor` | Portfolio/clips, screenshots (G7); PR #216 held | successor of P44; branch ai/v7-progress-20261205 |
| P59 | **Active** | ↳ `Active \| P59 \| V4 Class Day Successor` | Close G4 strict reds, browser legs, screenshots | successor of P58; branch ai/v4-classday3-20261205 (PR #229) |
| P41 | **Active** | ↳ `Active \| P41 \| V6 growth lane` | Staff screen, My Week wiring, screenshots, smoke (G6) | branch ai/v6-growth-3-20261205 |
| P45 | **Active** | ↳ `Active \| P45 \| Test integrity lane` | Independent test author; flips blocked() tests when lanes ship | branch ai/v4-test-integrity-20261205; owns `testing/v4/**` |
| P46 | **Active** | `Claude QA \| AI QA module` | AI QA role: `qa/ai-qa`, blocker register | owns qa/ai-qa, tests/ai-qa-module.test.ts; PR #185 merged |
QA chain (separate from P28): see testing/QA_SESSION_STATE.md

Closed (history in Git): P1 to P27, P29 to P40, P42 to P44, P47 to P53, P55, P57, P58 and the S1 setup session. Reviews: G1 P39 x2 and P51 FAIL; G2 P33, P37, P55 FAIL; G5 P50 PASS. Rule: AGENTS.md A14; at most ten Active; now 9.

## V4 test integrity (P45, 5 Dec 2026): the testing gate is real
**State (round 2, 5 Dec):** foundation and round 1 merged (#200, #209, #210, #213); round 2: audit of every change other lanes made to the oracle tests (7 auditors, 2 skeptics per claim: **no weakened oracle assertion**, 52 legitimate blocked-to-plain flips), 10 new browser journeys with fresh reviewers (S-01, S-02, S-05, S-07, S-15, S-16, S-27, S-30, S-37, S-38), register re-derived from strict runs (`testing/v4/runs/2026-12-05-test-integrity/results.csv`): **25 PASS, 27 BLOCKED by builder lanes, 0 NOT RUN**; every scenario has a browser leg. Removed a committed `node_modules` symlink that broke `npm ci`.
**Gate mechanics (no hidden switch):** `blocked('P<n>', ..., '<phase>')` / `blockedTest` must fail by assertion in a normal run; a phase set to `passed` in `testing/v4/gates.json` runs them plain inside `npm run check`; `npm run gate:v4` = strict reviewer run; `npm run check:v4-register` (in `npm run check`) fails a PASS without a results.csv row, skips/todo/fixme, unknown blocked owners, boilerplate specs. Browser runs need `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` in this environment.
**Defects in builder-written tests (not independent; they encode invented behaviour), owners please fix or replace:** S-17 caps the unmarked list with "and N more" (`unit/classday/s15-s16-s17-s19.test.ts`; prototype lists every name); S-35 eligibility "excused only" and 7-day expiry are open decisions D-11, D-14 (`unit/classday/s35.test.ts`); S-39 copy differs from the prototype (`S-39-announce-screen.test.tsx`); S-13 invite wording and S-14 held-note countdown differ from the prototype (`unit/families/families.test.ts`); S-27 thin-month and empty-card copy differ (`unit/progress/s27-monthly-card.test.ts`); S-06 guard test asserts on an immutable value (`s06-promise-guard.test.ts`); S-29 title overstates coverage (`db/money/money-database.test.ts`). The oracle files stay the authority.
**Open gaps for builders (strict reds):** see the BLOCKED rows in `testing/v4/REGISTER.csv` and each spec; examples: S-04, S-08 to S-12 (P41), S-13, S-14, S-41 (P43), S-16, S-17, S-33 to S-39 (P42), S-05, S-06, S-27, S-28, S-42 (P44), S-43 to S-45 (P28), S-01 banned-word rule (P28), S-46 (P31).
**Clock audit (P28 task, 5 Dec):** `npm run check:v4-clock` (`SHIFT_DAYS=60`/`400`) re-runs all `tests/` and `testing/v4/` with the clock moved forward (PGlite `now()` follows it). The six files P28 named pass at +400 days; two real time bombs found: `testing/v4/db/classday` S-33/S-34 fixtures (fixed: fixed future date 2035-03-10) and `tests/workspace-attendance.test.ts` (fails at +60 days, builder file, not edited: owner please move its dates). Trials oracle now loads `202612051500_trial_seat_holds`, ages holds via `hold_expires_at`, resets state per test; 8 blocked cases now pass and are plain tests, 6 stay red (S-09 T1, T5; S-10 T7 to T9; S-11 T2) for P69.
**Handover P45 (paused 5 Dec 9:19 PM IST, founder pause via P28; PR #275 held open for P28 to merge as integrator: register 29 PASS, S-16 e2e timeout fix):** resume steps in order: (1) record check: DEBT-21 and the founder decision are in PR #269 (AGENTS.md section 8 '5 Dec 2026 (evening)'); once merged, move S-01 T25/T26 (`e2e/S-01-browser.spec.ts`) and S-45 T7/T23 (`db/hardening/S-45-data-export-closure-request.test.ts`) verbatim into `testing/v4/launch/` (plain tests, 'launch: re-enable'), exclude that folder in `vitest.config.mts`, add `testing/v4/tools/{vitest,playwright}.launch.config.ts` and `npm run check:v4-launch`, list every moved line in the PR body, ask P76 whether the S-45 'verified' state survives; (2) refresh REGISTER from strict runs (`npm run gate:v4` plus `V4_STRICT=1 npx playwright test testing/v4/e2e`, browser needs `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`) after #227 #245 #248 #252 #253 #260 #265 #273 merge, audit each lane's edits to oracle files for weakening, flip passing blocked() to plain tests; (3) take over P69's #245 harness lists (candidates 1540 and 1550) and S-07 BLOCK text check against prototype v4; (4) S-34 T2/T3 and S-33/S-37 flips after P70's mounts merge; (5) write browser legs still missing (S-46, S-06, S-08, S-09, S-28, S-41, S-45); (6) run `npm run check:v4-clock` (also 400 days) after each big merge; builder file `tests/workspace-attendance.test.ts` fails at +60 days (not mine); (7) fresh reviewer runs `npm run gate:v4` for G1, G2, G6. Merge rule: contract-lock green and foundation failures a subset of the base's, listed in the PR body.

## AI QA module and Vercel (P46, 5 Dec)
`qa/ai-qa/` (charter, authority, scenario template, agent prompt), `npm run qa:ai:gate|lint|target`, PR #185 merged (a9579e6). Blocker register `docs/quality/PARENT_PLUS_PERMANENT_QA_BLOCKER_REGISTER.md`. Vercel: push-triggered deployments did not fire after 19634af (cause unknown, likely the GitHub-to-Vercel webhook; dashboard settings were fine). Workaround: Vercel MCP `create_deployment` with gitSource {type github, ref MM/development, repoId 1454222493, sha <tip>} builds a preview in about 55 s. Playwright browser downloads and hosted egress (vercel.app, supabase.co) are blocked in this workspace; hosted screenshots run in GitHub Actions.

Permanent preview fix (branch `qa/vercel-preview-ensure`, parent MM/development, start SHA 7bd6b03b, P46): `.github/workflows/vercel-preview-ensure.yml` + `scripts/ensure-vercel-preview.sh` create the exact-commit preview via the Vercel API when Vercel has not built it in about 80 s (preview only). Live run NOT RUN until merged. Branch retirement of `qa/ai-qa-module` (rename to `Delete/qa/ai-qa-module`) blocked by the API proxy; stays ready to retire.

PRD trace (branch `qa/ai-qa-automation`, parent MM/development, start SHA 7c069e83, P46): `npm run qa:ai:coverage` found 27 of 87 PRD sub-features (all Parent, P1 to P11) with no scenario trace in docs/product/*; `--write` drafted 237 NOT RUN scenarios in the existing format at docs/product/parent-prd-trace/ (oracle: PRD requirement bullets). No new runner or store: the existing test pack and hosted screenshot report are reused. **Defect found, not mine to fix:** `scripts/build-test-pack.py` fails because coach-w1-families, coach-w1-voice-feedback, coach-w3-money, coach-w4-business and coach-w5-tutor-extras have no TEST_DATA.csv, so the master pack is stale until those lanes add it. Hosted screenshots for the new rows: NOT RUN.

## 5. Branches (each under its immediate parent)
```
main                                   protected; release only by founder /approve (1 commit ahead of MM/development: #166)
└─ MM/development                      integration parent
   ├─ ai/v4-v1-shell, ai/v4-v1-g1, ai/v4-v1-g1b          MERGED (#181 #192 #196 #208); ready to retire
   ├─ ai/v4-l1-wire-20261205, -wire-2-, -g1fix-, -mounts-   MERGED (#217 #222 #226 #228); ready to retire
   ├─ ai/v4-l1-drafts-20261205         HELD    P52 (#227, per-coach drafts; waits for founder ai:contract PR for SS-06)
   ├─ ai/v4-l1-parity-20261205         ACTIVE  P61 (G1 remainder); parent MM/development
   ├─ ai/coach-w1-g2fix-20261205       MERGED  (#198 #214 #218); ready to retire
   ├─ ai/coach-w1-gap-20261205         MERGED  (#193); ready to retire
   ├─ ai/v2-voice-g2c-20261205, ai/v2-voice-g2c-screens-20261205   MERGED (#221 #225); ready to retire
   ├─ ai/v2-voice-g2d-speak-20261205   ACTIVE  P60 (Speak screen); parent MM/development
   ├─ ai/v3-families-20261205          MERGED  (#203 #223); ready to retire
   ├─ ai/v3-families-s2-20261205       ACTIVE  P56 (G3 slice 2); parent MM/development
   ├─ ai/v4-classday-20261205, ai/v4-classday2-20261205   MERGED (#202 #219 #224); ready to retire
   ├─ ai/v4-classday3-20261205         ACTIVE  P59 (G4 reds); parent MM/development
   ├─ ai/v5-money-20261205, ai/v5-g5-close-20261205      MERGED (#194 #201); ready to retire
   ├─ ai/v6-growth-20261205, ai/v6-growth-2-20261205     MERGED (#204 #206); ready to retire
   ├─ ai/v6-growth-3-20261205          ACTIVE  P41 (staff screen, My Week, screenshots); parent MM/development
   ├─ ai/v7-progress-20261205          ACTIVE  P54 (V7; #205 #215 merged; #216 open; contract-lock red, P53 PASS)
   ├─ ai/v4-test-integrity-20261205    ACTIVE  P45 (#200 merged; later rounds)
   ├─ qa/ai-qa-module, ai/v4-contracts-20261205, ai/coach-w1-finish-20261205, ai/v4-test-author-20261205, qa/hosted-journey-assertion-repair-split, ai/docs-founder-format-20261205, ai/docs-orchestration-20261205   MERGED; ready to retire
   └─ qa/hosted-journey-assertion-repair-20261204   HELD  PR #156, edits a protected workflow
qa/reports, qa/consolidated-20261203, Delete/chatgpt-public-repo-worker   archives; leave alone
```
Active branches: 8 plus 1 held (limit ten). Rename-retirement is refused by this session's proxy (403), so merged branches wait for the founder to delete them. Lane map and file ownership: `docs/product/coach-build/BRANCH_REGISTER.md`.

## 6. Facts and traps
- CI: `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-fetch step (infrastructure) and, for real, when a lane edits or deletes recognised assertions in locked or independent tests (needs a fresh reviewer's PASS and possibly an `ai:contract` PR). Merge only when `foundation` = success.
- Merge-conflict loop: feature PRs must not edit this file, BRANCH_REGISTER.md or REGISTER.csv; the orchestrator batches. Git `merge=union` helps only local merges, not GitHub's.
- Merge with the REST API only: `gh api -X PUT repos/appsworld2027/Parent-plus-/pulls/N/merge -f merge_method=merge`; update with `.../update-branch`. The harness denies compound push-and-merge commands: run push, wait, merge as separate calls.
- Needs a founder-requested PR (protected paths): AI Org `BRANCH_MANAGEMENT.md` lacks the rename section; `qa-hosted-headless.yml` still ignores a moved checkpoints path; #156 (contract-lock workflow).
- Limits: ChatGPT, Claude.ai and Gemini cannot load repo files themselves (paste route in `docs/session-handover/PROMPTS.md`); coach v3 docs stay because `BASELINE.json` and locked tests pin them.
- Hosted changes so far on `parentplus-dev` (see `docs/engineering/DATABASE_CHANGES.md`): voice 0040/0041/0042 plus `voice-draft` v7, `voice-retention` v1; money 1400 and the void view (read-back NOT RUN); growth 1500/1510/1520; class day 1310/1320; families 1200.
