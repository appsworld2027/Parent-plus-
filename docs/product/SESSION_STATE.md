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

## 3. Next actions
| Who | Action |
|---|---|
| **AI tool (orchestrator, this session)** | Merge #180 on green; keep the two lanes below moving; collect their handovers; close sessions when merged. #156: the harmless test fix is split into its own PR; the workflow-lock edit stays held. |
| **Founder** | None required now. Optional: delete merged branches as they appear; send the `contract-lock` workflow change (#156 part) as your own PR if you want it. |

## 4. Sessions (tag Active / Closed; children nested under the session that created them; orchestrator = this session)
| Tag | Session | Purpose | Note |
|---|---|---|---|
| **Active** | `PP \| Governance \| AI framework docs and founder format \| 05Dec` | **Orchestrator**: framework, merges, session lifecycle | child of the Coach build session |
| **Active** | ↳ `PP \| Coach \| W1 finish: voice feedback \| 05Dec` | Fix function names, review screen, apply and deploy on dev, tests | created by the orchestrator 5 Dec 02:10 UTC; owns src/voice, src/observations, voice SQL and function |
| **Active** | ↳ `PP \| V4 orchestrator L1 shell \| 04Dec` | V1 shell: privacy, v4 look, Today layout, gate G1 | was blocked by the branch limit; unblocked and told to proceed 5 Dec; owns src/ui, today, classshare, messages, auth |
| Closed | `PP \| Coach \| wave-0 and wave-1 build \| 04Dec` | Built W0 and W1 code | Platform flags unpushed work on it: check before archiving |
| Closed | `App development and launch timeline \| 03Dec` | Launch timeline answer only | Nothing pending |
Earlier sessions P1 to P23 and the S1 setup session are Closed. Rule: AGENTS.md A14. Max five Active; now 3.

## 5. Branches (each under its immediate parent)
```
main                                   protected; release only by founder /approve (1 commit ahead of MM/development: #166, workflow change)
└─ MM/development                      integration parent
   ├─ ai/docs-founder-format-20261205  ACTIVE  orchestrator; PR #180 (A13/A14, this file)
   ├─ ai/coach-w1-finish-20261205      ACTIVE  W1 finish session (to be created by that session)
   ├─ ai/v4-v1-shell                   ACTIVE  V1 shell session (to be created by that session)
   ├─ qa/hosted-journey-assertion-repair-split   ACTIVE  test fix only (no workflow edit)
   └─ qa/hosted-journey-assertion-repair-20261204   HELD  PR #156, edits a protected workflow
qa/reports, qa/consolidated-20261203, Delete/chatgpt-public-repo-worker   archives; leave alone
```
Active count 4 plus 1 held = 5 (limit 5). Merged and removed by the founder on 5 Dec (verified): all wave 0 and wave 1 branches, docs and QA branches, `ai/docs-consolidation-20261205` (PR #179, merge 73c222c). Rename-retirement was denied by the tool; the founder deletes merged branches.
Lane map and file ownership: `docs/product/coach-build/BRANCH_REGISTER.md`.

## 6. Facts and traps
- CI: `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-fetch step (infrastructure). Merge only when `foundation` = success.
- Needs a founder-requested PR (protected paths): AI Org `BRANCH_MANAGEMENT.md` lacks the rename section and the five-branch ceiling; `qa-hosted-headless.yml` still ignores a moved checkpoints path; #156.
- Limits: ChatGPT, Claude.ai and Gemini cannot load repo files themselves (paste route in `docs/session-handover/PROMPTS.md`); coach v3 docs stay because `BASELINE.json` and locked tests pin them; about 85 feature folders were not audited line by line.

## 7. Last milestone: documentation framework (merged, PR #179)
One rulebook (`AGENTS.md`, rules A1 to A14), one index (`docs/README.md`), one live record (this file), drift check `npm run check:docs`. Markdown files 532 to 444; checkpoints 71 to 6. Combined check on `MM/development`: 1,794 unit and 457 component tests passed, 0 docs problems; e2e and hosted checks NOT RUN. Fresh-session review of the framework: 8 of 11 questions clear, 3 gaps fixed. Not verified: how ChatGPT and Claude.ai behave with the paste route.
