# Mandatory Git Branch Management & Zero Unmerged Branch Policy

Founder directive — 30 November 2026. Mandatory for every AppsWorld repository, contributor, AI tool, agent, scheduled worker and development task. The canonical copy is https://github.com/appsworld2027/parent-plus-ai-org/blob/main/BRANCH_MANAGEMENT.md; this repository carries an offline copy that adds the Parent Plus local rules (maximum five active AI branches, retirement by rename). Where the two differ, this copy governs work in this repository; the AI Org copy needs the same retirement section (not writable from a Parent Plus session). Read it at task start and again before completion. This rule applies alongside repository-specific protected paths, required checks/reviews, explicit release approval, data safety and platform permissions. It grants no extra deployment, branch deletion, force-push or security-bypass authority; retirement by rename is allowed only as section 5 states.

## 1. Core principle

Whenever you create or open a working branch for a task, you own integration into its designated parent/base. A task is NOT complete merely because code is written, tests pass on the feature branch, changes are committed/pushed, a PR exists, the parent was merged INTO the feature branch or the PR is awaiting approval/merge. The intended changes must be integrated into the parent and verified. Do not transfer integration housekeeping to the founder.

### Parent Plus local rule: reuse first, maximum ten active AI branches

Founder directive — 4 December 2026. This repository-specific rule applies to all AI tools, agents, scheduled workers, and work intended for `MM/development`. It adds a combined ceiling to the AppsWorld per-tool limit; it does not override required reviews, tests, or protected-branch rules.

1. **Reuse first.** Check remote branches and open PRs before starting. If an existing development or working branch already owns the same scope and is safe to use, continue there. Coordinate with its owner before changing a shared branch. Keep one active branch per workstream; sync that branch with its parent rather than creating a parallel copy for a retry, rebase, handoff, or another tool.
2. **Maximum ten active AI working branches combined (raised from three to five on 4 December 2026, 21:07 IST, and from five to ten by founder directive on 5 December 2026 to fast-track the Coach Plus build with parallel lanes).** Count across all tools, owners, and prefixes, including `qa/`, `docs/`, `fix/`, `rebase/`, and draft PRs when they carry active or unintegrated work. Unknown ownership counts until verified otherwise. `main`, `MM/development`, and the live `qa/evidence-archive` archive are not working branches and do not consume slots. A `Delete/` prefix does not exempt unverified work.
3. **No new branch at or above the limit.** Use or safely integrate an existing branch first; if reuse is unsafe, record the blocker and queue the work. A new branch is an exception only when GitHub requires it or the work genuinely needs isolation, no suitable branch exists, and a slot is available. Record why reuse was unsuitable, the parent SHA, the owner, and the current count in the existing task or PR.
4. **Close the loop.** Merge into the recorded parent, verify the exact integrated changes and relevant post-merge checks, then retire the completed branch by renaming it under section 5. Never pick up retired work from a `Delete/` branch; start from the intended parent.

## 2. Parent identification

Before creating a branch, fetch the current remote and record its immediate parent, starting SHA, scope/purpose and intended integration destination in a task register (durable issue, PR or checkpoint). Do not assume main. For nested branches integrate child into immediate parent, then parent into its own parent recursively until the authorized intended integration destination is reached. A held integration/release branch is not promotion authority: document any remaining chain and keep the overarching task incomplete if its required destination has not been reached. Purpose-scoped work whose designated endpoint is an existing integration branch does not authorize shipping unrelated held work to main.

## 3. Mandatory integration workflow

1. **Inspect:** fetch latest remote refs; inspect all commits and complete diff against designated parent, added/changed/deleted files, clean/uncommitted working tree and other contributors' commits. Preserve meaningful code/fixes even in failing or inactive branches. For hosted connector-only edits (no local checkout), verify remote branch and exact diff; report local working-tree checks as not applicable, not performed.
2. **Synchronize:** incorporate latest parent changes using approved Git strategy. Do not force-push shared branches, overwrite contributor work, remove commits to simplify integration or blindly resolve conflicts. Recheck current remote tips before merging; review new divergence.
3. **Review and resolve:** review every commit and important change; understand both implementations; preserve valid functionality; examine architecture, dependencies, migrations, APIs, workflows and configs; check regressions. Investigate failing tests before discarding anything. Preserve and document conflict resolutions.
4. **Test before merge:** relevant unit, integration, end-to-end, lint, type checks, build and CI; validate compatibility with parent. Explicitly document not-applicable/unrun checks; compare any claimed pre-existing failure against parent with evidence. Do not silently ignore failures. Never bypass required CI, reviews, branch protection or approvals.
5. **Merge INTO parent:** create/update PR from working branch to designated immediate parent. Review intended exact head and target; use approved merge strategy. Synchronizing parent INTO feature is not integration. Respect required checks/reviews and platform rules.
6. **Verify after merge:** independently check PR actually merged; current remote parent contains intended changes; no meaningful commits/code lost; no unrelated overwrites; relevant tests rerun on integrated parent; nested branches reconciled. For squash/rebase verify merged PR and resulting file contents, not only ancestry. Record merge SHA, CI/run references and read-back. If parent advances concurrently, verify exact merge commit and current parent still contains intended changes.

## 4. Zero unmerged branch completion gate

Before each final report, reconcile every task branch created or used: **MERGED** (verified intended changes in designated parent), **ALREADY INTEGRATED** (verified no outstanding unique changes), or **BLOCKED** (document concrete issue and safe next action). A PR creation/passing feature-branch tests alone never qualifies. Task COMPLETED only when all task branches are merged or already integrated AND required post-merge verification passed. If any branch remains blocked/unintegrated or required checks are pending, report IN PROGRESS or BLOCKED. Never hide or claim completed merely to optimize reporting. Existing unrelated branches are not silently adopted/deleted; reconcile them separately with evidence.

## 5. Branch preservation and retirement

**Deletion:** never delete a branch without explicit founder authorization. Never discard an old, inactive or failing branch, close or abandon a PR without reviewing its commits and preserving meaningful changes, or use cleanup as a substitute for integration. No force-push or bypass of requirements.

**Retirement by rename (founder decision, 5 Dec 2026).** Renaming is not deleting: the commits and the SHA are kept. A working branch you created or used is retired only when all of these hold: (a) its changes are merged into the recorded parent and the merge is verified (section 3, step 6); (b) post-merge checks on the parent passed; (c) no active dependency remains (no open PR with it as head or base, no other branch built on it, no register row still IN PROGRESS or BLOCKED). Then:
1. Rename: `gh api -X POST repos/<owner>/<repo>/branches/<branch>/rename -f new_name='Delete/<original-branch-name>'`.
2. Verify: `gh api repos/<owner>/<repo>/branches/Delete/<original-branch-name>` returns the same SHA as before, and the old name now returns 404.
3. Write the new name and the verification into the register (section 6). Never reuse a retired name or continue work on a `Delete/` branch.

Never retire the default branch, `main`, `MM/development`, protected, release or live archive branches (for example `qa/evidence-archive`), or a branch you did not create or use for this task. If renaming is unavailable, refused by repository rules, or fails verification, mark the branch READY TO RETIRE in the register and leave it untouched. Precedent: `Delete/chatgpt-public-repo-worker`.

## 6. Mandatory branch integration register

Keep the durable register updated from task start through verification, including every branch created/used, parent, starting SHA, scope, intended integration destination, PR, review, validation, merge and post-merge evidence. Do not store secrets. Example (illustrative, not evidence):

| Branch | Parent branch | Purpose / start SHA | PR | Code reviewed | Tests before / after | Integration status / merge SHA |
| --- | --- | --- | --- | --- | --- | --- |
| feature-A | main | scope / SHA | link | yes/no | run links | MERGED / SHA |
| feature-B | feature-A | scope / SHA | link | yes/no | run links | BLOCKED / reason |

Before merging record proposed PR, expected head and pre-merge evidence. After merging write back the actual merge SHA, resulting parent evidence, post-merge checks and verified state in a durable task issue/PR/checkpoint. Do not assert a merge before it happens. The PR checklist supports pre-merge review; the final gate is necessarily a post-merge reconciliation.

## 7. Mandatory completion report

Report: (1) number of branches created/used; (2) successfully merged/already integrated count; (3) receiving parent for each; (4) PR links and merge commits; (5) conflicts and resolutions (or none); (6) tests before/after and any unrun scope; (7) outstanding branches/unresolved changes; (8) verified presence of intended changes in remote parent. Status **COMPLETED**, **IN PROGRESS** or **BLOCKED** only as defined above; explanation and actionable next step for blockers. Independently verify the Zero Unmerged Branch Gate before final completion.

No exceptions for model, tool, platform or contributor. Use authorized methods and escalate only concrete enforced blockers. This is a governance requirement, not a claim that GitHub can technologically enforce every external agent's final report. Keep existing GitHub checks and protections intact.


### QA evidence archive migration

The live reports branch is `qa/evidence-archive`. It starts from the exact `qa/reports` tip, with its full history. Before removing the old ref, ensure no job from a pre-cutover commit is still writing it, verify the replacement contains the latest old tip, and confirm an evidence write on the new destination. For an old workflow rerun, use the current workflow on an approved development preview instead of recreating `qa/reports`.
