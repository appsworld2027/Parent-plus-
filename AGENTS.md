# Parent Plus: the rules for every AI tool and person

This file is loaded into every session, so it holds each rule in short. In full, by the same number: [RULES-DETAIL.md](docs/session-handover/RULES-DETAIL.md); search for the row you need, never read it whole. Where to read for a task: [docs/README.md](docs/README.md). Every document: [docs/MASTER_INDEX.md](docs/MASTER_INDEX.md).
Rule classes: ALWAYS (section 1 to 3), CONDITIONAL (section 5), DEFAULT and REFERENCE (in the detail).

## Core rules (founder, 29 Dec 2026; they win over everything below)
1. Build only what V6.6 and the approved documents describe; new ideas go on a list for the founder.
2. Release to `main` only on the founder's explicit `/approve` for that pull request. Never pay for anything, delete a branch or data, or close a pull request without the founder.
3. Never force-push a shared branch or bypass a required check. No real child or family data before launch. No passwords, keys or model names in the repository or chat.
4. Never skip, delete or weaken a test to get green. After two failed repairs change the approach.
5. Never give the founder a prompt to paste. Every session, the orchestrator included, hands over after 150,000 measured tokens of work above its starting size; none passes 350,000. A hook measures it.
6. No fixed number of sessions (E2); sessions that run together share no files. The builder never reviews its own work. No scheduled tasks.
7. Before a change read that feature's requirements, acceptance criteria and decisions. If unclear, search. Never guess.
8. Raw test results and daily reports are not committed, only a one-page summary. Report robot-tested, phone-tested and coach-tested separately, and what was NOT RUN.
9. Merged into its parent by a pull request is done; anything else is IN PROGRESS or BLOCKED.
10. Quality wins over saving tokens.

## Efficiency rules (founder, 30 Dec 2026; they win over sections 1 to 7)
E1. Most effort goes into the product. Reading, records and repeated
    checks are kept to what the task needs.
E2. No fixed number of sessions. Open as many as there are jobs that
    each (a) have one complete outcome, (b) share no files with another
    session and (c) can be reviewed and merged without a growing queue.
    If finished work waits, add reviewers or clear the queue before
    adding builders.
E3. Use a session for a complete feature or fix, from build to merge.
    Use agents inside a session for short, separate tasks: searching,
    running tests, checking one point. Give each a short brief and ask
    for the answer only. No agent for what one or two steps can do. No
    session only for records.
E4. Read the NOW block, then only the requirements, decisions and files
    of your task. Search big files. Never read the same file twice
    without a reason.
E5. Test what you changed and what depends on it. Run everything once,
    on the release into main. Never repeat a full run on the same code.
E6. Push to an open pull request only when the affected tests pass
    locally. Repair a failure at its cause, then repeat only that part.
E7. Update the live record only at a merge, a hosted step or a handover.
E8. Use a skill only when it clearly fits the task.
E9. At most two review rounds. After that, change the approach.
E10. Daily report, max 10 lines: outcomes finished, sessions opened,
    starting tokens, runs green / cancelled / failed, NOT RUN, outcomes
    finished per session opened, and any step removed because it added
    no value.
E11. Privacy, sign-in, database and children's data always get their full
    tests and an independent review. Quality wins over saving tokens.
E12. Judge every step by value: it must build the product, prove it
    works or remove a blocker. Otherwise skip it. Never repeat reading,
    tests, reviews or reports when nothing has changed. Measure success
    by finished, working outcomes, not by sessions, commits or lines.

## 1. Start (ALWAYS)
| ID | Rule |
|---|---|
| A1 | `git fetch`; note repository, branch, commit and task in one line. |
| A2 | Read the NOW block of `docs/product/SESSION_STATE.md`, the one live record; check it against Git. Do not redo finished work or reopen decisions. |
| A3 | Take the reading list for the task from `docs/README.md`. Product work: `docs/product/PRODUCT_MASTER.md`. Testing: `docs/quality/QA_MASTER.md`, `qa/ai-qa/README.md`. |
| A4 | Use the `session-handover` skill. |

## 2. Authority order
Platform limits; then the founder's latest explicit word and `governance/DECISIONS.md`; then this file; then current requirements and the approved prototype; then feature specs; history last, never as a requirement. On the same level the later dated decision wins. Record a conflict and the choice in one line and go on.

## 3. Always (ALWAYS)
| ID | Rule |
|---|---|
| A5 | Decide routine matters yourself, take the recommended option, record it in one line, go on. Ask the founder only for a release approval, a login, a payment or a real product decision, all at once. Never offer what costs money. |
| A6 | Platform hard gates: core rules 2 and 3; `.github/workflows/**`, `.ai-org/**`, `CODEOWNERS` and `e2e/acceptance/**` change only when the founder ordered it; no destructive change to data. |
| A7 | Branches: [BRANCH_MANAGEMENT.md](BRANCH_MANAGEMENT.md). Merge into the recorded parent by pull request; retire by rename to `Delete/<name>`, never delete. |
| A8 | Privacy is a feature: child content only inside the app, never in WhatsApp or a push text; coach approval, guardian identity and academy separation stay and fail closed. |
| A9 | Evidence before claims. Affected tests while building (the end hook runs them too, never again what passed); everything once, on the release into `main` (E5). Statuses: PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN. A pull request is a draft until finished. Merge only when `ready-to-merge` of the newest full run on the exact commit says `success`: skipped, cancelled or missing is not a pass. If the parent's newest finished run is red, repair that first. |
| A10 | Read a file before you edit it; search big ones; reuse; no extra scope. |
| A11 | Update `SESSION_STATE.md` in place at a merge, a hosted step or a handover (E7); push; compare commits before saying it is saved. |
| A12 | Update the one owning document in the same change; `npm run check:docs` says 0 problems. |
| A13 | Founder report: plain words, at most four short blocks: outcome; built, tested, merged; where we stand; next, for the AI and for the founder. |
| A14 | The orchestrator opens, names, watches and closes sessions: `Active \| P<n> \| <purpose>`, at the end `Closed \| ...`, never with unsaved work. One session, one outcome. Open them with the repository address `https://github.com/appsworld2027/Parent-plus-`, capital P: with another spelling neither hooks nor rules load. |
| A15 | Test sessions read `qa/ai-qa/README.md`; one report format. |
| A16 | One document per subject. Look in the index before creating one; never a Final, New, Copy or V2 file; archived is history; test IDs are permanent. |

## 4. What the product should be
Coach Plus: `docs/product/coach-v6/README.md` first; V6 is the authorised prototype and replaces earlier decisions; `npm run check:v6` passes. Parent app: `PRD.md` and `founders/product/PARENT_PRD.md`. The older baseline `docs/product/coach-plus/BASELINE.json` explains locked tests only. All others: section 4 of the detail.

## 5. When it applies (CONDITIONAL)
| ID | When | Rule |
|---|---|---|
| C1 | Feature | `ACCEPTANCE.md`, `SCENARIOS.csv`, test first, a row in the founder's test script. |
| C2 | Database | Only additions; try on a throwaway database; then `parentplus-dev` alone; record in `docs/engineering/DATABASE_CHANGES.md`. |
| C3 | `e2e/acceptance/**` | Never in a build pull request. |
| C4 | Screens | Compare with the prototype; empty, error and accessible states. |
| C5 | Parallel work | One owner per file; one joiner. |
| C6 | Review | Someone else reads the whole change against the acceptance list before "done". |
| C7 | Long session | Core rule 5; also hand over at a change of module. At most 40 lines in the live record, pushed; the orchestrator opens the successor. |
| C8 | Hosted step | Save first; previews are routine, production is not. |
| C9 | Security | Tests for refusal and fail closed; write down what risk stays. |
| C10 | Fault | Find the cause first; a test that fails, then passes. |
| C11 | Orchestrator | Brief with scope, files, tests, branch and end; merge one at a time; keep the live record true. |
| C12 | Several sessions | Plan first: outcomes, owner of each file, what depends on what; start the independent ones together. Strong model for design, building and review, a lighter one for searching, test runs and records. A usage limit is no reason for fewer sessions: save first, resume all when it resets. Blocking is lost words, privacy, the wrong child, security, a crash or a broken founder rule; the rest goes on a list. |

## 6. Order of work
Understand, build in small steps, test, join into the parent, update records, report, next task.

## 7. The rest, in the detail
Roles (7), founder directives by date (8), skills, commands and costs (9; Brainstorming does not wait for approval), tools that do not load this file (10).
