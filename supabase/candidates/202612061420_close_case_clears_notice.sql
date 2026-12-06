-- QA-DEF-2504 (P102, 6 Dec 2026): Today kept "Urgent case SC-... needs you" after the case was closed, because
-- close_support_case (202611300076) never touched owner_notices (only mark_owner_notice_read sets read_at).
-- Additive: replaces the body of public.close_support_case(uuid,text) (same signature, same grants: authenticated only).
-- Closing a case now also marks its unread owner notices as read in the same transaction. Notices are kept (history).
-- One-off repair: notices of cases that are already closed are marked read (no rows are deleted).
-- Rollback: re-apply close_support_case from 202611300076 (the repaired read_at values can stay).
create or replace function public.close_support_case(target_case uuid, outcome_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare f record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into f from public.support_cases where id = target_case and coach_private.owns_academy(academy_id) for update;
  if f.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if outcome_in is null or outcome_in not in ('Resolved','Family informed','Referred on','No action needed') then raise exception 'Choose an outcome' using errcode = '22023'; end if;
  if f.status <> 'open' then raise exception 'Already closed' using errcode = '22023'; end if;
  update public.support_cases set status = 'closed', outcome = outcome_in, closed_at = now() where id = f.id;
  update public.owner_notices set read_at = now() where case_id = f.id and read_at is null;
  return true;
end $$;
revoke all on function public.close_support_case(uuid,text) from public, anon;
grant execute on function public.close_support_case(uuid,text) to authenticated;

update public.owner_notices n set read_at = now()
  from public.support_cases k where k.id = n.case_id and k.status <> 'open' and n.read_at is null;
