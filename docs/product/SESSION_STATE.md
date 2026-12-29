# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

## NOW: P368 to the next orchestrator (29 Dec 2026, 08:10 UTC)
**Read only this block. `coach-v6/LANES.md` under its first lines is history: search it, never read it whole.** Next free defect: 15068. Next free session number: P372. This block is newest on branch `claude/trusting-hawking-2kmh8f` until it is joined into `main`.

**Jobs (founder, 29 Dec):** (1) 15062: DONE. (2) #932 into `main`: DONE on the founder's /approve, `main` = ad7ceaf80. (3) Job 3 and the feedback repairs: IN PROGRESS in the sessions below. V6.6 is frozen: only faults from a real phone or real coach, launch safety, or what the founder names. At most four sessions; no release to `main` without the founder's /approve for that PR.

| Session | Branch (parent `main`) | Owns | Status, 08:05 UTC |
|---|---|---|---|
| P368 Orchestrator, `session_01GSzEdewS8TNkxQ6jHu8BCd` | `claude/trusting-hawking-2kmh8f` | this file, `testing/QA_SESSION_STATE.md`, `LANES.md`; joins PRs one at a time | handing over |
| P369 Builder: self-enforcing rules, `session_01GSzEddXUSY2thtoz2j5BUo` | `job3/self-enforcing-rules` | AGENTS.md, CLAUDE.md, BRANCH_MANAGEMENT.md, docs/session-handover, docs/MASTER_INDEX.md, docs/README.md, .claude/, .agents/, scripts, workflows, package.json, rule-lock tests | opened, token hook first |
| P370 Builder: feedback safety and speed, `session_01GSzEdguCF5Jw2rRYu9rxr6` | `fix/feedback-send-safety`, then `perf/first-open` | src/ and all other tests; Feedback documents | opened, 15064 first |
| P371 Independent reviewer, `session_01GSzEdeLRDU2dxjzSzh1xRH` | `review/p371` | testing/v6/p371 | opened, waits for a PR number and SHA |

**Finding, needs watching:** P368's first measured call was already **135,011** tokens, before any work, and about 185,000 after opening the sessions. A 150,000 limit therefore leaves about 15,000 for work. What fills the start is not measured yet; P369 has it as its second step. Never call `list_sessions` with a large limit (26,000 tokens).

**Founder's orders in force:** "Stop starting new work ... A new session takes over as the only orchestrator" (29 Dec, about 05:00 UTC). "Merge all branches with main. Do no touch mm development and once merged safely. Give me list of all branches to delete" (02:48). "spend tokens on building than reading" (04:40; AGENTS.md C7 and C12). Nothing that costs money, no real child data, no scheduled tasks, no force-push, no branch deleted without the founder's yes.

**Done, with evidence**
- **15062 (wrong child) is repaired and live:** #953 merged on the founder's /approve, `main` = 7a830988d. Full GitHub check green, independent review MERGE (`testing/v6/p367/REVIEW-15062.md`), step 7 on the live address PASS (`testing/v6/p367/LIVE-15062.md`). Phone-tested: NOT RUN. Coach-tested: NOT RUN. The full run on `main` itself: success (GitHub run 52468924959).
- V6.6 is in `main` since 36801b691 (#952; checks green, one part run a second time after its 25-minute limit; two independent reviewers: MERGE). Live now: Vercel `dpl_MwgVncRoCgpL5H8xdcteDesX7EGU` (7a830988d), https://parent-plus-varcel.vercel.app; the one before was `dpl_DZ2WKy2i9EeJcyQwTc8CeQHyu41L` (36801b691).
- Full test run on `main` 36801b691: success (GitHub run 52451160264). It has no test for 15062.
- Live walk with invented accounts: `testing/v6/p366/REPORT.md`. PASS: open, sign up and in, Home, note, class review by writing, child's page. FAIL: To parents (15062).
- Database `parentplus-dev`: every V6.6 file but 202612281900; `202612282000` (welcome photos) applied 29 Dec, 04:50 UTC, answer "success".
- The report branches qa/v66, review/v66-screens and review/v66-record are joined into `v6.6/records`. Loose test probes of closed sessions are kept as text in `testing/v6/p314/loose/`.

**Open, in this order**
1. **Rules that enforce themselves** (Job 3, P369). The founder's order, word for word, with the nine rules and what to build and prove, is in `docs/session-handover/JOB-3-RULES.md`. Found by P367: **`get_session` said `used_tokens: 0` all session, so it cannot be trusted.** The transcript can: a hook gets `transcript_path` on its input; the last main-chain line with `message.usage` gives input + cache_read + cache_creation + output tokens (363,656 cached when `get_session` said 0). Say "not measured" when no such line exists, never 0. The machine has `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=92` and a window of 400,000 (read from `get_session`), so compaction comes after the 200,000 ceiling unless it is set.
2. **15064, 15065, then 15063, 15066, 15067** (P370, `testing/v6/p367/REVIEW-15062.md`); then, in its own PR, the first opening of about 14 s on a slow phone.
3. Not started, not named by the founder: 15060 My teaching misses a child of a quick note; 15059 offline Home "2 notes saved"; 15057 names in small or Hindi letters, "practised kicks on Aarav"; 15061 Voice off offers a tap that fails; 15058 `class_lessons` once ended with a statement timeout; 15056 "punch" counts as harm; 15162; the four small findings in the walk report (no numbers yet).
4. Database, later and alone: 202612281900 closes the old voice way and ends the easy way back; own checkpoint, after 15062.

**NOT RUN:** Approve and send on the live address; a real parent receiving a message; an inner address after sign-out; photo, video and file on the live address; a real phone, Safari, Android, screen reader; AI through the app; read-back of 202612282000 (four rows of `library_picture`).

**Switches:** `REVIEW_WORDS_AI` is off, so voice messages to parents ask the coach to type; the founder's prompt was declined, do not ask again unasked. `review-sort` and `moment-notes` are not installed. `v66-measure` ends itself 30 Dec, 01:00 UTC.

**Traps**
- AGENTS.md C7 still says 200,000, 300,000 and 400,000, and A5, A6, A7 still allow `main` without /approve. The founder's newer words win: hand over at 150,000, ceiling 200,000, `main` only on their /approve.
- Browser tests in the cloud container need `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium`.
- Supabase steps wait until the founder presses Allow; without an answer the step did not run. A refused step is never tried another way.
- Never apply 202612231910, 202612251400, 202612251700; 202612232000 waits for the founder. Never print or commit keys. No model names in the repository.
- The Vercel project is called `parent-plus-varcel`. Way back: Vercel rollback to the deployment of 8713d7467, no database step.
- The old "Active" title of P362 is only a title: the session is archived.

**Open branches** (GitHub, 29 Dec, 05:05 UTC; against `main` 36801b691)
- `v6.6/records` is inside `main` since ad7ceaf80 (#932).
- Kept apart on purpose: `v6/lib-lessons-3` (23 app files, never reviewed); `qa/reports` (360 commits of test pictures). `MM/development` = ec1502b66, untouched.
- 58 branches are fully inside `main`: `fix/feedback-right-child`, every `v6.6/*` but records, qa/v66-failures, qa/v66-privacy, review/v66, v6/avatars, v6/development. The founder was asked and has not answered: **delete nothing**.

**Open pull requests:** none at 08:05 UTC; P369 and P370 will open drafts.

**Exact next step:** the next orchestrator (P372) takes the four rows above, tells P369, P370 and P371 its session name, then waits for their messages without polling. When P371 says MERGE and the check is green, ask the founder for /approve for that one PR, with robot-tested, phone-tested and coach-tested shown separately, then join it. One PR at a time.

## History
Everything before this block, with the old session, branch and gate registers: [archive](../archive/product/SESSION_STATE-before-2026-12-29.md). Search it only to investigate; it is never an instruction. Fold this block when it passes about 80 lines.
