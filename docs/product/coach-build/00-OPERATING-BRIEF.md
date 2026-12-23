# Operating brief for the Coach build (read before anything else)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product. Screens, flows, copy and priorities here are history; the quality bar and autonomy rules still apply.

Written 4 Dec 2026 from founder direction in chat. It exists because older product documents in this repo describe an earlier direction (academy-first Coach Plus prototype, QA state of 3 Dec). Where this brief and an older document disagree, this brief wins. It does not override platform rules (below).

## 1. What is current, what is history
| Use as current | Treat as history (read only if a task points to it) |
|---|---|
| `PRD.md`: top addendum "3 December 2026: home tutor scope" and section 6A, plus sections 6 and 7 for the rest | `docs/product/BACKLOG.md` (every Coach Plus line is ticked; it is not a build queue) |
| `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md` (approved 4 Dec) | the 3 Dec QA state formerly in SESSION_STATE.md (now in `docs/archive/checkpoints/`; `docs/product/SESSION_STATE.md` is the live record, rewritten 5 Dec) |
| `docs/product/checkpoints/2026-12-04-session-handover.md` | `docs/product/coach-plus/START_HERE.md` and the prototype, except where a task cites a step (they describe an academy product with WhatsApp sharing) |
| `docs/product/coach-build/*` (this folder): the build queue and task detail | `docs/product/OPEN_ISSUES.md`, `TECH_DEBT.md`: use as input lists; the wave files already name the items to act on |
| `docs/product/PRD_STATUS_MAP.md`, `docs/product/home-tutor/FEATURES.md` | Anything dated before 3 Dec 2026 that disagrees with the above |

Build order is the wave files, not the backlog. Do not pick "the first unchecked line of BACKLOG.md".

## 2. Founder decisions that override older documents
- Home tutors (phonics, art, craft, in societies) are the target user for this build. Parent Plus is a secure place for tutors and parents; child reports and child content are shared **inside the app only**, never to WhatsApp, and push text carries no child content.
- Feedback by voice: tutor speaks, AI drafts per child, tutor approves. Free transcription provider now; Paid built but off.
- Coach side first, end to end, no slicing; Parent side after (except the minimum parent receive path in wave 1).
- Reuse what is built; no clean slate and no heavy rework. Prefer additive changes.
- Every coach has one own academy and may also join others (replaces "one academy per tutor", 21 Dec 2026, `../onboarding-v2/DECISIONS.md`). UPI link payments confirmed by the tutor. No new paid service.
- Fictional data only until launch. The legal review of parent-consent text is a launch gate for real families, not a gate on building.
Where the prototype or `START_HERE.md` shows WhatsApp sharing of child content, these decisions win; record the difference in the wave checkpoint.

## 3. Relationship to AGENTS.md Part 1 (30 Nov)
Part 1 says do not add privacy gates or slow work for privacy. Read that as: do not stall development on approvals. It does not remove product requirements the founder set later (section 2: in-app only, content-free push, audio deletion, consent through invite, no provider retention). Build those as ordinary features with tests. Do not ask the founder about them. If a real conflict remains, take the founder's later, specific decision, log it in the checkpoint, and continue.

## 4. Quality bar (not negotiable, and not an excuse to stall)
- Test first, shown failing, then passing. Run `npm run check` before each PR; run the named e2e specs for the task. Report failed, skipped and NOT RUN honestly.
- Read every file before editing it; never rewrite from memory or from a summary. Confirm paths with `ls` or `grep` (the wave files mark new files).
- Every feature keeps the repository's own evidence rules from AGENTS.md (acceptance criteria, browserless tests, `SCENARIOS.csv` and workbook via `scripts/scenario-workbook.py`, founder test row). Do this **per wave slug** (`docs/product/coach-w<N>-<name>/`), not per micro task, and keep statuses honest (PASS only with durable evidence; otherwise NOT RUN).
- Independent review: a different agent reviews each wave's whole diff against the wave's acceptance list before the wave is called done. The implementer never reviews its own work.
- Do not mark a status-map row "Built and tested (dev)" unless the whole sub-feature has passing automated tests on `MM/development`.
- Never claim "good to go in prod": that needs hosted verification and the founder's `/approve`.
- Token saving must not lower quality: use targeted search and subagents for exploration, but read in full anything you will change or depend on.

## 5. Autonomy
Start immediately; do not wait for a "go". Decide, log in one line in the wave checkpoint, continue. Ask the founder only for: a login or credential (secure route), a payment, the `/approve` for `main`, or a decision listed under "Founder gates" in a wave file. Batch such asks into one message at the end of the work that can proceed. Defaults for open decisions are written in the wave files; take them. Parked by the founder on 4 Dec 2026 (do not ask, do not wait): DEBT-17 provider and key, DEBT-18 WhatsApp confirmation, DEBT-19 lawyer-reviewed consent text. They are in `docs/product/TECH_DEBT.md` and become launch gates, not build gates.
Authorised routine work: branches, PRs into `MM/development`, tests, docs, additive migrations and Edge Function deploys on `parentplus-dev`, disposable test databases, repo-connected tools for this product. Write a checkpoint immediately before any hosted change.
Not authorised: release to `main`; new paid services; secrets in the repo; edits to `.github/workflows/**`, `.ai-org/**`, `CODEOWNERS`, `e2e/acceptance/**` without a human-requested PR; anything with real family or child data; other connected apps (mail, drive, notes, chat) unless a task needs one; Vercel production or domains; deleting branches or closing PRs.

## 6. Work mode
- One build session at a time on `MM/development` plus task branches; use subagents for independent tasks within a wave (files must not overlap) and for review. Do not spawn extra top-level sessions for parallelism.
- Session housekeeping: name the session once (`PP | Coach | <wave> | <date>`), write a checkpoint at every wave end and before any hosted change, push it, then continue. Switch sessions only when the context is genuinely degraded (repeated rereads, forgotten decisions), with a handover in the repo.
- `superpowers:brainstorming` and `superpowers:writing-plans`: the wave files are the approved plans. Do not re-brainstorm or re-plan them. Use `writing-plans` only to add task detail the wave file lacks. Do use test-driven-development and verification-before-completion.
- Branch rule (Zero Unmerged Branch Policy): record parent, purpose, starting SHA, destination; merge INTO the parent by PR with tests before and after; keep a register; never force-push shared branches; never bypass protection.

## 7. Start sequence
1. `git fetch`; confirm `MM/development` contains `docs/product/coach-build/`. Read this brief, `README.md`, `wave-0-foundations.md`, the handover.
2. Write the wave 0 checkpoint, register branches, begin W0-T1 and W0-T2 in parallel.
3. Report to the founder only at wave ends, in short plain English: done and tested, failed, NOT RUN, founder gates.
