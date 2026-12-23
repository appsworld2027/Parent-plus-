# Coach Plus V6: lanes, owners and working rules

Status: live. Owner: the V6 build orchestrator, P125 (`session_01GSzEde4HM8iVFcd3oU3j1K`). This is the V6 branch and session register; only P125 edits it. The product is in [README.md](README.md); the waves are in [04-BUILD-PLAN.md](04-BUILD-PLAN.md).

## 1. Rules for every lane

1. **Exact copy of V6.** Open `prototype/coach-plus-v6.html` and the picture in `reference/` before writing a screen. Sizes, colours and positions come from the prototype's own code; words, looks and pictures from `src/library`. Do not redesign, rename, reorder, add or "improve". V6 wins over every other document, screen or test, except child privacy (AGENTS.md A8) and `05-DECISIONS.md` section 5 (faults not to copy) and section 4 (defaults for open questions).
2. **One comparison test per screen** in `testing/v6/<screen>.spec.ts`, written first and seen failing. Copy `account.spec.ts`. It opens the locked prototype beside the app and must report no difference at 390 × 812. Compare all four subjects (drawing, phonetics, gymnastics, football), and check Small, Medium and Large text and widths 320 and 430 for cut-off or overlap. Pictures, gradients and glow are not measured by `compare.ts`: put both screenshots side by side, look at them, and save them in `evidence/<screen>.webp` (one file per screen, under 200 KB). `skip` lists only the phone's own clock row and the prototype's review labels. Never widen the 2-point limit, never skip words to pass.
3. **Real data only.** No sample name, date, count or fee from the prototype ships. Loading, empty, offline and error states in the V6 look. Existing requests, permission checks and rules are kept; the screen is new, the engine is reused.
4. **Owned files only** (section 2). New screens go in `src/v6/<lane>/`. If you need a change in a file you do not own, ask its owner through P125; do not edit it.
5. **Behaviour tests stay.** A failing old test that protects behaviour means the code is wrong. One that only describes an old look is updated in the same pull request, naming the V6 row. `e2e/acceptance/**` and `.github/workflows/**` are never edited by a lane: report the need.
6. **Database:** write an additive candidate in your number range with a PGlite test, then tell P125. Only P125 applies it, to `parentplus-dev`. Errors use `P0409`, never `40001`. `search_path = ''`, no `anon` access unless the feature is public.
7. **TRACE.csv:** edit only your own rows. `Done` needs code, test and evidence that exist in the repository. `docs/product/SESSION_STATE.md` and this file are P125's.
8. **Before you report:** `npx tsc --noEmit`, the tests of what you touched, your V6 specs, `npm run check:v6`, `npm run check:library`, then the full `npm run check` once. Run test groups side by side when they do not share a port. Say exactly what passed, failed and was NOT RUN.
9. **Finish:** push, open a pull request to the parent in section 2, wait for green checks, and fix what the reviewer finds. The builder never reviews their own work. No force-push, no branch deletion, no merging: P125 merges. Then message P125 (at most 15 lines) and rename yourself `Closed | P<n> | …`.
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
| P274 | Today | `v6/w3-today` | `v6/w2-setup` | `v6/development` | `src/v6/today/**`, `src/experience/**`, `src/today/**`; screen 15, stages 03 to 12; SQL 202612231700 to 1790 |

After W1 is merged: W4 classes and teaching, W5 students and feedback, W6 identity, growth and parent (two lanes), W7 whole journey with an independent tester. A lane that needs a W1 part before it is merged builds its logic and tests first and the screen after, so nobody makes a second copy of a shared part.

## 3. How screens connect

P269 owns `src/v6/shell/`: one route list with the prototype's own route names (`b_schedule`, `today`, `classes`, …). Each lane exports its screens from `src/v6/<lane>/index.ts`; P269 pushes that contract first, within the first hour, so lanes can plug in without editing `App.tsx`.

## 4. Register

| Branch | Parent | Pull request | Reviewed | Tests | Status |
|---|---|---|---|---|---|
| `v6/w1-library` | `v6/development` | #725 | P267, running | green | Active |
| `v6/w1-look` | `v6/w1-library` | #726 | P266, running | one check still running on 23 Dec | Active |
| `v6/w2-setup` | `v6/w1-look` | none yet | | 4 of 5 comparison tests fail | Active |
| `v6/orchestration` | `v6/w1-look` | none yet | | docs only | Active |
