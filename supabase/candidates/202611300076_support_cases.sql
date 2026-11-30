-- CANDIDATE (Coach Plus G8: support cases). Additive only. Coach-private. A case closes only with a recorded outcome.
create table if not exists public.support_cases (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  category text not null check (category in ('fee','attendance','safety','conduct','other')),
  urgency text not null default 'normal' check (urgency in ('normal','urgent')),
  summary text not null check (char_length(btrim(summary)) between 1 and 300 and summary ~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]'),
  status text not null default 'open' check (status in ('open','closed')),
  outcome text check (outcome is null or outcome in ('Resolved','Family informed','Referred on','No action needed')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check ((status = 'open' and outcome is null and closed_at is null) or (status = 'closed' and outcome is not null and closed_at is not null))
);
create index if not exists support_cases_academy_idx on public.support_cases(academy_id, status, created_at);
alter table public.support_cases enable row level security;
revoke all on public.support_cases from public, anon, authenticated;
grant select on public.support_cases to authenticated;
drop policy if exists support_cases_read on public.support_cases;
create policy support_cases_read on public.support_cases for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.open_support_case(target_academy uuid, category_in text, urgency_in text, summary_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t text := btrim(coalesce(summary_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 8));
  if t !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' or char_length(t) not between 1 and 300 then raise exception 'Summary must be 1 to 300 characters' using errcode = '22023'; end if;
  if category_in is null or category_in not in ('fee','attendance','safety','conduct','other') then raise exception 'Unknown category' using errcode = '22023'; end if;
  if urgency_in is null or urgency_in not in ('normal','urgent') then raise exception 'Unknown urgency' using errcode = '22023'; end if;
  if (select count(*) from public.support_cases where academy_id = target_academy and status = 'open') >= 100 then raise exception 'Too many open cases; close some first' using errcode = '22023'; end if;
  insert into public.support_cases(academy_id, category, urgency, summary, created_by) values (target_academy, category_in, urgency_in, t, auth.uid()) returning id into new_id;
  return new_id;
end $$;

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
  return true;
end $$;
revoke all on function public.open_support_case(uuid,text,text,text), public.close_support_case(uuid,text) from public, anon;
grant execute on function public.open_support_case(uuid,text,text,text), public.close_support_case(uuid,text) to authenticated;
