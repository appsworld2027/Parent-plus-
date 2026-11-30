-- CANDIDATE (Coach Plus G9 slice 1: academy's own holidays). Additive only. Coach-private. Nothing is cancelled by a holiday row.
create table if not exists public.academy_holidays (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  on_date date not null check (on_date between date '2000-01-01' and date '2100-12-31'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (academy_id, on_date)
);
alter table public.academy_holidays enable row level security;
revoke all on public.academy_holidays from public, anon, authenticated;
grant select on public.academy_holidays to authenticated;
drop policy if exists academy_holidays_read on public.academy_holidays;
create policy academy_holidays_read on public.academy_holidays for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.add_academy_holiday(target_academy uuid, on_in date, name_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare n text := btrim(coalesce(name_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 10));
  if on_in is null or on_in not between date '2000-01-01' and date '2100-12-31' then raise exception 'Choose a date between 2000 and 2100' using errcode = '22023'; end if;
  if char_length(n) not between 1 and 60 then raise exception 'Name must be 1 to 60 characters' using errcode = '22023'; end if;
  if exists (select 1 from public.academy_holidays where academy_id = target_academy and on_date = on_in) then raise exception 'Already a holiday' using errcode = '22023'; end if;
  if (select count(*) from public.academy_holidays where academy_id = target_academy) >= 100 then raise exception 'Too many holidays' using errcode = '22023'; end if;
  insert into public.academy_holidays(academy_id, on_date, name, created_by) values (target_academy, on_in, n, auth.uid()) returning id into new_id;
  return new_id;
end $$;

create or replace function public.remove_academy_holiday(target_holiday uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare h record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id into h from public.academy_holidays where id = target_holiday and coach_private.owns_academy(academy_id) for update;
  if h.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  delete from public.academy_holidays where id = h.id;
  return true;
end $$;
revoke all on function public.add_academy_holiday(uuid,date,text), public.remove_academy_holiday(uuid) from public, anon;
grant execute on function public.add_academy_holiday(uuid,date,text), public.remove_academy_holiday(uuid) to authenticated;
