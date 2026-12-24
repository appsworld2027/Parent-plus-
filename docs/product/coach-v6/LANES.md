# Coach Plus V6: lanes, owners and working rules

Status: live. Owner: the V6 build orchestrator, P125 (`session_01GSzEde4HM8iVFcd3oU3j1K`). This is the V6 branch and session register; only P125 edits it. The product is in [README.md](README.md); the waves are in [04-BUILD-PLAN.md](04-BUILD-PLAN.md).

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
