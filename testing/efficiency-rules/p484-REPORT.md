# P484: independent review of the efficiency rules, round one

Reviewed: `86123818d..ce5f99567`, 30 Dec 2026. **Verdict: CHANGES**, four blocking points. No product or rule file was changed.

## Blocking

1. **A change reaches `pilot/development` while a browser test that it breaks is not run.** `touchedSpecs()` in `ci-plan.mjs` stops at the first file that TRACE.csv lists and never looks at the other screens that use it. That was made for drafts ("a shortcut, never a verdict"); now `ready-to-merge` rests on it.
   - Proof: in `src/v6/help/HelpWindow.tsx` the touch area of "Close help" was set to 0. Types, all 43 component files (512 tests), all 50 unit files (1,713) and all 5 chosen browser files (144 tests) passed. `testing/v6/v64-touch.spec.ts` failed twice ("Close help: 38 by 38") and is not chosen. It passes on the unbroken code.
   - Size: `src/v6/shell/context.tsx` is imported by 68 files and brings 5 browser files, 4 of which come with every change to the app's code; `src/ui/v6/look.tsx`, imported by 175, adds two to those four. Of 214 listed files that are not "everything", 213 have a listed screen above them whose tests are left out (an upper bound: not each of them can break).
   - Safe form: for a verdict go on climbing past a listed file and add the tests of every listed file above it; many parts means the full run.
2. **E11 is not kept: code for children's data does not bring everything.** `src/classes/service.ts` (saves and corrects attendance, reads `students` and `enrolments`), `src/v6/classes/marks.ts` (attendance still on the phone), `src/classes/makeup.ts` (names and phones), `src/fees/service.ts` and `moneyService.ts` (a child's fees), `src/today/spotlightService.ts` (observations) and `src/v6/today/load.ts` all get "affected". 78 of the 234 files in `src` that name the database do. AF-12 records `classes`, `fees` and `today` as judged harmless.
   - Safe form: also look at the content. A changed file that calls `.from(` or `.rpc(`, or keeps children's records on the phone, brings everything; add the attendance and make-up files by name.
3. **After quick merges the joined content may never be tested.** Runs after a merge share one waiting place per branch; GitHub cancels the waiting one when the next merge comes. It happened three times in a row on 29 Dec (`1f0d8b5ca`, `37690400d`, `c888279fa`), and in all three the joined content differed from what the pull request held. Until now the last run tested everything and covered them. Now it tests only its own merge, so the branch turns green over the others.
   - Safe form: a waiting place per commit for pushes (`github.sha` in the concurrency group), or everything when the run before it did not finish.
4. **`alreadyRan()` can say "passed" for content that was never tested.** It compares the merge with the head of the pull request, but the run tested that head *joined to its parent as it was then*. Shown in a small repository: the parent held X during the run, X was reverted, then the merge. Answer `true`, although the tested content was another. Rare, but permissive.
   - Safe form: also require that the parent before the merge is an ancestor of the head (GitHub's compare: `behind_by` is 0). Then both are the same.

## The four questions

1. **Can a breaking change slip through?** Unit and component tests: not found. An independent import graph (esbuild) for 1,278 test files against the chooser, 1,505 changed files one by one: 642 bring everything, 863 are chosen, **0 misses**. 120 test files run while noting each file they opened: 665 of 1,385 opened files checked, 0 misses. Browser tests and children's data: yes, points 1 and 2.
2. **Main.** A pull request into main always runs everything. A push to main runs everything unless the same content passed the full run (E5 allows that); point 4 is the one hole. The verdict refuses skipped, cancelled, missing and contradictory plans. On a draft `ready-to-merge` is itself skipped, as before; the rules say that is no pass. With 21 real merges and GitHub's real answers `alreadyRan()` gave no wrong "yes".
3. **Weakened guards.** None. The tests that changed locked wording that E8 replaces; CI-08 is stricter than before; the "Red Flags" table argued for the 1% rule that E8 ends.
4. **Rules.** E1 to E12 are all there; deleting or emptying one makes `check:docs` fail (DG tests). No contradiction found in AGENTS.md, CLAUDE.md, RULES-DETAIL.md or the hooks. I did not have the founder's original message, so "word for word" is **NOT CONFIRMED** by me.

## List, not blocking

- The founder should know when asked for `/approve`: the earlier browser tests, the locked acceptance tests among them, and the app builds no longer run on an ordinary pull request into `pilot/development`, only on the release. It is written in 04-BUILD-PLAN.md.
- `check:docs` sees a lost rule, not a changed word in it. A fingerprint of the section would.
- `docs/quality/QA_MASTER.md` line 72 still asks for the full `npm run check` on every pull request, against E5.
- Red on the parent can be covered by the next merge's green, because that run looks only at its own change.
- A deleted test file brings only the few tests that always run; a reviewer has to see it.
- Pointing a pull request at another branch: until the new run starts, the old `ready-to-merge` still stands.

## Run and NOT RUN

PASS: chooser, plan, verdict, documents, skills and report runner (6 files, 90 tests); the end check (`tests/quality-gate.test.ts`, 23 tests); `check:docs` 0 problems; both skill folders identical. Three other trial breaks were caught by chosen tests or were unfit, and are not used as proof. NOT RUN, as ordered: the full run and `check:gate`. Phone-tested and coach-tested: not applicable.
