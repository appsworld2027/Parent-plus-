# Checkpoint: DEF-B1 remediation (assistant saves first marks only)
Branch `ai/g7-def-b1`, parent `MM/development` (da993a6), destination `MM/development` (own PR, per the audit's remediation order). Used: test-driven-development (2 database tests red first), verification-before-completion. Cezar not run. Independent review: PENDING for this small change (the same area was independently reviewed twice; a fresh review of this diff is recommended before release to main).
Done: candidate `202611300081_assistant_first_marks_only.sql`; read-only roster in `AssistantAttendance`; rules `isSaved`; tests changed deliberately (re-mark now refused). `npm run check` green (125 files / 1406 tests; 29 component files / 281).
Hosted: 081 applied to parentplus-dev after this checkpoint (see DATABASE_CHANGES.md). Not run: preview walk (founder rows deferred).
Next: merge this PR first, then merge MM/development into `ai/g7-staff-roles-b2` (PR #72) and re-run its checks.
