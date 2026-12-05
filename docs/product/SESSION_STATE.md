# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

**Updated:** 5 Dec 2026 · **Parent branch:** `MM/development` @ 473f3ee · **Handover:** Synced to GitHub; Verified once a fresh session reads it back.
History: `docs/archive/checkpoints/` (never current). Only wave and design reports stay in `docs/product/checkpoints/`.

## 1. Status
🛠️ **Four parallel lanes are active:** P31 finishes the V1 shell (gate G1), P35 closes the 14 failing voice cases (gate G2 FAIL), the orchestrator P28 merges and starts new lanes. Merged today: framework, Wave 1 (#184, #186, #189), test plans (#183), QA spec repair (#187), shared contracts (#188). Nothing is live for real users; the voice tables and function are on the dev project only.

## 2. Roadmap (Coach side first, then Parent side; plan in `docs/product/coach-build/`)
`W0 ✅ · W1 🛠️ (finishing) · W2 ⏳ · W3 ⏳ · W4 ⏳ · W5 ⏳ · W6 ⏳ · Parent side ⏳`
| Wave | What | State |
|---|---|---|
| W0 Foundations | In-app-only child content, content-free push, hygiene | ✅ Done and merged |
| W1 Voice feedback | Tutor speaks, AI drafts per child, tutor approves; parent sees own child's notes | 🛠️ Testing complete and MERGED (#184, #186): contract fixed, review screen (T7), applied and deployed on `parentplus-dev`, e2e 4/4, founder test row 173. Open: Needs-you row (shell lane), dev secret `VOICE_FAKE_TRANSCRIBER`, live provider (DEBT-17) |
| W2 Daily loop | Today, schedule, attendance edge cases, messaging | ⏳ Not started (needs W1) |
| W3 Money | Fees, UPI link, disputes | ⏳ |
| W4 Business rules | Trials, pause, staff, one academy | ⏳ |
| W5 Tutor extras | Skills, portfolio, home practice, reports | ⏳ |
| W6 Hardening | Acceptance, hosted verification, release readiness | ⏳ |
Release to `main` only with your `/approve`; nothing is ready for production.

## 2b. Gate register (V4 roadmap; reviewer must be a fresh session)
| Gate | Phase | State | Evidence |
|---|---|---|---|
| G0 | V0 audit and delta | PASS | `docs/product/checkpoints/2026-12-04-v4-v0-audit.md`; independent review 4 Dec |
| G1 | V1 shell, privacy, v4 look | IN PROGRESS (P31) | Reviewer checks written by P30 in `testing/v4/unit/g1-*.test.ts` (run `V4_STRICT=1 npx vitest run testing/v4/unit`). Push body test PASS. RED, owned by P27: `wa.me` in `src/observations/whatsapp.ts:10` and `src/classshare/plan.ts:56`; S-33 notice says "your coach is unwell". Still needs Today screenshots, S-02 and S-46 journeys; S-01 and S-34 unit legs PASS, browser legs NOT RUN |
| G2 | V2 voice | IN PROGRESS (P35 delivered the 14 red cases; two review subagents found safety-recall gaps, fixed and re-tested; P33-style fresh gate re-review by the orchestrator pending) | P35 (branch ai/coach-w1-gap-20261205): `V4_STRICT=1 npx vitest run testing/v4/eval` 82/82 PASS (known-red list emptied); batch note and safety flags built end to end (splitter, migration 202612050030 applied to parentplus-dev and read back, voice-draft v4 deployed and read back, review screen, Needs-you and safety-glance counts). e2e/voice-feedback.spec.ts 4/4 PASS locally. Still NOT RUN: S-20 to S-26 journeys against the live provider (DEBT-17), authenticated call on dev (founder secret VOICE_FAKE_TRANSCRIBER=true), screenshot parity with v4 Speak states, wiring `voiceSafetyGlance` into Today (src/today is the shell lane's) |
| G5 | V5 money | **FAIL on first independent review (P37 subagent, 5 Dec); 4 of 7 defects fixed, re-review pending** | Review: core PASS (UPI amount from server, one receipt on double confirm, immutability, credit cap, security); defects: stale bulk-billing amounts (fixed: context reloaded after apply_due_fee_plans), overpayment hidden (fixed: shown), reminder logged with no send (fixed), UUID button labels (fixed); STILL OPEN: screenshots of success states vs v4 upi/inv/reverse NOT RUN (e2e mock did not serve V5 calls; `testing/v4/runs/2026-12-05-V5/failure-state-*.png` only show load-failure states), no UI test for bulk billing with a pending plan. Tests: 2106 unit, 503 component, 29 fee e2e specs PASS (local, PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium). Accepted gaps: parent mount (L3), Needs-you tile and follow-up registry (L4, not exposed) |
| G3, G4, G6 to G8 | V3 families, V4 class day, V6 growth, V7 progress, V8 release candidate | NOT STARTED | start per roadmap order; V5 and V6 after G1 |
Phase 1b contracts (P34, branch ai/v4-contracts-20261205): `src/contracts/` has UpdateDeliveryRecord (sent/held/read/withdrawn, legal transitions), HeldUpdate (30 days, expiry rule) and NotificationPayload (literal types; body exactly "New update from your coach"; guard and assert reject extra fields). Tests `tests/contracts-*.test.ts`, `testing/v4/unit/contracts/`, REGISTER V4-CON-01..06 PASS. Independent review (C6, fresh agent) PASS on all three contracts; 5 Medium findings (guard bypass by hidden/symbol/inherited keys, extra-field leak in records, timezone-dependent timestamp parsing, clear error on bad state) fixed test first; weak static test V4-CON-03 is a name blacklist, accepted (literal types are the real guard). Low residuals: no monotonic timestamp check; delivery record and HeldUpdate are not coupled (held->sent after expiry is the caller's rule, expireHeldUpdates only filters). Also removed 13 now-passing ids from `testing/v4/eval/known-red.json` (P29 splitter fix; the file's own rule), which had turned the foundation check red on base.
Provisional product decisions (open to reversal by the founder):
| 5 Dec 2026 | P35 | **Group remark ("everyone did well today")** becomes a BATCH-scoped draft item (scope `batch`, no child). The tutor approves it; approval creates the same in-app update for each enrolled family (one `batch` observation, one handoff per child); it never names a child and is refused if it does. Options: attach to every child draft (noisy, leaks the group remark into child notes), drop it (loses content), **batch item (recommended, chosen)**. |
| 5 Dec 2026 | P35 | **Safety remark ("fell", "allergy", "bullying")** becomes a coach-only FLAG (category injury, distress, harm, disclosure) on its draft item. It starts skipped, is never sent to parents (the app and `finish_voice_draft` both refuse it), and shows to the coach as a counts-only safety glance and Needs-you line. Options: auto-notify parents (rejected: promise and privacy), ignore (rejected), **coach-only flag (recommended, chosen)**. Wording flags (ranking, label-word) only warn the tutor and may be sent after editing: AI-chosen refinement, reversible. |

## 3. Next actions
| Who | Action |
|---|---|
| **AI tool (orchestrator P28)** | Merge green PRs one at a time; P31 gets G1 through a fresh reviewer; P35 closes the 14 red voice cases, then a fresh G2 re-review; when G1 passes start the money (L5) and growth (L6) lanes within the five-branch limit; keep this record current. |
| **Founder** | One click when convenient: in the Supabase dashboard for `parentplus-dev` add Edge Function secret `VOICE_FAKE_TRANSCRIBER` = `true` (a test flag, not a credential); until then the voice function answers "setup needed". Optional: delete merged branches; send the `contract-lock` workflow change (#156 part) as your own PR. |

## 4. Sessions (index P<n>; tag Active / Closed; children nested under the session that created them; next index P38)
| # | Tag | Session title (exact) | Purpose | Note |
|---|---|---|---|---|
| P28 | **Active** | `Active \| P28 \| Orchestrator` | **Orchestrator**: framework, merges, session lifecycle, indexes | child of P26 |
| P31 | **Active** | ↳ `Active \| P31 \| V1 shell finish` | Gate G1: privacy tests, v4 look, Today, Needs-you row for voice drafts | created by P28 03:50 UTC; successor of P27; owns src/ui, today, classshare, messages, auth; branch ai/v4-v1-shell |
| P35 | Closed | ↳ `Closed \| P35 \| Voice batch note and safety flags` | Close the 14 red G2 cases (batch note, safety flags) with provisional decisions | created by P28 03:55 UTC; owns src/voice, src/observations, voice SQL and function; branch ai/coach-w1-gap-20261205 |
| P36 | Closed | ↳ `Closed \| P36 \| V5 money lane` | Phase V5 money, gate G5: UPI link, fee plans, claims, credit notes, reconciliation (lane L5) | created by P28; owns src/fees, migrations 1400-1499, testing/v4/{unit,db}/money; branch ai/v5-money-20261205 |
| P37 | **Active** | ↳ `Active \| P37 \| V5 money screens and G5` | Successor of P36: V5 screens built (MoneyScreens.tsx), G5 reviewer FAIL then fixes; next: success-state screenshots, re-review, merge #194 | created by P36 04:53 UTC (session_01GSzEdeGYJ2cP12zkRkz7nd); branch ai/v5-money-20261205 |
| P34 | Closed | ↳ `Closed \| P34 \| Shared contracts lane` | Typed contracts in `src/contracts/` (phase 1b) | child of P28; PRs #188 and #190 merged; owns src/contracts, tests/contracts-* |
| P33 | Closed | ↳ `Closed \| P33 \| G2 voice gate review` | Independent G2 review: verdict FAIL (14 strict cases) | child of P28; read-only; fresh re-review needed after P35 |
| P32 | Closed | ↳ `Closed \| P32 \| QA hosted spec repair` | Safe hosted write-journey spec repair without the workflow edit | PR #187 MERGED b868832; hosted run NOT RUN (needs hosted secrets) |
| P30 | Closed | ↳ `Closed \| P30 \| V4 test author` | Independent tests: S-01 to S-46 specs, REGISTER, eval set, G1 and G2 checks | PR #183 merged (34e9e16) |
| P29 | Closed | ↳ `Closed \| P29 \| W1 voice finish` | Wave 1 finish | PRs #184 #186 #189 merged |
| P27 | Closed | ↳ `Closed \| P27 \| V1 shell part 1` | V1 part 1 | PR #181 merged; handover to P31 |
| P26 | Closed | `Closed \| P26 \| Coach W0-W1 build` | Built W0 and W1 code | Platform flags unpushed work: check before archiving |
| P25, P24 | Closed | `Closed \| P25 \| Launch timeline`, `Closed \| P24 \| Branch merge` | Nothing pending | |
P1 to P23 and the S1 setup session are Closed (older titles use `Closed: P<n> ...`; same meaning). Rule: AGENTS.md A14. Max five Active; now 3 (P28, P31, P37).

## Wave 1 finish (P29, 5 Dec 2026, PR #184, branch ai/coach-w1-finish-20261205 from 73c222c)
**State: code, tests, docs and parentplus-dev changes done; PR into MM/development (see Pull requests); the wave is "Testing complete" and merged (#184 413f44f, #186 7bd6ca9). Not "Ready for founder testing" until (1) the dev-only secret below is entered and (2) the Today lane wires the Needs-you row.**
Built: contract aligned (candidate 202612040010 now has `reserve_voice_note`, `voice_note_roster`, `save_voice_draft`, `finish_voice_draft`, `assign_voice_draft_item`, `mime`, 5-argument `create_voice_note`; recorder and function use the tested names); W1-T7 (`src/voice/ReviewDraft.tsx`, approve/discard/assign service, wired into the Post screen); fake transcriber behind `VOICE_FAKE_TRANSCRIBER=true`; Recorder length-probe timeout (an uploaded file could hang on "Saving"); docs `docs/product/coach-w1-voice-feedback/` (ACCEPTANCE, SCENARIOS 39 rows with workbook `testing/workbooks/coach-w1-voice-feedback.xlsx`), founder test row 173, status map C12.1-C12.3 = Partial.
Evidence: `npm run check` green on the branch (164 unit files, 1,830 passed, 2 expected fail; 59 component files, 467 passed; docs 0 problems) before the last splitter rule; rerun result in the PR. `e2e/voice-feedback.spec.ts` 4/4 PASS (local Chromium, stubbed backend). DB tests: voice-notes-database 19, voice-approve-database 8. Shown failing first: contract and approve SQL, service, splitter, fake transcriber, Recorder timeout; NOT shown failing first: ReviewDraft component tests (written after the component).
Hosted (parentplus-dev only; checkpoints 6ce38eb and f9c2c54): migrations `voice_notes_202612040010` and `voice_notes_followup_202612050020`; Edge Function `voice-draft` v3. Read-only verification and the row in `docs/engineering/DATABASE_CHANGES.md`. pg_cron available, not installed.
Independent review (C6, fresh agent): first pass SIGN OFF WITH FIXES (1 HIGH, 3 MEDIUM; all fixed test-first); re-review SIGN OFF WITH FIXES with only LOW residuals, one of which (bare shared first name after a full name) was fixed after. Accepted residual risk: retry with edited text after a partial send raises a revision error; `finish_voice_draft` is owner-callable and the app enforces 'handoff exists'; failed attempts count toward the monthly quota; queued blob deletions (`coach_private.voice_object_deletions`) have no consumer until the wave 6 purge job, so if the function's own blob delete fails the audio stays until then (Wave 1 acceptance item 2 is met by the database state, not yet by storage in that failure case).
NOT RUN: live provider (DEBT-17); authenticated call of `voice-draft` on dev; `purge_expired_voice_data()` on dev; native microphone; Vercel preview; parent receive re-run beyond the full check (#178's tests are inside it); push content check on hosted.
Decisions (one line each): purge scheduling by a scheduled Edge Function in wave 6, not by enabling pg_cron now; fake transcriber only with the explicit flag; Needs-you integration handed to the shell lane (`src/today` not touched): use `voiceDraftsNeedsYou(await loadPendingDrafts())` from `src/voice/service.ts`; sentences naming two children go to unassigned.
**Founder/AI-blocked steps (one batch):** (1) in the Supabase dashboard for parentplus-dev, add Edge Function secret `VOICE_FAKE_TRANSCRIBER` = `true` (the AI tool cannot enter values); without it `voice-draft` answers 503 SETUP, which is fail-closed. (2) `/approve` for any release to `main` (not requested here).

## V4 build, lane L1 shell (session `Active | PP | V4 orchestrator L1 shell | 04Dec`), 5 Dec 2026
Branch `ai/v4-v1-shell` (parent `MM/development`, start 73c222c, PR into `MM/development`). Gate G0 PASSED (fresh review, 4 Dec); plan in `docs/product/coach-build/V4_DELTA.md`, lanes in `BRANCH_REGISTER.md`, test register `testing/v4/REGISTER.csv`, V0 checkpoint `docs/product/checkpoints/2026-12-04-v4-v0-audit.md`.
| V1 item | Status | Evidence |
|---|---|---|
| Password length by characters, unconfirmed sign-in and 60 s resend, sign-out warning (S-01, S-02, S-46 part) | Built, tested (unit, dev; e2e auth, parent-workspace and SU-* specs PASS locally) | `testing/v4/unit/auth/`; `src/auth/flows.ts`. Decisions: leaked or common passwords stay refused by the login service (locked acceptance SU-10 expects the service call), not by the client; the v4 reset-sent screen is NOT built because existing e2e auth specs expect the recovery form to stay (difference recorded, PM decision needed if v4 wins) |
| Static test: no child content via wa.me (R-G2 allow-list) | Built, tested | `testing/v4/unit/privacy/channels.test.ts` V1-PRIV-01..08 (shown failing on a deliberate bad link) |
| S-33, S-34 pure rules | Tested; database level NOT RUN | `testing/v4/unit/privacy/cancel-notices.test.ts` |
| v4 tokens, nav, menu, Needs-you cards, NoConnect reconnect screen, greeting | Built, tested (component) | `testing/v4/unit/today/V1-today.test.tsx` 13 tests; `npm run check` PASS |
| Today side by side with v4 | NOT DONE: app capture exists (`testing/v4/runs/2026-12-05-V1/screens/app-today.png`); the v4 Today capture failed (prototype internals not reachable from the script) | gap |
**Open for G1 (not passed):** v4 Today capture and parity list; one-minute-class card and Today's classes section; Needs-you copy pinned by locked acceptance specs (differences need a PM record); unwell notice wording ("your coach is unwell" vs v4 no health reason, src/classes, product decision, recommended: "unavailable"); S-46 7-day unsent-draft lock (voice lane); `OfflineNote` not wired; draft counts per item (`src/classes/localDrafts.ts`); `WhatsAppReview.tsx` and `feedbackMessage` unused legacy wa.me (observations lane to delete); push body test is W0 (WPN-07). NOT RUN: e2e, hosted, independent G1 review.
**Founder questions (PROVISIONAL defaults applied):** fee receipts in-app only vs WhatsApp (kept 1:1 per R-G2); trial replies no child name; held updates 30 days; assistant role scope.

## Next action
1. P35 (this lane): batch note and safety flags delivered; awaiting independent G2 re-review and merge. Shell lane: also show `voiceSafetyGlance(drafts)` (src/voice/service.ts) in the coach's safety glance.
2. Founder: enter the dev-only secret `VOICE_FAKE_TRANSCRIBER=true` in the Supabase dashboard, then try founder test row 173. Whether #156 may change the contract-lock workflow is still open.
3. Shell lane: wire `voiceDraftsNeedsYou(await loadPendingDrafts())` into Needs you.
## 5. Branches (each under its immediate parent)
```
main                                   protected; release only by founder /approve (1 commit ahead of MM/development: #166, workflow change)
└─ MM/development                      integration parent
   ├─ ai/v4-v1-shell                   ACTIVE  P31 (G1); PR #181 part 1 merged
   ├─ ai/coach-w1-gap-20261205         MERGED  P35 (start a1dfded): batch note and safety flags; PR #193; ready to retire
   ├─ ai/v5-money-20261205             ACTIVE  P36 (V5 money, G5); parent MM/development @ 8611f17
   ├─ qa/ai-qa-module                  OPEN    PR #185, owner unknown (not P28); foundation success; counts toward the limit
   ├─ ai/v4-contracts-20261205         MERGED  PR #188 #190; P34 closed; ready to retire
   ├─ ai/coach-w1-finish-20261205      MERGED  PR #184 #186 #189 (P29); ready to retire
   ├─ ai/v4-test-author-20261205       MERGED  PR #183; ready to retire
   ├─ qa/hosted-journey-assertion-repair-split   MERGED  PR #187 (b868832); ready to retire
   ├─ ai/docs-founder-format-20261205, ai/docs-orchestration-20261205   MERGED  PR #180, #182; ready to retire
   └─ qa/hosted-journey-assertion-repair-20261204   HELD  PR #156, edits a protected workflow and carries the same guard regression
qa/reports, qa/consolidated-20261203, Delete/chatgpt-public-repo-worker   archives; leave alone
```
Active 4 plus 2 held = 6 (P35 branch is short-lived; limit exception recorded) (limit 5). Merged and removed by the founder on 5 Dec (verified): all wave 0 and wave 1 branches, docs and QA branches, `ai/docs-consolidation-20261205` (PR #179, merge 73c222c). Rename-retirement was denied by the tool; the founder deletes merged branches.
Lane map and file ownership: `docs/product/coach-build/BRANCH_REGISTER.md`.

## 6. Facts and traps
- QA test fix: P32 restored `readOnlyRpcs`, `allowedReads` diagnostics and `get_student_safety_card`; X-002 uses `.first()` on the date-labelled Missing-attendance row (sorted by start, so the ended class). Independent review PASS on 4 points (5 Dec); `npm run check` PASS; hosted run NOT RUN. #156 untouched (its workflow edit is the founder's call).
- CI: `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-fetch step (infrastructure). Merge only when `foundation` = success.
- Needs a founder-requested PR (protected paths): AI Org `BRANCH_MANAGEMENT.md` lacks the rename section and the five-branch ceiling; `qa-hosted-headless.yml` still ignores a moved checkpoints path; #156.
- Limits: ChatGPT, Claude.ai and Gemini cannot load repo files themselves (paste route in `docs/session-handover/PROMPTS.md`); coach v3 docs stay because `BASELINE.json` and locked tests pin them; about 85 feature folders were not audited line by line.

## 7. Last milestone: documentation framework (merged, PR #179)
One rulebook (`AGENTS.md`, rules A1 to A14), one index (`docs/README.md`), one live record (this file), drift check `npm run check:docs`. Markdown files 532 to 444; checkpoints 71 to 6. Combined check on `MM/development`: 1,794 unit and 457 component tests passed, 0 docs problems; e2e and hosted checks NOT RUN. Fresh-session review of the framework: 8 of 11 questions clear, 3 gaps fixed. Not verified: how ChatGPT and Claude.ai behave with the paste route.

## V5 money lane (P36, 5 Dec 2026) checkpoint
Branch `ai/v5-money-20261205`, parent `MM/development`, start 8611f17, destination PR into `MM/development`. Slug `coach-w3-money`.
CHECKPOINT BEFORE HOSTED CHANGE (C2/C8): about to apply to `parentplus-dev` only (additive): reviewed candidate `202612010071_fee_invoice_disputes` (missing there) then `202612051400_money_v5.sql`. Read-only precheck: 7 of 8 required tables present, parent link approval column present, helpers present, 3 test invoices and 2 payments exist (kept; the new immutability trigger does not touch old rows). Rollback notes are in each file header.
Provisional decisions (log, open to reversal): (1) credit notes reduce the balance and stay on a voided invoice; (2) a follow-up closed as "Paid, recorded" stays closed if a receipt is later reversed; (3) a fee change starts today or later, never backdated, and billing for a month uses the batch fee in force; (4) fee reminder to one family stays outside the app only as R-G2 allows (no child progress); in-app is the default.

### V5 handover (P36 to successor, 5 Dec 2026) status: Saved locally, Synced to GitHub when pushed, Verified when a fresh session reads it back
Objective: gate G5 (S-29 to S-32 pass, upiLink tests, one receipt on double confirm, invoices immutable, screenshots match v4, fresh reviewer verdict).
DONE with evidence (PR #194 into MM/development, `npm run check` PASS: 180 unit files 2025 tests, 62 component files 490 tests, docs 0 problems): `src/fees/upiLink.ts`; `src/fees/money.ts` (target guard, credit input, reconciliation lines); `src/fees/moneyService.ts` (RPC wrappers for every V5 function); `src/fees/UpiPayCard.tsx` (v4 view `upi`, role coach or parent); `src/fees/MoneyPanel.tsx` (wired in `FeesScreen.tsx` invoice detail: UPI card and credit note); candidate `supabase/candidates/202612051400_money_v5.sql` APPLIED to parentplus-dev (with the dispute candidate), read-back verified; tests `testing/v4/unit/money` (17), `testing/v4/db/money` (23, mutation-checked), `tests/component/UpiPayCard.test.tsx` and `MoneyPanel.test.tsx` (10); C1 artifacts `docs/product/coach-w3-money/`, workbook, founder row 174, REGISTER legs.
PENDING in order: (1) merge PR #194 when `foundation` is success (lab and contract-lock red are known infra); (2) screens still missing: payment settings form (`savePaymentSettings`, `loadPaymentSettings`), fee plan version card on batches (`setFeePlan`, call `apply_due_fee_plans` before billing), reminder log call from `remindParent` in FeesScreen (`recordReminder`; text must carry no child progress), reconciliation screen (`loadReconciliation`, `reconciliationLines`), fee follow-up button (`addFeeFollowup`; the follow-up list is lane L4 `src/followups`, ask via registry, do not edit); (3) parent mount: lane L3 mounts `UpiPayCard role="parent"` with `claimPaid`; register the Needs-you tile "families say paid" through P31's registry (not yet exposed: check `src/today`); (4) screenshots of invoice and UPI screens against v4 views `upi`, `inv`, `reverse` (Playwright is installed; the v4 capture helper failed in V1, record the gap if it still does); (5) e2e `e2e/fees*.spec.ts` NOT RUN yet; (6) request a FRESH reviewer (separate session or subagent that did not write the code) for G5, record PASS/FAIL in the gate register; (7) rename `Closed | P36 | ...` only after merge and verified handover.
Risks and traps: tests for the database and components were written together with the code (not shown failing first), only the mutation check shows they bite; `FeesScreen.tsx` uses `academy.id` (academy is an object); component tests run with `npm run test:component` (`vitest.component.config.mts`); PGlite tests need `begin`/`rollback` per test for savepoints; the hosted dev database has 3 test invoices and 2 payments, the immutability trigger blocks updating them; no parent test login exists on dev so hosted authenticated calls are NOT RUN.
Exact next step: read this section, `git fetch`, check PR #194 status, merge it, then build item (2) screens test first.
P37 UPDATE (5 Dec): item (2) screens DONE test first (`src/fees/MoneyScreens.tsx`, `tests/component/MoneyScreens.test.tsx`, wired in FeesScreen: Fee plan view has settings + plan versions, Reconciliation view, reminder log only when a message link was opened, Add to follow-ups button via `add_fee_followup`). Needs-you tile and src/followups registry: not exposed, NOT DONE. Remaining: success-state screenshots (mock the V5 RPCs in an e2e support file), fresh re-review, merge #194, parent mount by L3.
P36 handover read back and found correct against git and the hosted record by P37; P36 renamed Closed.
