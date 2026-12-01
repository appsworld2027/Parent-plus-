# Hosted change record: 202612010050 get_coach_teaching_path (1 Dec 2026)
Written BEFORE applying. Target: parentplus-dev only. Source: supabase/candidates/202612010050_coach_teaching_path_read.sql (merged in PR #87, independent review: SQL correct, owner-only, read-only).
Pre-checks (read-only, hosted): batch_teaching_paths exists (id, academy_id, batch_id, version, stages, created_by, created_at); batches.archived_at exists; coach_private.owns_academy(uuid) exists; function not yet present.
Change: one new function public.get_coach_teaching_path(uuid), SECURITY DEFINER, empty search_path, revoked from public/anon, granted to authenticated. No table or data change. Rollback: drop function if exists public.get_coach_teaching_path(uuid);
Results: see the section below (filled after apply).
