# Review of #954 (token limits, hooks, workflow parts), the update, by P414

**Verdict: MERGE, for exactly 2a00a124147ac027d9d94d61c8f9e9bd27dc261c, as soon as `ready-to-merge` is green on this SHA.** No blocking finding. At the time of this review that run was still queued (52524798065); the one before it (52524760025) was cancelled, so it proves nothing.

Judged: what is new since 2afb9822d (20e9abf4f thirteen browser parts, 2c844b4e8 compaction window, the merge of pilot/development at f727a8ef3). The token hook itself was judged by an earlier reviewer; only its nine tests were run again here.

| Question | Answer | Proof |
|---|---|---|
| Was anything changed by hand in the update? | No | `git merge-tree` of the two parents gives exactly the tree of the merge (4594ffc0) |
| Does it touch the app or a browser test? | No | the difference with pilot/development in src, testing, e2e and supabase is empty |
| Was a test skipped or weakened? | No | no skip, only, fixme or todo is added; the changed tests ask for more than before |
| Does every browser test run in exactly one of the 13 parts? | Yes | `tests/v6-shares.test.ts` run here; every spec file is in the list |
| Can `ready-to-merge` be green when a part failed, was cancelled or did not run? | No | `probe-954-verdict.txt`: 94 combinations of the real verdict script, 0 wrong. Only the browser jobs may be missing, and only when the plan says that no file of the change needs them |

**Broken on purpose, in throwaway copies; every one was noticed:** weights not used; two weights missing; part 13 not started; one spec file left out; pilot/development no longer checked; compaction before the ceiling; the screens forgotten in the merge check; cancelled counted as passed.

## Later, not blocking
1. GitHub does not enforce the check: pilot/development has no protection and no rule, so a red pull request can still be merged by hand. Whoever merges has to look at `ready-to-merge` for the exact SHA.
2. A pull request with documents only skips the browser tests into pilot/development, because that branch "was itself fully checked". When two merges follow each other quickly GitHub drops the waiting run of the first, and a red run on the branch stops nobody.
3. From 330,000 tokens the hook lets a session write only SESSION_STATE.md and docs/session-handover/. Reviewers are told to write their handover in testing/v6/pNNN/, which is refused then. They hand over earlier, so this only bites a session that is late.

## What ran
- Robot-tested on this SHA: 34 tests in 5 files (plan, workflows, token hook, shares), all passed; the verdict probe; eight breakages.
- **NOT RUN:** the 13 parts in a browser (GitHub has not finished them, so "about 11 minutes each" is not proven); the whole suite here; compaction in a real session.
