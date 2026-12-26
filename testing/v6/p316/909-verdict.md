# P316: #909, the follow-up into `v6/integration`

Reviewed 26 Dec 2026: `v6/v65-follow` = **`bf1af0583`**. A verdict counts only for this commit.

## May it go in? **NO, not this commit: `ready-to-merge` is red on it.** One line repairs it; nothing else stands in the way

**T3 (must).** `earlier-screens (3)`: 229 pass, 1 fails, `e2e/teaching-path.spec.ts:12` (TP-14), "Test timeout of 30000ms exceeded".
- It is no fault of the app. The app's code is the same as in `f23a09672`, where the part was green.
- **The split of #908 brought it, and my MERGE for #908 missed it.** In one long run TP-14 was test 464 and took 4.8 seconds (`3e3057af8`). Now it is among the first two of part 3 and waits for the app's first build inside its own 30 seconds: 16.2 s (`74c3d189d`), 27.2 s (`b9438ae32`), 22.5 s (`f23a09672`), 31.0 s and red (`bf1af0583`). It will come back on slow machines. Running the part again until it is green would break rule 3 of "Checks on GitHub".
- **Repair**, tried in my own copy and not pushed: in `playwright.config.ts`, above `webServer`:
  `globalSetup: hostedURL ? undefined : './testing/v6/firstBuild.ts',`
  It is the step the V6 tests have had since 24 Dec for the same reason. The first run of TP-14 here, two at a time: 14.6 to 15.9 seconds without it, 3.1 to 3.9 with it. No limit is raised and no test changed. `playwright.v6.config.ts` sets its own step and is not touched by it.

## The rest of `bf1af0583`: right
- It holds `a03e87be4`, `f23a09672` and `3e3057af8`. Since `f23a09672` only documents, results, two scripts for the founder's pages and one new browser test; nothing in `src`, `supabase`, `.github`, `e2e` or `.ai-org`.
- The new `parent-view.spec.ts` (P319): 4 of 4 pass. It compares the coach's own Parent view with V6.5; it asks the app's navigation for the screen because no button leads there.
- Every other job of the full run is green. The cancelled ones belong to the draft's run, which the full run replaced.

## When does the NO become a YES?
When the new commit differs from `bf1af0583` only by that line (and documents) and `ready-to-merge` is green on it. No further read by me is needed for that.

## NOT RUN
The whole suites on `bf1af0583` here (its app code was tested as `a03e87be4`, see `follow-up-verdict.md`); the two page scripts; anything hosted.

# Second read: `f849073f7`: **YES, it may go into `v6/integration`**

26 Dec 2026. Read: the difference from `bf1af0583`, which it stands on. The verdict counts only for this commit.
- T3 closed: the build step is in `playwright.config.ts`, and CI-11 keeps it there for both browser suites. TP-14 took 5.7 seconds on GitHub (31.0 before). The three parts ran 695 tests, the whole list: 692 pass, 3 are skipped by their own rule.
- `browserless-report` with `!cancelled()` in place of `always()`: right. When a unit part fails it still runs and is red; when a newer push replaces the run it is skipped, and skipped is not a pass. `foundation` and `ready-to-merge` keep `always()`, so a cancelled part still makes the merge check red.
- Nothing in `src`, `supabase`, `e2e` or `.ai-org` changed. The rest is results, documents and my own files.
- GitHub on this commit: 27 checks green, `ready-to-merge` among them; `touched-screens` skipped, as it should be. Here: the two test files of the checks, 19 of 19.
- NOT RUN by me: the whole suites on this commit (GitHub ran them), anything hosted.
