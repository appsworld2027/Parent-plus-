-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P308; found by P281; 25 Dec 2026). The answer about a planned fee that is not in use is one step.
-- Fees asks: "A planned fee is not in use: use it, or keep the one typed by hand?" The app read the fee of the class, compared it with the one on the screen and then planned: a fee typed on another phone between the two was overwritten without a word.
-- settle_fee_plan holds the class, compares, and only then calls set_fee_plan (202612171100), whose rules, dates, bounds and rights stay as they are: the owner or an active administrator (can_edit_fees); coaches, assistants, parents and visitors 42501.
-- P0409: the fee is another one now, nothing is changed. The same request sent again after a lost answer finds what it did and changes nothing. The academy is held first, as in every fee function, then the class: no new order of locks.
-- Additive: one new function, no table, row, policy or other function changes. Re-runnable. Before or after the app: without it the app asks in two steps as before.
-- Read back: pg_get_functiondef('public.settle_fee_plan(uuid,uuid,bigint,bigint,date,uuid)'::regprocedure) contains 'for update' twice and set_fee_plan; has_function_privilege('anon', the same, 'execute') is false, 'authenticated' true.
-- Rollback: drop function public.settle_fee_plan(uuid,uuid,bigint,bigint,date,uuid).
create or replace function public.settle_fee_plan(target_academy uuid, target_batch uuid, seen_fee_paise bigint, new_fee_paise bigint, from_day date, plan_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare fee bigint;
begin
  if auth.uid() is null or not coach_private.can_edit_fees(target_academy) then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select monthly_fee_paise into fee from public.batches where id = target_batch and academy_id = target_academy for update;
  if not found then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  -- The same request again: set_fee_plan answers what it did the first time, or refuses other details.
  if not exists (select 1 from public.fee_plan_versions where request_id = plan_request or plan_request = any(correction_request_ids)) and fee is distinct from seen_fee_paise then
    raise exception 'Fee changed; review current fee' using errcode = 'P0409';
  end if;
  return public.set_fee_plan(target_academy, target_batch, new_fee_paise, from_day, plan_request);
end $$;
revoke all on function public.settle_fee_plan(uuid, uuid, bigint, bigint, date, uuid) from public, anon;
grant execute on function public.settle_fee_plan(uuid, uuid, bigint, bigint, date, uuid) to authenticated;
notify pgrst, 'reload schema';
