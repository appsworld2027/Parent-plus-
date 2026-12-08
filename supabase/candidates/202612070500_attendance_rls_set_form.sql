-- CANDIDATE, NOT AN APPLIED MIGRATION. QA-DEF-5211 (S2, Full backup export of a large academy) and QA-DEF-5203 (attendance read 57014).
-- Root cause (read-only EXPLAIN on parentplus-dev, P118, 7 Dec 2026): the academy_access policy on public.attendance calls the
-- SECURITY DEFINER function coach_private.owns_academy(academy_id) once PER ROW (SECURITY DEFINER SQL functions are never inlined).
-- "select * from attendance limit 5" by a user with no rows filtered all 26,344 rows: 25.3 s, so the 8 s statement timeout fired.
-- CORRECTION (P122, 8 Dec, review of #421): that was not the only per-row call. The APPLIED staff policies from 202612070320 and
-- 202612070330 (staff_coach_read, staff_admin_read) add PERMISSIVE policies that call staff_coach_batches(academy_id) and
-- staff_is_admin(academy_id) per row, and permissive policies are ORed, so all three run on every row. Re-measured 8 Dec (read-only,
-- fictional QA coach, export-shape query over 26,354 rows): 39.3 s with all three per-row calls. The earlier "62 ms" covered the owner
-- predicate ALONE and is withdrawn. This file fixes the owner policy; 202612070510_attendance_staff_rls_set_form fixes the staff
-- policies. With all three in set form (simulated read-only on parentplus-dev): 0.77 s. Apply 0500 and 0510 together.
-- Same rule, evaluated once: owned_academy_ids() returns exactly the academies for which owns_academy() is true for the caller
-- (owner match, then owns_academy() itself re-checked per academy, so the verified-e-mail gate and any later rule still apply).
-- Fail-closed: no session or an unverified e-mail gives an empty set. Policy semantics (USING and WITH CHECK) are unchanged.
-- Plus an index for the export's ordered paging (academy, session, student). Validated only on a disposable database:
-- tests/attendance-rls-set-form-db.test.ts and tests/attendance-rls-set-form-chain-db.test.ts. Apply to parentplus-dev only with a P28 GO
-- and a checkpoint first.
begin;
create or replace function coach_private.owned_academy_ids()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select a.id from public.academies a
  where a.owner_id = (select auth.uid()) and coach_private.owns_academy(a.id)
$$;
revoke all on function coach_private.owned_academy_ids() from public, anon;
grant execute on function coach_private.owned_academy_ids() to authenticated;

drop policy if exists academy_access on public.attendance;
create policy academy_access on public.attendance for all to authenticated
  using (academy_id in (select coach_private.owned_academy_ids()))
  with check (academy_id in (select coach_private.owned_academy_ids()));

do $$
begin
  if to_regclass('public.attendance_history') is not null then
    drop policy if exists attendance_history_coach_read on public.attendance_history;
    create policy attendance_history_coach_read on public.attendance_history for select to authenticated
      using (academy_id in (select coach_private.owned_academy_ids()));
  end if;
end;
$$;

create index if not exists attendance_academy_session_student_idx on public.attendance (academy_id, session_id, student_id);
commit;
