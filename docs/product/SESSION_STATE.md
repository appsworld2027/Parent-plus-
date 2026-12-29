# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

## NOW: handover from P367 to P368, the next and only orchestrator (29 Dec 2026, 07:15 UTC)
**Read only this block. `coach-v6/LANES.md` under its first lines is history: search it, never read it whole.** P367 and every session before it are closed: P367 stood at about 364,000 measured tokens. Next free defect: 15068.

**Three jobs, in this order, no new features (founder, 29 Dec):** (1) 15062: DONE; (2) `v6.6/records` into `main`: #932, waits for the founder's own /approve; (3) NOT STARTED: rules that enforce themselves, with the founder's nine rules (hand over at 150,000 tokens, 200,000 is the ceiling; at most four sessions; `main` only on the founder's own /approve; no raw test results committed). V6.6 is frozen: only faults from a real phone or real coach, launch safety, or what the founder names.

**Founder's orders in force:** "Stop starting new work ... A new session takes over as the only orchestrator" (29 Dec, about 05:00 UTC). "Merge all branches with main. Do no touch mm development and once merged safely. Give me list of all branches to delete" (02:48). "spend tokens on building than reading" (04:40; AGENTS.md C7 and C12). Nothing that costs money, no real child data, no scheduled tasks, no force-push, no branch deleted without the founder's yes.

**Done, with evidence**
- **15062 (wrong child) is repaired and live:** #953 merged on the founder's /approve, `main` = 7a830988d. Full GitHub check green, independent review MERGE (`testing/v6/p367/REVIEW-15062.md`), step 7 on the live address PASS (`testing/v6/p367/LIVE-15062.md`). Phone-tested: NOT RUN. Coach-tested: NOT RUN. The run on `main` itself was still going at 07:10 UTC.
- V6.6 is in `main` since 36801b691 (#952; checks green, one part run a second time after its 25-minute limit; two independent reviewers: MERGE). Live now: Vercel `dpl_MwgVncRoCgpL5H8xdcteDesX7EGU` (7a830988d), https://parent-plus-varcel.vercel.app; the one before was `dpl_DZ2WKy2i9EeJcyQwTc8CeQHyu41L` (36801b691).
- Full test run on `main` 36801b691: success (GitHub run 52451160264). It has no test for 15062.
- Live walk with invented accounts: `testing/v6/p366/REPORT.md`. PASS: open, sign up and in, Home, note, class review by writing, child's page. FAIL: To parents (15062).
- Database `parentplus-dev`: every V6.6 file but 202612281900; `202612282000` (welcome photos) applied 29 Dec, 04:50 UTC, answer "success".
- The report branches qa/v66, review/v66-screens and review/v66-record are joined into `v6.6/records`. Loose test probes of closed sessions are kept as text in `testing/v6/p314/loose/`.

**Open, in this order**
1. **#932, `v6.6/records` into `main`:** records and rules, no app code.
2. **Rules that enforce themselves** (Job 3). The founder's order, word for word, with the nine rules and what to build and prove, is in `docs/session-handover/JOB-3-RULES.md`. Found by P367: **`get_session` said `used_tokens: 0` all session, so it cannot be trusted.** The transcript can: a hook gets `transcript_path` on its input; the last main-chain line with `message.usage` gives input + cache_read + cache_creation + output tokens (363,656 cached when `get_session` said 0). Say "not measured" when no such line exists, never 0. The machine has `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=92` and a window of 400,000 (read from `get_session`), so compaction comes after the 200,000 ceiling unless it is set.
3. After that: 15063 to 15067 (`testing/v6/p367/REVIEW-15062.md`); 15060 My teaching misses a child of a quick note; 15059 offline Home "2 notes saved"; 15057 names in small or Hindi letters, "practised kicks on Aarav"; 15061 Voice off offers a tap that fails; 15058 `class_lessons` once ended with a statement timeout; 15056 "punch" counts as harm; 15162; first opening about 14 s on a slow phone; the four small findings in the walk report (no numbers yet).
4. Database, later and alone: 202612281900 closes the old voice way and ends the easy way back; own checkpoint, after 15062.

**NOT RUN:** Approve and send on the live address; a real parent receiving a message; an inner address after sign-out; photo, video and file on the live address; a real phone, Safari, Android, screen reader; AI through the app; read-back of 202612282000 (four rows of `library_picture`).

**Switches:** `REVIEW_WORDS_AI` is off, so voice messages to parents ask the coach to type; the founder's prompt was declined, do not ask again unasked. `review-sort` and `moment-notes` are not installed. `v66-measure` ends itself 30 Dec, 01:00 UTC.

**Traps**
- AGENTS.md C7 still says 200,000, 300,000 and 400,000, and A5, A6, A7 still allow `main` without /approve. The founder's newer words win: hand over at 150,000, ceiling 200,000, `main` only on their /approve. Until #932 is merged, a session started from `main` does not see this block.
- Browser tests in the cloud container need `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium`.
- Supabase steps wait until the founder presses Allow; without an answer the step did not run. A refused step is never tried another way.
- Never apply 202612231910, 202612251400, 202612251700; 202612232000 waits for the founder. Never print or commit keys. No model names in the repository.
- The Vercel project is called `parent-plus-varcel`. Way back: Vercel rollback to the deployment of 8713d7467, no database step.
- The old "Active" title of P362 is only a title: the session is archived.

**Open branches** (GitHub, 29 Dec, 05:05 UTC; against `main` 36801b691)
- Work not in `main`: `v6.6/records` (records and rules, no app code; holds qa/v66, review/v66-screens, review/v66-record).
- Kept apart on purpose: `v6/lib-lessons-3` (23 app files, never reviewed); `qa/reports` (360 commits of test pictures). `MM/development` = ec1502b66, untouched.
- 58 branches are fully inside `main`: `fix/feedback-right-child`, every `v6.6/*` but records, qa/v66-failures, qa/v66-privacy, review/v66, v6/avatars, v6/development. The founder was asked and has not answered: **delete nothing**. `v6.6/development` stays while #932 uses it.

**Open pull requests:** only #932 (`v6.6/records` into `main`).

**Exact next step:** with the founder's /approve, merge #932 on a green check, never without it. Then start Job 3 on a new branch from `main`: read `docs/session-handover/JOB-3-RULES.md` first. Done when every hook and check has been shown blocking a deliberate violation, a fresh session has answered 10 questions on the rules with sources, an independent review says MERGE, and the founder has been asked for /approve.

## History
Everything before this block, with the old session, branch and gate registers: [archive](../archive/product/SESSION_STATE-before-2026-12-29.md). Search it only to investigate; it is never an instruction. Fold this block when it passes about 80 lines.
