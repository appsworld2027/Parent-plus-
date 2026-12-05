# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

**Updated:** 5 Dec 2026 · **Parent branch:** `MM/development` @ 73c222c · **Handover:** Synced to GitHub; Verified once a fresh session reads it back.
History: `docs/archive/checkpoints/` (never current). Only wave and design reports stay in `docs/product/checkpoints/`.

## 1. Status
🛠️ **Wave 1 is being finished and V1 shell is starting, in parallel (two sessions, separate files).** The documentation framework is merged. Nothing is live yet: the voice database change is not applied and the voice function is not deployed.

## 2. Roadmap (Coach side first, then Parent side; plan in `docs/product/coach-build/`)
`W0 ✅ · W1 🛠️ (finishing) · W2 ⏳ · W3 ⏳ · W4 ⏳ · W5 ⏳ · W6 ⏳ · Parent side ⏳`
| Wave | What | State |
|---|---|---|
| W0 Foundations | In-app-only child content, content-free push, hygiene | ✅ Done and merged |
| W1 Voice feedback | Tutor speaks, AI drafts per child, tutor approves; parent sees own child's notes | 🛠️ Code merged (#174 #175 #176 #178). Open: fix database function names, review screen (T7), apply and deploy to `parentplus-dev`, e2e, founder test row |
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
| G1 | V1 shell, privacy, v4 look | IN PROGRESS (P27) | Reviewer checks written by P30 in `testing/v4/unit/g1-*.test.ts` (run `V4_STRICT=1 npx vitest run testing/v4/unit`). Push body test PASS. RED, owned by P27: `wa.me` in `src/observations/whatsapp.ts:10` and `src/classshare/plan.ts:56`; S-33 notice says "your coach is unwell". Still needs Today screenshots, S-02 and S-46 journeys; S-01 and S-34 unit legs PASS, browser legs NOT RUN |
| G2 | V2 voice | IN PROGRESS (P29, W1 finish) | 60-case set and 5 prototype samples built by P30 (`testing/v4/eval/`, run `V4_STRICT=1 npx vitest run testing/v4/eval`). RED, owned by P29: splitter copies a sentence naming two children to both (zero-leak FAIL, E-05 E-11 E-26 E-31 E-32 E-41 to E-46 E-59), returns no batch note, no safety flags. Retention contract and no-audio-in-logs PASS. S-20 to S-26 journeys NOT RUN |
| G3 to G8 | V3 families, V4 class day, V5 money, V6 growth, V7 progress, V8 release candidate | NOT STARTED | start per roadmap order; V5 and V6 after G1 |
Provisional product decisions (open to reversal by the founder): none logged yet.

## 3. Next actions
| Who | Action |
|---|---|
| **AI tool (orchestrator, this session)** | Merge #180 on green; keep the two lanes below moving; collect their handovers; close sessions when merged. #156 and its split are HELD after an independent review FAIL (below). |
| **Founder** | None required now. Optional: delete merged branches as they appear; send the `contract-lock` workflow change (#156 part) as your own PR if you want it. |

## 4. Sessions (index P<n>; tag Active / Closed; children nested under the session that created them; next index P31)
| # | Tag | Session title (exact) | Purpose | Note |
|---|---|---|---|---|
| P28 | **Active** | `Active \| P28 \| Orchestrator` | **Orchestrator**: framework, merges, session lifecycle, indexes | child of P26 |
| P29 | **Active** | ↳ `Active \| P29 \| W1 voice finish` | Fix function names, review screen, apply and deploy on dev, tests | created by P28 at 02:10 UTC; owns src/voice, src/observations, voice SQL and function |
| P32 | Closed | ↳ `Closed \| P32 \| QA hosted spec repair` | Safe hosted write-journey spec repair without the workflow edit | child of P28; branch qa/hosted-journey-assertion-repair-split; hosted run NOT RUN (needs hosted secrets) |
| P30 | Closed | ↳ `Closed \| P30 \| V4 test author` | Independent tests: scenario specs S-01 to S-46, REGISTER, eval set, G1 and G2 checks | child of P28; merged as PR #183 (34e9e16); branch ready to retire |
| P27 | **Active** | ↳ `Active \| P27 \| V1 shell` | V1 shell: privacy, v4 look, Today layout, gate G1 | unblocked by P28 at 02:10 UTC; owns src/ui, today, classshare, messages, auth |
| P26 | Closed | `Closed \| P26 \| Coach W0-W1 build` | Built W0 and W1 code | Platform flags unpushed work: check before archiving |
| P25 | Closed | `Closed \| P25 \| Launch timeline` | Launch timeline answer only | Nothing pending |
| P24 | Closed | `Closed \| P24 \| Branch merge` | Branch merge | Run failed; superseded by branch policy |
P1 to P23 and the S1 setup session are Closed (older titles use `Closed: P<n> ...`; same meaning). Rule: AGENTS.md A14. Max five Active; now 3.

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
1. Founder: decide whether Wave 1 continues (T7, RPC alignment, then apply and deploy) and whether #156 may change the contract-lock workflow.
2. Next session: read AGENTS.md and this file, verify PR states, then follow the founder's Wave 1 answer. Until it comes, continue every authorized task that does not touch Wave 1 (waves 2 to 6 depend on wave 1 and wait; documentation, QA hygiene and anything the founder assigns do not).
## 5. Branches (each under its immediate parent)
```
main                                   protected; release only by founder /approve (1 commit ahead of MM/development: #166, workflow change)
└─ MM/development                      integration parent
   ├─ ai/docs-founder-format-20261205  ACTIVE  orchestrator; PR #180 (A13/A14, this file)
   ├─ ai/coach-w1-finish-20261205      ACTIVE  W1 finish session (to be created by that session)
   ├─ ai/v4-v1-shell                   ACTIVE  V1 shell session (to be created by that session)
   ├─ ai/v4-test-author-20261205       MERGED  PR #183 (34e9e16), ready to retire; P30 closed
   ├─ qa/hosted-journey-assertion-repair-split   ACTIVE  P32 fix: guard split and safety-card entry restored, independent review PASS; PR into MM/development
   └─ qa/hosted-journey-assertion-repair-20261204   HELD  PR #156, edits a protected workflow and carries the same guard regression
qa/reports, qa/consolidated-20261203, Delete/chatgpt-public-repo-worker   archives; leave alone
```
Active 3 plus 2 held = 5 (limit 5). Merged and removed by the founder on 5 Dec (verified): all wave 0 and wave 1 branches, docs and QA branches, `ai/docs-consolidation-20261205` (PR #179, merge 73c222c). Rename-retirement was denied by the tool; the founder deletes merged branches.
Lane map and file ownership: `docs/product/coach-build/BRANCH_REGISTER.md`.

## 6. Facts and traps
- QA test fix: P32 restored `readOnlyRpcs`, `allowedReads` diagnostics and `get_student_safety_card`; X-002 uses `.first()` on the date-labelled Missing-attendance row (sorted by start, so the ended class). Independent review PASS on 4 points (5 Dec); `npm run check` PASS; hosted run NOT RUN. #156 untouched (its workflow edit is the founder's call).
- CI: `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-fetch step (infrastructure). Merge only when `foundation` = success.
- Needs a founder-requested PR (protected paths): AI Org `BRANCH_MANAGEMENT.md` lacks the rename section and the five-branch ceiling; `qa-hosted-headless.yml` still ignores a moved checkpoints path; #156.
- Limits: ChatGPT, Claude.ai and Gemini cannot load repo files themselves (paste route in `docs/session-handover/PROMPTS.md`); coach v3 docs stay because `BASELINE.json` and locked tests pin them; about 85 feature folders were not audited line by line.

## 7. Last milestone: documentation framework (merged, PR #179)
One rulebook (`AGENTS.md`, rules A1 to A14), one index (`docs/README.md`), one live record (this file), drift check `npm run check:docs`. Markdown files 532 to 444; checkpoints 71 to 6. Combined check on `MM/development`: 1,794 unit and 457 component tests passed, 0 docs problems; e2e and hosted checks NOT RUN. Fresh-session review of the framework: 8 of 11 questions clear, 3 gaps fixed. Not verified: how ChatGPT and Claude.ai behave with the paste route.
