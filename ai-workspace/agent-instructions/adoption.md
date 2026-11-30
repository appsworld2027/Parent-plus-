# Adopt shared rules without interrupting active work

AGENTS.md is versioned with the repository. A GitHub update cannot push instructions into an already-running session or an unsynchronized branch.

1. Finish or safely save current work. Do not overwrite another founder's branch or discard uncommitted changes.
2. Fetch origin and read the current [shared branch workflow](../../docs/engineering/development/SHARED_DEVELOPMENT_WORKFLOW.md). MM uses `MM/development` under the MM branch rule in root AGENTS.md; synchronize without force-pushing. AM uses its own agreed branch. Resolve any explicitly authorized integration conflicts deliberately.
3. Read root AGENTS.md and relevant nested instructions. Start a new Codex task/session or explicitly reload the updated instructions in the current session.
4. Confirm the branch includes the rules commit before claiming adoption. Continue the current feature without restarting its implementation.

Do not bulk merge owner branches into one another. A clean textual merge does not prove behavioral compatibility or guarantee future conflict freedom.

Scope of this rollout: shared instructions, founder navigation, traceable scenario rules, independent review and adoption. The separate audit in strategy step 11 is skipped. Excel generation, new automated checks and mandatory-gate rollout remain separate work. Existing checks and release approvals continue to apply.
