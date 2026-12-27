# P316: faster checks on GitHub, #908

Reviewed 26 Dec 2026: `ci/fast-checks` = **`74c3d189d3bf151405fac448a5373ac4e803ac40`** against `a03e87be4`. A verdict counts only for this commit. Question: can a merge look green while a suite did not run?

## **CHANGES NEEDED: G1, G2 and G5**

| No. | Grade | Finding | Repair |
|---|---|---|---|
| G1 | S2 | **"No browser test reads it" is not true of `docs/product/coach-plus/`.** `e2e/prototype-visuals.spec.ts:34` and `:57` read `prototype/coach-plus-prototype.html` and `prototype/src/0.css` there. Changing only these gives `browsers: false`, and `ready-to-merge` would be green (shown by calling `plan`) | Under `docs/` leave out only `.md` and `.csv`, not everything |
| G2 | S2 | **A green answer outlives the branch it was given for.** The browsers are left out by comparing with the base branch, but the answer hangs on the commit. Documents only, into a feature branch: `browsers: false`, green. The same commit with its base changed to `v6/integration`, or in a second pull request, brings all the feature's code: the plan would then say `true`, but `edited` is not among the event types, so nothing runs and the old green stays. Before this change everything ran whatever the base was | Add `edited` to the types, and leave the browsers out only when the base is `main`, `MM/development` or `v6/integration` |
| G5 | must | **The branch is red by its own doing.** `TEST_PART` of the job reaches the made-up runs in `tests/test-report-runner.test.ts`: 7 fail on machine 3, none on a machine without it | Take `TEST_PART` out of the sandbox's environment |
| G3 | S3 | GitHub itself counts a job skipped by `if` as a success, for a required check too ([GitHub's documentation](https://docs.github.com/actions/using-jobs/using-conditions-to-control-job-execution), read as a search summary). No branch of ours is protected today, so only the rule in 04-BUILD-PLAN stands in the way, and it is right: skipped is not a pass. Just after "ready" the commit still carries the skipped answer of the draft | Whoever merges asks for `conclusion == success` of the newest run. Do not make `ready-to-merge` a required check while it can be skipped |
| G4 | S3 | What may be left out is now decided in `scripts/ci-plan.mjs` and `scripts/ci-verdict.mjs`. `.github/workflows/**` changes only when the founder asks (A6); `scripts/` has no such rule | Name the two files in A6, or move them under `.github/` |
| G6 | S3, older | The agents' loop asks for `foundation`, `browserless-report` and `workspace-concurrency` (`.ai-org/manifest.json`), not for the V6 screens. This change does not make it worse | The founder's file: only report it |

## What is right
- **Every test runs once.** Added up from GitHub's own run of this commit and compared with the lists here: unit 769 files, 11,542 tests; component 381 files, 3,131 tests; no file twice, none missing. V6 browser tests 2,128 of 2,128, earlier ones 695 of 695.
- **The answer job fails when it should.** On this very commit `ready-to-merge` and `browserless-report` are red, because `fast-tests` and `v6-screens` are. A failed or missing plan, a cancelled part and an unknown state are red as well (their tests, and read).
- An unknown kind of file brings the browsers. A share that cannot be right stops the run. Pushes to `main` and `MM/development`, runs by hand and pull requests into `ai/contract-*` get everything.
- `e2e/acceptance` is unchanged and runs in `earlier-screens`.

## Also seen
- `v6-screens` 7 is red for another reason: `try.spec.ts:6`, gymnastics, "V6 #1c3139, app #182529" at 16,655. It is the prototype's own blue haze (P317's subject), now in V6's picture and not in the app's. It will come back now and then until the comparison takes it out.
- Part 4 took 13 minutes; the plan's own rule says add a part above 12.
- `lab` is red; not looked into, it is not part of this change.

## NOT RUN
A draft on GitHub (`touched-screens` was skipped here, as it should be), a real change of base, a run again of failed parts.
