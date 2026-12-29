# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

## NOW: handover to the next orchestrator (P314, 29 Dec 2026, 05:10 UTC; P366 handed in, all pushed)
**Read only this block. `coach-v6/LANES.md` under its first lines is history: search it, never read it whole.** The next session is **P367**, the only orchestrator. P314, P366 and every session before them are closed. Next free defect: 15063.

**Founder's orders in force:** "Stop starting new work ... A new session takes over as the only orchestrator" (29 Dec, about 05:00 UTC). "Merge all branches with main. Do no touch mm development and once merged safely. Give me list of all branches to delete" (02:48). "spend tokens on building than reading" (04:40; AGENTS.md C7 and C12). Nothing that costs money, no real child data, no scheduled tasks, no force-push, no branch deleted without the founder's yes.

**Done, with evidence**
- V6.6 is in `main` = 36801b691 (#952; checks green, one part run a second time after its 25-minute limit; two independent reviewers: MERGE). Live since then: Vercel `dpl_DZ2WKy2i9EeJcyQwTc8CeQHyu41L`, https://parent-plus-varcel.vercel.app.
- Full test run on `main` 36801b691: success (GitHub run 52451160264). It has no test for 15062.
- Live walk with invented accounts: `testing/v6/p366/REPORT.md`. PASS: open, sign up and in, Home, note, class review by writing, child's page. FAIL: To parents (15062).
- Database `parentplus-dev`: every V6.6 file but 202612281900; `202612282000` (welcome photos) applied 29 Dec, 04:50 UTC, answer "success".
- The report branches qa/v66, review/v66-screens and review/v66-record are joined into `v6.6/records`. Loose test probes of closed sessions are kept as text in `testing/v6/p314/loose/`.

**Open, in this order**
1. **15062, BLOCKING, live now: Feedback opened for one child can show another child**, so words can go to the wrong parent. The coach can see the wrong name on the chip and on the preview. Older than V6.6 (same line in 8713d7467, read in the code), so a rollback is not expected to help. Repair with tests: `fix/feedback-right-child` = 9afb399cd, parent `main`, no pull request. **The independent review says DO NOT MERGE** (`testing/v6/p366/REVIEW-15062.md`): the core works, but with it words begun for the second child can be overwritten; and Edit after Preview, opened from a review, still turns to the first child. Its own new tests failed on the old code and passed on the new (P366).
2. **Rules that enforce themselves** (founder, 29 Dec: how can the global instructions never be missed). Text alone is not enforced. Build as hooks in `.claude/`, test first: (a) at start and after every compaction print the founder's ten rules and this block; (b) before each tool call read the measured tokens and, over the limit of C7, allow only commit, push and handover; (c) before a session may end, refuse while something is unpushed or this block is older than the last merge; (d) set the compaction window to the founder's 400,000 (it stands at 784,000 today; `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, prove it with `get_session`). Then shorten AGENTS.md (126 very long lines, 38 KB, loaded in every session) by about half and remove its contradictions (ten sessions in A14, four in C12; `create_trigger` in C11, forbidden on 13 Dec).
3. After that: 15060 My teaching misses a child of a quick note; 15059 offline Home "2 notes saved"; 15057 names in small or Hindi letters, "practised kicks on Aarav"; 15061 Voice off offers a tap that fails; 15058 `class_lessons` once ended with a statement timeout; 15056 "punch" counts as harm; 15162; first opening about 14 s on a slow phone; the four small findings in the walk report (no numbers yet).
4. Database, later and alone: 202612281900 closes the old voice way and ends the easy way back; own checkpoint, after 15062.

**NOT RUN:** Approve and send on the live address; a real parent receiving a message; an inner address after sign-out; photo, video and file on the live address; a real phone, Safari, Android, screen reader; AI through the app; read-back of 202612282000 (four rows of `library_picture`); for the repair 9afb399cd: the whole unit suite (stopped, no result), the whole component suite, the three browser tests after the repair, GitHub. (Run on it: typecheck, 67 unit tests in 3 files and 23 component tests in 2 files, all passed.)

**Switches:** `REVIEW_WORDS_AI` is off, so voice messages to parents ask the coach to type; the founder's prompt was declined, do not ask again unasked. `review-sort` and `moment-notes` are not installed. `v66-measure` ends itself 30 Dec, 01:00 UTC.

**Traps**
- `v6.6/records` holds the new rules (AGENTS.md C7, C12) and this block. They are **not in `main` yet**: a session started from `main` does not see them.
- Supabase steps wait until the founder presses Allow; without an answer the step did not run. A refused step is never tried another way.
- Never apply 202612231910, 202612251400, 202612251700; 202612232000 waits for the founder. Never print or commit keys. No model names in the repository.
- The Vercel project is called `parent-plus-varcel`. Way back: Vercel rollback to the deployment of 8713d7467, no database step.
- The old "Active" title of P362 is only a title: the session is archived.

**Open branches** (GitHub, 29 Dec, 05:05 UTC; against `main` 36801b691)
- Work not in `main`: `fix/feedback-right-child` (1 commit, app code); `v6.6/records` (records and rules, no app code; holds qa/v66, review/v66-screens, review/v66-record).
- Kept apart on purpose: `v6/lib-lessons-3` (23 app files, never reviewed); `qa/reports` (360 commits of test pictures). `MM/development` = ec1502b66, untouched.
- 57 branches are fully inside `main`: every `v6.6/*` but records, qa/v66-failures, qa/v66-privacy, review/v66, v6/avatars, v6/development. The founder was asked and has not answered: **delete nothing**. `v6.6/development` stays while #932 uses it.

**Open pull requests:** only #932 (draft, `v6.6/records` into `v6.6/development`). It must end in `main`.

**Exact next step:** on `fix/feedback-right-child`, write the two blocking findings of `testing/v6/p366/REVIEW-15062.md` as failing tests first, then repair `src/v6/students/formStore.ts` by one principle: each opening remembers its own chosen child, and waiting words are never overwritten. One fresh reviewer reads it (this was round one of two). Then a pull request into `main`, merge on a green `ready-to-merge`, and step 7 of the walk again on the live address. Done when "Share feedback for A" always shows A, no typed word is lost, and that walk step passes. Next, `v6.6/records` into `main` (records only), then item 2.

## History
Everything before this block, with the old session, branch and gate registers: [archive](../archive/product/SESSION_STATE-before-2026-12-29.md). Search it only to investigate; it is never an instruction. Fold this block when it passes about 80 lines.
