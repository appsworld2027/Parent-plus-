# Track D checkpoint: teaching path server read (DEF-A2) and child-card name check (DEF-B5)

- Branch: `ai/fix-teachingpath-a2-b5`
- Parent: `origin/MM/development`, start SHA `b97dbe2dc4308213d4911ae50289f83323c7e07f`
- Purpose: audit remediation step 4. Destination: merged into `MM/development` by the controller (no PR opened here).
- Roles: Dev. Used: test-driven-development, systematic-debugging, verification-before-completion.

## Defects (red first, then green)
- DEF-A2: the card read only device storage and said "Parents do not see it yet" even when the server held a shared path. Tests TP-50..64 failed first (missing `loadCoachPath`/`reconcileServer`; SQL function absent), pass after.
- DEF-B5: a note or Next line naming another child went into the family text; promise wording ("will master", "guarantee", "by age", "fluent in 3 months") was not flagged. Tests CC-14..20 failed first, pass after.
- Mutation checks: card ignoring the server (3 component tests fail); `mentionsOtherChild` disabled (4 fail); SQL ownership/archived guards removed (2 fail).

## Decisions (reversible, not separately approved)
- A server version that differs from every device version is only reported ("not on this device"), never merged over the coach's own work.
- Unreadable server: wording says "could not check", never "parents do not see it".
- Other-child notes are left out of the text and counted; a Next line naming another child is blocked.
- Teaching-path stage text is not screened for promise wording yet (prototype CP-3.2-N): not done, listed as open.

## Database change list (for the controller; NOT applied anywhere)
1. `supabase/candidates/202612010050_coach_teaching_path_read.sql`: adds `public.get_coach_teaching_path(uuid)` (security definer, owner only, latest approved version, active batch). Additive. Rollback: `drop function if exists public.get_coach_teaching_path(uuid);`. Validated on disposable PGlite (TP-56..59). Requires 202611290034.
