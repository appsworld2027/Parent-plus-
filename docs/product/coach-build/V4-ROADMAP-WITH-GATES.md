# V4 roadmap with gate criteria (for Claude Code)

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product; it replaces every earlier product, design and flow decision here. Use this file only to understand code that already exists.

Status: current direction, 4 Dec 2026. Supersedes the ordering (not the task detail) of `../BUILD_PLAN.md`. Task detail stays in `wave-0` to `wave-6`. Timelines are indicative; speed comes from reuse, not from skipping gates.

## 0. What "done" means here
The Coach app is fully functional end to end and matches prototype v4 (`../coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html`) in UI, UX, copy, states and journeys. The existing build is changed to match v4 wherever it differs (including removing v3-era WhatsApp child hand-offs). Production-ready stays 0 until the founder says otherwise; "Built and tested (dev)" is the highest status an agent may claim.

## 1. Rules for every phase
1. Source of truth: founder decisions, then `../coach-plus-pm-pack/`, then `PRD.md`, then code. v4 prototype is the UI and UX reference; where it differs from older Coach Plus docs, v4 wins.
2. Reuse first. Change existing modules in `src/<area>/` to match v4 instead of building beside them. No clean slate.
3. Each task: Feature Contract (pack `00` section 4), test first, build, run, screenshot against v4, update status map. Scenario IDs (S-01 to S-46) are named in test titles.
4. Standard checks X1 to X10 (`../coach-plus/REQUIREMENTS.md`) apply to every feature: empty, error, offline, permission, double tap, accessibility, copy, audit, privacy, states.
5. UX parity check per screen: same information, same actions, same wording, same states (empty, loading, error, offline, held, blocked). Differences need a written reason in the checkpoint and a PM decision record.
6. Never touch `e2e/acceptance/**`. All new v4 tests live in `testing/v4/` (section 5).
7. Privacy: child content only in app; push is content-free; fictional data only; no secrets in the repo.
8. Gates are evidence, not opinion. The gate review is done by a fresh session or agent that did not write the code. Failing criteria keep the phase open.
9. Branches: follow `BRANCH_MANAGEMENT.md` (reuse first, at most five active AI branches combined (founder raised the limit from three on 4 Dec 2026 21:07 IST; already recorded in BRANCH_MANAGEMENT.md), parent recorded, merge INTO `MM/development` by PR, never force-push shared branches, never delete branches). `main` needs founder `/approve`.
10. Checkpoint in `docs/product/checkpoints/` at every gate and before any hosted change.

## 2. Phases and gates
| Phase | Theme | Wave tasks | v4 journeys covered |
|---|---|---|---|
| V0 | Rebase, audit, delta map | none (docs) | all |
| V1 | Privacy gate, shell, v4 design, remove WhatsApp child hand-offs | W0 + parts of W2 | stages 1, 2, 14 |
| V2 | Voice feedback | W1 | stage 9 |
| V3 | Families and parent receive path | W1 minimum parent + W2 | stage 6, kids stage Connect |
| V4 | Class day and daily loop | W2 | stages 7, 8, 13 |
| V5 | Money | W3 | stage 11 |
| V6 | Growth and business rules | W4 | stages 4, 5, 15 |
| V7 | Progress and tutor extras | W5 | stages 3, 10 |
| V8 | Hardening and release candidate | W6 | all, five children's stories, 46 scenarios |
Phases V2 to V7 may overlap on separate branches where files do not collide. V8 starts only when V1 to V7 gates passed.

### V0 Rebase, audit, delta map
Do: sync the working branch with `MM/development`; read the pack; write `docs/product/coach-build/V4_DELTA.md`: one row per v4 view (list from the prototype: today, speak, families, invite, pview, sharekit, card, upi, stories, journeys and every v3 view carried over) with: current repo module and screen, difference (UI, copy, behaviour, data), action (modify, new, remove), feature IDs, phase. Add a scenario matrix S-01 to S-46: existing test (if any), gap, phase.
Gate G0: delta file committed; every v4 view and every scenario has a row; counts reconcile with `06-feature-list.md` (103) and `05-scenarios.md` (46); no source code changed; founder questions listed (only real product decisions).

### V1 Privacy gate, shell, v4 look, remove WhatsApp child hand-offs
Do: W0 tasks (privacy gate, content-free push, hygiene). Apply v4 design (tokens, components, navigation, Today layout) to `src/ui` and `src/today`. Replace WhatsApp child hand-offs in `src/classshare`, `src/messages`, `src/checkins`, `src/quickstart`, `src/today` with in-app delivery; keep WhatsApp only for the allowed non-child items (pack `07` R-G2). Add static test that fails on any `wa.me` link carrying child content.
Gate G1: push body exactly `New update from your coach` (test); static test passes; no child name in any outbound text except in-app; Today matches v4 (screenshots side by side stored in the checkpoint); S-01, S-02, S-33, S-34, S-46 pass; existing test suites still pass; CI green.

### V2 Voice feedback
Do: W1 tasks. Speak screen with record (cap 180 s), retry, type instead, offline wait; Transcriber adapter (fake in build, Free default configured, Paid off); rule-based splitter as in the prototype (same sample cases become tests); Needs assigning; name guard; approve creates per-child in-app updates; audio and draft retention jobs.
Gate G2: S-20 to S-26 pass with the five prototype samples as fixtures; splitter unit tests cover duplicate names, unknown names, comparison, possessives, name inside another word; zero cross-child leak in the 60-case evaluation set (`09` section 3); retention job test; audio never in logs; screenshots match v4 for every state of Speak.

### V3 Families and parent receive path
Do: Families ring, invite (no child content), claim, approve or reject wrong child, disconnect, held updates (30 days) and delivery on connect, parent inbox minimum (view own child's updates, schedule, receipts), "what this parent sees" preview, content-free push delivery.
Gate G3: S-13, S-14, S-41 pass; a parent cannot read another child (database permission test); held expiry test; invite text test; two-device run (coach and parent) in browser test; screenshots match v4.

### V4 Class day and daily loop
Do: attendance (nobody pre-marked, corrections with reason), one-minute class with safety glance, schedule changes (unwell today, cancel, reschedule, make-ups), check-ins (in app), messages with block and report, announcements, follow-ups, Today needs-you and tiles.
Gate G4: S-15 to S-19, S-35, S-37 to S-39 pass; offline behaviour test (never a false success); one-minute class timed under 60 seconds in a scripted run; screenshots match v4.

### V5 Money
Do: fee plans with versions, invoices, UPI link, parent says paid, coach confirms once, part payment, reversal, void, dispute, credit note, reminders (one family), reconciliation.
Gate G5: S-29 to S-32 pass; `upiLink` unit tests (valid, bad VPA, zero, long note); double confirm creates one receipt (database test); invoices never change after plan change; no card or bank data stored; screenshots match v4.

### V6 Growth and business rules
Do: provider profile and Class Page, visitor requests, trials (seat hold 48 h, expiry), waitlist, enrol, staff and roles, assistant limits, sign-in features, My Week and venue notes.
Gate G6: S-03 to S-12, S-16, S-36, S-40 pass; concurrency test: two accepts for the last seat, one wins; permission matrix tests for Owner, Admin, Coach, Assistant; screenshots match v4.

### V7 Progress and tutor extras
Do: Teaching Path (talk, edit, approve, parent view), subject skill checklists, monthly child card, home ideas, portfolio, packs, workshops, reports and exports.
Gate G7: S-05 to S-06, S-27, S-28, S-42 pass; promise-language guard tests; card withdrawn when records change; export formula guard; screenshots match v4.

### V8 Hardening and release candidate
Do: support and safeguarding cases, audit trail, data export and closure, problem report scrubbing, accessibility (320 px, 44 px targets, screen reader names), performance, observability, security review, full journey runs.
Gate G8 (release candidate): **launch switches (DEBT-21 incl. FB16 S5 additions in `docs/product/TECH_DEBT.md`) are re-enabled and verified: email confirmation, leaked-password protection, OTP email template, Google client, store links, no persistent-web-session flag in production**; all 46 scenarios pass in `testing/v4/` with names; all 15 coach stages and 5 children's stories walk end to end in browser; X1 to X10 evidence per feature; accessibility scan clean; Today loads under 2 s with 100 children on a mid-range profile; independent security and privacy review with no open high finding; `V4_DELTA.md` has no open row; status map reconciled; founder demo script written. Founder decides release; `main` needs `/approve`.

### 2A. Track: Onboarding v2 and comment sweep (21 Dec 2026), gate G-ONB
Spec: `../onboarding-v2/SPEC.md` (ONB-R01..R26); decisions `../onboarding-v2/DECISIONS.md`. Workstreams: W1 Foundations (alone first), W2 Sign-up and auth, W3 Wizard, W4 Profile, W5 Home and Today, W6 Batch, W7 Documentation. 66 founder threads on `MM/development` each get a ledger status (Fixed, Fixed differently with reason, Needs decision, Not reproducible) with a commit; threads are neither replied to nor resolved.
**Recorded deviation DEV-ONB:** rules 1 and 5 of section 1 (v4 prototype is the UI reference; same wording and states) do not apply to the sign-up, set-up and create-academy views: they are superseded by Onboarding v2. Approved by the founder's Vercel comment ids (W2 and W3 thread lists) and the founder chat instruction of 21 Dec 2026 ("Gemini wins on conflicts").
**Gate G-ONB** passes only when: scenarios S01, S02 and S04 to S31 pass with real-run evidence; every thread has a ledger status; CI is green; before and after screenshots exist for every changed screen; a fresh independent reviewer gave a verdict per workstream; the founder walk-through is done. NOT RUN honestly: real phone, Safari, Android, screen reader, Google sign-in without a credential.

## 3. Evidence template for each gate (in the checkpoint)
Gate id, date, commit SHA, CI link, test names and results (failed, skipped, not run listed), screenshots (v4 vs app) paths, scenario ids passed, open risks, reviewer (fresh session), result PASS or FAIL.

## 4. Stop conditions
Stop and ask the founder only for: a real product decision not defaulted in the pack, an account login or credential through the secure form, a payment, a new paid service, a release to `main`. Everything else: decide, record, continue.

## 5. Testing folder (built during each phase, not at the end)
All v4 test assets live in `testing/v4/` (existing dated run evidence under `testing/2026-12-0x/` stays untouched):
- `testing/v4/REGISTER.csv`: one row per scenario S-01 to S-46 and per feature CP-*: test file, level (unit, database, browser, manual), phase, last run date, result (passed, failed, skipped, not run), evidence path.
- `testing/v4/scenarios/S-xx-<slug>.md`: Given/When/Then, fixtures, expected screens, negative cases, X1 to X10 notes. Written in the same PR as the feature contract, before the code.
- `testing/v4/unit/`, `testing/v4/db/`, `testing/v4/e2e/`: runnable tests; wire `vitest` and `playwright` configs to include them. Test titles start with the scenario id.
- `testing/v4/eval/`: the 60-case voice-split evaluation set and the five prototype samples as fixtures.
- `testing/v4/runs/<date>-<phase>/`: result CSV, screenshots (v4 prototype vs app), CI link, reviewer verdict.
Rule: a feature is not "Built and tested (dev)" unless its REGISTER rows are filled with evidence from a real run. Tests are written by a different agent or session than the code where practical (independent test author). Unrun means "not run", never blank.

## 6. Decision rights (founder blanket approval)
Engineering and build decisions: blanket approval to take the recommended option without asking (stack choices inside the repo, schema design, additive migrations, refactors, library use inside allowed registries, test design, branch handling, orchestration). Record each in the checkpoint decision log with options considered and reason, like a design review note. Do not wait.
Product decisions need the founder's view: anything that changes what a coach or parent sees or can do, wording that makes a promise, pricing or charging, data retention or consent rules, what goes outside the app, priorities between features. For each, ask with `AskUserQuestion`: 2 to 4 options, one marked Recommended, a one-line trade-off each. If the work can continue safely, apply the recommended option as a default, mark it "PROVISIONAL" in the log, keep building, and re-open only if the founder picks differently. If not safe to continue (privacy, money, irreversible), build the rest and wait on that item only.
Still gated: release to `main` (founder `/approve`), any new paid service, credentials and payments (secure form), deleting branches or closing PRs.

## 7. Session lifecycle (automatic, no founder reminder)
> **Overridden (13 Dec 2026 founder rule, AGENTS.md section 8):** no scheduled tasks. One in-session orchestrator uses subagents; on a switch it writes the handover into `SESSION_STATE.md` and gives the founder a paste prompt. Wherever step 3 here or section 10 says `create_trigger`, that wording no longer applies.
The orchestrator session (and every worker session) monitors itself and hands over without being told:
1. Triggers to close: measured context above about 80%, or many tool calls with repeated reads, forgotten decisions, two failed attempts at the same fix, a phase gate just passed, or a change of module. Never invent token figures; use measured values or the signals above.
2. Close procedure: finish or safely park the task; write the handover into `docs/product/checkpoints/` (objective, decisions, done with evidence, in progress, pending, validation including NOT RUN, risks, exact next step); commit and push to the recorded working branch; verify the file is on the remote.
3. Open the successor automatically: create a one-time scheduled task (`create_trigger` with `run_once_at` about 2 minutes ahead, same environment, never recurring) whose prompt is: "You are the continuing Parent Plus build session. Read docs/product/checkpoints/<handover file> and docs/product/coach-build/PROMPT-FOR-CLAUDE-CODE.md on branch <branch>, verify against the repo, resume from the exact next step." Use `send_later` only for check-ins inside the same session.
4. The new session verifies the handover against evidence (marks it Verified), then deletes the superseded handover only after verification.
5. If scheduling is unavailable or the run would stall on approvals, say so to the founder once in at most five lines with the ready-to-paste prompt. Never loop silently.

## 8. Orchestration (Claude manages sessions)
- One orchestrator session owns the plan, the gate register, the branch register (max five active AI branches combined, shared with other tools) and the decision log. It does not write feature code except trivial fixes.
- Worker sessions or background subagents (Agent tool) run independent workstreams in parallel, each on its own branch or on a reused branch, each with one phase task and a written brief containing: scope, files, tests to write first, gate criteria, branch, parent, done condition. Workers never share a branch unless the orchestrator records it.
- Parallel only where files do not overlap (V2 voice, V5 money and V6 growth are good candidates). Phases with dependencies run in order.
- Independent roles: builder, test author, reviewer (fresh context, did not write the code), integrator (owns merge into `MM/development`). The reviewer's verdict is required for each gate.
- Orchestrator loop: read register, pick ready tasks, brief workers, collect results, verify evidence, merge, update register and checkpoint, start the next. Report to the founder once per gate in a 30-second summary.

## 9. Branch harmony (five branches, clean merges)
1. Lanes: the orchestrator assigns each active branch one lane (for example voice, families, class day, money, growth) with a file-ownership list in `docs/product/coach-build/BRANCH_REGISTER.md`. Two branches never own the same file. Shared files (navigation, theme tokens, types, `supabase/migrations`, test configs) have one owner at a time; others request changes through that owner or wait.
2. Migrations: reserve migration number ranges per lane in the register to avoid collisions; additive only.
3. Sync often: every branch merges the latest `MM/development` into itself at least at the start of each task and before opening a PR (never force-push shared branches). Conflicts are resolved by understanding both sides, then tests rerun.
4. Small PRs: merge each task as soon as its gate-level checks pass, not at phase end. A branch older than one working day without integration is a defect to fix first.
5. Merge order: the integrator merges one PR at a time into `MM/development`, rechecks the rest of the branches against the new head, and reruns CI before the next merge. Dependencies (voice before families delivery, families before parent push) set the order.
6. Contract first: cross-lane interfaces (update delivery record, held update, notification payload) are written as typed contracts and merged first, so lanes build against the same shape.
7. Register: `BRANCH_REGISTER.md` lists branch, lane, parent, starting SHA, owner session, files owned, PR, status (MERGED, ALREADY INTEGRATED, BLOCKED). Never delete a branch or close a PR without founder authorisation.

## 10. Short sessions and scheduling clock
> **Overridden (13 Dec 2026):** the `create_trigger` successor wording below is superseded by the rule "no scheduled tasks, one in-session orchestrator" (see section 7 note).
1. Keep every session short and single-purpose: one phase task, or one gate chunk, with a written finish condition. Plan sessions to end in roughly one to two hours of work or earlier; never run one long session through a whole phase.
2. Successor start: when a session closes, schedule its successor 1 to 2 minutes ahead (`create_trigger` with `run_once_at`, one-time only, never recurring). Do not schedule hours ahead and do not leave idle gaps.
3. One live successor per lane: before creating a trigger, check `list_triggers` for an existing pending one for the same lane; never create duplicates; delete a trigger you created only when it fired or is no longer needed.
4. Worker sessions get the same rule: a worker's brief is one task that fits a short session. If a task will not fit, split it before starting.
5. Close sooner rather than later: do not wait for 80% context if the task boundary is natural (after a merged PR, after a gate).
6. Every scheduled prompt is self-contained: branch, lane, handover file path, the exact next step, and the instruction to read `docs/product/coach-build/PROMPT-FOR-CLAUDE-CODE.md` first.
7. Pointer so no file is ever attached by hand: add to `CLAUDE.md` a line telling every session to read `docs/product/coach-build/PROMPT-FOR-CLAUDE-CODE.md` and the latest file in `docs/product/checkpoints/` before work.
