-- Disposable validation candidate. Requires verified-email gate, parent messages (074),
-- and assistant permissions (079). This does not enroll any support operator.
create table if not exists coach_private.parent_support_operators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists coach_private.parent_support_states (
  report_id uuid primary key references public.family_thread_reports(id),
  state text not null check (state in ('in_review', 'resolved'))
);
create table if not exists coach_private.parent_support_events (
  report_id uuid not null references public.family_thread_reports(id),
  state text not null check (state in ('in_review', 'resolved')),
  -- Keep the audit identifier without requiring the auth account to remain active.
  actor_id uuid not null,
  recorded_at timestamptz not null default statement_timestamp(),
  primary key (report_id, state)
);
revoke all on coach_private.parent_support_operators, coach_private.parent_support_states,
  coach_private.parent_support_events from public, anon, authenticated;

create or replace function coach_private.is_parent_support_operator()
returns boolean language sql stable security definer set search_path = '' as $$
  select coach_private.caller_email_verified()
    and exists (
      select 1 from coach_private.parent_support_operators o where o.user_id = auth.uid()
    );
$$;

create or replace function coach_private.can_triage_parent_report(academy uuid, reporter uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coach_private.is_parent_support_operator() and reporter <> auth.uid()
    and not coach_private.owns_academy(academy)
    and not exists (
      select 1 from public.academy_assistants a
      where a.academy_id = academy and a.user_id = auth.uid()
        and a.revoked_at is null and a.expires_at > now()
    );
$$;
revoke all on function coach_private.is_parent_support_operator(),
  coach_private.can_triage_parent_report(uuid,uuid) from public, anon, authenticated;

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
    where r.reporter = 'parent' and s.state is distinct from 'resolved'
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
    where r.id = target_report and r.reporter = 'parent'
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

revoke all on function public.list_parent_support_reports(),
  public.advance_parent_support_report(uuid,text) from public, anon, authenticated;
grant execute on function public.list_parent_support_reports(),
  public.advance_parent_support_report(uuid,text) to authenticated;
