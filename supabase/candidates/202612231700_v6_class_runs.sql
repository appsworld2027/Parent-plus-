-- CANDIDATE (P274, V6 lane W3; V6-ACT-40 and V6-ACT-41). APPLIED to parentplus-dev 23 Dec 2026 by P125. Follow-up: 202612231710.
-- APPLY ORDER: after 202612171200_staff_coach_access (coach_private.staff_can_write_feedback).
-- WHY: Today shows "Class in progress" and "Class completed" from facts. class_sessions holds only the planned hours, so the
--   moment a coach starts or ends a class has nowhere to live.
-- WHAT (additive): table public.class_runs (one row per class date, no child data) and two functions. Owner, Admin and the Coach
--   assigned to that batch may read and use them; nobody writes the table directly.
-- ROLLBACK: drop function public.start_class(uuid); drop function public.end_class(uuid); drop function coach_private.class_run_session(uuid);
--   drop table public.class_runs;
create table if not exists public.class_runs (
  session_id uuid primary key,
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz check (ended_at >= started_at),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id) on delete cascade
);
create index if not exists class_runs_academy_started on public.class_runs (academy_id, started_at desc);
alter table public.class_runs enable row level security;
revoke all on public.class_runs from public, anon, authenticated;
grant select on public.class_runs to authenticated;
drop policy if exists class_runs_read on public.class_runs;
create policy class_runs_read on public.class_runs for select to authenticated
  using (coach_private.staff_can_write_feedback(academy_id, batch_id));

-- The class the caller may run, or a refusal. A date far from now is refused so a stray tap cannot put another day "in progress".
create or replace function coach_private.class_run_session(target_session uuid) returns public.class_sessions
language plpgsql stable security definer set search_path = '' as $$
declare c public.class_sessions;
begin
  select * into c from public.class_sessions where id = target_session;
  if auth.uid() is null or c.id is null or not coach_private.staff_can_write_feedback(c.academy_id, c.batch_id) then
    raise exception 'Class unavailable' using errcode = '42501';
  end if;
  if c.status = 'cancelled' then raise exception 'This class was cancelled' using errcode = 'P0409'; end if;
  if now() < c.starts_at - interval '12 hours' or now() > c.ends_at + interval '12 hours' then
    raise exception 'This class is not on today' using errcode = 'P0409';
  end if;
  return c;
end $$;
revoke all on function coach_private.class_run_session(uuid) from public, anon, authenticated;

create or replace function public.start_class(target_session uuid) returns public.class_runs
language plpgsql security definer set search_path = '' as $$
declare c public.class_sessions; r public.class_runs;
begin
  c := coach_private.class_run_session(target_session);
  insert into public.class_runs(session_id, academy_id, batch_id) values (c.id, c.academy_id, c.batch_id) on conflict (session_id) do nothing;
  select * into r from public.class_runs where session_id = c.id;
  return r;
end $$;

-- A class that ran to its timetable can be ended without Start having been tapped.
create or replace function public.end_class(target_session uuid) returns public.class_runs
language plpgsql security definer set search_path = '' as $$
declare c public.class_sessions; r public.class_runs;
begin
  c := coach_private.class_run_session(target_session);
  insert into public.class_runs(session_id, academy_id, batch_id, started_at, ended_at) values (c.id, c.academy_id, c.batch_id, least(c.starts_at, now()), now())
    on conflict (session_id) do update set ended_at = coalesce(public.class_runs.ended_at, excluded.ended_at);
  select * into r from public.class_runs where session_id = c.id;
  return r;
end $$;

revoke all on function public.start_class(uuid), public.end_class(uuid) from public, anon;
grant execute on function public.start_class(uuid), public.end_class(uuid) to authenticated;
