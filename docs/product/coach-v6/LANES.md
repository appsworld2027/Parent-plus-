# Coach Plus V6: lanes, owners and working rules

Status: live. Owner: **P314 (`session_01GSzEdgGytndVUBMNRyfZmc`), the only orchestrator since 26 Dec 2026** (before: P313, P309, P125). This is the V6 branch and session register; only the orchestrator edits it. The product is in [README.md](README.md); the waves are in [04-BUILD-PLAN.md](04-BUILD-PLAN.md).

## 0. Handover of the orchestrator: P125 to its successor, 25 Dec 2026, 04:30 UTC

**START HERE. V6.6 IS THE CURRENT WORK (P314, the only orchestrator, 28 Dec 2026, 01:15 UTC).** Founder, typed in P314 on 28 Dec: "V6.6 is the founder-approved final prototype (28 Dec 2026). The app's own avatars stay. Proceed with development now." The master is [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md): section 0 the order, section 12 when it is done.

- **Branch:** parent `v6.6/development`, start 58df3d296 (from `main` 8713d7467, which it holds). Purpose: all of V6.6. Destination: `main`, **only on the founder's word**. When `main` changes, `main` is merged into it, never the other way.
- **Way of work:** one owner for each file; a lane opens a draft pull request into `v6.6/development`, marks it ready when finished; P314 alone merges, one at a time, on a green `ready-to-merge` of that commit and the reviewer's yes. Hosted database and functions: P314 alone. Sessions hand over at 400,000 tokens of context.
- **Never:** video or sound saved in the cloud; a video or photo kept after Save, except a picture shared with a parent (4.6); download or full screen; anything leaving the phone before the coach's tap; a paid service; real children's data; a key in the chat or the repository. The open points of section 9 keep their defaults. Nothing redesigned, renamed or added; the avatars are not touched. No new courses or lessons, no vernacular work.
- **AI:** Cloudflare first, Groq as backup, off until the secrets exist and the measurement is written down. Groq for V6.6 only after the founder writes in P314 "Groq ZDR is on" (not written yet).
- **AI set-up, read from the project 28 Dec, 01:49 UTC (P314):** CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN and GROQ_API_KEY are there and have the right form. **CLOUDFLARE_ZDR_CONFIRMED and GROQ_ZDR_CONFIRMED are NOT there**, under any name, though the founder wrote that they are saved ("Groq: Global ZDR is enabled"). Without them the code asks nobody, so no call was made to either service for V6.6: whether the keys work is NOT RUN. Asked the founder to save both again; read again at 02:09 UTC, still not there, and the founder closed Supabase's own form for them. AI stays off; nothing else waits for it. The Cloudflare account has to be on Workers Free: on Workers Paid it charges above the free amount. A temporary function `v66-measure` is on `parentplus-dev`: one-time password (P314 only), fixed models, ends by itself 30 Dec, 01:00 UTC; it is emptied when the measurement is done.
- **scan-roster and V6-R-89: KEPT on Google Cloud Vision** (P314's recommendation; founder, 28 Dec: "Go with recommended options"). Google's own data page: for immediate requests, the only kind we use, the picture is "processed in memory and not persisted to disk", is not used for training and not shared; only the time and size of a request are logged for a while. Google does not call this "zero data retention". Price page: 1,000 pictures a month free, then 1.50 US dollars per 1,000. Our database stops all coaches together at 900 a month (`reserve_vision_roster_scan`, read from the live database), 10 a day for each academy. Moving to Cloudflare would gain no privacy, would share the 10,000 free units a day with class reviews, and its reading of handwritten and Hindi lists is not measured. `clever-processor` is an unused old copy of scan-roster under the same limit; it can be deleted by the founder.
- **Founder, 28 Dec 2026, typed in P314:** "Pls dev at speed with high quality.. open up mor3 session and agents parallel to do this. Go with recommended options hence so not ask in every pass". So more than ten sessions may be open for V6.6, and P314 takes its recommended option and writes it down.
- **Order:** the check of the master against code and database; documents and database design; lock on V6.6; then database, functions, recorder and logic; then screens; independent test of section 12; founder's links.

| Session | Lane | Branch (parent `v6.6/development`) | Owns | Status |
|---|---|---|---|---|
| P314 | Orchestrator, hosted steps | `v6.6/records` | LANES.md, SESSION_STATE.md | Active |
| P340 (`session_01GSzEdgRiWbQCivVhUALzNj`) | Fresh check of the master against code and database; what the app already has | `v6.6/check` | 10-V6.6-CHANGES.md, 05-DECISIONS.md | Active |
| P341 (`session_01GSzEddywf5ucgXng2mcMZb`) | A: product documents, `check-v6`, lock, reference pictures | `v6.6/lock` | the other documents of section 10, `scripts/check-v6.mjs`, TRACE.csv, `prototype/`, `reference/` | Active |
| P342 (`session_01GSzEdffgchaktegEKydXWB`) | B: database design, then SQL and its tests | `v6.6/database` | DATABASE_CHANGES.md, `supabase/candidates/20261228*`, their tests, `src/contracts/classReview.ts` | Active |
| P343 (`session_01GSzEdeB491BwXoPxdcFnvP`) | C: AI and speech functions, measurement | `v6.6/ai` | `supabase/functions/review-words`, `review-sort`, `moment-notes`, their shared files and tests, `src/contracts/reviewAi.ts` | Active |
| P344 (`session_01GSzEdh6pF6DWmmyCWjYTSK`) | R: independent reviewer | `review/v66` | `testing/v6/p344/` | Active |
| P345 (`session_01GSzEdhp2xTWXLwvEbBuSVE`) | D: Record button and sheet, phone store, Recordings, shared pieces | `v6.6/record` | bottom bar, `src/v6/record/`, `src/voice/Recorder.tsx`, `src/auth/requestBudget.ts` | Active |
| P346 (`session_01GSzEddSczh46cpEhgN37E3`) | E: class review, memory rules, class history, activity memory, my teaching | `v6.6/review` | `src/v6/review/`, `src/v6/memory/` | Active |
| P347 (`session_01GSzEdi3suFdgbADcNKDSTQ`) | F: changed screens | `v6.6/screens` | existing screens of `src/v6/today`, `classes`, `students` | Active |
| P348 (`session_01GSzEdeCsHDLDsJER3MxZzX`) | G: picture for parents, agreements | `v6.6/picture` | `src/v6/moment-picture/`, the parent's feed and permission parts | Active |
| P349 (`session_01GSzEdh2PaZtMcLCEoSyuPa`) | E2: Class history, Saved class review, Activity memory, My teaching | `v6.6/history` (from `v6.6/review`) | `src/v6/memory/screens/` | Active |
| P350 (`session_01GSzEdegpJbyfBQb7QwijHL`) | D2: check step, Fill in the notes, Keep, Recordings | `v6.6/check-step` (from `v6.6/record`) | `src/v6/record/check/`, `src/v6/record/recordings/` | Active |
| P351 (`session_01GSzEdgrVGkf2janQejtKG9`) | Q: independent acceptance tester, section 12 | `qa/v66` | `testing/results/`, `testing/v6/p351/` | Active |

  Next free index P352; next free defect 15025. **Merged into `v6.6/development`:** #927 records; #929 lock on V6.6 and documents (503898e1b, P344 MERGE).

**Below: V6.5 and before, history.** **V6.5 AND ITS FOLLOW-UP ARE MERGED (P314, the only orchestrator, 26 Dec 2026, 22:49 UTC).** This block is the present; everything below it is the log.

- **NOW, 27 Dec 2026, evening: V6 IS IN `main` AND LIVE (#922, a7fb278de; the founder's yes), and so is the avatar round (#923, cb9c5d171, all checks green on 31649f415).** Founder: "Plese create all the Avatars Nicely. There should be multiple Avatars for All the Options that are there. Please Make them more like indian as we have in the Same Caricature. Make them in the Background and integrate in the App." Branch `v6/avatars` (parent `main`, start a7fb278de, P314), #923 into `main`: 18 painted avatars and a woman and a man for every subject (05-DECISIONS section 25, 02-DESIGN-SPEC section 6). Two independent reviews: what they asked for is repaired (the last three pictures were looked at by P314 only). SQL 202612271000 is live. Left, small: rackets of the tennis coaches look like badminton rackets, thin edges on a few avatars. NOT RUN: a real phone, the phone's app, a save by a signed-in coach. `v6/avatars`: MERGED. Branches: the founder said "Leave the branches", so none is deleted.
- **State:** `v6/integration` = 6ddee8d25: V6.5 (#907, 3e3057af8), the faster checks (#908) and the follow-up (#909), their records (#910). `ready-to-merge` green on it; P316: yes for this commit (`testing/v6/p316/909-verdict.md`); P326: 74 of 83 rows of section 10 pass, 15012 (the one that failed), 15013, 15014, 15015 gone since, "Keep link working" 21 of 21, 1 row not applicable, 7 need a phone. `main` 27403d96e and `MM/development` untouched; `v6/development` does not hold V6.5 yet.
- **Database, `parentplus-dev`:** all eight files of V6.5 and its follow-up are LIVE and read back: 202612254100, 4110, 4120, 4200, 4300, 4310, 4320, 4330 (DATABASE_CHANGES.md, 26 and 27 Dec).
- **GitHub checks (founder, 26 Dec):** open a pull request as a draft (quick), mark it ready (everything, about 13 minutes), merge on a green `ready-to-merge`: 04-BUILD-PLAN "Checks on GitHub".
- **Sessions:** P316 to P326 are CLOSED and archived; only P314 is open. Everything they pushed is in.
- **Preview:** dpl_EwCK21y8FPkYuSM5CiaGT9FNd5ob = f849073f7, https://parent-plus-varcel-kr86ruwum-appsworld2027.vercel.app
- **27 Dec 2026, 09:50 UTC, founder: "Ok merge and sync all branch code into main. Do not touch MM/Development. Except MM/ DEvelopment all branches to be made free and give me final list of branches to be deleted".** V6 goes to `main` by one pull request from `v6/backlog-1` (all of `v6/integration`, and db62b0082 of `v6/bl-speed`: the check of a course no longer delays a visitor's page, 1101; reviewed on its own). `MM/development` is not touched; all of it is in `main` already. Not merged on purpose: `v6/lib-lessons-3` (parked lessons, not reviewed; founder 25 Dec: no more courses), `ci/qa-evidence-archive-cutover` (#436, of 8 Dec: moves an archive that is still in use), `qa/reports` and `qa/evidence-archive` (test pictures, no code). Way back: Vercel's rollback to the deployment of 27403d96e, or a revert of the merge.
- **27 Dec 2026, 08:20 UTC: THE BACKLOG ROUND IS MERGED: `v6/integration` = 23f37058f (#919), full run green on that commit.** Preview: parent-plus-varcel-7ktwu2463-appsworld2027.vercel.app, opened, no page error; a script file that is gone answers 404, not the page (its answer may be kept a year; the app asks afresh, K3 of P334). Hosted course library: 16 of 27 courses wait for "Load the newest courses", as foreseen. No session of the round is open. Waits for the founder: that button, reading and publishing, the phone test. NOT RUN: real phone, Safari, screen reader, publishing with a real sign-in.
- **27 Dec 2026, 07:35 UTC: EVERYTHING OF THE ROUND IS JOINED in `v6/backlog-1`** (#911 to #918), one pull request into `v6/integration`, one full run, review and retest of the joined commit beside each other. Founder: "Claude is working too slowly pls move at gods speed". Hosted: PostgreSQL 17.11; 202612254400 (d711f6474), 4410 (6ba0a98d8), 4430 (f047a08ea), 4450 (6e8007c8b) reviewed PASS. ALL FOUR LIVE since 08:00 UTC (read back, DATABASE_CHANGES.md).
- **NOW, 27 Dec 2026: the backlog round.** Founder, typed in P314: "Proceed with the open backlog items". Branch `v6/backlog-1` (parent `v6/integration`, start 6ddee8d25, P314 only). What is in and out: 08-BACKLOG section 2. The limits of 26 Dec below stay: nothing redesigned, renamed or added; the app shows what the locked V6.5 shows; no vernacular work, no new lessons, nothing that costs money, nothing to `main`.

| Session | Does | Branch (parent `v6/backlog-1`) | Status |
|---|---|---|---|
| P327 (`session_01GSzEdi3Lum5n2Wfz6TX79r`) | V6 screens: rest of 504 and 13450, W4 of P316, unsteady `schedule.spec.ts:14`, C3 | `v6/bl-screens` | MERGED into `v6/backlog-1`, #911, 27 Dec 04:45 UTC; session CLOSED |
| P328 (`session_01GSzEdhCihJ8H7BY3pjL21e`) | Server and rules: C5, 13540, 13749 | `v6/bl-server` | MERGED into `v6/backlog-1`, #912, 27 Dec 05:33 UTC; session CLOSED |
| P329 (`session_01GSzEdffJ3snVQNPSWB36P6`) | 1101: a smaller first download for coach and parent | `v6/bl-speed` | MERGED into `v6/backlog-1`, #913; session CLOSED |
| P330 (`session_01GSzEdeNcusvTSnLmE9GySC`) | Tester: all rows "waits for the retest", then this round's repairs | `qa/bl` | round one joined; session CLOSED at its context limit; a successor does round two |
| P331 (`session_01GSzEdh9WhuUUuqNNgQKzzQ`) | Independent reviewer | `review/bl` | joined; session CLOSED at its context limit |
| P332 (`session_01GSzEdhsfEkSL1NhzqXi8Nd`) | Safety of course texts: 13409, 13463, 13464, 14023 | `v6/bl-courses` | joined; session CLOSED |
| P333 (`session_01GSzEdfCRn57aBXBqawTX7z`) | 13709, 15016, then what P328 leaves of C5 | `v6/bl-guard` | joined; session CLOSED |
| P334 (`session_01GSzEddvmeyEGiyXDaRxyny`) | Reviewer after P331: #913 | `review/bl-speed` | MERGE for #913 and its repair (`testing/v6/p334`); joined; session CLOSED |
| P335 (`session_01GSzEdgUJmnZwyZwkgkx3jz`) | Reviewer after P331: #914, #916, #917, the joined commit | `review/bl-2` | joined; session CLOSED at its context limit |
| P336 (`session_01GSzEdhWFPLPfh11PBnP1dT`) | Tester after P330: round two | `qa/bl-2` | part one joined (7 gone, 3 half, 15020 new); session CLOSED at its context limit |
| P337 (`session_01GSzEdeozQX6HNhgJC4efhQ`) | Small rests: 504, 15020, W5 | `v6/bl-rests` | joined, #918, #920; session CLOSED |
| P338 (`session_01GSzEdehTF5145HzW3XHAay`) | Reviewer of the joined commit | `review/bl-3` | MERGE (`testing/v6/p338`); joined; session CLOSED |
| P339 (`session_01GSzEdeCcQY6pxcUGt1W9k1`) | Tester of the joined commit | `qa/bl-3` | 8 gone, 1101 half, 15021 to 15024 new (S4), nothing against the merge; joined; session CLOSED |

  Next free index P340; next free defect 15025. Round one of the retest: 15 gone, 5 half, 1 still there, 15016 new (`testing/results/2026-12-27/Q330a-backlog-retest`).

- **For the founder:** four pages beside the app (P319, 56 of 56 screens each, 407 comparisons, 0 different; claude.ai/artifact/ EtQGae1i56GcvmpWCN8bPz drawing, C7yR9gLWUet38ZZ69byonz phonetics, K4A85nDacKAiqG1QxBkFme gymnastics, Rh9JM5VhpxotbXPi6WJkWE football); rules `testing/workbooks/coach-v6-rules.xlsx`; the try on a real phone; an Admin page with a real sign-in and "Load the newest courses".

- **Founder's go-ahead, 26 Dec 2026, typed in P314:** "P314, you are the only orchestrator for Coach Plus V6.5. Proceed with development now. ... For V6.5 it lifts the 25 Dec pause ("no new repairs, no new sessions") and the earlier limit that P314 does no lock move." Also: "Also proceed with backlog. Do not work on vernacular ability right now. Fire up more sessions to do it quickly."
- **Limits:** free services only; nothing to `main`; no real child data; the open points of 09-V6.5-CHANGES.md section 7 keep their defaults (no age field for a class, no own web address); nothing redesigned, renamed or added. Parked as vernacular: backlog B1, B2, 14986, 14473, 14911, 14968, 13729, 14906.
- **Order:** #906 (documents) reviewed and merged; product documents and database design; lock on V6.5; database and server; screens with A1, A2, A5; independent test; preview and pages for the founder. Backlog repairs run beside it, on files V6.5 does not touch.
- **Start:** `v6/integration` = 93e7ca0cb. No session may merge into `v6/v65-build` or `v6/integration` except P314. Next free index and defect: see NOW above.
- **Joined in `v6/v65-build` 138fe8903 (26 Dec, 13:11 UTC):** documents and lock V6.5 (3f5de05a3), shared bars and titles (be6f93484), page component (41bffa533), week faults A1 to A10 (900ec11e9), server part with SQL 202612254100 and 4110 (NOT APPLIED, in review), test time (5ac43156), P321's results. Still to come: the two new screens.
- **Rulings, P314:** a child with the coach's first name: the founder decided on 26 Dec, 18:01 UTC, "Keep link working"; built right after #907 (P318, P325), until then the address closes; a live page gets its address at its next publish; 13436 and 13437 wait for the founder (V6 draws them as they are).

| Session | Does | Branch | Parent | Status |
|---|---|---|---|---|
| P314 | Orchestrator, joins, hosted steps, this file and SESSION_STATE.md | `v6/v65-build` (start: head of `v6/v65-docs`) | `v6/integration` | MERGED, #907 and #909 |
| P314 | V6.5 documents and prototype, #906 | `v6/v65-docs` (start 93e7ca0cb) | `v6/integration` | MERGED 26 Dec, 13:09 UTC, `v6/integration` = 81b3ed15e (P316 MERGE, all GitHub checks green) |
| P316 (`session_01GSzEdeLh5V5Qzufmhc93pc`) | Independent reviewer: #906, database, behaviour | `review/v65` | `v6/v65-build` | joined, #907 and #909; session CLOSED |
| P317 (`session_01GSzEddrfrUJr4vt4bNaoaQ`) | Product documents and lock V6.5; then title bars, fixed button bar, sizes (CHG-27, 28, 31) | `v6/v65-look` | `v6/v65-build` | joined, #907 and #909; session CLOSED |
| P318 (`session_01GSzEdgv26Zgk4HUEn8uiny`) | Database and server (section 5.1, 5.2, 5.5); then backlog C2 | `v6/v65-server` | `v6/v65-build` | joined, #907 and #909; session CLOSED |
| P319 (`session_01GSzEddLX8jBdiouvizXLi1`) | Set-up screens (CHG-23, 24, 26, 29, 30) with A1, A2, A5; then A3, A4, A6 to A10 | `v6/v65-setup` | `v6/v65-build` | joined, #907 and #909; session CLOSED |
| P320 (`session_01GSzEdgsaVs8JTuAEFdp945`) | Publish, share, parent pages (CHG-18 to 22, 25) and their faults | `v6/v65-share` | `v6/v65-build` | joined, #907; CLOSED at its context limit |
| P321 (`session_01GSzEdeLkoj9EJgiEtRby9R`) | Independent tester: old faults first, then section 10 | `qa/v65` 75721d0ad | `v6/v65-build` | CLOSED at its context limit; joined |
| P324 (`session_01GSzEddTKesbvSmRx7aMfKp`) | Tester after P321: retests, then section 10 | `qa/v65-b` | `v6/v65-build` | joined, #907; session CLOSED |
| P325 (`session_01GSzEdhx5QFSx6oNSKQnmAA`) | After P320: share, Safari, "Keep link working" | `v6/v65-share-2` | `v6/v65-build`, now `v6/v65-follow` | joined, #909; session CLOSED |
| P326 (`session_01GSzEdfn84FTcobJnEXMgjj`) | Acceptance, after P324 | `qa/v65-c` | `v6/v65-build`, now `v6/v65-follow` | joined, #909; session CLOSED |
| P322 (`session_01GSzEdhwnY4Hxc1iWya2EFo`) | Backlog: classes, students, sign-in, messages | `v6/v65-faults` | `v6/v65-build` | joined; 7d2fd7395 in `v6/v65-follow`; session CLOSED |
| P323 (`session_01GSzEdi27Vhq1GWbvkKp33u`) | Backlog: courses, ideas, growth | `v6/v65-courses` | `v6/v65-build` | joined, #907; session CLOSED |

**V6.4 IS CLOSED (P313, 25 Dec 2026); older than the block above.**

- **State:** `v6/integration` = 807e43d62 (#904, 19:58 UTC), on top of d80cdcf64 (#900, V6.4, 19:12 UTC). 12 of 12 GitHub checks green on both. On d80cdcf64: P311 MERGE (`testing/v6/p311/900-verdict.txt`); P307 PASS for section 8, lines 2 to 8 (`testing/results/2026-12-25/Q307o-v64-final`); third look at the screens MERGE. `main` 27403d96e untouched; `v6/development` e3dc0a19f does not hold V6.4 yet.
- **What is open is in one list:** [08-BACKLOG.md](08-BACKLOG.md). Founder, 25 Dec: no new repairs and no new sessions now. First when work starts again: 14990.
- **NOT RUN:** section 8 line 1 (Voice, Photo, Text on a real phone, by a person); iOS Safari; screen reader; the real AI on its newest text (28 of 36 unseen sentences); on the preview: Today, "Your profile is ready", Voice and Text.
- **Hosted, `parentplus-dev` only:** SQL 202612254000 and 4010 live; `week-read` version 1 (82a7904b5) live, the repository is AHEAD of it on purpose; SQL 202612253700 NOT applied. Steps and way back: backlog B1, B2 and DATABASE_CHANGES.md.
- **Given to the founder, 25 Dec 19:40 UTC:** preview of d80cdcf64 (dpl_9GsgLLL3VDNzME3QTGZy47gHobdN), four pages "Coach Plus V6 beside the app" (391 comparisons, all passed, 54 of 54 screens each) and the rules workbook (65 of 65 rules, 54 of 54 screens; 83 of 84 actions, "Try an example" is not in the app on purpose).
- **Waits for the founder:** the try on a real phone; Zero Data Retention in the Groq account (free) before real coaches; deleting the Groq key once pasted in chat. Know: about 200 free AI readings a day for all together, then the fixed rules; "Looks good" goes to Today, so fewer coaches see Make it yours in set-up.

| Branch (P313) | Parent | How it came in | Status |
|---|---|---|---|
| `v6/v64-docs` | `v6/integration` | #898 | MERGED |
| `v6/v64-build` d80cdcf64 | `v6/integration` | #900 | MERGED |
| `v6/v64-lock` 59f185bac, `v6/v64-screens` a9753bbed (both local only) | `v6/v64-build` | joined, #900 | MERGED |
| `v6/v64-server` de9a1b4d1 | `v6/v64-build` | joined, #900; its function text NOT deployed | MERGED |
| `v6/v64-resched` c097f13e5, `v6/sync-dec25` cd7f9ba1d (P314) | `v6/v64-build` | joined, #900 | MERGED |
| `v6/final-dec25` (P314), with `v6/w13-names-gu` (#903) | `v6/integration` | #904 | MERGED |
| `v6/v64-small` (local only, no commit of its own) | `v6/v64-build` | nothing to merge | ALREADY INTEGRATED |
| `v6/v64-close` (this record, documents only) | `v6/integration` | its own pull request | MERGED when you read this in `v6/integration` |
| `v6/lib-lessons-3` | `v6/integration` | held: nobody reviewed its lessons for children's safety | BLOCKED (backlog C4) |

**Older start block (P309 took over 25 Dec, 04:37 UTC, and found this handover correct).**

- **State:** fourteenth batch #889 MERGED 25 Dec 04:17 UTC, `v6/integration` = 946bfa8c054fbcddc4958ce7fccbaecdbf04379b. All 12 GitHub checks green on it. Local suites on its parent 25019c4ce: 10,474 unit (2 expected failures), 2,794 component. Reviews: P304, P266, P267, P306 MERGE. V6 list: 335 done, 0 open, 5 prototype only.
- **This file's newest version is on `v6/batch-dec25b`** (946bfa8c0 + P280's last round + P306's cases + handovers + `scripts/v6-join/`; no app code). P308 merges it into `v6/w9-build`; it reaches `v6/integration` with the fifteenth batch.
- **The preview shows the seventeenth batch (a4c2680c8)** since 25 Dec, 11:14 UTC. SQL 3500 is live since 10:36 UTC; SQL 3400 is live since 09:45 UTC; SQL 3200 and 3300 are live since 04:51 UTC, read back PASS.

**Next, in this order**
1. DONE (P309, 04:40 UTC). Tell P304, P306, P307, P308 (session ids below) with send_message that they report to you now; their parent is P125.
2. DONE (P309, 04:43 UTC). While the founder is there (each step asks them for approval; if it times out, do not try again in that turn): build the preview of `v6/integration` at 946bfa8c0 (`mcp__Vercel__create_deployment`: slug `appsworld2027`, forceNew "1", requestBody name and project `parent-plus-varcel`, gitSource type github, org appsworld2027, repo Parent-plus-, ref v6/integration, sha). GitHub's `lab` check on the next pull request needs a successful Vercel status on this base commit; if it was red before the build, rerun its failed jobs.
3. DONE (P309, 04:51 UTC). Also with the founder there, on `parentplus-dev` (zcgcnycnanqkbdlwojln) only, one at a time: a checkpoint line in SESSION_STATE.md pushed first, then `202612253200_*` (picture addresses, blob dc7589598) and `202612253300_v6_names_answer_stands` (blob 717594f3c3fac7615e982c7c3eca764c0c47ed15, checks its own fingerprints, after 2300). Both have P266's PASS for exactly these blobs. Read back, md5(prosrc) after 3300: child_own_name b7a2f8e66554e2673af149819ae3744c, name_first_word 61e9b87a71f1840b1a5cb25c7ca722ce, name_sound 001f5162aaa0bb5027d515d99c18e71f, v6_child_spellings 49d1207b84e92a693388292c75b5a1b1, v6_save_child_spelling 2145145e72c7275aae84f654749e6a6b. Record in DATABASE_CHANGES.md, SESSION_STATE.md and here. After 3300, never run 2300 again.
4. Fifteenth batch: P308 opens a pull request from `v6/w9-build` (6c698fba2 so far, holds #891); P306 reviews it and SQL `202612253400` (planned fee in one step, NOT APPLIED, not reviewed); P307 tests. Merge = a fast-forward push of the exact tested and reviewed head to `v6/integration`, after all GitHub checks are green.
5. Then for the founder: fresh rules workbook, new side-by-side pages, new preview; P304's whole review of draft #763 (`v6/integration` into `v6/development`, HOLD until then). `main` only with the founder's explicit word.

**TWO ORCHESTRATORS SINCE 25 DEC, 11:41 UTC (founder's own message in P313). Next free index P316 (P314 is P309's successor, P315 the builder of batch 19).** **P313** (session_01GSzEdeLbPCFfkKrus2eZMq) has V6.4: #898 (`v6/v64-docs`, documents), then `v6/v64-build`, SQL numbers 202612254000 to 4099. **P309** finishes batch 18 (P312, SQL 202612253600) and #763 with P304, then closes. Only P313 writes this file and SESSION_STATE.md from here on; P309 sends the lines. Both say so before a merge into `v6/integration`, a preview or a hosted step. The founder added the preview's address in Supabase (P276 probed it, 11:37 UTC): reset links return to the V6 preview; a real reset e-mail from start to finish is NOT RUN.

**P309's handover to P314 (25 Dec, 13:15 UTC; P309's own text, written in by P313).** Where older lines below differ, this counts. P314 takes exactly P309's part (#901, #899, #763): no V6.4 work, no lock move. Session index after P314 = P315; next free defect 14983.
- **Goal:** merge #901, then batch 18 (#899), into `v6/integration`; add its SQL on `parentplus-dev`; then ask the founder for the word on #763 into `v6/development`; close.
- **State:** `v6/integration` = 23220aa44, preview of it live. Database live up to 202612253500 (hosted `20261225103640 v6_names_shared`, blob 38ec3bc24).
1. **DONE 25 Dec, 13:54 UTC (P309's words): #901 is in, `v6/integration` = 62d49a92f** (fast-forward). 14970 to 14974 repaired; P311 MERGE, P307 PASS; 10,686 unit (+2 expected failures), 2,884 component, 12 GitHub checks green. Open for later: 14975 (S3), 14976, 14977, 14978 (S4). Joined into `v6/v64-build` by P313. As it stood before: bfc688031: P311 MERGE, GitHub all green, P307 PASS for Admin but FAIL for the main app: 14970 (S2): with the sign-in shared over tabs a reset link for B changes A's password when A signs in in another tab, 5 of 5. NOT merged. P276 repairs 14970, 14971 (S4), 14972 (S3, a refused link still opens "Choose a new password" for the own account), if small 14973, 14974 (S4). Then the new head: P311 and P307 again, GitHub green, fast-forward push of exactly that head, preview, tell P276, P312, P313, P304 and the founder (they retest the Admin reset).
2. **#899 `v6/w11-build` (P312), batch 18.** GitHub shows 49313fb40: HOLD, never merge. P312 has 6ee59ee2 only in its own workspace: its push was refused by a settings rule (a plus sign in the same command); P312 asked the founder. Still to go in: P311's patch `own-endings-2.patch.txt` (`review/v6-p311` 39393a2a5) for 14965 (S2) and 14966; 14969 (S4, everyday words સમય, રાજય, आशाच); 14968 (S4) only if safe; merge of `v6/test-speed` 50f450fa0; faster names tests; one join of `v6/integration` after #901. Then P311, P307, own full suites, GitHub, merge, preview.
3. **SQL 202612253600: NOT applied.** Never apply blobs 09814c7e1 or f9a1ff73a. Only the blob that P311 confirms at the final head, after the merge, checkpoint pushed first, on `parentplus-dev`, then read back.
4. **`v6/test-speed` 50f450fa0 (P309):** parent `v6/integration` at 23220aa44, goes into `v6/w11-build`. Evidence: 10,684 unit (2 more expected to fail), 2,870 component, types, all registers PASS; no independent review yet, comes with batch 18.
5. **`browserless-report`** is red on 23220aa44 twice: no failed test, stopped at 13 minutes. Its one re-run is used up. Remedy: the faster tests, no raised limit.
6. **#763 draft:** P304 says MERGE up to a4c2680c8; must read 23220aa44, #901, #899. Into `v6/development` only with the founder's word; `main` never without it.
- **P314's lines, 25 Dec, 14:37 UTC:** (1) P309's handover checked at 14:20 UTC, correct. (2) Batch 18, #899, pushed at 996a1f3a6 (P312 reports the founder's "Yes push it" in its session); one more push with 62d49a92f joined follows; HOLD until P311 and P307. SQL 202612253600 blob a6ff9bf7a, NOT applied. (3) New branch `v6/w12-reset-small`, parent `v6/integration`, from 62d49a92f, owner P314, no SQL, files `src/auth/AuthProvider.tsx`, `AuthGate.tsx`, `PasswordForm.tsx` and their tests: 14975 (S3: a stale "pending" note asks the next person who signs in for a new password), 14976 (S4: the same password again reads as "could not reach the server"), 14977 (S4: V6 off and the parent app do not say whose password), 14978 (S4: parent app silent on a used link).
- **Founder, 25 Dec, typed in P314 (as P314 reports it, 18:12 to 18:18 UTC):** V6.4 is perhaps not followed fully, check again; then: commit all sessions' work and merge all branches safely, "master" = `v6/integration`, never `main`. Order agreed by P313 and P314: (a) `v6/v64-screens` a9753bbed and `v6/v64-server` de9a1b4d1 (NOT deployed) are joined into `v6/v64-build`; (b) P314's `v6/v64-resched` and `v6/sync-dec25` (records of P306, P307, P311, #903) are joined; (c) that one head goes to the third look, P311, P307 and GitHub; (d) P314 fast-forwards `v6/integration` to exactly that head.
- **P314's own comparison of V6.2 and V6.4, 43 places:** all 18 changes are in the code; one gap: V6-R-61, the new time in Reschedule is typed. TRACE set back to In progress; P314 repairs it.
- **(b) done, 25 Dec 18:33 UTC:** `v6/v64-resched` c097f13e5 (P314: Reschedule with the shared time row, V6-R-61 Done) and `v6/sync-dec25` cd7f9ba1d (records of P306, P307, P311, `testing/` only) joined. Held out: `v6/lib-lessons-3` (lessons nobody reviewed for children's safety), #903 until P311 says MERGE.
- **Second V6.4 preview for the founder, 25 Dec 18:16 UTC:** 54f7c6a40, dpl_Bicr9cbSCerG9QQ9m27opCNE98jw, https://parent-plus-varcel-9e9s1e34r-appsworld2027.vercel.app/coach/signup. Tried by P313 on it (fictional coach `qa-p313-walk2-1225`): sign-up, Manual with held presses, a real photo (2 of 2 classes right, 7 s), Back in the middle of the save: 31 of 31 sessions once each, 2 records of the way. Vercel's own robot check then stopped the test browser: Today, "Your profile is ready", Voice and Text NOT seen on this preview.
- **Builder, a9753bbed:** 14985, 14986 (English, Hinglish) and the speed test repaired. Known and open, all small: a refused "Add a class" from an empty day, left by the coach, may miss weeks when a class of the same name is on that weekday; "Chess Monday 4 pm and Thursday 5 pm at City Club" (two hours) still makes a class City Club in the fixed rules; the server's name check grows with the square for one name repeated to 2,000 characters (47 ms).
- **P307 on V6.4, prepared on 483d837ef, 25 Dec 17:33 UTC (not final):** lines 3, 4, 5 hold; line 6 but for 14984. Given to the builder: 14983 (S3) the first press is lost while the time row is open; 14984 (S3) a photo sent again within 10 seconds says "today's limit"; both before the founder's preview. Then 14985 (S3) a place with two days becomes a class, 14986 (S4) "same days" stays in the name (fixed rules only; Hindi part parked). **Next free defect 14987.**
- **V6.4 screens, second review, 484820e7b, 25 Dec 17:20 UTC: F1 to F6 FIXED, CHANGES NEEDED for one new S2** in the F1 repair: a class of which some weeks were refused leaves the draft, and with two classes of one name on one weekday its weeks are never made. With the builder (from 2bb51f729, all branches joined there; full suites PASS on it), then a third look at that repair only. After that, in this order: preview for the founder (asked for in P313: "share the new preview link once the repairs are in"), P307 tests section 8 lines 2 to 8, P311 gives the last MERGE or HOLD for #900.
- **V6.4 screens, independent review of 975c411e5, 25 Dec: CHANGES NEEDED.** All 18 changes pass or partly pass (04, 11 partly); all nine GAP-08 corrections kept. With the builder since 15:25 UTC: F1 (S2) a class added or removed after Back on Building is lost or created anyway while the save runs; F2 (S2) a recording that ends by itself leaves the sheet stuck; F3 (S3) no camera gives no reason and no other way; F4 (S3) touch areas under 44; F5, F6 (S4) TRACE evidence, a recording kept too long. NOT merged before these are repaired and reviewed again. The first preview (f0841d19b) has these faults.
- **P314, 16:55 UTC (its words): #763 is MERGED on the founder's word: `v6/development` = e3dc0a19f**, same files as `v6/integration` 4e7d128c6, all GitHub checks green; `main` untouched (27403d96e). Preview of 4e7d128c6 live (dpl_5wUZSGtxtHsni4HvK4hTHyx2oEEb). `v6/integration` is free for #900. #903 (batch 19, `v6/w13-names-gu` f6b8de4d1, SQL 202612253700 blob 27dfd28da, NOT APPLIED) is a parked draft. Later work: the parked names, 14906, 14911, 14957, 14959, 14968. P304, P307 and P311 are free for V6.4: P307 for the test of section 8, P304 for the whole review.
- **Founder, 25 Dec, typed in P314 (as P314 reports it, 16:24 UTC): "Do not spend to much time on vernacular ability of app right now.. Yes merge pls".** So: (1) #763 goes into `v6/development` as soon as its checks on 4e7d128c6 are green (P304: MERGE at this commit; P314 does it); nobody pushes into `v6/integration` until P314 writes that it is in. (2) Work on Indian languages is small for now, in V6.4 too: the Hindi repair of `week-read` (de9a1b4d1, reviewed) is parked until the rest of its measurement costs nobody anything; no new language work. (3) Batch 19 stopped: `v6/w13-names-gu` (P315) pushed unfinished and closed; 14979, 14980 (S3), 14981 (S2) PARKED, to be closed before real families.
- **P314, 16:24 UTC (its words): #902 is in, `v6/integration` = 4e7d128c6** (P311 MERGE, P307 PASS, 12 GitHub checks green, 10,736 unit +2 expected, 2,899 component). Preview being built. Joined into `v6/v64-build`.
- **P314, 15:53 UTC (its words):** SQL 202612253600 APPLIED 15:51 UTC on `parentplus-dev` as `20261225155155 v6_own_name_endings`, blob a6ff9bf7a, read back PASS (four fingerprints, no call for anonymous or signed-in users, four fictional names tried read-only). Preview of 3ceb4145e live (dpl_AHLHMgPGDiQG8BsqaGskrw5Y6mui). #763: P304 says MERGE at 3ceb4145e, also with 14979 to 14981 open; waits for the founder's word. #902 `v6/w12-reset-small` 4e7d128c6 (14975 to 14978, 14982), with P311 and P307, is the next merge into `v6/integration`, before #900. P315 = session_01GSzEddimrD8pDdx9x9HbCJ, batch 19 (14979 to 14981, SQL 202612253700), branch `v6/w13-names-gu`. P312 closes, P309 closed. Next session index P316, next free defect 14983.
- **P314, 15:31 UTC (its words): batch 18 is in, `v6/integration` = 3ceb4145e** (fast-forward, #899; 12 GitHub checks green, P311 MERGE, P307 PASS). Its preview is being built; SQL 3600 next, checkpoint in SESSION_STATE.md; no other hosted step (week-read version 2 too) until P314 writes. Joined into `v6/v64-build`. Defect numbers corrected: 14979 (S3) देवीकाही, the app asks and the database does not; 14980 (S3) unlisted endings such as मुळे; 14981 (S2) Gujarati -જ/-ય (called 14979 below); 14982 (S4) a real reset lost in a very rare race, repaired in #902 next. **Next free defect 14983.**
- **P314, 15:15 UTC (its words):** #899 at 3ceb4145e: P311 MERGE, SQL 3600 blob a6ff9bf7a PASS, 10,736 unit (+2 expected) and 2,887 component pass; open: P307, `v6-screens` 1 to 3, `foundation`. When green P314 merges it into `v6/integration`, then preview, checkpoint, SQL 3600; P313 holds its merges until P314 writes. New QA-DEF-14979 (S2, older): Gujarati -જ/-ય behind an ending hides a classmate's name without a question; batch 19, SQL 202612253700, builder P315 (opened after the merge). #902 = `v6/w12-reset-small` f1f108464. Next session index P316.
- **P314, 14:59 UTC (its words):** batch 18 #899 final head 3ceb4145e (holds 62d49a92f), SQL 3600 not applied, with P311 (review) and P307 (test). #763: P304 says MERGE at 62d49a92f; waits for batch 18 and the founder's word. `v6/w12-reset-small` f1f108464: 14975 to 14978 repaired, 10,686 unit (+2 expected failures) and 2,894 component pass; joins after batch 18, own review and test first.
- **P309 CLOSED 25 Dec 2026, 14:35 UTC (its own words);** P314 checked the handover and has taken over. P309's branches: `v6/batch-dec25b` contained in `v6/v64-build`; `v6/test-speed` 50f450fa0 pushed, goes into `v6/w11-build` with batch 18 (IN PROGRESS, owner P314).
- **Founder, 25 Dec, typed in P309 (as P309 reports it, 14:32 UTC): "2.defer it now / 3. Do not add more courses now".** So: (2) Google review of the "Dangerous" mark is DEFERRED: no reminder, and the test link stays unshared while the mark stands (practice Google button is off since 24 Dec, cause unproven). (3) The tennis course and every further course are ON HOLD until the founder says so: nobody loads, builds or publishes courses. This replaces older lines below about pressing "Load the newest courses".
- **Waiting for the founder:** workbook decisions OD-5 to OD-8; public repository; 14609 workflow; closing #882 and #888.
- **P309's words, 25 Dec, 14:16 UTC:** P314 is open: session_01GSzEdgGytndVUBMNRyfZmc, takes P309's part. The founder tried the Admin reset with a real e-mail on the preview of 62d49a92f: it worked. `browserless-report` on 62d49a92f after the merge: red by time-out only (13 minutes; 2,439 of 2,439 passed); the same commit was green in #901. Hand-over rule given by the founder for P314, as P309 reports it: at 400,000 used tokens instead of 60%.
- **NOT RUN:** real phone, microphone, screen reader, native speaker, sport coach, hosted speed of the names rule (its query was not approved: do not try another way).

**V6.4 now (P313, 25 Dec, 13:10 UTC):** #898 MERGED (`v6/integration` = 23220aa44). #900 (draft, `v6/v64-build`): documents, the lock on V6.4 and the server part are in; `v6/v64-server` has one last repair round after two independent reviews (SQL PASS, blob b2c6ac69f for 4000 and 13ff6cbb6 for 4010; the marks in `week-read` not yet); `v6/v64-screens` compares with the prototype. v6-screens on #900 is red for the six changed screens until they join. Nothing hosted. Free AI against the fixed rules, every class right: first run 51 against 27 of 69; unseen set, `gpt-oss-20b` 34 against 10 of 36 (`gpt-oss-120b` 8 of its first 9). Groq's free plan: 100 questions a day for each model.
- **Batch 18 is #899** (P309's lines, 12:08 UTC; `v6/w11-build`, SQL 202612253600), not final: joins 23220aa44, takes QA-DEF-14964, and must win back speed (hosted limit 8 s; worst case 4.4 s on a test machine). Then P311 and P307. `browserless-report` was red on 23220aa44 because the GitHub machine was slow (component part stopped after 317 of 362 files, no failed test); P309 re-runs it once.
- **Supabase return address of the preview** stays `.../**`: the web link carries `?module=...&sb_flow_id=...`, which changes every time, so an exact entry cannot match (AUTH_SETUP.md); the host is ours. Narrow it to `/auth/` and `/admin/` when the real address is chosen for launch (P125's older rule was: exact pages, never a `*`).
- **People must read before real families (P125):** swimming (a swimming teacher; hidden until then), the martial arts "strong voice" lesson (a child-safety reader), a native Hindi reader, a qualified coach for the other sports.
- **Standing (P125):** never put the admins' e-mail addresses in the repository; SESSION_STATE.md stays under 260 lines. All finished V6 sessions P266 to P303 and P305 are archived on the founder's word (25 Dec); P277 and P289 each had one unpushed local join, contained in `v6/integration`.

**Now (P309, 25 Dec, 11:50 UTC):** fifteenth batch #894 MERGED 07:51 UTC, `v6/integration` = 64dc40330 (12 GitHub checks green; 10,555 unit with 2 expected failures, 2,850 component; P306 MERGE, P307 PASS). `v6-screens (1)` was red once for a gap in a test (help-and-touch.spec.ts:42 measures Back while the sign-in screen goes; comment on #894), green on its one re-run; P310 repairs the test.
- **Founder, 25 Dec, in P309: "Go ahead. Supabase is pending from me..continue with other pending task pls"**, in answer to one question with three parts: (1) build the preview of `v6/integration` at 64dc40330, (2) then apply SQL 202612253400 (blob d62d03e33) on `parentplus-dev`, (3) confirm that they chose the 23 Dec change to `.github/workflows/checks.yml` (#758). DONE: preview of 64dc40330 live (dpl_BzEVwYdwXMtxYkpK1HttQhBBae73, Vercel status green, 09:46 UTC); SQL 3400 applied as `20261225094536 v6_planned_fee_one_step`, read back PASS. Still the founder's own: the return address `https://parent-plus-varcel-git-v6-integration-appsworld2027.vercel.app/**` in Supabase, or reset links open the old site; and the tennis course, "Load the newest courses" at /admin/courses.html.
- **Sixteenth batch, #895 (with #896), MERGED 25 Dec, 10:35 UTC**, `v6/integration` = a197ec5ed: 12 GitHub checks green; types, 10,659 unit (2 more expected to fail), 2,851 component; P311 MERGE, P307 PASS (names on screen at three doors, reset link from a real local e-mail). SQL 202612253500 (blob 38ec3bc24) applied 10:36 UTC as `20261225103640 v6_names_shared`, read back PASS, on the founder's standing word of 24 Dec. P310 is closed. Never apply the blobs eeb3744f0, b69e663e1, 01a1cdb96, e7d0d0b50. New, S3, later batch: QA-DEF-14913 (the child's own spelling with an everyday ending, सुमितने, is asked about beside a near name; nothing leaks).
- **Seventeenth batch #897 MERGED 25 Dec, 11:12 UTC**, `v6/integration` = a4c2680c8: 12 GitHub checks green; types, 10,680 unit (2 more expected to fail), 2,870 component; P311 MERGE, P307 PASS on that head. No SQL. Preview live 11:14 UTC (dpl_ELmxA3ZHXAYrDXJxg121X6u1gfzv).
- **Eighteenth batch, P312** (same branch, new pull request; the last small faults): QA-DEF-14913 and 14963 (SQL 202612253600, on top of 3500), 14914, 14961 (a refusal names the child's own first name), 14962 (the server's question: the answer is kept with the first number), "Approve as a correction" as the main button after "already gone". 14963, S3, found by P304, older: the ending -नेही hides another child's name without a question (निशानेही to a class with निशा; ईशानेही for ईशान beside ईशा; रविनेही for Ravina beside Ravi). Open after it: 14906, 14911, 14957, 14959.
- **P304**: MERGE at a197ec5ed for #763 (difference 64dc40330..a197ec5ed; 81,974 messages with look-alike names); MERGE at a4c2680c8 too (11:31 UTC). Found one S4, QA-DEF-14964: `ownerReview.ts` askOwner says "This could not be saved for the owner" when only the second read gets no answer; into batch 18.
- **Seventeenth batch, P312** (session_01GSzEdfSMRXzCBFzxGuw9ZA, `v6/w11-build`, from 60a3ed32c, parent `v6/integration`): 14950 to 14956, 14910, 14912 (lost answers, Back while saving, untrue sentences; P311's cases in `testing/v6/p311/895-verdict.txt`). **Final head of #897: a4c2680c8** (holds a197ec5ed and these records at d3f18279f; also 14910, 14958, 14960 and "Create these invoices"; no SQL; P312 ran the whole suites: 10,680 unit, 2,870 component). Review P311, test P307, GitHub running. Open, need SQL: 14957, 14959, 14913; a private message has no number, so one that arrives after the look can still double. Later: 14906 (V6 off, four older screens), 14911. Open, needs SQL: an invited coach who picks another child after a lost answer leaves two notes with the owner (P312).
- **P304: MERGE for #763 at 64dc40330 into `v6/development`** (no S1 or S2 open; report: comment 8060769639 on #763). NOT merged: it waits for (a) the founder's word for that merge, (b) QA-DEF-14909 (S2) repaired, (c) P304's reading of the difference to #895. The change to `checks.yml` (dae07b0e9, #758): the founder's "Go ahead" of 25 Dec answered the question that asked them to confirm it.
- **P307**: next free number 14915 (14950 to 14964 are used). **P306**, **P308** and P125 are closed; P306's tools: `review/v6-p306`, `testing/v6/p306/names-check.sh.txt` (names SQL on a real Postgres, 41 seconds).
- QA-DEF-13720 (S2): PASS in V6, 0 of 32 names in silence (P307); without a saved spelling the coach reads that the names could not be checked, and the message may go (05-DECISIONS 19). #882 and #888 are wholly inside `v6/integration`; closing them needs the founder.

**Working sessions:** P304 whole reviews session_01GSzEdgnkJJ8p4nQwS8tRz2 · P306 reviewer (behaviour, SQL, lesson order) session_01GSzEdeA6qtuHGqAXvAMnwv · P307 tester and look, branch `qa/v6-p307`, session_01GSzEdhGEmVCd4AAPx5nPvr · P308 builder session_01GSzEdgSXNHkXkfz5vfA113. P300 is closed and handed over; it is not archived because it asked the founder about its scratch file `tests/zz.test.ts` (nobody needs it).

**The founder's standing word:** V6 wins over every other document; every screen an exact copy of the locked prototype, with its rules; intelligence from the course library and the database, nothing fixed in a screen; speed without losing quality, more sessions are fine; everything into `v6/integration`, not `main`; "Pls go ahead with all approval u need from me" (24 Dec) covers reviewed steps on `parentplus-dev` only: not `main`, not money, not publishing courses in their name. Password reset on the admin pages for the three admins only. Report short, in plain English (AGENTS.md A13).

**Waiting for the founder:** press "Load the newest courses" at /admin/courses.html (badminton, basketball and tennis changed), read and publish; open `/parent` themselves (Vercel's bot check stops robots; never go around it); is the public repository intended; a workflow file so that GitHub runs the offline tests in shared sign-in mode (14609); a sport coach and a native speaker to read; a family abroad's own time zone; `202612232000` in Supabase; Chrome's "Dangerous site" warning on the preview (they decided not to report it now).

**P125's rulings, provisional:** when spellings cannot be read, Review opens and says so; the owner's spelling stands, an invited coach only adds where there is none, and a coach who corrects a child's name voids the old spelling; a class that is asked about stays in the list; a coach's own save goes on after leaving the screen, what others would see stops; wording releases hold only founders' changes; 14023 changes only the level label; the order that avoids hurting a child is a hard rule for 1 to 7 classes a week.

**Tools:** joining branches: `scripts/v6-join/README.md`. Several worktrees share node_modules through bind mounts, which a restart of the container removes. Local suites: `npx vitest run --maxWorkers=2` and `npx vitest run -c vitest.component.config.mts --maxWorkers=2`, at the same time in two worktrees. Hosted errors use `P0409`, never `40001`.

**Log**

- **Goal (founder):** the whole coach journey is an exact copy of the V6 prototype in look, words and rules; what a coach reads (lessons, tips, ideas) comes from the course library and the coach's own data, nothing is fixed in a screen. Fast, many sessions, no loss of quality. Not in `main` for now.
- **Done:** batches #806, #809, #816, #822 and #831 in `v6/integration`. #831 holds #790, #819, #820, #821, #823 to #830, #832, #833, #834 and the Google button as a simulator with one switch (founder; docs/engineering/AUTH_GOOGLE.md). Tests on 1c12434eb: 9,082 unit and 2,696 component PASS; browser suites on GitHub, see #831.
- **V6 first (founder, 24 Dec):** the prototype is completely built before anything beyond it. The list is TRACE.csv: 329 done, 6 open, 0 to do. P280 and P296 retest the open rows, P295 keeps the count.
- **Then:** the founder loads the courses with one button at /admin/courses.html (26 courses and 13 coach types; swimming is there already as a held draft), reads and publishes them; side-by-side pages and a fresh rules workbook; draft PR #763 after review.
- **Ninth batch, #862 (`v6/batch-dec24g`), MERGED 24 Dec 15:57 UTC (6d8fa1d08); given out 13:55 UTC:** P300 #847 (small sentences of the names question); P295: 13202, 2203, 13614, 13615, 13618, the title of Let's reconnect, 13717, 13367a, SN-06; P292: 13553c, NRTY-02, one brochure line; P281: NRTY-01 (a child with the coach's own first name), then the side-by-side pages; P291: 5505 (photo link about 10 seconds, P280's recommendation, P125 provisional), 13566, 13567, 13571. Before real families: ask once for a name's spelling in the coach's language; a native speaker reads the name rules.
- **Joined, 15:40 UTC:** #858 (merged and live), #847 at 55f760f83, #856 at ea88c349e, #855 at 9c8323836, #857 at ea7352490, #860, #854, #859, #861, #815. P267's faults 13800 to 13806 are 13850 to 13856 now.
- **Six rows:** Done: SCR-44, R-37 (P296), SCR-36, R-44 (P284). R-33 (P267). Open: R-26 (13739, P300).
- **Tenth batch, #867 (`v6/batch-dec24h`), MERGED 24 Dec 18:06 UTC (ee1d6e378):** #863 (fee records), #864 at 1c0b2d64b (parent inbox, small faults), #865 at 6388bb36f (13740, 13741, no double message, the sheet stays; SQL 202612251600 live), #869 (13747, 13749), P300's 3608e2d1d without its SQL, 13746, #859, #866, #868. SQL 202612251400 is NOT applied: on a server with JIT it is very slow (13750); P300 corrects it, P266 measures on a real Postgres.
- **Eleventh batch, #879 (`v6/batch-dec24i`), MERGED 24 Dec 21:25 UTC (217bb28fc):** #870, #872, #873 (names step; asks nothing until its SQL is live), #874 at 50519aca8 (who was told; SQL 1800 live, 1900 and 2200 wait for P266), #875, #877, #878 (SQL 2000 waits), #880, #881 (a spoken week with "and", setup faults), P305's 1492e90cc.
- **Twelfth batch (`v6/batch-dec24j`), joined 22:25 UTC:** #873 at 7c2e1e681 with the names step and P300's one SQL file 2300 (14012, 14220, 14222), #872 at 14569857a (14203, 14205 to 14207, 14401, 14440, 14466, 14467, 14603 to 14605, 14614, 14615; SQL 2100, 2800), #874 at 1b950abdf (14013 to 14017, 14420, 14424), #881 at 099160504 (SQL 2500, 2700), #876, #883 at 26a3d8d0e, #882 (14442; SQL 2600), #878 at 7971b7a46 (14400; SQL 2400), #877, #880, #871.
- **Twelfth and thirteenth batches, #884 (b3b29d0bd) and #887 (95e21c74f), MERGED 25 Dec 00:55 UTC:** 14018 to 14022, 14464, 14465, 13856, voice for invited coaches, fees, wording releases, the names step.
- **Fourteenth batch, #889 (`v6/batch-dec25a`), MERGED 25 Dec 04:17 UTC (946bfa8c0):** P305 2633582c2, P300 efdfcbb3b (13758 for R-26, 13759, 13761, 13763, 13765 to 13767, 13769 to 13776), P281 ff577e3d2 (planned fee not in use), P291 2f66675da (14464, 14468 to 14470), P295 2601acdc2 (14441, 14405).
- **SQL live since 25 Dec 00:50 UTC (numbers begin with 20261225):** 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900 (blob 4a048750b), 3000 (9a9ea3eff), 3100 (5b925236d), read back PASS. Never run again on their own: 202612231310, 202612251000, 1400, 1700, 1800, 2000, 2600, 3000 of 20261225, 202612231997, 202612231100, 202612232140, 202612232160, 202612231980, 202612160912, 202612051400. Live since 25 Dec 04:51 UTC: 3200 (dc7589598) and 3300 (717594f3c); 2300 never again.
- **Final acceptance, results:** screens 47 of 54 pass (P301, P302), rules 41 of 49, stages 10 of 12, kinds of coach 12 of 13 (P303); no S1; no leak of child data (P304). S2: 14200 and 14402 repaired, 14600 repaired, 14012 in work.
- **Retest of the last six rows, at the same time:** P280 R-26; P296 SCR-44 and R-37; P284 SCR-36 and R-44; P267 R-33. A row is Done only on the tester's PASS.
- **Eighth batch, #852 (`v6/batch-dec24f`), MERGED 24 Dec 13:42 UTC (df7ca29c8):** #845 (P291), #850 (P289), #851 (P295), #830 (P292), #847 (P300, names asked), #815, #853. SQL 1300, 1200 and 1000 applied.
- **Seventh batch, #848 (`v6/batch-dec24e`), MERGED 24 Dec 11:51 UTC (b2d7514ba), then #820 without the practice Google button (2ca63775c).**
- **Sixth batch, #842 (`v6/batch-dec24d`), MERGED 24 Dec 08:59 UTC (897343553):** #839 (P299, right lesson), #841 (P289, skating order), #834 (P295), #830 (P292, coach types), #812 (P281, shared files), #835, #840, #843 (P278), #837 (P291), #838 (P285), #820 (P287), #829, #836 (P296), #815 (P280). Its six SQL files are applied (24 Dec, 10:14 UTC). Next branches: `v6/lib-jump-words` (P289), `v6/w7-access-4` (P291), `v6/w7-small-faults` (P292), `v6/w7-parent-first` (P281).
- **W7 gate NOT met** until the six rows pass.
- **Beyond V6, parked:** `v6/lib-lessons-3` (extra lessons, not reviewed).
- **Waiting for the founder:** is the public repository intended; reading and approving the courses; `202612232000` needs a confirmation in Supabase. Done: one made-up coach on the preview (allowed in P280's chat); P266's old copies deleted.
- **Rules that must not be lost:** never `main`; never force-push; never delete a branch or close a pull request; no scheduled tasks; no cost; hosted changes only from the orchestrator, additive, checkpoint first, read back after; a refused or timed-out approval is not tried another way.

## 0b. Handovers of the closed sessions, 25 Dec 2026 (kept in git by P125; the PR comments hold the long versions)

**Session rule (founder, 25 Dec):** a session hands over at about 60% of its measured memory (`get_session`, `context_usage`), after a finished subject, or when it is idle with nothing to do; the orchestrator checks this at every batch. Hand over = push everything (`git status`, `git stash list`, `git log --branches --not --remotes`), at most 15 lines here, title "Closed | P<n> | ...", tag `closed`, archive.

**Successors:** P306 reviews behaviour, SQL and lesson order (after P266, P267, P297). P307 tests and judges the look (after P280, P284, P301 to P303). P308 builds (after P281, P287, P291, P292, P295, P300). P304 stays for the whole reviews. P309 orchestrates after P125.

**Open list for P308 (fifteenth batch), in this order**
1. The 7 places in #891's table where work goes on after the screen is left, in the class sheets, delivery, Review, saved notes, Send all, Inbox, message thread; helper `src/ui/v6/still.ts` (#891, P291).
2. `src/v6/today/TodayScreen.tsx`: when the spellings cannot be read, "Approve and send all" never sends and Review gives no reason. Open Review only for texts `notChecked` would name, and let Review say why (P284).
3. 13775 (a typed spelling that does not sound like the name is dropped in silence, `src/v6/names/Spelling.tsx`), 13776 (focus after Save) (P300).
4. 14473 and small sentences: "Mahine ke pehle Ravivar" (`src/v6/week/week.ts:120`), "Every weekday" in a name (`week.ts:64,79`), "an hour and a half" (`spoken.ts:34`), "from January", "saade", "Sunday School on Sunday".
5. Fees: `src/fees/service.ts:32` settlePlannedFee reads and then plans, not one step; FeesScreen "Create these invoices" goes on when putting a due fee in force gets no answer (P281).
6. Look (P284): `DayActions.tsx:137` days answer in 36 points and `parent/Screens.tsx:59` in 43 (want 44); `ParentSchedule.tsx:29` "in India time"; `students.en.json` review.too-long for an owner; `Welcome.tsx:70`; `ui/v6/parts.tsx:247`.
7. 14616: six dead files: growth/coachTypeOf.ts, auth/deepLink.ts, onboarding/inviteText.ts, onboarding/onbLib.ts, ui/EditableBox.tsx, ui/contrast.ts (P304). `testing/v6/w7/courses-gate-kit.check.ts:7` must use tests/support/courses.ts (P287).

8. `src/v6/parent/Inbox.tsx`: use `still.ts` in place of its own ref (tidying only). `src/curriculum/packs/tennis.ts:102` "Smooth swings on both sides" comes before the backhand (P297). `Welcome.tsx:70` as under 6. 05-DECISIONS section 14: "A class that is asked about stays in the list, with the question and Remove beside it; Confirm saves it (P125, provisional)." "Happy Hours", "Power Hour" and "Five Minutes Yoga" are asked about for no reason (`week.ts:120`).
9. FIRST, before items 3 to 8: P306's three cases on #891 (saveWeek: Cancel and add again while the first reading runs saves nothing; the microphone tapped twice; a failed save after leaving makes the next screen ask "Leave without saving?"), with tests that Publish, ShareButton, Fees and Add a class hand over `still()`.
10. From P280's last round: 13794 (S3, brothers and sisters: "किरण पटेल ने" refused when only the other child is spelled; `child_own_name` in SQL 3300, `ownNameOf` in childNames.ts), 13795 (S3, a late refusal still moves the buttons), 13797 (S4, two untrue sentences while the names cannot be read), 13796 (S4).
11. Earlier screens: a browser test for 13789; after Restore class the offered text can name an old time (`restoredHere`, P306); `src/classes/service.ts:46` markNoticeSent is unused.
Items 2 (first half), 3 and the Today part of 1 were partly done in the fourteenth batch: look at the code first.

**Known and kept:** 14008, 14221 (avatar outfits, `src/ui/v6/pictures.tsx:53`), 14023 (level label), "Why it works" repeats the line under the title, QA-DEF-13804; a family abroad is saved as Asia/Kolkata (`src/parent/service.ts:11`), so greeting and "today" follow India (founder).

**For people:** a sport coach has not read `BUILDS_ON` (`src/curriculum/packs/safety.ts`); no real voice, photo, transcription, real phone or screen reader was used. 14609, second half: GitHub never runs the offline tests in shared sign-in mode; needs a workflow file, so the founder must ask for it.

**How to test**
- Browser: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test -c playwright.v6.config.ts --trace off --fully-parallel --workers=4 <specs>`. A run cut by a time limit leaves expo on 18082.
- Local real services: `testing/v6/w7/stack/up.sh <checkout> <work folder>`, ready when 127.0.0.1:18092 answers 200, stop with `up.sh down <work folder>`. Then `alter system set jit=off; select pg_reload_conf();`. If public.ecr.aws refuses, pull gotrue and postgrest from Docker Hub and tag them. Week probes share one clock: one at a time (`week-up.sh`, needs faketime).
- Rules and sentences (P303): `A3_OUT=<folder> npx playwright test -c testing/v6/accept3/playwright.config.ts <name> --workers=3 --trace off`, read FAIL in checks.log; `WEEK_SRC=<checkout> WEEK_OUT=<file> npx vitest run -c testing/v6/accept3/d.vitest.mts i-week`. Do not rerun e-rows.py.
- Real Postgres, races and speed (P266): script and commands in https://github.com/appsworld2027/Parent-plus-/pull/873#issuecomment-8054062474 . PGlite shows neither speed nor locks. Always run an undamaged control; a fingerprint query that itself fails looks like "nothing changed".
- Look (P284): own worktree at the head, own temporary `zz-*.spec.ts` with `rules()` from extra-rules.ts, undo one fix and see its test fail. V6 draws only 390.
- Side by side (P281): `node scripts/build-v6-side-by-side.mjs --out <folder> --app <sha> --checked "<result>"`, or `--from <folder>` with pictures made with `V6_GALLERY=<folder>`. The founder has pages and the rules workbook of a4c2680c8 since 25 Dec, 11:35 UTC (351 of 351 comparisons passed while taking them). In a container whose Playwright does not find its browser set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium` first (about 14 minutes). Pass the workbook once through `soffice --headless --convert-to xlsx`, or a phone shows its totals empty. New ones only if batch 18 changes how a screen looks.
- QA join: report files conflict each time: take one side, then `testing/v6/accept3/finish.py`, `scripts/qa_import_lanes.py`, `qa_report.py --date 2026-12-24`, `qa_consolidate.py`.

- Lesson order (P297): `npx vitest run -c testing/v6/w7/order.vitest.mts`, 7 sports, 900 plans each. In `walk` (course.ts) the order is pool with `under`, then `missed`, then `score`; a join that loses it gives no type error. Fictional coaches: testing/v6/w7/smart/seeds/README.md (P296).

**Traps:** a held course lives in `packs/held.ts` and is loaded by its own SQL file; a new movement course needs a new version of 202612233030. Course and copy seeds are built by their scripts, never merged by hand. Admin pages hold the hosted address. A changed sentence is also tested in testing/v4 and seen-offline.spec. No notice may hold a word that can be a child's name. An invited coach has no Voice until a class is assigned.

**From P280, P292 and P300 (closed 25 Dec):**
- P280's long handover: `testing/QA_SESSION_STATE.md`, "Handover P280", sections Q280-26 and Q280-27. Free defect numbers for its successor: 13798, 13799. The faults it lists for V6 off (13782, 13783, 13786 to 13791) were repaired by P292 in the fourteenth batch (#893); the browser retest on 18093 is NOT RUN and is P307's first task.
- Names: slow or failing `v6_child_spellings` is where names slipped through; always test 2 s, 6 s, dropped and 500 on 18092, and read what the family reads. A fixture test is no proof. `newestSpellings` returns `{s, fresh}`; test `s.unread` too. Never apply 202612251000, 1400, 1700 or 202612231997 after 202612252300; 2300 never again after 3300. A native speaker must read `src/shared/englishNames.ts`.
- `notice_state` stays `sent` after a move through `save_class_session`: never take it alone as proof of a new message. A mocked refusal needs an error code, or it counts as "no answer". Ten messages an hour to one class is the server's limit.
- QA: commit the lane files before `qa_consolidate.py`; section markers Q280-<round> are never reused.

**From P308 (25 Dec, 06:01 UTC; stays only for repairs on #894):** items 1 to 9 and 11 of the list above are done, of 10 only 13797; choices in 05-DECISIONS sections 14, 19 and 21, provisional.
- A service takes `still` and throws `Left` (`src/ui/v6/still.ts`) when nothing has gone yet; once the first family has it, the rest follows. A private chat message goes on.
- The browser stand-in answers `settle_fee_plan` with PGRST202 (`testing/v6/w6-support.ts`) until 202612253400 is live. A new or changed line: `scripts/build-copy-seed.mjs`; a course: `scripts/build-course-seed.mjs`. Three unit shards side by side are faster than `npm test`.
- NOT RUN: full V6 browser suite, `test:e2e`, a phone, the hosted app.

**Branches, checked 25 Dec 03:00 UTC:** all 134 on GitHub were compared with `v6/batch-dec25a`; everything is in it except: `v6/lib-lessons-3` (HELD: extra lessons for missing ages, nobody has reviewed them for safety, beyond V6), `ci/qa-evidence-archive-cutover` (HELD, #436: a workflow file, needs the founder's word; overtaken), `qa/reports` and `qa/evidence-archive` (raw evidence of the robot runs, kept apart on purpose), and lanes still being written.

## 1. Rules for every lane

1. **Exact copy of V6.** Open `prototype/coach-plus-v6.html` and the picture in `reference/` before writing a screen. Sizes, colours and positions come from the prototype's own code; words, looks and pictures from `src/library`. Do not redesign, rename, reorder, add or "improve". V6 wins over every other document, screen or test, except child privacy (AGENTS.md A8) and `05-DECISIONS.md` section 5 (faults not to copy) and section 4 (defaults for open questions).
2. **One comparison test per screen** in `testing/v6/<screen>.spec.ts`, written first and seen failing. Copy `account.spec.ts`. It opens the locked prototype beside the app and must report no difference at 390 × 812. Compare all four subjects (drawing, phonetics, gymnastics, football), and check Small, Medium and Large text and widths 320 and 430 for cut-off or overlap. Open every state of the screen (each tab, each choice): a state no test opens is not compared. `compare.ts` also photographs both sides, so gradients, shadows, glow and pictures are measured (`src/v6/shell/README.md`, last section). Still look at both screenshots and save them in `evidence/<screen>.webp` (one file per screen, under 200 KB). `skip` lists only the phone's own clock row and the prototype's review labels. Never widen the 2-point limit, never skip words to pass.
3. **Real data only.** No sample name, date, count or fee from the prototype ships. Loading, empty, offline and error states in the V6 look. Existing requests, permission checks and rules are kept; the screen is new, the engine is reused.
4. **Owned files only** (section 2). New screens go in `src/v6/<lane>/`. If you need a change in a file you do not own, ask its owner through P125; do not edit it.
5. **Behaviour tests stay.** A failing old test that protects behaviour means the code is wrong. One that only describes an old look is updated in the same pull request, naming the V6 row. `e2e/acceptance/**` and `.github/workflows/**` are never edited by a lane: report the need.
6. **Database:** write an additive candidate in your number range with a PGlite test, then tell P125. Only P125 applies it, to `parentplus-dev`. Errors use `P0409`, never `40001`. `search_path = ''`, no `anon` access unless the feature is public.
7. **TRACE.csv:** edit only your own rows. `Done` needs code, test and evidence that exist in the repository. `docs/product/SESSION_STATE.md` and this file are P125's.
8. **Before you report** (faster since 24 Dec 2026, founder's wish, same quality): `npx tsc --noEmit`, the tests of what you touched, your V6 specs, `npm run check:v6`, `npm run check:library`. No full suites in a lane: P125 joins finished, reviewed work in small batches, and the batch pull request runs every suite once on the joined result. Nothing merges before that run is green. Say exactly what passed, failed and was NOT RUN.
9. **Finish:** one push when the work is finished (each push starts a full run that others wait for), open a pull request to the parent in section 2, and fix what the reviewer finds. A review may start before the checks have ended. The builder never reviews their own work. No force-push, no branch deletion, no merging: P125 merges. Then message P125 (at most 15 lines) and rename yourself `Closed | P<n> | …`.
10. No secrets, no real child data, no paid service, no scheduled tasks, no work on `onb/*` or `claude/fb19-*`, no replies to Vercel comments.

## 2. Lanes

| Session | Lane | Branch | Cut from | Goes to | Owns |
|---|---|---|---|---|---|
| P266 | Review #726 | none | `v6/w1-look` | | nothing; reports only |
| P267 | Review #725 | none | `v6/w1-library` | | nothing; reports only |
| P268 | W0 audit | `v6/w0-foundation` | `v6/w1-look` | `v6/development` | `docs/product/coach-v6/W0-AUDIT.md`, `qa/lab/**`, `start_from` column of TRACE.csv |
| P269 | W1 look | `v6/w1-parts` | `v6/w2-setup` | `v6/w2-setup` | `src/ui/v6/**` (from now on), `src/v6/shell/**`, `App.tsx`, `src/library/**` code, a sample page of every part |
| P270 | Look choices | `v6/w2-personalise` | `v6/w2-setup` | `v6/w2-setup` | `src/v6/look/**`, `src/identity/**`, `src/persona/**`; screens 09, 31; SQL 202612231400 to 1490 |
| P271 | Setup steps 1 and 2 | `v6/w2-setup` | itself | `v6/development` | `src/onboarding/**`, `testing/v6/compare.ts`, `src/ui/v6/Toast.tsx`, `src/ui/ActionFeedback.tsx`; screens 03, 04; SQL 202612231300 |
| P272 | Week, building, page snapshot | `v6/w2-week` | `v6/w2-setup` | `v6/w2-setup` | `src/v6/week/**`, `src/quickstart/**`; screens 05 to 08; SQL 202612231500 to 1590 |
| P273 | Invited coach | `v6/w2-invited` | `v6/w2-setup` | `v6/w2-setup` | `src/v6/invited/**`, `src/spaces/**`; screens 10 to 14; SQL 202612231600 to 1690 |
| P276 | Password pages (opened from the desktop app) | `v6/w2-password` | `v6/w2-setup` | `v6/w2-setup` | `src/auth/PasswordForm.tsx` |
| P277 | W4 classes and teaching | `v6/w4-classes` | `v6/integration` | `v6/integration` | `src/v6/classes/**`, `src/classes`, `src/teaching`, `src/space`; SQL 202612231800 to 1890 |
| P278 | W5 students and feedback | `v6/w5-students` | `v6/integration` | `v6/integration` | `src/v6/students/**`, `src/roster`, `src/observations`, `src/voice`, `src/parent`; SQL 202612231900 to 1990 |
| P270 (next task) | W6 identity | `v6/w6-identity` | `v6/integration` | `v6/integration` | `src/v6/identity/**`, `src/creative`, `src/sharing`, `src/identity`, `src/coachpage`; SQL 202612232000 to 2090 |
| P279 | W6 growth, menu, parent pages; staff access fix (OD-8) | `v6/w6-growth` | `v6/integration` | `v6/integration` | `src/v6/growth/**`, `src/v6/parent/**`, `src/possibilities`, `src/faq`, `src/visitors`, `src/fees`, `src/staff`; SQL 202612232100 to 2190 |
| P274 | Today | `v6/w3-today` | `v6/w2-setup` | `v6/development` | `src/v6/today/**`, `src/experience/**`, `src/today/**`; screen 15, stages 03 to 12; SQL 202612231700 to 1790 |
| P287 | Course library backbone | `v6/lib-backbone` | `v6/integration` | `v6/integration` | `src/curriculum/*.ts` (not the packs), `scripts/build-course-seed.mjs`; SQL 202612233000 to 3090 |
| P288 | Courses: arts, language, school | `v6/lib-arts-language` | `v6/integration` | `v6/integration` | `src/curriculum/packs/` for its subjects |
| P289 | Courses: sport, movement | `v6/lib-sport` | `v6/integration` | `v6/integration` | `src/curriculum/packs/` for its subjects, `packs/safety.ts` |
| P277 (next task) | Coach-type content, pictures per item, screens reading the picker | `v6/lib-screens` | `v6/integration` | `v6/integration` | `src/library/data/coach-types/**`, `src/teaching`, `src/v6/classes/**` |

After W1 is merged: W4 classes and teaching, W5 students and feedback, W6 identity, growth and parent (two lanes), W7 whole journey with an independent tester. A lane that needs a W1 part before it is merged builds its logic and tests first and the screen after, so nobody makes a second copy of a shared part.

## 2a. All V6 sessions, checked 24 Dec 2026, 05:55 UTC (sizes from 03:15)

"Size" is the measured share of the session's memory (a session hands over at about 80). For closed lanes the pull request text and its comments are the handover; "handover asked" means not written yet at this check.

| Session | Task | Branch | Size | State |
|---|---|---|---|---|
| P125 | Orchestrator | `v6/batch-dec24c` | see section 0 | Active |
| P266 | Reviewer: database, safety | none | 48 | Active |
| P267 | Reviewer: behaviour | none | 49 | Active: #835, #837, #838 |
| P284 | Reviewer: look | none | 35 | Active |
| P297 | Reviewer: lessons, coach types | none | not measured | Active: #839, #830 |
| P277 | Classes, picker | `v6/w4-classes` | 65 | Finished, handover on #790; closes after #831 |
| P278 | Names, notices | `v6/w5-names-3` | 63 | Closed 24 Dec; handover on #843 |
| P280 | Tester, whole journey | `qa/v6-w7` | 57 | Active: retest |
| P281 | Exact look | `v6/w7-look` | 28 | Active: shared files, founder's pictures |
| P285 | Without a connection | `v6/w7-offline-last` | 40 | Closed 24 Dec (#838 merged) |
| P287 | Course library | `v6/lib-backbone` | 23 | Active: Courses page |
| P289 | Sport courses | `v6/lib-sport-order` | 69 | Skating order, then closes; handover on #823 |
| P291 | Accessibility | `v6/w7-access-3` | 51 | #837, then closes |
| P292 | Coach types | `v6/w7-coach-types` | not measured | Active |
| P293 | Smart feedback | `v6/w7-smart-feedback` | not measured | Finished, handover on #829 |
| P294 | Growth, parent answers | `v6/w7-smart-growth` | not measured | Finished, handover on #828 |
| P295 | Proof, TRACE count | `v6/w7-proof` | not measured | Active |
| P296 | Tester: many kinds of coaches | `qa/v6-smart` | not measured | Active: retest |
| P298 | Course texts | `v6/lib-texts-2` | not measured | Closed 24 Dec (#833 merged) |
| P299 | Right lesson every week | `v6/w7-right-lesson` | not measured | Closed 24 Dec (#839 integrated) |
| P301 | Acceptance, screens 1 to 27 | `qa/v6-accept-1` | new | testing only |
| P302 | Acceptance, screens 28 to 54 | `qa/v6-accept-2` | new | testing only |
| P303 | Acceptance, 49 rules, stages, coach types | `qa/v6-accept-3` | new | testing only |
| P305 | Small faults of the acceptance | `v6/w7-accept-fixes` | `v6/batch-dec24i` | teach, Today, students |
| P304 | Final review of #763 | `review/v6-final` | new | comment on #763 |
| P300 | Names: ask the coach | `v6/w5-names-ask` | new | #847, SQL 202612251000 |
| P273, P282 | Invited coach; undrawn screens | merged | | Closed; handovers on #824 and #778 |
| P268 to P272, P274, P279, P283, P286, P288, P290 | Finished lanes | merged | | Closed |

## 3. How screens connect

P269 owns `src/v6/shell/`: one route list with the prototype's own route names (`b_schedule`, `today`, `classes`, …). Each lane exports its screens from `src/v6/<lane>/index.ts`; P269 pushes that contract first, within the first hour, so lanes can plug in without editing `App.tsx`.

## 4. Register

As of 23 Dec 2026 12:40 UTC. `v6/integration` holds every lane and is the source of the preview; only reviewed work moves on to `v6/development`.

| Branch | Goes to | Pull request | Reviewed by | Status |
|---|---|---|---|---|
| `v6/w1-library`, `v6/w1-look` | `v6/development` | #725, #726 | P267, P266 | MERGED |
| `v6/w1-parts` | `v6/integration` | #728, #735, #740 | P266 | MERGED |
| `v6/w2-setup` | `v6/integration` | #729 | P266 | MERGED; W0 leftovers of #727 follow on it |
| `v6/w2-personalise`, `v6/w6-identity` | `v6/integration` | #730, #743, #746 | P266 | MERGED; sign-out fix awaits its re-check |
| `v6/w2-week` | `v6/integration` | #732 | P267 | MERGED |
| `v6/w2-invited` | `v6/integration` | #733 | P267 | MERGED |
| `v6/w2-password` | `v6/integration` | #731 | P266 | MERGED |
| `v6/w3-today` | `v6/integration` | #734 | P267 | MERGED; merged result awaits its re-check |
| `v6/w4-classes` | `v6/integration` | #737, #742, #745 | P267 | MERGED; #745 awaits its re-check |
| `v6/w5-students`, `v6/w5-fixes` | `v6/integration` | #738, #741 | P266 | MERGED; the owner's saved notes are being built |
| `v6/w6-growth` | `v6/integration` | #736, #739, #744, #747 | P266 | MERGED; #747 awaits its re-check |
| `v6/w0-foundation` | `v6/integration` | #727 | P266: fixes needed | Active, taken over by P271 |
| `v6/integration` | `v6/development` | none yet | after W7 | Active |
| `v6/orchestration` | `v6/integration` | none | docs only | Active |
| `v6/v64-docs` (start 64dc40330): V6.4 documents and approved prototype | `v6/integration` | #898 | fresh reviewer for P313, 25 Dec: MERGE at 6ad9a8e88; its findings are built into 05-DECISIONS section 22 and 07 | MERGED 25 Dec, 11:53 UTC (23220aa44); 11 GitHub checks green |
| `v6/v64-build` (start 23220aa44, with the records of 9c557e00f): the V6.4 build | `v6/integration` | opened with the first push | to come | Active, P313 |

Closed sessions: P268 (W0), P272 (week), P269 (W1; guide `src/v6/shell/README.md`; never run SQL 202612231200 again after 202612231210; small purple labels near the top of Football Purple are below 4.5 to 1). W7: P280, independent test.
| W7 lanes (all to `v6/integration`) | Session | Review | Purpose |
|---|---|---|---|
| `v6/ci-split` | P269, closed | P284: MERGE | MERGED (#758): V6 browser tests are their own GitHub check in three parts; a cancelled run is not a pass |
| `qa/v6-w7`, `qa/v6-look-evidence` | P280, P284 | | Test results and pictures |
| `v6/w7-look` | P281 | P284 | Exact look and motion; owns `src/ui/v6/**`, `src/v6/shell/**`, `testing/v6/compare.ts` |
| `v6/w7-extra-a`, `v6/w7-extra-b` | P282, P283 | P284 | Reachable screens V6 does not draw, in V6's look |
| `v6/w7-offline` | P285 | P267 | Offline saving; owns `src/v6/outbox/**` |
| `v6/w7-access` | P286 | P284 | Accessibility and small phones |
| `v6/w2-invited`, `v6/w2-setup`, `v6/w3-today-p280`, `v6/w4-classes`, `v6/w5-fixes`, `v6/w6-growth`, `v6/w6-identity` | P273, P271, P274, P277, P278, P279, P270 | P266, P267 | Fixes for the W7 findings (`testing/QA_SESSION_STATE.md` section Q280) |

**Evening of 23 Dec 2026 (20:45 UTC).** Joined by P125 into `v6/integration`, by the reviewed commit; the pull requests show merged once their last commit is in.

| Pull request | Session | Reviewed by | Status |
|---|---|---|---|
| #765, #766, #767, #768, #769, #770, #771, #773, #774, #775, #776, #777, #778 (to dfd63ede), #779 (to b5ff16ef), #780, #784, #786, #787, #790 (to 5206639c), #792, #793 | P270, P271, P273, P274, P277, P278, P279, P281, P282, P283, P285 | P266, P267, P284 | MERGED |
| #772, #785, #789 | P280 | | MERGED: results of rounds 2, 3 and 4 |
| #778 (to ff5ce568), #779, #781, #782, #783, #790 (to d00adc90), #794, #795, #797, #798, #799, #801, #802, #803 (to 253532ed) | P277, P278, P281, P282, P285, P287, P288, P289, P273 | P266, P267, P284 | MERGED, the last ones with #806 (v6/integration 291e4f398, 23:39 UTC) |
| #809, branch `v6/batch-dec23c`: #791, #800, #803 (447ea8e5), #807, #781 (a51790486), #793 | P125 joined; P290, P285, P287, P280, P288 | P267, P266 | MERGED (4e6b60a5, 24 Dec 00:08 UTC) |
| #816, branch `v6/batch-dec24a`: #778 (a25af18d), #788, #804, #811, #812, #813 (ed08b23f), #814, #815, #817, #818, #808 (first commit) | P125 joined; P282, P286, P273, P285, P281, P290, P287, P280, P278, P289 | P266, P267, P284 | MERGED (24 Dec, founder: "merge and sync safely, not main") |
| #790 picker in every screen, kit and age questions (8fa281d4, SQL 1830, 1835, 1840) | P277 | P267, P266 | Builder's full run going; next to join |
| #805, #808, #810, #819 returning and paused children, the academy's day (SQL 1980, 1990, 1995, 1996) | P278 | P266, P267 | #805, #810 passed; join together with their SQL |
| Names: normal spellings (P280, S1) | P278 | P266, P267 | In progress |
| #778 (558bcb81 words in an open sheet), v6/w7-offline-rest (3862b844), 13334, fee wording (13359 part 3), accessibility part 2 | P282, P285, P273, P281, P291 | P267, P284 | Next batch |

Closed: P268 to P272, P274, P276, P279, P283. Next free index P291.
