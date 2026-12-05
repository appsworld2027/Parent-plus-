-- CANDIDATE (V4 class day, S-38 T9): a report the COACH makes about a thread also opens a case for the independent support operator.
-- Same triage rules as before: the operator must be independent of the academy (never its owner or an assistant) and never the reporter.
-- Additive: replaces two functions; no table change. ROLLBACK: re-apply 202612010001_independent_support_triage.sql function bodies.
create or replace function public.list_parent_support_reports()
returns table (report_id uuid, academy_name text, reason text, created_at timestamptz, state text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not coach_private.is_parent_support_operator() then
    raise exception 'Support access required' using errcode = '42501';
  end if;
  return query
    select r.id, a.name, r.reason, r.created_at, coalesce(s.state, 'open')
    from public.family_thread_reports r
    join public.parent_coach_links l on l.id = r.link_id
    join public.academies a on a.id = l.academy_id
    left join coach_private.parent_support_states s on s.report_id = r.id
    where r.reporter in ('parent','coach') and s.state is distinct from 'resolved'
      and coach_private.can_triage_parent_report(l.academy_id, r.reporter_user)
    order by r.created_at, r.id
    limit 50;
end $$;

create or replace function public.advance_parent_support_report(target_report uuid, next_state text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  authorized_report uuid;
  current_state text;
begin
  if not coach_private.is_parent_support_operator() then
    raise exception 'Support access required' using errcode = '42501';
  end if;
  select r.id into authorized_report
    from public.family_thread_reports r
    join public.parent_coach_links l on l.id = r.link_id
    where r.id = target_report and r.reporter in ('parent','coach')
      and coach_private.can_triage_parent_report(l.academy_id, r.reporter_user)
    for update of r;
  if authorized_report is null then
    raise exception 'Report unavailable' using errcode = '42501';
  end if;
  select s.state into current_state from coach_private.parent_support_states s where s.report_id = authorized_report;
  if current_state is not null and current_state = next_state then return true; end if;
  if not coalesce((current_state is null and next_state = 'in_review')
    or (current_state = 'in_review' and next_state = 'resolved'), false) then
    raise exception 'Invalid triage transition' using errcode = '22023';
  end if;
  insert into coach_private.parent_support_states (report_id, state)
    values (authorized_report, next_state)
    on conflict (report_id) do update set state = excluded.state;
  insert into coach_private.parent_support_events (report_id, state, actor_id)
    values (authorized_report, next_state, auth.uid());
  return true;
end $$;

revoke all on function public.list_parent_support_reports(), public.advance_parent_support_report(uuid,text) from public, anon, authenticated;
grant execute on function public.list_parent_support_reports(), public.advance_parent_support_report(uuid,text) to authenticated;
