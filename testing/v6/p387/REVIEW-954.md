# Review of #954, rules, token limit, checks on pilot/development (P387, 29 Dec 2026)

**SHA 2afb9822d. Verdict: MERGE for the content. No blocking finding.** The merge itself waits for a green full run on the final code: this SHA is red.

## What was judged
The whole diff (16 files, no app code, database or browser test) against JOB-3-RULES.md and the founder's directive in the NOW block of SESSION_STATE.md. All parts of the directive are in the rule text and agree with it: work above the starting size 150,000, total 350,000, `main` only on the founder's `/approve`, no prompts to paste, no scheduled tasks, no fixed number of sessions, two review rounds. No test was weakened: CI-01 now asks for more, one case was added to `ci-plan`, nine new tests.

## Findings, not blocking
1. **The hook did not run in this cloud session, so the limit is not enforced in every session.** Steps: this session started in `/home/user`, with the repository in the folder below. (a) The repository's existing start hook left no output, only the plugin's did; `CLAUDE.md` was loaded with length 0. (b) Later, with the working folder on this SHA, a file watch over a shell call and a Read call saw `token-guard.mjs` opened 0 times, although the settings ask for it before and after every tool. AGENTS.md C7 says "the hook warns ... and allows only"; here that is not true. Whether other sessions load it was not checked. Until it is proven: briefs must keep the measuring step, and part 2 should start with this, by one session that really gets refused.
2. From 330,000 the hook refuses `ToolSearch`. Where the message tools are loaded on demand, a session at the limit could not load them to report.
3. From 330,000 a handover page is accepted only in `docs/session-handover/` or `SESSION_STATE.md` of the folder the session started in. Refused: the same file in a worktree, and `testing/v6/p<n>/HANDOVER.md`, which reviewers use. `git merge --no-edit FETCH_HEAD` after a refused push is refused too (way out: push to a new branch name).
4. From 330,000 it still allows `git push origin HEAD:main`, `git switch --discard-changes`, `git add -f` and closing a pull request with `gh api ... state=closed`. It gives no new power, and the page calls itself a guard against drift; but these are not handover work.
5. 20,000 tokens of room are not a guarantee: several large answers in one step can pass 350,000.
6. For part 2: C12 (3) "at most five files" still stands against the founder's rule 4 (read the full requirements, even if more than five files); the row "5 Dec 2026 (later)" still allows closing pull requests without the founder.
7. Added 11:05 UTC: compaction probably comes at about 352,000, not 368,000. A running session reports a window of 1,000,000 as 980,000 usable and compacts at 784,000 (80%), so 20,000 are taken off first: (460,000 - 20,000) x 80% = 352,000. Still after 350,000, but by 2,000 only. Worked out, not seen with the new setting.

## The red run (GitHub 52492298812)
- Part 8: 1 failed, 152 passed: `typed-back.spec.ts`, QA-DEF-15076, outside this pull request.
- **Part 5 was cancelled after 25 minutes, no failed test seen in its log, but it did not finish.** So there are two open parts, not one. Both must be green after the update with the repair.

## Robot-tested
- 29 of 29 in the three changed or new test files, on this SHA.
- Own probe: 31 commands and 9 tool calls against the hook's allow list; a 36 MB transcript is measured in 0.2 s; a real transcript is read without error.
- Merges without conflict with `pilot/development` 212db8267.

## NOT RUN
- The hook refusing work, and compaction at 368,000, in a real session. The complete suites here. Phone-tested and coach-tested: not applicable, no app code.
