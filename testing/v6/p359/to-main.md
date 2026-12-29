# V6.6 into `main`: what is needed, and the text of the pull request

P359, 29 Dec 2026, for P314. The founder's word for `main` was given to P314 on 29 Dec 2026, 02:48 UTC. P314 opens the pull request after the last join (`v6.6/final`) is merged. State read: `v6.6/development` b7b0dd770 (#950 merged), `main` 8713d7467.

## 1. What `main` asks for

- `main` is wholly inside `v6.6/development` (0 commits missing), so there is nothing to merge back and no conflict. V6.6 brings 867 commits and 2,358 files, most of them test results.
- **`main` is not protected on GitHub.** Nothing technical stops a red or unchecked merge. The rule is ours: green `ready-to-merge` on the exact commit, a merge commit, no squash.
- **No extra checks.** #923, the last change of the app into `main`, ran the same list as #950: `ready-to-merge` with ten V6 parts, three earlier-screens parts, `app-builds`, `foundation`, `fast-tests`; beside it contract-lock, protected paths (`guard`), branch policy, the QA lab.
- Contract lock and protected paths: nothing in `e2e/acceptance/`, `.github/`, `.ai-org/` or `CODEOWNERS` differs from `main`.
- **After the merge** the same full run starts again on `main` (push), and Vercel publishes at once. So the public site changes before that second run ends.
- Not started by a merge into `main`: the hosted tests (`qa-hosted-*`, `qa-dev-auth-proof`); they listen to `MM/development` only.

## 2. To decide or check first

| # | What | Who |
|---|---|---|
| 1 | The founder's word for `main`: **given**, 29 Dec 2026 (to P314) | Founder |
| 2 | **Decided: `REVIEW_WORDS_AI` stays off at the release** (P314, 29 Dec: the request to switch it on was declined for now). So Voice under Feedback, To parents, asks the coach to type: "Voice isn’t available right now. Type it instead." The old way of the public site is gone from V6 (QA-DEF-15048 closed: no sound is kept in the cloud). To switch it on later: the function deployed, `REVIEW_WORDS_AI` = `on`, and one service with its key and its `..._ZDR_CONFIRMED` = `yes` (10-V6.6-CHANGES 6.5a; for Groq only after the founder has switched its retention off). The same switch then also sends the spoken class review to that service | P314 |
| 3 | `review-words`, `review-sort` and `moment-notes` are not deployed (P314, 28 Dec). Safe by design: the app falls back to the coach's own words | P314 |
| 4 | v6.6/ai-2 (harm between children of one name, and names on no list): in with `v6.6/final` | P364, P314 |
| 5 | One look at the Vercel preview of the commit. `vercel.json` changed: the address of a font that does not exist answers 404 instead of the app's page. NOT RUN on a preview by P359 | P314 |
| 6 | `202612282000_library_welcome_photos_3.sql` (P354) is not applied. Four addresses of pictures, data only; nothing in the app reads them, so it can go at any time (DATABASE_CHANGES.md) | P314 |

## 3. Order of the steps

1. Points 1 to 3 and 5 above. A checkpoint in SESSION_STATE.md before the merge (AGENTS.md C8).
2. Pull request `v6.6/development` into `main` with the text below, ready at once: one full run, about 25 minutes. Reviewers' yes for that commit.
3. Merge commit by P314. Wait for Vercel, open the public site: sign in with a fictional coach, Home, Record a sound, Save, Recordings, a class review, Feedback, and To parents, Voice: the tab says that voice is not available and asks to type.
4. Wait for the full run on `main`.
5. **Not** on the same day: `202612281900`. It closes voice notes for everybody. V6 itself no longer needs voice notes since #950; the screens from before V6 still do (DATABASE_CHANGES.md, section 12). It also takes the voice of the old app away, so it ends the easy way back.
6. `v6.6/records-join` (records and reports only) went in with #950.

## 4. Way back

- **At once:** Vercel's rollback to the deployment of `main` 8713d7467. No database step is needed: every V6.6 file is additive, and the app of `main` was kept working on this database (master 6.1). Proof: `testing/v6/p314/v66-database-live-proof.md`: the journeys of `main` in the browser, 81 answers of the server and 3,262 database tests are the same before and after 1000 to 1050; P363 repeated three database checks with all files. **Limits of that proof:** photo upload in the browser, voice, AI and push were NOT RUN in it; 1060 and 1070 came later.
- **In Git:** one revert of the merge commit.
- What coaches saved with V6.6 stays in the new tables. The old app does not show it; V6.6 shows it again.
- Do **not** use the `.down.txt` files after the first real use: they delete what coaches wrote. They are for an empty system.
- After `202612281900` its own `.down.txt` has to run first, or the old app has no voice.

## 5. Text of the pull request

> **Coach Plus V6.6 into main**
>
> ### For the founder (2-minute read)
> **What changes for coaches**
> - **Record** stands in the middle of the bottom bar: sound, video, photo, file or words. The coach checks everything first; nothing is saved before Save. Videos and photos are deleted at Save, sound stays only on that phone for up to 30 days.
> - **Class review:** talk or write once after class. The app sorts the words into the class, each child and the coach's own teaching. When it is not sure who is meant, it asks or leaves the line with the class.
> - **What was noted comes back:** on the class, in the plan, beside each activity, and on the child's page as "then and now". No scores and no comparison of children.
> - **Class history, My teaching, Recordings.** My teaching and Recordings are seen by the coach alone.
> - **Home** (before: Today) shows the activities of the running class to tick, and says "Not saved yet" until the server has a review. On a slow phone it comes back at once.
> - Without a connection a review and a recording can still be made; they are sent later.
>
> **What changes for parents**
> - They may get **one picture** with a caption, inside the app only, when they have agreed. The coach sees the exact card before sending and can take it back.
> - They can say whether AI may help with notes about their child. It is off until they say yes.
>
> **AI is off.** Everything above works without it. One thing asks the coach to type until it is on: Voice under Feedback, To parents.
>
> **Way back:** Vercel's rollback to the deployment of 8713d7467. No database step.
>
> ### Database
> Live on `parentplus-dev` since 28 Dec 2026, all additive: 202612281000, 1010, 1020, 1030, 1040, 1050, 1060, 1070, and the Edge Function `picture-cleanup`. **Not applied, on purpose:** 202612281900. This pull request applies nothing. The public site and the previews use this same database.
>
> ### Known gaps
> - **Voice under Feedback, To parents, asks the coach to type** until the words service is switched on. On the public site today it turns speech into words by the old way, which kept the sound in the cloud for up to 24 hours.
> - Ordinary punches in martial arts are still held as harm (QA-DEF-15056, S3): such a line stays with the coach.
> - A kick at a named child written as practice ("practised kicks on Aarav") is not held as harm.
> - "<child> helped <a name on no list>" in Hindi letters or in small letters is still offered for the parent's message (QA-DEF-15057, S3); the coach reads and approves the text.
> - NOT RUN: a real phone, its microphone and camera, Safari, a screen reader, a real AI answer inside the app, many users at once. Fictional data only.
>
> ### Evidence
> - #945 to #950 and the last join, each on a green `ready-to-merge`. On the files of #950 (768ba5633): 14,415 unit and 3,395 component tests, 2 expected failures. First download: 397 KB for a coach, 392 for a parent, 538 for a visitor (limits 450, 450, 600).
> - Testers: P363 on 768ba5633: nothing stops the merge; P360 on V6-R-01 to 74: 166 of 172 claims passed at once, the four faults found (15050 to 15053) are repaired and retested. Every rule 01 to 89 names its proof (`check:qa`). Report: `testing/results/reports/2026-12-28/`.
> - Reviewers: P357 and P358 MERGE for each train; P314's reviewer for the AI rules.
