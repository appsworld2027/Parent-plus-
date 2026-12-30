# Handover of the independent reviewer P387, 29 Dec 2026

**Goal:** review pull requests into `pilot/development`; write no product code; never merge. Orchestrator: P390.
**Done:** #954 at 2afb9822d: content MERGE (`REVIEW-954.md`). #964 at c30a64c9b: MERGE when its GitHub run is green (`REVIEW-964.md`).
**Pending:** the updated #954 (what changed; browser parts 5 and 8 both green); #958; #955 round two (F1 to F4 by own steps; tool in testing/v6/p371); then #960, #962.
**Traps:** the test clock replaces `setTimeout` when a page opens, so wrap it after `I.open`, never in `addInitScript`; let a probe log that it really did its work. Two versions can run side by side with `V6_PORT` and two worktrees. The repository's hooks were not loaded in this session: measure tokens yourself.
**NOT RUN:** a real phone, a real coach, a real database.
**Tokens:** started at 117,441; 273,372 at the end of #964.
