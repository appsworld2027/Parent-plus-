-- Candidate 202612161100 (FB16 S3, CP-A5 / CP-B1): the lean coach profile (gender, expertise, phone, first class name, coarse location) and the data model for identity set up by someone else.
-- Scope: ONE new table public.coach_profile and ONE function public.save_coach_profile. No existing table, column or function is changed. Additive.
-- Privacy: owner-only RLS. A row set up by another user (set_up_by <> user_id, confirmed_at null) is readable only by the user who set it up and by its owner; it is "used privately until its owner
--   confirms" (founder, CP-B1). S4 owns the confirmation flow; this candidate only stores set_up_by and confirmed_at. Gender is M or F only (founder decision FB16); location is rounded to 2 decimals (about 1 km).
-- SECURITY: save_coach_profile is SECURITY INVOKER (no elevation), search_path = '', owner = auth.uid() (no user id parameter), so row-level security is the access rule. Like create_academy, it has no
--   email-verified gate (sign-up confirmation is off until launch, DEBT-21). Anon cannot use it. No SECURITY DEFINER is added.
-- Validated on a disposable PGlite database only (tests/v4plus/fb16-s3-coach-profile-db.test.ts). NOT APPLIED: P210 applies under C2/C8 after merge. Until applied, the app's setup still completes
--   (the client treats a missing function, PGRST202 or 42883, as non-blocking).
-- ROLLBACK: drop trigger coach_profile_guard on public.coach_profile; drop function public.coach_profile_guard(); drop function public.save_coach_profile(text,text[],text,text,numeric,numeric); drop table public.coach_profile; (the table holds only profile answers; nothing else depends on it).
begin;

create table if not exists public.coach_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  gender text not null check (gender in ('M','F')),
  expertise text[] not null default '{}' check (cardinality(expertise) <= 20),
  phone text check (phone is null or phone ~ '^[0-9]{10}$'),
  class_name text check (class_name is null or char_length(class_name) between 1 and 100),
  lat numeric(5,2) check (lat between -90 and 90),
  lng numeric(5,2) check (lng between -180 and 180),
  set_up_by uuid references auth.users(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.coach_profile enable row level security;
revoke all on public.coach_profile from public, anon;
grant select, insert, update on public.coach_profile to authenticated;

drop policy if exists coach_profile_read on public.coach_profile;
create policy coach_profile_read on public.coach_profile for select to authenticated using (user_id = auth.uid() or set_up_by = auth.uid());
drop policy if exists coach_profile_insert on public.coach_profile;
create policy coach_profile_insert on public.coach_profile for insert to authenticated with check (user_id = auth.uid() and (set_up_by is null or set_up_by = user_id));
drop policy if exists coach_profile_update on public.coach_profile;
create policy coach_profile_update on public.coach_profile for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- QA P216: a user must not rewrite who set a row up, nor self-confirm an identity set up by someone else, by a direct table update.
-- user_id and set_up_by are fixed after insert; confirmed_at changes only inside save_coach_profile (the owner saving their own profile = confirming it).
create or replace function public.coach_profile_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  new.user_id := old.user_id;
  new.set_up_by := old.set_up_by;
  if coalesce(current_setting('coach_profile.confirm', true), '') <> 'on' then new.confirmed_at := old.confirmed_at; end if;
  return new;
end;
$$;
drop trigger if exists coach_profile_guard on public.coach_profile;
create trigger coach_profile_guard before update on public.coach_profile for each row execute function public.coach_profile_guard();

create or replace function public.save_coach_profile(p_gender text, p_expertise text[], p_phone text, p_class_name text, p_lat numeric, p_lng numeric)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if p_gender is null or p_gender not in ('M','F') then raise exception 'Choose M or F' using errcode = '22023'; end if;
  perform set_config('coach_profile.confirm', 'on', true);
  insert into public.coach_profile(user_id, gender, expertise, phone, class_name, lat, lng, confirmed_at)
  values (auth.uid(), p_gender, coalesce((select array_agg(distinct x order by x) from unnest(p_expertise) x where x ~ '^[a-z_]{1,40}$'), '{}'), nullif(p_phone, ''), nullif(btrim(p_class_name), ''), round(p_lat, 2), round(p_lng, 2), now())
  on conflict (user_id) do update set gender = excluded.gender, expertise = excluded.expertise, phone = excluded.phone, class_name = excluded.class_name,
    lat = coalesce(excluded.lat, public.coach_profile.lat), lng = coalesce(excluded.lng, public.coach_profile.lng),
    confirmed_at = coalesce(public.coach_profile.confirmed_at, now()), updated_at = now();
  perform set_config('coach_profile.confirm', 'off', true);
end;
$$;
revoke all on function public.save_coach_profile(text,text[],text,text,numeric,numeric) from public, anon;
grant execute on function public.save_coach_profile(text,text[],text,text,numeric,numeric) to authenticated;

commit;
