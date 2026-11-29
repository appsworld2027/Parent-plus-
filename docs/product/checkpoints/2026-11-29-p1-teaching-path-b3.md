# Checkpoint: P1 teaching path B3 (29 Nov 2026)
Branch MM/coach-plus-p1p3. Skills used: using-superpowers, session-handover, writing-plans (design in ACCEPTANCE.md), test-driven-development (tests shown failing: missing SQL file; mutation removing "latest only" failed TP-22), verification-before-completion.
## Hosted change (parentplus-dev zcgcnycnanqkbdlwojln), ADDITIVE ONLY
Migration "teaching_path" (= supabase/candidates/202611290034_teaching_path.sql): table batch_teaching_paths (RLS on, authenticated SELECT for owning coach only), functions teaching_path_stages_ok, publish_teaching_path, get_parent_teaching_paths (SECURITY DEFINER, anon revoked). Pre-check: objects absent, owns_academy and parent_coach_links.active present. Post-check: rls true, grants SELECT authenticated only, 0 rows, anon cannot execute. No existing data touched; no real data. Rollback: drop the 3 functions and the table.
## Evidence
tests/teaching-path-candidate.test.ts 10 pass (disposable PGlite); teaching-path-sync 7 pass; e2e teaching-path 7 + parent 2 pass (fixture backend).
## NOT RUN
Live signed-in run against hosted DB; real device; independent review (pending); security advisors not re-read.
