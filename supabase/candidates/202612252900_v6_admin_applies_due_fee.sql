-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P281; follows QA-DEF-14012; P125, 24 Dec 2026). Whoever may edit fees can put a due fee in force.
-- A fee saved ahead of its start day waits until apply_due_fee_plans is called; the app does so when Fees or the fee records are opened. An administrator may plan a fee (set_fee_plan, 202612171100) and bill it, but this one
-- function still asked for the owner: until the owner opened Fees, an administrator billed the old amount.
-- One word of the check changes: can_edit_fees (the owner, or an active administrator) instead of owns_academy. Same arguments, answer and rights; coaches, assistants, parents and visitors are refused as before (42501).
-- The date is still the academy's own, so nobody can start a fee early. No table, row, policy or grant changes. Re-runnable. Apply after 202612171100, before or after the app: the app reads the fees as they are where it is refused.
-- Read back: pg_get_functiondef('public.apply_due_fee_plans(uuid)'::regprocedure) contains can_edit_fees; has_function_privilege('anon', 'public.apply_due_fee_plans(uuid)', 'execute') is false.
-- Rollback: run apply_due_fee_plans from 202612051400_money_v5.sql again.
create or replace function public.apply_due_fee_plans(target_academy uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  if auth.uid() is null or not coach_private.can_edit_fees(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  for r in select distinct batch_id from public.fee_plan_versions where academy_id = target_academy loop
    perform coach_private.sync_batch_fee(target_academy, r.batch_id); n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.apply_due_fee_plans(uuid) from public, anon;
grant execute on function public.apply_due_fee_plans(uuid) to authenticated;
