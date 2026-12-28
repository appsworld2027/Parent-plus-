# V6.6 into `main`: what is needed, and the text of the pull request

P359, 28 Dec 2026, for P314. Prepared only: no pull request is open, and the founder's word for `main` is not there yet. State read: `v6.6/development` 20822620b, `main` 8713d7467.

## 1. What `main` asks for

- `main` is wholly inside `v6.6/development` (0 commits missing), so there is nothing to merge back and no conflict. V6.6 brings 687 commits and 2,129 files, most of them test results.
- **`main` is not protected on GitHub.** Nothing technical stops a red or unchecked merge. The rule is ours: green `ready-to-merge` on the exact commit, a merge commit, no squash.
- **No extra checks.** #923, the last change of the app into `main`, ran the same list as #949: `ready-to-merge` with ten V6 parts, three earlier-screens parts, `app-builds`, `foundation`, `fast-tests`; beside it contract-lock, protected paths (`guard`), branch policy, the QA lab.
- Contract lock and protected paths: nothing in `e2e/acceptance/`, `.github/`, `.ai-org/` or `CODEOWNERS` differs from `main`.
- **After the merge** the same full run starts again on `main` (push), and Vercel publishes at once. So the public site changes before that second run ends.
- Not started by a merge into `main`: the hosted tests (`qa-hosted-*`, `qa-dev-auth-proof`); they listen to `MM/development` only.

## 2. To decide or check first

| # | What | Who |
|---|---|---|
| 1 | The founder's word for `main` | Founder |
| 2 | **V6-R-77 is not kept in one place.** Feedback, To parents, Voice uploads the sound to the cloud bucket `voice-notes`, for up to 24 hours (`src/v6/students/VoicePanel.tsx:29`, `src/voice/service.ts:43`). Master 6.7, point 3, says it must already use `review-words`. It is what V6.5 does on the public site today, so `main` gets no worse; but V6.6 promises otherwise. Move it before `main`, or go with the rule marked open | P314 |
| 3 | Are `review-words`, `review-sort` and `moment-notes` deployed, with their three switches off? This repository does not say so. Not deployed is safe by design (the app falls back to the coach's own words) but should be looked at once on the site | P314 |
| 4 | v6.6/ai-2 e3a40b3d9 (harm between two children of one name and a third asks about all three): after `main`, **before any AI switch is turned on** | P364, P314 |
| 5 | One look at the Vercel preview of the commit. `vercel.json` changed: the address of a font that does not exist answers 404 instead of the app's page. NOT RUN on a preview by P359 | P314 |

## 3. Order of the steps

1. Points 1 to 3 and 5 above. A checkpoint in SESSION_STATE.md before the merge (AGENTS.md C8).
2. Pull request `v6.6/development` into `main` with the text below, ready at once: one full run, about 25 minutes. Reviewers' yes for that commit.
3. Merge commit by P314. Wait for Vercel, open the public site: sign in with a fictional coach, Home, Record a sound, Save, Recordings, a class review without AI, Feedback.
4. Wait for the full run on `main`.
5. **Not** on the same day: `202612281900`. It closes voice notes for everybody. Point 2 and "Type instead" (`createTypedVoiceNote`) must be moved first, or typed messages stop too (DATABASE_CHANGES.md, section 12). It also takes the voice of the old app away, so it ends the easy way back.
6. `v6.6/records-join` (records and reports only) and ai-2 as the first small pull requests after it.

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
> **AI is off.** Everything above works without it.
>
> **Way back:** Vercel's rollback to the deployment of 8713d7467. No database step.
>
> ### Database
> Live on `parentplus-dev` since 28 Dec 2026, all additive: 202612281000, 1010, 1020, 1030, 1040, 1050, 1060, 1070, and the Edge Function `picture-cleanup`. **Not applied, on purpose:** 202612281900. This pull request applies nothing. The public site and the previews use this same database.
>
> ### Known gaps
> - Voice under Feedback, To parents, still uploads the sound for up to 24 hours, as today (V6-R-77 is open for it). *Take this line out if it was moved before.*
> - v6.6/ai-2 e3a40b3d9 is not in; it must be before an AI switch is turned on.
> - NOT RUN: a real phone, its microphone and camera, Safari, a screen reader, a real AI answer inside the app, many users at once. Fictional data only.
>
> ### Evidence
> - #945 to #949, each on a green `ready-to-merge`. On the last commit's files: 14,367 unit and 3,387 component tests, 2 expected failures. First download, measured on 758ad5055: 394 KB for a coach, 388 for a parent, 535 for a visitor (limits 450, 450, 600).
> - Testers: P363 323 rows pass, 0 fail, 6 not run on 8bed5a8ce, names repeated on c3bc8aa89 (10 of 10); P360 no blocking fault on 87f1f9d60. Report: `testing/results/reports/2026-12-28/`.
> - Reviewers: P357 and P358 MERGE for each train; P314's reviewer for the AI rules.
