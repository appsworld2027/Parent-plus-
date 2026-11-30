-- CANDIDATE (Coach Plus G5a: follow-up queue). Additive only. Coach-private. An item closes only with a recorded outcome.
create table if not exists public.coach_followups (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  kind text not null default 'other' check (kind in ('fee','trial','makeup','parent','other')),
  student_id uuid,
  due_on date,
  status text not null default 'open' check (status in ('open','closed')),
  outcome text check (outcome is null or outcome in ('Paid, recorded','Parent replied','Done','No longer needed')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status = 'open' and outcome is null and closed_at is null) or (status = 'closed' and outcome is not null and closed_at is not null)),
  foreign key (student_id, academy_id) references public.students(id, academy_id)
);
create index if not exists coach_followups_academy_idx on public.coach_followups(academy_id, status, due_on);
alter table public.coach_followups enable row level security;
revoke all on public.coach_followups from public, anon, authenticated;
grant select on public.coach_followups to authenticated;
drop policy if exists coach_followups_read on public.coach_followups;
create policy coach_followups_read on public.coach_followups for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.add_followup(target_academy uuid, title_in text, kind_in text, student_in uuid, due_in date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t text := btrim(coalesce(title_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 7));
  if char_length(t) not between 1 and 120 then raise exception 'Title must be 1 to 120 characters' using errcode = '22023'; end if;
  if coalesce(kind_in, 'other') not in ('fee','trial','makeup','parent','other') then raise exception 'Unknown kind' using errcode = '22023'; end if;
  if student_in is not null and not exists (select 1 from public.students where id = student_in and academy_id = target_academy) then raise exception 'Student unavailable' using errcode = '42501'; end if;
  if (select count(*) from public.coach_followups where academy_id = target_academy and status = 'open') >= 200 then raise exception 'Too many open follow-ups; close some first' using errcode = '22023'; end if;
  insert into public.coach_followups(academy_id, title, kind, student_id, due_on, created_by) values (target_academy, t, coalesce(kind_in, 'other'), student_in, due_in, auth.uid()) returning id into new_id;
  return new_id;
end $$;

create or replace function public.close_followup(target_followup uuid, outcome_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare f record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into f from public.coach_followups where id = target_followup and coach_private.owns_academy(academy_id) for update;
  if f.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if outcome_in is null or outcome_in not in ('Paid, recorded','Parent replied','Done','No longer needed') then raise exception 'Choose an outcome' using errcode = '22023'; end if;
  if f.status <> 'open' then raise exception 'Already closed' using errcode = '22023'; end if;
  update public.coach_followups set status = 'closed', outcome = outcome_in, closed_at = now() where id = f.id;
  return true;
end $$;
revoke all on function public.add_followup(uuid,text,text,uuid,date), public.close_followup(uuid,text) from public, anon;
grant execute on function public.add_followup(uuid,text,text,uuid,date), public.close_followup(uuid,text) to authenticated;
