-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P281; follows QA-DEF-14012; P125, 24 Dec 2026). Whoever may edit fees can put a due fee in force.
-- A fee saved ahead of its start day waits until apply_due_fee_plans is called; the app does so when Fees or the fee records are opened. An administrator may plan a fee (set_fee_plan, 202612171100) and bill it, but this one
-- function still asked for the owner: until the owner opened Fees, an administrator billed the old amount.
-- (1) can_edit_fees (the owner, or an active administrator) instead of owns_academy. (2) It set every class to its latest plan, so while one class waited, another lost a fee typed by hand in the class form (P266). Now a class is touched only while its fee is that of a
-- plan whose day has come; a fee that is in none of those was typed afterwards and stays. The app asks by the same rule (src/fees/duePlans.ts). The answer counts the classes looked at. Same arguments and rights; coaches, assistants, parents and visitors are refused as before (42501).
-- The date is still the academy's own, so nobody can start a fee early. No table, row, policy or grant changes. Re-runnable. Apply after 202612171100, before or after the app: the app reads the fees as they are where it is refused.
-- Read back: pg_get_functiondef('public.apply_due_fee_plans(uuid)'::regprocedure) contains can_edit_fees and p.effective_from <= local_day; has_function_privilege('anon', 'public.apply_due_fee_plans(uuid)', 'execute') is false.
-- Rollback: run apply_due_fee_plans from 202612051400_money_v5.sql again.
create or replace function public.apply_due_fee_plans(target_academy uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0; local_day date;
begin
  if auth.uid() is null or not coach_private.can_edit_fees(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  for r in select distinct p.batch_id from public.fee_plan_versions p join public.batches b on b.id = p.batch_id and b.academy_id = p.academy_id
    where p.academy_id = target_academy and p.effective_from <= local_day and p.monthly_fee_paise = b.monthly_fee_paise loop
    perform coach_private.sync_batch_fee(target_academy, r.batch_id); n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.apply_due_fee_plans(uuid) from public, anon;
grant execute on function public.apply_due_fee_plans(uuid) to authenticated;
