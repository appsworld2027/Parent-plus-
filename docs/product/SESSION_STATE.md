# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

## NOW: P368 is the only orchestrator, the permanent hub (29 Dec 2026)
**Read only this block. `coach-v6/LANES.md` under its first lines is history: search it, never read it whole.** Next free defect: 15068. Next free session number: P377. This block is newest on branch `claude/trusting-hawking-2kmh8f` until it is joined into `main`.

**Founder mandate, 29 Dec 2026 (newest; replaces the V6.6 freeze and every earlier task or session list).** Goal: Coach Plus ready for a first pilot with real coaches: everything in V6.6 and the approved documents works correctly, fast and safely. The orchestrator decides tracks, order, sessions and methods, and ranks: wrong child or privacy > lost work > the core promise (a coach speaks, correct notes appear) > speed > parent experience > the rest; ranked again after every merge. Build only what V6.6 and the approved documents describe; new ideas go to a list for the founder. Free tools only, no real children's data, no scheduled tasks, no branch deleted. Every change gets tests and an independent review. **No fixed number of sessions** ("Remove 6 limits ... open up as many needed to move fast", later the same day): as many as have work of their own and share no files. **Reviewed, green work is merged into `pilot/development` by the orchestrator.** `main` needs the founder's /approve, asked at most once a day, or at once for wrong child, privacy or lost work. Reports twice a day. "Run multiple sessions and agents to move fast."

**Gaps found** (read-only audit of ad7ceaf80 against the documents and the hosted lists, 29 Dec; its causes are leads, not proof)

| Rank | Gap | Track |
|---|---|---|
| Wrong child, privacy | 15057 another child's name in a line for a parent; harm line naming two children or in Hindi may stand under the class; 15162 one spelling passes; database name guard 202612253700 not applied | P372; the database file: orchestrator, alone |
| Lost work | 15064, 15065 repaired, not reviewed; 15063, 15066, 15067; 15059 Home says "saved" for unsent notes | P370, P373 |
| Core promise | **Voice gives the coach no words: `REVIEW_WORDS_AI` is off, `review-sort` is not installed.** The founder said yes on 29 Dec ("U can go ahead with voice"), after declining it earlier. Quality known only from computer voices: 16 of 20 short notes right, 3 of 21 with something false; Gujarati not measured. Also 15061, 15056, 15060, and a new coach cannot review before a class has run | P374; P370, P372, P373 |
| Speed | first opening about 14 s on a slow phone; 15058 one slow answer keeps Home grey | P373 |
| Parent | on a preview an invented parent got a message and a picture; live address, real parent, real phone: NOT RUN | later, before the pilot |
| Later | screen for photo agreement; 202612281900 closes the old voice ways; class on the wrong day (P370) | later |

**Founder directive, 29 Dec 2026 (how sessions work; replaces the 13 Dec directive and wins over JOB-3-RULES.md):** never give the founder a prompt to paste; the orchestrator opens, names, briefs, monitors and closes all sessions with `create_session` (if it really fails: subagents, and the exact error to the founder). The orchestrator is the permanent hub, workers rotate; it writes no product code. Loop: task, brief, worker's report (branch, SHA, PASS / FAIL / NOT RUN), independent review, after two failed rounds another approach, merge one PR at a time, next task or close and successor. Hand over after **150,000 tokens above the starting size; never pass 350,000 in total**; an orchestrator first confirms its successor read the record and took over the workers. Normally two builders and one reviewer; more, without a fixed limit, when tasks share no files. After a usage-limit stop, resume every open session. No scheduled tasks. Contact the founder only for /approve on `main`, a login, a payment or a real product decision.

| Session | Branch (parent `pilot/development`) | Owns | Status, 08:05 UTC |
|---|---|---|---|
| P368 Orchestrator, `session_01GSzEdewS8TNkxQ6jHu8BCd` | `claude/trusting-hawking-2kmh8f` | this file, `testing/QA_SESSION_STATE.md`, `LANES.md`; joins PRs one at a time | active; the handover was cancelled by the founder |
| P369 Builder: self-enforcing rules, `session_01GSzEddXUSY2thtoz2j5BUo` | `job3/self-enforcing-rules` | AGENTS.md, CLAUDE.md, BRANCH_MANAGEMENT.md, docs/session-handover, docs/MASTER_INDEX.md, docs/README.md, .claude/, .agents/, scripts, workflows, package.json, rule-lock tests | active, draft #954: the new directive into the rules, then the token hook, then the starting size below 50,000, then the rest of Job 3 |
| P370 Builder: feedback safety and speed, `session_01GSzEdguCF5Jw2rRYu9rxr6` | `fix/feedback-send-safety`, then `fix/review-entry` | src/v6/students, src/v6/review but sort.ts, src/v6/classes, testing/v6 specs and fixtures | #955: 15064 and 15065 repaired, not reviewed; 15063, 15066, 15067 and an unsteady screen test under way; then `fix/review-entry` |
| P372 Builder: right child, names and safety, `session_01GSzEdgVEM5naJZZekdMqYY` | `fix/right-child-names` | src/v6/memory/names.ts, src/v6/names, src/v6/review/sort.ts, supabase/functions/_shared/review | opened 09:11 UTC |
| P373 Builder: fast opening, Home and memory, `session_01GSzEdfC1yCQ1ZimwNf4Fpj` | `fix/home-honest-counts`, then `perf/first-open` | the rest of src/v6/memory, src/v6/today, src/v6/shell, src/start, src/auth, teachFacts.ts | opened 09:11 UTC |
| P374 Builder: voice to correct notes | `fix/voice-notes-quality` | supabase/functions/review-words, review-sort, moment-notes, voice measurement | opening |
| P375 Independent reviewer 2 | `review/p375` | testing/v6/p375 | opening; P372 and P374 |
| P376 Claude QA: pilot walk | `qa/pilot-walk` | testing/v6/p376 | opening |
| P371 Independent reviewer, `session_01GSzEdeLRDU2dxjzSzh1xRH` | `review/p371` | testing/v6/p371 | active: reviews each PR as it arrives |

**Finding, needs watching:** P368's first measured call was already **135,011** tokens, before any work, and about 185,000 after opening the sessions. The founder therefore changed the limit to work above the starting size. What fills the start is not measured yet; P369 has it as its second step. Never call `list_sessions` with a large limit (26,000 tokens).

**Founder's orders in force:** "Stop starting new work ... A new session takes over as the only orchestrator" (29 Dec, about 05:00 UTC). "Merge all branches with main. Do no touch mm development and once merged safely. Give me list of all branches to delete" (02:48). "spend tokens on building than reading" (04:40; AGENTS.md C7 and C12). Nothing that costs money, no real child data, no scheduled tasks, no force-push, no branch deleted without the founder's yes.

**Done, with evidence**
- **Records and rules are in `main`:** #932, `main` = ad7ceaf80, merged by P368 on the founder's /approve, 08:03 UTC. Full check green on 3875fa16c; no independent review of the records. No app code. **Full run on `main` ad7ceaf80: 1 test FAILED**, 394 passed in that part: `testing/v6/lost-answers.spec.ts:12`, a dropped connection to the local test server while fetching a picture (ECONNRESET); it passed on 3875fa16c. Started a second time: success. P370 looks for the cause.
- **15062 (wrong child) is repaired and live:** #953 merged on the founder's /approve, `main` = 7a830988d. Full GitHub check green, independent review MERGE (`testing/v6/p367/REVIEW-15062.md`), step 7 on the live address PASS (`testing/v6/p367/LIVE-15062.md`). Phone-tested: NOT RUN. Coach-tested: NOT RUN. The full run on `main` itself: success (GitHub run 52468924959).
- V6.6 is in `main` since 36801b691 (#952; checks green, one part run a second time after its 25-minute limit; two independent reviewers: MERGE). Live now: Vercel `dpl_MwgVncRoCgpL5H8xdcteDesX7EGU` (7a830988d), https://parent-plus-varcel.vercel.app; the one before was `dpl_DZ2WKy2i9EeJcyQwTc8CeQHyu41L` (36801b691).
- Full test run on `main` 36801b691: success (GitHub run 52451160264). It has no test for 15062.
- Live walk with invented accounts: `testing/v6/p366/REPORT.md`. PASS: open, sign up and in, Home, note, class review by writing, child's page. FAIL: To parents (15062).
- Database `parentplus-dev`: every V6.6 file but 202612281900; `202612282000` (welcome photos) applied 29 Dec, 04:50 UTC, answer "success".
- The report branches qa/v66, review/v66-screens and review/v66-record are joined into `v6.6/records`. Loose test probes of closed sessions are kept as text in `testing/v6/p314/loose/`.

**Older notes on the open work** (the tracks above decide the order)
1. **Rules that enforce themselves** (Job 3, P369). The founder's order, word for word, with the nine rules and what to build and prove, is in `docs/session-handover/JOB-3-RULES.md`. Found by P367: **`get_session` said `used_tokens: 0` all session, so it cannot be trusted.** The transcript can: a hook gets `transcript_path` on its input; the last main-chain line with `message.usage` gives input + cache_read + cache_creation + output tokens (363,656 cached when `get_session` said 0). Say "not measured" when no such line exists, never 0. The machine has `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=92` and a window of 400,000 (read from `get_session`), so compaction comes at about 367,000, after the 350,000 ceiling.
2. **15064, 15065, then 15063, 15066, 15067** (P370, `testing/v6/p367/REVIEW-15062.md`); then, in its own PR, the first opening of about 14 s on a slow phone.
3. Not started, not named by the founder: 15060 My teaching misses a child of a quick note; 15059 offline Home "2 notes saved"; 15057 names in small or Hindi letters, "practised kicks on Aarav"; 15061 Voice off offers a tap that fails; 15058 `class_lessons` once ended with a statement timeout; 15056 "punch" counts as harm; 15162; the four small findings in the walk report (no numbers yet).
4. Database, later and alone: 202612281900 closes the old voice way and ends the easy way back; own checkpoint, after 15062.

**NOT RUN:** Approve and send on the live address; a real parent receiving a message; an inner address after sign-out; photo, video and file on the live address; a real phone, Safari, Android, screen reader; AI through the app; read-back of 202612282000 (four rows of `library_picture`).

**CHECKPOINT before a hosted step, 29 Dec 2026:** the founder approved voice. Step: setting `REVIEW_WORDS_AI` = `on` on `parentplus-dev` (the database of the live address too; invented children only). Way back: `off`. The founder types the value in the Supabase window; the result is written here after it was checked.

**Switches:** `REVIEW_WORDS_AI`: see the checkpoint. `review-sort` and `moment-notes` are not installed. `v66-measure` ends itself 30 Dec, 01:00 UTC.

**Traps**
- AGENTS.md C7 still says 200,000, 300,000 and 400,000, and A5, A6, A7 still allow `main` without /approve. The founder's newer words win: the token limits of the directive above, `main` only on their /approve.
- Browser tests in the cloud container need `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium`.
- Supabase steps wait until the founder presses Allow; without an answer the step did not run. A refused step is never tried another way.
- Never apply 202612231910, 202612251400, 202612251700; 202612232000 waits for the founder. Never print or commit keys. No model names in the repository.
- The Vercel project is called `parent-plus-varcel`. Way back: Vercel rollback to the deployment of 8713d7467, no database step.
- The old "Active" title of P362 is only a title: the session is archived.

**Open branches** (GitHub, 29 Dec, 05:05 UTC; against `main` 36801b691)
- `v6.6/records` is inside `main` since ad7ceaf80 (#932).
- Kept apart on purpose: `v6/lib-lessons-3` (23 app files, never reviewed); `qa/reports` (360 commits of test pictures). `MM/development` = ec1502b66, untouched.
- `v6.6/rules` (P367, 4931b4412) held only record lines; they are folded in here. Not used further.
- 62 branches are fully inside `main`: `fix/feedback-right-child`, every `v6.6/*` but rules, qa/v66, review/v66-screens, review/v66-record, qa/v66-failures, qa/v66-privacy, review/v66, v6/avatars, v6/development. The founder was asked and has not answered: **delete nothing**.

**Open pull requests:** none at 08:05 UTC; P369 and P370 will open drafts.

**Exact next step:** P368 waits for the workers' messages without polling, sends each finished PR to P371, and asks the founder for /approve for each PR that has MERGE and a green check, with robot-tested, phone-tested and coach-tested shown separately.

## History
Everything before this block, with the old session, branch and gate registers: [archive](../archive/product/SESSION_STATE-before-2026-12-29.md). Search it only to investigate; it is never an instruction. Fold this block when it passes about 80 lines.
