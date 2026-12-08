-- CANDIDATE, NOT AN APPLIED MIGRATION. P122 (fix #421 review HIGH, C9), 8 Dec 2026. Apply AFTER 202612070500_attendance_rls_set_form,
-- and only on a database that already has 202612070320_staff_coach_read and 202612070330_staff_admin_read (both APPLIED on parentplus-dev
-- 7 Dec ~23:00 UTC).
-- Problem: 0500 put the OWNER policy in set form, but 0320/0330 added two more PERMISSIVE policies on public.attendance and one on
-- public.attendance_history that still call a SECURITY DEFINER function once PER ROW:
--   attendance.staff_coach_read          using (batch_id = any(coach_private.staff_coach_batches(academy_id)))
--   attendance.staff_admin_read          using (coach_private.staff_is_admin(academy_id))
--   attendance_history.staff_admin_read  using (coach_private.staff_is_admin(academy_id))
-- Postgres ORs permissive policies, so every row is still checked against these: the export scan stays slow for every caller.
-- Fix: the same rules, evaluated ONCE per statement through set-returning helpers (pattern of owned_academy_ids() in 0500):
--   staff_coach_batch_keys()   (academy_id, batch_id) pairs for which staff_coach_batches(academy_id) contains batch_id for the caller:
--                              active grant (revoked_at is null), role 'coach', batch assigned in batch_ids, batch in the same academy,
--                              batch not archived. Same WHERE clause as staff_coach_batches, no academy argument.
--   staff_admin_academy_ids()  academies for which staff_is_admin(academy_id) is true for the caller: role 'admin', revoked_at is null.
-- Policy names, commands (SELECT), roles (authenticated) and meaning are unchanged; staff still have no INSERT/UPDATE/DELETE policy and
-- coaches still have no attendance_history policy. Fail-closed: no session (auth.uid() null) gives empty sets; anon cannot execute.
-- The old per-academy helpers stay (functions in 0320/0330/0600 use them for single-academy checks, which are not per-row).
-- Validated only on a disposable database: tests/attendance-rls-set-form-chain-db.test.ts (applied chain + 0500 + this file; reads and
-- writes compared before/after for owner, coaches, admins, assistant, parent, stranger, unverified owner and anon).
-- ROLLBACK: re-create the three policies from 202612070320 / 202612070330 (bodies quoted above); drop function
-- coach_private.staff_coach_batch_keys(); drop function coach_private.staff_admin_academy_ids().
begin;
create or replace function coach_private.staff_coach_batch_keys()
returns table(academy_id uuid, batch_id uuid) language sql stable security definer set search_path = '' as $$
  select b.academy_id, b.id from public.academy_staff s join public.batches b on b.academy_id = s.academy_id and b.id = any(s.batch_ids)
  where s.user_id = (select auth.uid()) and s.role = 'coach' and s.revoked_at is null and b.archived_at is null
$$;
create or replace function coach_private.staff_admin_academy_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select s.academy_id from public.academy_staff s
  where s.user_id = (select auth.uid()) and s.role = 'admin' and s.revoked_at is null
$$;
revoke all on function coach_private.staff_coach_batch_keys(), coach_private.staff_admin_academy_ids() from public, anon;
grant execute on function coach_private.staff_coach_batch_keys(), coach_private.staff_admin_academy_ids() to authenticated;

drop policy if exists staff_coach_read on public.attendance;
create policy staff_coach_read on public.attendance for select to authenticated
  using ((academy_id, batch_id) in (select k.academy_id, k.batch_id from coach_private.staff_coach_batch_keys() k));
drop policy if exists staff_admin_read on public.attendance;
create policy staff_admin_read on public.attendance for select to authenticated
  using (academy_id in (select coach_private.staff_admin_academy_ids()));
drop policy if exists staff_admin_read on public.attendance_history;
create policy staff_admin_read on public.attendance_history for select to authenticated
  using (academy_id in (select coach_private.staff_admin_academy_ids()));
commit;
