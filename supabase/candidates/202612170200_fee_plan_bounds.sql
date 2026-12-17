-- CANDIDATE (QA-DEF-6314 S3, QA-DEF-6325 S4 PROVISIONAL; 17 Dec 2026). ADDITIVE. NOT APPLIED to any hosted project: P125 applies on parentplus-dev only (C2/C8).
-- Replaces public.set_fee_plan (same signature, so grants are kept): (1) the monthly fee must be Rs 0.01 to Rs 1,00,000 (1 to 10,000,000 paise; the old upper bound was Rs 100 crore
-- and Rs 0 was allowed, which made the batch unbillable); (2) a second change for the SAME start day corrects that day's fee instead of failing with 23505.
-- Read back: select pg_get_functiondef('public.set_fee_plan(uuid,uuid,bigint,date,uuid)'::regprocedure) contains '10000000'; anon cannot execute.
-- ROLLBACK: alter table public.fee_plan_versions drop column correction_request_ids (after re-running the old definition); re-run the set_fee_plan definition from supabase/candidates/202612051400_money_v5.sql.
begin;
-- Correction requests are remembered so a late duplicate of an older request is refused (22023) instead of reverting the correction.
alter table public.fee_plan_versions add column if not exists correction_request_ids uuid[] not null default '{}';
create or replace function public.set_fee_plan(target_academy uuid, target_batch uuid, new_fee_paise bigint, from_day date, plan_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b public.batches; existing public.fee_plan_versions; next_version integer; local_day date; result uuid;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into b from public.batches where id = target_batch and academy_id = target_academy;
  if b.id is null then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  select * into existing from public.fee_plan_versions where request_id = plan_request or plan_request = any(correction_request_ids);
  if existing.id is not null then
    if existing.batch_id <> target_batch or existing.monthly_fee_paise is distinct from new_fee_paise or existing.effective_from is distinct from from_day then raise exception 'Request details changed' using errcode = '22023'; end if;
    return existing.id;
  end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  if plan_request is null or new_fee_paise is null or new_fee_paise not between 1 and 10000000 or from_day is null or from_day < date '2000-01-01' or from_day > date '2100-12-31' then
    raise exception 'Check the fee and the start date' using errcode = '22023';
  end if;
  if from_day < local_day then raise exception 'A fee change starts today or later; issued invoices keep their amount' using errcode = '22023'; end if;
  -- QA-DEF-6314: a second change for the same start day corrects that day's fee (invoices already issued keep their amount). The first request id is kept, so
  -- replaying it later changes nothing; the same fee again is a no-op that returns the existing row.
  select * into existing from public.fee_plan_versions where batch_id = target_batch and effective_from = from_day;
  if existing.id is not null then
    if existing.monthly_fee_paise <> new_fee_paise then
      update public.fee_plan_versions set monthly_fee_paise = new_fee_paise, correction_request_ids = array_append(correction_request_ids, plan_request) where id = existing.id;
      perform coach_private.sync_batch_fee(target_academy, target_batch);
    end if;
    return existing.id;
  end if;
  if not exists (select 1 from public.fee_plan_versions where batch_id = target_batch) then
    insert into public.fee_plan_versions(academy_id, batch_id, version, monthly_fee_paise, effective_from, created_by) values (target_academy, target_batch, 1, b.monthly_fee_paise, date '2000-01-01', auth.uid());
  end if;
  select coalesce(max(version), 0) + 1 into next_version from public.fee_plan_versions where batch_id = target_batch;
  insert into public.fee_plan_versions(academy_id, batch_id, version, monthly_fee_paise, effective_from, request_id, created_by)
    values (target_academy, target_batch, next_version, new_fee_paise, from_day, plan_request, auth.uid()) returning id into result;
  perform coach_private.sync_batch_fee(target_academy, target_batch);
  return result;
end $$;
commit;
