# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

## NOW: P412 takes over from P405 as the only orchestrator (29 Dec 2026, 13:05 UTC)
**Read only this block. `coach-v6/LANES.md` under its first lines is history: search it, never read it whole.** Next free defect: 15090. Next free session number: P415. This block is newest on branch `claude/trusting-hawking-2kmh8f` until it is joined into `main`.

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

| Session | Branch (parent `pilot/development`) | Owns | Status, 09:55 UTC |
|---|---|---|---|
| P412 Orchestrator (after P405 `session_01GSzEdeX8PDAaUGTgSBqG85`, P397) | `claude/trusting-hawking-2kmh8f`, #956 (draft on purpose: quick checks only; ready when it joins last) | this file, `testing/QA_SESSION_STATE.md`, `LANES.md`, `coach-build/BRANCH_REGISTER.md`; hosted steps; joins PRs one at a time | working, session_01GSzEdf5ihweEDJLdv1BWGE, start size 141,680, hands over at 291,680. Sessions opened by sessions stand at depth 5 of 8: only three more successors can be opened in this line, then one must be opened from a session higher up. **P405 stays open for one thing only: the release #966**, because the founder gave /approve in its chat |
| P391 Builder: rules (after P369 `session_01GSzEddXUSY2thtoz2j5BUo`), `session_01GSzEdfoEHGKZEADjjg1Yqv` | `job3/self-enforcing-rules`, #954; later `job3/part-2` | AGENTS.md, CLAUDE.md, BRANCH_MANAGEMENT.md, docs/session-handover, .claude/, .agents/, scripts, workflows, package.json, playwright.v6.config.ts, rule tests | 13 parts for the V6 screens inside #954 (one part hit its 25-minute limit); waits for 15076; then part 2, first the end gate that runs the whole suite at each end of turn |
| P411 Builder: messages to parents (after P404, closed), `session_01GSzEddjfgB4yVFVhjUpux7` | `fix/feedback-send-safety`, #955, 0f1dedbe3; then `fix/feedback-right-class` | src/v6/students/formStore.ts, fromReview.ts, oneSend.ts, the Feedback writing screens, classFor in students/model.ts | round three: CHANGES by P407 (`testing/v6/p407/REVIEW-955.md`), one blocking: a kept `refused` mark sends twice. Then 15089 (To parents can pick the class of another coach). 15084 (copied window) is an accepted limit |
| P368 to P374, P376, P377, P379, P381, P385 | | | closed |
| P413 Independent reviewer, `session_01GSzEdea8iFWHjxeKXk2NkA` | `review/p413` | testing/v6/p413 | opened 13:04 UTC: #960 difference 15ce80f19..0b9e6ad99, then #967, then the new #963 |
| P414 Independent reviewer, `session_01GSzEdhw3tVim31QguNzosz` | `review/p414` | testing/v6/p414 | opened 13:04 UTC: #955 difference after 0f1dedbe3, then #954 after its update |
| P407 Independent reviewer 9, `session_01GSzEdgVhs4KDRn6dwVc6oN` | `review/p407`, d1783a6e3 | testing/v6/p407 | done, over its line (325,000): close it. Everything pushed, HANDOVER.md written. A second new reviewer takes #955 (difference after 0f1dedbe3) and #954 |
| Next pilot walk: not opened yet | `qa/pilot-walk` | testing/v6 | after the next merges; load pages slowly (the live address checks for robots); done so far: testing/v6/p376/REPORT.md |
| P408 Builder: right class at start, `session_01GSzEdgyM2S5FkPHMXoAk3C` | `fix/right-class-at-start`, draft #967, 2ce4e0682 | nothing more | handed in: 15085 repaired, unit, component and 273 browser tests PASS; done, close it. #967 needs a review, merge after #958, must be in before the next release. check:v4-launch fails 4 sign-up password tests there and on its base alike (not part of npm run check): look into it later |
| P406 Builder: right child, one whole (after P378, P403, closed), `session_01GSzEdg2UX5MCwpsipd2oAK` | `fix/right-child-names-2`, draft #963, 83b3379e8 (contains #961; nobody pushes to #961) | src/shared/childNames.ts, src/v6/memory/names.ts, src/v6/names, src/v6/review/sort.ts, _shared/review, name candidates | opened 12:09 UTC. New approach: the place in the sentence decides, not the word list. Open: Uday/Hriday lose harm, Gujarati harm sentence, names on the word list, "fears her father"; 103 of 424 Gujarati lines ask (9 before), to be lowered |
| P384 (#964), P382 (#959), P378, P398, P399, P400, P403, P404 | | | closed |
| P402 Builder: speed, first step, `session_01GSzEdf5XnqTA1H2dqjRW9o` | `perf/first-open`, #962, c528e9ef4 | nothing more | **MERGE by P407 at c528e9ef4**, full local check PASS; waits for GitHub's full run. Done, close it. 15088, open: Home left open, the coach's own Save, and To parents (usePeople.ts) can save an old lesson |
| P410 Builder: speed, second step, `session_01GSzEdepnXfesGPhr3BU3Fv` | `perf/first-open-2`, draft #965, 157173c91 | src/v6/today, src/v6/memory but names.ts, src/v6/shell, src/start, src/auth, teachFacts.ts, HomeGateMount.tsx, week/start.ts, fonts, file splitting | opened 12:29 UTC |
| P409 Builder: voice, last hole, `session_01GSzEdgM3xy4R63uyJuwLMp` | `fix/voice-notes-quality`, #960, 0b9e6ad99 | review/work.ts, prepare.ts, ears.ts, review-words (new turned.ts goes with the function), src/v6/record but check/ | handed in 12:51 UTC, full local check PASS: **needs a review of the difference after 15ce80f19**; has room (232,000, line 290,000) to join after #958 |
| Review entry (P383, closed) | `fix/review-entry`, #958, d9c0f66b1 | src/v6/students, src/v6/review but sort.ts and prepare.ts, src/v6/week/save.ts | **MERGE by P398** at d9c0f66b1 (`testing/v6/p398/REVIEW-958.md`); its first run was only the quick one, full run 52511168776 started again 12:10 UTC. Shares VoicePanel.tsx and review.en.json with #960, 05-DECISIONS.md with #955 |

**Decisions by P368, 29 Dec**
- **15068 (S1, lost work, found by P376 on the live address):** a review saved offline is gone when the page is closed. 10-V6.6, row "Offline at Save", asks for the browser's local storage; `outbox/live.ts` uses per-tab storage. Repair by the document (P382): kept for its own coach, sent once after the same coach signs in, never shown to another. Whether a coach stays signed in after closing the page is a product decision: look for an approved rule first, then ask the founder with a recommendation.
- 15067: Preview saying "Choose who this is about first" for a child who left or is paused: accepted.
- 15059 on Feedback: after #957, P381 adds `waits={ownRow(memory.rows, last.session)?.waits}` in `students/AfterClass.tsx:59`.
- The set-up question asked twice at each opening may be joined into one by P379; the rule stays the same.
- `review-sort` stays off: no measurement on heard words yet.

**Decision by P377, 29 Dec:** a class of today is left out at set-up only once its END has passed (`week/save.ts:80`), so a new coach can review the class that is running. No document covers it; reversible; the changed test is judged by the reviewer.

**#954:** one browser test of 153 failed in its full run (15076); the PR holds no app code, so it waits for the repair by P384 and is then brought up to date.

**Full local check in about 10 minutes** instead of 25 or more: three shards at once (`npx vitest run --shard=1/3`, 2/3, 3/3), then component, typecheck and `check:*`. Vitest is set to one worker. On b98c03e3f: 14,617 unit and 3,411 component tests passed.

**What waits, by rank (10:50 UTC)**
1. 15068, #959, P382: **MERGE by P393 at e39a29e90** (`testing/v6/p393/PR-959-outbox.md`); GitHub's full run is the last gate. After its merge ask the founder at once for /approve on `main` (lost work, live today), together with staying signed in: after closing the page the coach must sign in again within seven days for the kept review to be sent, and no screen says so. The seven days count from the last start of the page, not from the last use (later PR).
2. #961, P378: **CHANGES by P393 at 98b4acb99**, blocking: first names on the word list OF_A_CLASS (`src/v6/names/place.ts:14`: Akshar, Geet, Laya, Josh, ...) count as things, so a line about an unlisted child goes to another parent. Round two by P378; then P395; then #963, P388, which takes the repair over.
3. 15076, #964, P384: **MERGE by P387 at c30a64c9b** (`testing/v6/p387/REVIEW-964.md`); waits for GitHub's full run; then P391 joins it into #954 and P394 checks that update. New, 15083: "Your page was not changed" leaves after 2.3 s, although a failure should stay until dismissed (later PR).
4. #955 round two, P386; P387 reviews.
5. #958, P383: 15069, full check, then ready; P387. #960, P392 (voice): round two; when it is merged `heardWords` in `src/v6/students/spoken.ts` must keep `parts[].unsure`, or badly heard words can go to a parent unmarked. #962: MERGE by P394 at 54cbd3a21 (`testing/v6/p394/REVIEW-962.md` on review/p394), but P397 holds the merge: F1, a running class can save its lesson from remembered, old facts; P402 repairs F1 and F2 on perf/first-open, then P398 checks the difference. #960 may change src/v6/review/work.ts (lines 139, 141), src/v6/students/spoken.ts and VoicePanel.tsx (allowed by P390; P383 and P386 know).
6. To close when they have reported: P375, P380. P378, P382 are over their line: repairs only.

**11:54 UTC, P397:** GitHub's full runs on #959 (52508869485) and #964 (52507762031) had 11 and 10 parts passed, 9 and 11 to go, none failed. P382's full local check on #959: PASS. To close after their line: P378, P401, P388 (handed over, title already Closed). Look at `unpushed_work` in the answer of the title change before archiving. Open sessions with source_url `.../Parent-plus-` (capital P): they start inside the repository. Costs: each message that arrives is about 2,500 tokens, each session opened about 5,000, each closing about 3,000. Two empty invented accounts of the switch checks are on the live database.

**Costs seen by P377:** 145,473 at the start, 297,914 after one hour: opening and closing sessions, the messages, and one reload of the connector list. `get_session`, a title change and an archive each return about 1,000 tokens: use them once, at closing.

**Merged into `pilot/development`:** #957 (15059 on Home, 15060), 212db8267, 10:44 UTC; P371 MERGE, full GitHub run green on 89888f5fe. #959 (15068), 55b20aa81, 12:27 UTC; #964 (15076), f727a8ef3, 12:33 UTC: each with an independent MERGE and a green full run on its head.

**Release #966**, `release/pilot-1` = f727a8ef3 into `main` (a fixed copy). No database step. **The founder gave /approve in P405's own chat, about 13:00 UTC.** P405 merges it when full run 52520922010 is green and the preview is checked, then checks the live address and reports. P412 does not touch it.

**#955 round one: CHANGES** (`testing/v6/p371/REVIEW-955.md`): F1, new and blocking, loses typed words; F2 to F4 are 15077 to 15079.

**Founder question to come:** does a coach stay signed in after the page is closed? REQUIREMENTS_LOGIN.md:144 says closing the tab ends it, and fb16-s5-session/ACCEPTANCE.md keeps it so until the launch review; the founder's FB16 wish was never to sign in again on the own phone. Recommendation: stay signed in on the own phone.

**Voice is OFF since about 12:38 UTC, 29 Dec:** the founder told P377 "Done" on being asked to set the switch to off; P390 read it back at 12:39 UTC with an invented coach: `OFF`, 3 of 3. Do not ask again until #960 is reviewed, merged and installed. Three empty invented accounts of the switch checks are on the live database. The next paragraph is history.

**Voice is ON since between 11:04 and 11:17 UTC, before its repair.** Read back by P390 with an invented coach and no sound: `OFF` at 11:04, `INVALID` three times at 11:17 (the switch is passed, the empty request is refused). The founder wrote "Ready is done" to P368 at about 11:15. The version installed is the old one, without #960: unclear words stand unmarked in "To parents", marks go when a kept draft is sorted again, noise can become a sentence. The founder was told and asked: off until #960 is installed (recommended) or keep it on; no answer yet. What a coach really hears back: NOT RUN. Before: `review-sort` is not installed. The founder approved voice and was given the Supabase page, then told to wait: P375 found on #960 that a clear note can become "no words heard", and that after "add more" a badly heard name can stand ticked on a child. Order now: #960 round two, MERGE, deploy `review-words` with `_shared/review`, read back, only then ask the founder to set `REVIEW_WORDS_AI` to `on` (project zcgcnycnanqkbdlwojln). Limit to tell the founder before the pilot: the free account gives about 100 questions a day per listener, probably shared by all coaches (P380, not proved). P374's dry run on a local copy: 111 of 621 words wrong; 45 children named: 19 right, 8 asked, 18 not offered, 2 wrong, both marked. Gujarati and mixed speech are weak; a noisy room gave an invented sentence.

**For P391:** compaction comes at 352,000 tokens, not 368,000. Cloud sessions can start in `/home/user`, outside the repository: its hooks and CLAUDE.md are then not loaded, so every brief says "measure yourself".

**Finding, needs watching:** P368's first measured call was already **135,011** tokens, before any work, and about 185,000 after opening the sessions. The founder therefore changed the limit to work above the starting size. What fills the start is not measured yet; P369 measured it by characters: claude-code-remote tools 140,009, built-in tools 95,643, AGENTS.md and CLAUDE.md 40,911, connector names 37,000, skills 31,235, Artifact and Docs tools 31,215. P372 and P373 saw their limit too late (312,000 and 360,000). Never call `list_sessions` with a large limit (26,000 tokens).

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

**Switches:** `REVIEW_WORDS_AI`: OFF, see above. `review-sort` and `moment-notes` are not installed. `v66-measure` ends itself 30 Dec, 01:00 UTC.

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

**Open pull requests into `pilot/development`**, 10:46 UTC: #954, #955, #956 (this record, joined last), #958 to #963 as drafts.

**Exact next step (13:05 UTC):** (1) open the two reviewers above; (2) merge #958 (MERGE, d9c0f66b1, full run 52511168776) and #962 (MERGE, c528e9ef4) when `ready-to-merge` is green, one at a time; (3) then P409 joins #960, P410 joins #962 into #965; (4) after the MERGE of #960: deploy `review-words` with `_shared/review`, read it back, then ask the founder to switch voice on. #961 is not merged on its own, it lives on in #963. #954: P391 brings it up to date. Open with the founder: staying signed in after closing the page (asked once, recommended yes); the next report is the morning one.

## History
Everything before this block, with the old session, branch and gate registers: [archive](../archive/product/SESSION_STATE-before-2026-12-29.md). Search it only to investigate; it is never an instruction. Fold this block when it passes about 80 lines.
