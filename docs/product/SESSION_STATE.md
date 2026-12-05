# Session state: the one live project record (edit in place; AGENTS.md A11)

**Updated:** 5 Dec 2026 · **Repo:** appsworld2027/Parent-plus- · **Parent:** `MM/development` · **Handover status:** see "Handover" at the end.
Older dated checkpoints and handovers are in `docs/archive/checkpoints/` (history, never current). Only these stay in `docs/product/checkpoints/`: the 4 Dec design handover, the V4 V0 audit, the 3 Dec QA recovery evidence, and the wave 0 / wave 1 reports and handover.

## Current direction
Coach app for home tutors, built wave by wave (`docs/product/coach-build/00-OPERATING-BRIEF.md`, `README.md`, `wave-N-*.md`, gates in `V4-ROADMAP-WITH-GATES.md`). Child content stays in the app; fictional data only; no release to `main` without founder `/approve`.
**Wave 0 foundations: merged** (#169-#172; independent review 5/5 PASS, 4 Dec).
**Wave 1 (voice feedback + parent receive path): code merged on 5 Dec at the founder's request** (#176 voice DB candidate, #175 voice-draft function, #174 recorder, #178 parent receive). Combined run before merging: 161 unit files / 1,789 passed and 58 component files / 457 passed. **Not done:** the voice migration is NOT applied to `parentplus-dev`, `voice-draft` is NOT deployed, and #174/#175 call RPC names that #176 does not define (`create_voice_note` args, `reserve_voice_note`, `voice_note_roster`, `save_voice_draft`): fix before applying or deploying. W1-T7 (review/approve screen), the e2e spec and the wave-1 scenarios, workbook and founder test row are still open. Further Wave 1 development waits for the founder (keep / roll back / continue a named part); merging was not a decision to continue.

## Pull requests (5 Dec 2026)
| PR | What | State |
|---|---|---|
| #173 | Wave 0 close, handover files, one comment fix | MERGED 2e6c28d (foundation success) |
| #176 #175 #174 #178 | Wave 1 pieces | MERGED 8d3983c, a8d96b6, 4c73951, b931f2a |
| #137 | QA keyboard probe now expects the approved "Post update" screen | MERGED 5e19d0f (foundation success) |
| #156 | Hosted journey assertion repair AND an edit to `.github/workflows/contract-lock.yml` (new handbook SHA, independent-review requirement) | HELD: a protected workflow change needs a founder-requested PR; a required independent review does not exist yet |
| #179 | This documentation consolidation | open; merge after foundation |
CI facts (not caused by diffs): `lab` fails on every PR (Vercel preview limit, DEBT-15); `contract-lock` fails at its handbook-visibility fetch step (infra). Merge only when `foundation` = success.

## Branch register (this assignment)
| Branch | Parent | Purpose | Start SHA | Destination | PR | Status |
|---|---|---|---|---|---|---|
| ai/docs-consolidation-20261205 | MM/development | AI operating framework and documentation consolidation | 2c90ce5 | MM/development | filled at PR | IN PROGRESS until merged and retired |
Branch limit note: open PRs above already exceed five active AI branches; this branch exists by explicit founder instruction of 5 Dec 2026 and merges first to free its slot. Full lane register for the V4 build: `docs/product/coach-build/BRANCH_REGISTER.md`.

## Documentation consolidation (5 Dec 2026): report
| Measure | Before | After |
|---|---|---|
| Markdown files, whole repo | 532 | 439 |
| Markdown outside `docs/archive` and the two skill copies (the active set) | 313 | 218 (of which about 85 feature folders' contracts, unchanged) |
| Governance entry documents (AGENTS, CLAUDE, START-HERE, docs/README, the old documentation-OS and status-map files, the account-wide branch text, two ai-workspace guides, ai-workspace README) | 10 | 5 (AGENTS.md, CLAUDE.md, START-HERE.md, docs/README.md, ai-workspace/README.md) |
| `docs/product/checkpoints/` | 71 | 6 |
| Skills per copy | 16 | 14 (diagnosing-superpowers and writing-skills removed) |
| `AGENTS.md` | 149 dense lines, mixed eras | 110 lines with rule IDs and classes |
**Structure:** AGENTS.md = the framework (start procedure, authority order, ALWAYS A1-A13, CONDITIONAL C1-C10, lifecycle, completion states, roles, directive table, defaults, interface limits); CLAUDE.md = 12-line Claude Code pointer; `docs/README.md` = the only index plus 13 reading sequences; this file = the only live record; `scripts/check-docs.mjs` (`npm run check:docs`, part of `npm run check`) keeps it true.
**Merged or retired:** the documentation operating-system file + the status-map file + the old 7-line docs/README → docs/README.md; the account-wide branch text → PROMPTS.md; ai-workspace superpowers.md + adoption.md → ai-workspace/README.md; 39 "moved" pointer stubs deleted; 65 history documents moved to `docs/archive/` (checkpoints, stale quality and engineering docs, Gemini pack, v3 gap/launch plans, Nov organization notes). Move list: `docs/records/docs-rearrangement-moves.csv`.
**Conflicts resolved (recorded in AGENTS.md section 2/4/8):** three competing "current direction" sources (AGENTS→START_HERE vs CLAUDE→brief vs BASELINE→v3) now one order; BACKLOG "first unchecked line" vs "waves, not backlog" (waves win); privacy "no gates" vs in-app-only requirements (built as features, A8); WhatsApp sharing in v3 docs vs brief (brief wins); never-delete vs rename (BRANCH_MANAGEMENT section 5, decision in governance/DECISIONS.md); five competing status/index files; skill copies (one source, one sync rule).
**Gaps closed:** one documented onboarding route per interface (PROMPTS.md section C); completion states; role differences; parallel ownership; drift detection.
**Needs a founder-requested PR (not done here):** (1) AI Org `BRANCH_MANAGEMENT.md` needs the retirement-by-rename section; its copy also lacks the five-branch ceiling; (2) `qa-hosted-headless.yml` `paths-ignore` still names `docs/product/checkpoints/**`; (3) fix `contract-lock` handbook fetch (infra) and DEBT-15 `lab`; (4) optionally add `npm run check:docs` as its own CI step (it already runs inside `npm run check`).
**Remaining limits:** ChatGPT/Claude.ai/Gemini cannot load repo files by themselves (paste route only); coach v3 docs stay because `BASELINE.json` and locked tests pin them; per-feature folders (about 85) not audited line by line; PRD.md (1,570 lines) not shortened; `docs/engineering/architecture` and `features` are partly Nov-era reference.

## Evidence (this milestone)
`npm run check` on this branch: typecheck OK; 158 unit files, 1,742 passed, 2 expected-fail; 55 component files, 443 passed; `check:docs` 0 problems over 440 Markdown files and 737 links; new tests DG-01..05 (DG-02 shown failing before the empty-repo guard was added). NOT RUN: e2e, export, hosted checks (docs-only change).
Independent review (fresh agent, no prior context, 11 questions on the new framework): 8 PASS, 3 PARTIAL (stale 'idle' wording, the 4 Dec handover saying build not started, a missing BUILD_PLAN path), all fixed in this PR; it also reported the branch-limit exception as a needed record (done above). Not verified: how ChatGPT/Claude.ai behave with the paste route (simulated only).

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

## Handover
Status: Saved locally. Updated to Synced / Verified after push and a fresh-session read-back (see below).
