# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

**Updated:** 5 Dec 2026 · **Parent branch:** `MM/development` @ 73c222c · **Handover:** Synced to GitHub; Verified once a fresh session reads it back.
History: `docs/archive/checkpoints/` (never current). Only wave and design reports stay in `docs/product/checkpoints/`.

## 1. Status
🛠️ **Coach build is paused after Wave 1 code merged.** The documentation framework is done and merged. Nothing is live: the voice database change is not applied and the voice function is not deployed.

## 2. Roadmap (Coach side first, then Parent side; plan in `docs/product/coach-build/`)
`W0 ✅ · W1 🛠️ (code merged, paused) · W2 ⏳ · W3 ⏳ · W4 ⏳ · W5 ⏳ · W6 ⏳ · Parent side ⏳`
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
| **AI tool** | When you say "continue Wave 1": align the database function names (#174/#175 call functions #176 does not define), build T7, then apply and deploy on `parentplus-dev` after a checkpoint. Until then: docs and QA hygiene only. |
| **Founder** | (1) Say whether Wave 1 continues, rolls back, or only a named part continues. (2) Say whether PR #156 (it also changes the protected `contract-lock` workflow) goes ahead as your own PR. (3) Allow branch rename, or keep deleting merged branches yourself. |

## 4. Sessions (tags: Active / Closed; children nested under the session that created them)
| Tag | Session | Role | Note |
|---|---|---|---|
| Closed | `PP \| Coach \| wave-0 and wave-1 build \| 04Dec` | Parent | Handed over at 69% context; Wave 1 paused. Platform flags unpushed work on it: check before archiving |
| **Active** | ↳ `PP \| Governance \| AI framework doc consolidation \| 05Dec` | Child | This session: docs framework, merges, founder-format PR |
| Unknown | `Active - A2 Multi Session Feature Build` (4 Dec) | Not created by this work | Idle and blocked; owner decides whether to close it |
Earlier sessions P14 to P23 are Closed. Rename and tag rule: AGENTS.md A14.

## 5. Branches (each under its immediate parent)
```
main                                   protected; release only by founder /approve (1 commit ahead of MM/development: #166, workflow change)
└─ MM/development                      integration parent, @ 73c222c
   ├─ ai/docs-founder-format-20261205  ACTIVE  this change (A13/A14 + this file); PR to MM/development
   └─ qa/hosted-journey-assertion-repair-20261204   HELD  PR #156, edits a protected workflow
qa/reports, qa/consolidated-20261203, Delete/chatgpt-public-repo-worker   archives; leave alone
```
Merged and removed by the founder on 5 Dec (verified: not on the remote): all wave 0 and wave 1 branches, the docs and QA branches, and `ai/docs-consolidation-20261205` (PR #179, merge 73c222c). Retirement by rename was tried and denied by the tool; the founder deleted instead.
Lane map and file ownership for the V4 build: `docs/product/coach-build/BRANCH_REGISTER.md`.

## 6. Facts and traps
- CI: `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-fetch step (infrastructure). Merge only when `foundation` = success.
- Needs a founder-requested PR (protected paths): AI Org `BRANCH_MANAGEMENT.md` lacks the rename section and the five-branch ceiling; `qa-hosted-headless.yml` still ignores a moved checkpoints path; #156.
- Limits: ChatGPT, Claude.ai and Gemini cannot load repo files themselves (paste route in `docs/session-handover/PROMPTS.md`); coach v3 docs stay because `BASELINE.json` and locked tests pin them; about 85 feature folders were not audited line by line.

## 7. Last milestone: documentation framework (merged, PR #179)
One rulebook (`AGENTS.md`, rules A1 to A14), one index (`docs/README.md`), one live record (this file), drift check `npm run check:docs`. Markdown files 532 to 444; checkpoints 71 to 6. Combined check on `MM/development`: 1,794 unit and 457 component tests passed, 0 docs problems; e2e and hosted checks NOT RUN. Fresh-session review of the framework: 8 of 11 questions clear, 3 gaps fixed. Not verified: how ChatGPT and Claude.ai behave with the paste route.
