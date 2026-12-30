# Coach Plus V6: build plan

Status: **APPROVED** to start (founder directive, 23 Dec 2026). Built by Claude Code in this repository. Owner of progress: [TRACE.csv](TRACE.csv).

> **Now, 28 Dec 2026:** V6.6: [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md); lanes and gates in section 7 below, on the parent branch `v6.6/development`.
>
> **Batch of 26 Dec 2026, built:** V6.5: [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md).
>
> **Batch of 25 Dec 2026, built:** V6.4. Order of work, backend, database and finish line: [07-V6.4-CHANGES.md](07-V6.4-CHANGES.md).

## 1. Where it is built

Same repository, new root branch. A new repository would lose the working sign-in, database, privacy rules and thousands of tests, which are exactly the "pre-built modules".

```
main                      released app
└─ MM/development         founder preview
   └─ v6/development      ROOT for V6 (this plan)
      ├─ v6/w0-foundation
      ├─ v6/w1-look
      └─ ... one branch per wave, each merged INTO v6/development by pull request
```

| Item | Value |
|---|---|
| Root | `v6/development` |
| Starts from | `claude/fb19-integration` @ `170104833`, which is `MM/development` @ `ec1502b66` plus 49 commits |
| Why that start | It holds the academy naming, invite reading, academy search and sign-up code, and the matching database changes are already on `parentplus-dev`. Starting from `MM/development` would lose them or rebuild them |
| Goes to | `MM/development` after gate W7, then `main` by pull request with green checks |

**Onboarding v2 and FB19 stop here.** Their branches (`onb/*`, `claude/fb19-*`, `docs/onb-v2-*`, `docs/fb19-understanding`) and pull request #724 build an onboarding V6 has replaced. Their code is inside the V6 root already where wave W0 confirms it. No new work goes into them. #724 is not merged on its own, so testers do not get an onboarding that is about to change again. Nothing is closed or deleted without the founder.

## 2. The five locks against drift

| Lock | What it does | How |
|---|---|---|
| 1. The prototype is frozen | Nobody can quietly edit the reference | `prototype/LOCK.json` holds its fingerprint; `npm run check:v6` fails if it differs |
| 2. Nothing is forgotten | Every screen, action, stage, persona, theme, picture and rule has a row | The check reads the prototype and fails if a screen or action has no row in `TRACE.csv`. Since V6.6 it finds actions in both forms the prototype uses (`case 'x'`, and `k==='x'` in a function named ...Act), and fails when a button sends something it cannot find. Screens a coach can reach that V6 does not draw are listed there too: kind `extra screen`, ids `V6-XSC-..`, no reference picture (05-DECISIONS section 1, rules 3 and 4; added 23 Dec 2026) |
| 3. Nothing is called done without proof | A row turns `Done` only with code, a test and evidence | The check fails if any of the three is empty or missing from the repository |
| 4. The app is compared with the prototype | Position, size, colour, weight and text | `testing/v6/compare.ts` opens each built screen at 390 × 812 next to the locked prototype and allows 2 points of difference, plus a side-by-side picture for a reviewer. **While V6.6 is built:** a screen on `testing/v6/not-yet-v66.json` is compared in full with V6.5, every other one with V6.6 (section 7) |
| 5. Change goes one way | V6 first, app second | New idea → prototype changed and approved by the founder → new lock → new reference → app |

`npm run check:v6` is part of `npm run check`, so locks 1 to 3 run on every pull request from today. Lock 4 is `npm run test:v6` (from 23 Dec 2026): it opens the locked prototype and the app in the same browser and compares every word, button and field. It is part of `npm run test:e2e`. How GitHub runs it is under "Checks on GitHub" below. A new screen adds one spec in `testing/v6/`.

**Definition of done for a screen:** matches the picture for all four subjects · works at Small, Medium and Large text · loading, empty, offline and error states · real data, no sample values · rules on it tested · a different agent compared it with the picture and said so in writing.

## 3. Waves

Each wave: tests first, build, compare, independent review, merge into the root, update `TRACE.csv`.

| Wave | Builds | Reuses | Gate: true before moving on |
|---|---|---|---|
| **W0 Foundation** | Comparison test (lock 4). Reuse audit: for each "start from" module, reuse, adapt or replace. Features-with-no-place list checked against the running app. Old visual tests that contradict V6 listed | This folder | Every row has a confirmed starting module or "new"; the comparison test fails on today's app, which proves it works |
| **W1 The look** | Connect the content library already built in `src/library` ([06](06-CONTENT-LIBRARY.md)); theme service (12 themes, 20 palettes), type and sizes, tones, avatars, characters, top bar, bottom bar, cards, buttons, chips, messages, empty and error cards | `src/library`, `src/identity`, `src/ui` | A sample page of every component matches; contrast passes for all palettes; no screen holds a colour of its own |
| **W2 First five minutes** | Welcome to Make it yours, both paths; library | `src/onboarding`, `src/auth`, `src/quickstart`, `src/coachpage`, `src/voice` | A new coach reaches Today for each subject; the invited path too; leaving and returning resumes |
| **W3 Today** | The 12 stages, hero, bands, rail, doors | `src/experience`, `src/today` | Each stage appears from real facts; at most one highlighted card; timer correct across midnight |
| **W4 Classes and teaching** | Week, class actions, add a class, attendance, class in progress, plan, prepare, try, ideas, roadmap | `src/classes`, `src/teaching`, `src/space` | Rules V6-R-20 to 23 pass; cancel and reschedule reach families only after approval |
| **W5 Students and feedback** | Students, add, one child, three ways of feedback, review, sent, parent update | `src/roster`, `src/observations`, `src/voice`, `src/parent` | Nothing is sent without approval; a child's message never reaches another family |
| **W6 Identity and growth** | Page, kit, card, QR, WhatsApp, brochure, poster, growth, simulator, parent page, questions, enquiries, menu, fees, academy, settings, notifications | `src/creative`, `src/sharing`, `src/possibilities`, `src/faq`, `src/visitors`, `src/fees` | Same character, accent and facts in every format; a parent can enquire without an account |
| **W7 Whole journey** | 13 personas end to end, screen reader, reduced motion, slow phone, offline, full regression | All | Every row `Done`; independent QA report; founder walk-through on the preview |

W1 must finish before W2 to W6, because every screen uses it. After W1, W2 and W3 can run side by side, then W4, W5 and W6 together. One owner per file.

**What the founder sees:** a preview link at the end of each wave from W1, with side-by-side pictures of V6 and the app.

## 4. Old tests

Existing tests protect behaviour we keep (sign-in, privacy, money, attendance) and also old looks V6 replaces. When a test fails: if it protects behaviour, fix the code; if it only describes the old look, update it in the same pull request and name the V6 row that replaces it. The locked tests in `e2e/acceptance/` change only in a separate contract pull request.

## 5. Risks

| Risk | What we do |
|---|---|
| Characters look soft full-screen on Welcome | Four larger originals (02-DESIGN-SPEC section 6); they drop in without code changes |
| React Native draws blur and fades differently from a web page | Prove the glass card and the glow on the preview in W1, before any screen is built |
| A builder "improves" V6 | Locks 2 to 4, and the reviewer compares with the picture, not with taste |
| The starting branch already fails one privacy test (WhatsApp link in `src/outbound/familyWhatsapp.ts`, test G1 R-G1) | First task of W0: child content must never go by WhatsApp; fix the code or prove the link carries none, then the test passes |
| Prototype sample values get shipped | V6-FIX-11 and the list of words that never ship |
| Two teams still build the old onboarding | Section 1: that work stops |

## 6. Start prompt for Claude Code

```
Repo appsworld2027/Parent-plus-, branch v6/development. You are the V6 build orchestrator.

V6 is the authorised product (founder directive, 23 Dec 2026). If V6 and any other document, screen or test disagree, V6 wins. Earlier code is pre-built modules only. Do not redesign, rename, reorder or add anything.

Read fully, in this order: AGENTS.md; docs/product/coach-v6/README.md, 01-PRODUCT-SPEC.md, 02-DESIGN-SPEC.md, 05-DECISIONS.md, 04-BUILD-PLAN.md. Use 03-SCREENS.md, TRACE.csv and reference/ per screen. Open prototype/coach-plus-v6.html in a browser and walk all 12 stages and 13 personas before writing code.

Do wave W0 on branch v6/w0-foundation (parent v6/development):
0. Fix the privacy test that already fails on the starting branch (G1 R-G1, src/outbound/familyWhatsapp.ts).
1. Build the comparison test in section 2, lock 4, and show it failing on today's app.
2. Audit every start_from module in TRACE.csv: reuse, adapt or replace, with one line of reason.
3. Check 05-DECISIONS.md section 3 against the running app.
4. List old visual tests that contradict V6.
5. npm run check, independent review, pull request into v6/development, merge, verify after merge.
Then continue with W1 and onward without waiting, using the recommendations in 05-DECISIONS.md section 4 until the founder answers. Mark a TRACE row Done only with code, test and evidence. No work on onb/* or claude/fb19-*. No new paid service. No scheduled tasks. After each wave give the founder the preview link, side-by-side pictures and the TRACE counts.
```

## 7. V6.6: lanes, gates and the move from V6.5

Parent branch `v6.6/development` (from `main` 8713d7467); each lane has its own branch from it and one draft pull request into it. Who works on what now: [LANES.md](LANES.md) section 0.

| Lane | Builds | Starts after | Gate: true before it is merged |
|---|---|---|---|
| A | Documents of section 10, `check:v6`, the lock, reference pictures | - | `check:docs` and `check:v6` clean, full run green |
| B | Database: tables, functions, agreement, existing duties (6.3, 6.4, 6.6, 6.8); 6.7 written, NOT APPLIED | Database design | Tests on a disposable database seen failing, then passing; independent review; the app of `main` still works |
| C | `review-words`, `review-sort`, `moment-notes`; measurement | Database design | Keeps and logs nothing; a service without zero retention is refused in code; measurement written down before a job is switched on |
| D | Recorder, store on the phone, Record button and Record anything, Recordings, Settings and Menu rows | Lock | Its lines are off the list; no video or photo in any store after Save |
| E | Class review; sorting; memory; Class history, Saved review, Activity memory, My teaching | Lock | Every sentence of 4.5 tested at its edge; names never on the wrong page |
| F | The changed screens (CHG-43 to 52) | Interfaces of B and E | Its lines are off the list; compared for four subjects |
| G | A picture for parents, coach and parent side | B, D | Section 4.6 tested on the database itself |
| Q, R | Independent test of section 12; independent review | Each merge | A different agent than the builder says so in writing |

**Since train 2 (28 Dec 2026) the list is empty:** every screen is compared with V6.6; `coach-plus-v6.5.html` and `before` in LOCK.json are gone, and `not-yet-v66.spec.ts` asks that it stays so. The rules below say how it worked and how it works for the next version.

**The list of what is not V6.6 yet** (`testing/v6/not-yet-v66.json`, read by `testing/v6/notYet.ts` and `check:v6`):

1. One line for each earlier screen that looks different in V6.6, and one for the bottom bar with its "Home" words, each with its rows in TRACE.csv. What does not show in a screen's look (CHG-51, the message behind Sent) stands only in TRACE.csv. A new screen needs no line: its row is "To do" until it has a route.
2. A listed screen is compared **in full** with V6.5, so it cannot drift while it waits. Every other screen is compared with V6.6. Nothing is skipped, and no limit is wider.
3. Whoever builds a screen takes its line out in the same change. If they forget, the comparison with V6.5 turns red and names the list; `testing/v6/not-yet-v66.spec.ts` proves that each listed screen really differs between the two prototypes, so an entry can never pass by accident.
4. The bar can go before or after any screen: its look, its tabs and its words are put into whichever prototype the screen is compared with.
5. `check:v6` fails when a listed row or one of its changes (`V6.6-CHG-..`) is "Done", when a line has no row, when a line is added that was not there when the lock moved (`listAtTheLock` in LOCK.json), or when V6.5 stays although the list is empty.
6. `V6_NOT_YET=off npm run test:v6 -- <spec>` compares with V6.6 whatever the list says: to see what is left, and for the last test. **The list has to be empty before V6.6 is called done.** Then `coach-plus-v6.5.html` and `before` in LOCK.json are removed; Git keeps them.

## Checks on GitHub (founder, 26 and 30 Dec 2026: affected tests while building, everything on the release)

`.github/workflows/checks.yml`; `ci-plan.mjs` beside it decides what a change gets and `affected.mjs` which tests it affects: those that import, start or read what changed. No test was dropped; the full set runs once, on the release into `main` (AGENTS.md E5).

| Change | What runs |
|---|---|
| **Pull request into `main`, ready** (a release) | Everything, whatever changed: types, every unit, database and component test on three machines, all V6 browser tests on thirteen, the earlier ones on three, both app builds, and with them the offline tests once more with the sign-in shared over tabs, as on the preview (`V6_SHARED_SIGN_IN=1 npm run test:v6 -- offline`; QA-DEF-14609). |
| **Pull request into any other branch, ready** (`pilot/development` and working branches) | Types, the document and register checks, the affected unit and component tests, and, when the change reaches a screen, **all** V6 browser tests on thirteen machines, as in the full run. Reaching a screen is any file under `src/`, the locked prototype or a helper of the browser tests; nobody guesses which test opens which screen. Any other change brings the browser tests that changed or that read what changed. |
| The same, but the change is about **privacy, sign-in, database or children's data** (E11; attendance, marks and fees among them, any file of the app that calls the database or the server or keeps something on the phone, and any that imports a value from a file of these kinds, now or before the change; an import of types alone does not count), about something every test stands on (packages, settings, workflows, `App.tsx`, `e2e/`), or no test reaches it | Everything. The run says which file is the reason. |
| **Draft** | The affected tests, and all V6 browser tests when the change reaches a screen. A shortcut, not a verdict. |
| After a merge into `main`, `MM/development` or `pilot/development` | Nothing, when exactly this content passed in its pull request and that held all of the branch as it was. Otherwise everything on `main` and the affected tests on the others. Every merge has a run of its own; none cancels another. |
| A run by hand, a pull request into `ai/contract-*` | Everything. |

What this leaves for the release: the earlier browser tests (they pin the old screens, V6 off) and the app builds run on a pull request into another branch only when everything runs.

1. Open a pull request as a draft. Mark it ready when it is finished: `gh api -X POST repos/{owner}/{repo}/pulls/{n}/ccr/ready_for_review`. To go on building, turn it back into a draft.
2. Merge only when **`ready-to-merge`** of the newest run on the exact commit says `success`. It is skipped on a draft, and skipped or cancelled is not a pass (GitHub itself counts a skipped check as passed, so do not make it a required check as it is). Pointing a pull request at another branch starts everything again: wait for that run.
3. A documents-only pull request says only that its documents are right, not that the parent is. When the parent's newest finished run is red, repair the parent before the next merge; GitHub does not stop you.
4. Push seldom: the new push cancels the run before it, and that one still holds the next one back until its closing jobs (`browserless-report`, `foundation`, `ready-to-merge`) got a machine.
5. A part that failed for the machine's sake is run again alone (`rerun-failed-jobs`); a test that is unsteady is a defect, and is not retried until it passes.
6. Measured on the first run (#908, eight parts): quick checks 4 minutes, everything 14 (38 before). When a part of `v6-screens` passes 12 minutes, add a part.
