# Session state: the one live record (edit in place; AGENTS.md A11, A13, A14)

## NOW: P423 is the only orchestrator, confirmed by P412 (29 Dec 2026, 15:20 UTC)
**Read only this block. `coach-v6/LANES.md` under its first lines is history: search it, never read it whole.** Next free defect: 15091. Next free session number: P429. This block is newest on branch `claude/trusting-hawking-2kmh8f` until it is joined into `main`.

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

| Session | Branch (parent `pilot/development`) | Owns | Status, 15:20 UTC |
|---|---|---|---|
| P423 Orchestrator, `session_01GSzEdghTZCN2SAwUNg8m2W`, started at 141,026 tokens (after P412 `session_01GSzEdf5ihweEDJLdv1BWGE`, P405 `session_01GSzEdeX8PDAaUGTgSBqG85`) | `claude/trusting-hawking-2kmh8f`, #956 (draft on purpose; ready when it joins last) | this file, `testing/QA_SESSION_STATE.md`, `LANES.md`, `coach-build/BRANCH_REGISTER.md`; hosted steps; joins PRs one at a time | running. P412 stays reachable only to pass on the founder's words. P405 is finished (testing/v6/p405): to close. P423 stands at depth 6 of 8 |
| P418 Builder: rules, part 2, `session_01GSzEdgaaYrJqqaktixfnYb` | `job3/part-2`, draft #969, d34c45b46 | AGENTS.md, CLAUDE.md, BRANCH_MANAGEMENT.md, docs/session-handover, .claude/, .agents/, scripts, workflows, package.json, playwright.v6.config.ts, rule tests | handed in; saves 12,239 tokens per session start; with P428 |
| P422 Builder: messages to parents, `session_01GSzEdghm9hHrmApWnCh3Rw` | `fix/feedback-send-safety`, #955, b80d21523 | formStore.ts, fromReview.ts, oneSend.ts, the Feedback writing screens | MERGE by P414 at b80d21523, but full run 52532648599 failed testing/v6/leaving.spec.ts:79 (14950). Cause by P422: the test's pretend server refuses the next save whatever its number; the app is right. Allowed: one line of that stand-in, no expect; old fault put back must still fail; P428 judges the difference. 15090, not blocking, next messages PR; 05-DECISIONS.md still says OPEN without this number |
| P368 to P374, P376, P377, P379, P381, P385 | | | closed |
| P413 Independent reviewer | `review/p413`, 167a9568d | testing/v6/p413 | closed. #960 MERGE at d717b0567; #967 CHANGES (B1) |
| P415 Independent reviewer | `review/p415`, 18b60d27f | testing/v6/p415 | closed. #963 CHANGES at 451367e4f: B1, a listed child's name with the Gujarati "-નું" goes to another child's parent (old, on the base too) |
| P420 Independent reviewer | `review/p420` | testing/v6/p420 | done, to close. #965 CHANGES at bc030693d (REVIEW-965.md): after a kept week is confirmed within 10 s Home says "Tell us when you teach" (src/v6/today/ahead.ts:24, :33) |
| P421 Independent reviewer | `review/p421` | testing/v6/p421 | done, to close. #967 MERGE at 04ba18503, once the browser tests are green |
| P416 Builder: right class, `session_01GSzEdguohA6BFjCzwJpyek` | `fix/right-class-at-start`, #967, 04ba18503 | nothing more | MERGE by P421; last browser proof running, then ready, full run, merge. At 341,000 tokens: closes after that |
| P425 Builder: right class, part 2, `session_01GSzEdeKpzhtQ46Rsar1jPg` | `fix/feedback-right-class`, #968, 3efaae704 (on #967) | src/v6/classes, record/check/around.ts, classFor in students/model.ts | opened 15:18 UTC: finish #968; then Home reads "not known" as "nobody" (today/model.ts:129). Ruling, PROVISIONAL: a coach without a class of their own is never offered another coach's class |
| P424 Builder: shared picture, `session_01GSzEdeJAn9F4fumXiiq2oz` | `fix/shared-picture` | src/v6/picture, PictureCard.tsx, parent/SharedPicture.tsx, ChildFeedbackList.tsx | opened 15:01 UTC, group A: first the 14 rows against today's code, then the shared picture |
| P426 Builder: right child, Gujarati, `session_01GSzEdhsqf6XoJt4nyRc2wo` | `fix/right-child-gujarati` (on #963) | childNames.ts, src/v6/names, memory/names.ts, review/sort.ts, _shared/review/names.ts, sort.ts | opened 15:18 UTC: unlisted child in a Gujarati line (588 of 588 pass), too many questions with common names |
| P427 Independent reviewer, `session_01GSzEdfZeinnGGvU6Zhidmo` | `review/p427` | testing/v6/p427 | opened 15:18 UTC: #963 at 2343c8280, then #965 round two |
| P428 Independent reviewer, `session_01GSzEdgUiawnGt6PVgyYHik` | `review/p428` | testing/v6/p428 | opened 15:18 UTC: #969, then the difference of #955, then #968 |
| P417 Builder: speed, `session_01GSzEde9dKsgjH8stYMNWGL` | `perf/first-open-2`, #965, bc030693d | src/v6/today, src/v6/memory but names.ts, src/v6/shell, src/start, src/auth, teachFacts.ts, HomeGateMount.tsx, week/start.ts, fonts, file splitting | CHANGES by P420; P417 makes the small repair (about 270,000 tokens), then P427. Robot, slow line: sign-in 14.1 to 11.7 s, Home 26.3 to 18.3 s; aim under 14 s not met. 15088 and the next speed step: a fresh builder |
| P414 Independent reviewer | `review/p414`, 7390fea44 | testing/v6/p414 | closed |
| P407, P408, P410 | | | closed, archived 13:55 UTC, nothing unpushed |
| Next pilot walk: not opened yet | `qa/pilot-walk` | testing/v6 | after the next merges; load pages slowly (the live address checks for robots); done so far: testing/v6/p376/REPORT.md |
| Vercel previews | | | off on purpose (DEBT-15, free plan's daily limit), not a fault; only `main` is deployed. Make one of `pilot/development` only when the founder is to test it |
| P419 Builder: right child, `session_01GSzEdgfhNnHw5qwat5JjdS` | `fix/right-child-names-2`, #963, 2343c8280 (contains #961) | a repair of #963 only | B1 repaired, listed wrong child 22 to 0; with P427 |
| P384 (#964), P382 (#959), P378, P398, P399, P400, P403, P404 | | | closed |
| P402 Builder: speed, first step, `session_01GSzEdf5XnqTA1H2dqjRW9o` | `perf/first-open`, #962 | nothing more | **MERGED** 589a0ed3f, 13:37 UTC, MERGE by P407 on c528e9ef4, full run 52520776720 green. To close. 15088, open: Home left open, the coach's own Save, and To parents (usePeople.ts) can save an old lesson |
| P409 Builder: voice | `fix/voice-notes-quality`, #960 | nothing more | **MERGED** de4efbafc, 15:17 UTC, MERGE by P413 on d717b0567, full run 52530955553 green (second attempt, only the part that met its time limit). To close. Later, one line: work.ts:137 does not pass the full words after "add more" |
| Review entry (P383, closed) | `fix/review-entry`, #958 | nothing more | **MERGED** 9f34f173f, about 13:15 UTC, MERGE by P398 on d9c0f66b1, full run 52511168776 green |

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

**Merged into `pilot/development`:** #957 (15059 on Home, 15060), 212db8267, 10:44 UTC; P371 MERGE, full GitHub run green on 89888f5fe. #959 (15068), 55b20aa81, 12:27 UTC; #964 (15076), f727a8ef3, 12:33 UTC; #958 (a new coach's first review), 9f34f173f, about 13:15 UTC; #962 (Home does not wait, 15058), 589a0ed3f; #954 (rules, part 1), 1fe13d378, 14:12 UTC: each with an independent MERGE and a green full run on its head.

**Release #966**, `release/pilot-1` = f727a8ef3 into `main` (a fixed copy). No database step. **The founder gave /approve in P405's own chat, about 13:00 UTC.** P405 merges it when full run 52520922010 is green and the preview is checked, then checks the live address and reports. P412 does not touch it. **Merged: `main` = 6f96e060c, 14:06 UTC;** Vercel dpl_9ufZBEhZPckU4cNhfarKDKEBkDoC, READY; way back dpl_FTXabK3thcBSK4HwfR1wZYdNStnU. Offline walk PASS on the exact build; on the live address NOT RUN: Vercel's robot check answered 403, also at 14:48 UTC (testing/v6/p405/README.md). Open risk: a real visitor whom Vercel challenges would see "We couldn't load this"; whether real phones are challenged is not known. Phone, coach: NOT RUN. `pilot/development` does not hold the merge commit of `main` yet.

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

**CHECKPOINT before a hosted step, 29 Dec 2026, 15:20 UTC (P423):** `review-words` is installed again on `parentplus-dev` (zcgcnycnanqkbdlwojln), switch still OFF, verify_jwt true, as one file made from de4efbafc with esbuild 0.25.10 by the way in LANES.md, control and non-ASCII characters written as escapes; compared after with the file sent. Now installed: Supabase version 5, without #960. Way back: the same file made from 6f96e060c. Result: see below.

**CHECKPOINT, earlier:** the founder approved voice. Step: setting `REVIEW_WORDS_AI` = `on` on `parentplus-dev` (the database of the live address too; invented children only). Way back: `off`. The founder types the value in the Supabase window; the result is written here after it was checked.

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

**Open work against V6.6, asked by the founder 29 Dec:** TRACE.csv has 653 rows: 622 Done, 17 only for the prototype, 14 In progress (V6-SCR-63, ACT-207, ACT-217, R-87, CHG-42, GAP-26 shared picture; SHT-10, ACT-97, R-75, CHG-33 Record; ACT-213 activity memory from Home; R-83, R-84 child's page; R-89 AI). Not yet a track: these 14 need a check against today's code, then a builder. The rest is in 08-BACKLOG.md, sections 2 to 4.

**Pieces of app work open: 28 (15:17 UTC, #960 merged).** The list the founder was given, 29 Dec, 14:45 UTC: 29. A, V6.6 not finished (5): shared picture; Record button and sheet; child's page; activity memory from Home; AI measured, reviewed, on. B, being repaired (5; #960 is merged): #955, #963, #967, #968, #965. C, not started (18): 15090; 15088; 15083; SQL 202612253700 (names in the database); `week-read` newer than installed; 202612281900 (old voice ways); screen for photo agreement; class on the wrong day; ten small faults of 08-BACKLOG.md section 3 (13409, 13420, 13463, G6, K2, K6, 15021 to 15024). Not counted: 10 parked language faults, 9 ideas the founder decides, 8 steps before real families.

**Exact next step (15:20 UTC):** (1) `review-words`: install, read back, compare, then ask the founder once to set `REVIEW_WORDS_AI` to `on`; (2) #967: P416's line, ready, full run, merge with head as sha; (3) answers of P427 (#963, #965) and P428 (#969, #955), then merge one at a time, each on a green full run of its exact head; (4) P424's table of the 14 rows decides the next builder of group A; (5) a fresh builder for 15088 and the next speed step after #965; (6) join `main` 6f96e060c into `pilot/development`. #961 is not merged on its own. Suggested by P405: a read-only look at Vercel's firewall log, are real visitors challenged. Open with the founder, do not repeat: does a coach stay signed in on the own phone after closing the page (recommended yes); open the live app once on a phone. Next report: the morning one.

## History
Everything before this block, with the old session, branch and gate registers: [archive](../archive/product/SESSION_STATE-before-2026-12-29.md). Search it only to investigate; it is never an instruction. Fold this block when it passes about 80 lines.
