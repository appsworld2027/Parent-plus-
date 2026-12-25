-- Coach Plus V6 "Link another academy" (V6-ACT-25). A coach asks from a search result; the academy's owner approves or declines.
--   Nothing is joined until the owner approves. An approved coach is added with no class, so no child is visible until the owner gives one.
--   The coach sends back only the name and area the search showed; no id, owner, staff or address is ever returned to a searcher.
--   One open request per coach and academy; 5 requests a day; 30 days before asking the same academy again after a "no".
-- Needs 202612161020_fb16_links_invites and 202612211000_onboarding_v2. Additive: one table and four functions; no existing object changes.
-- ROLLBACK: drop functions public.request_academy_link, public.my_academy_link_requests, public.list_academy_link_requests, public.decide_academy_link_request; drop table public.academy_link_requests.

create table if not exists public.academy_link_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  coach_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users(id),
  check (status = 'pending' or decided_at is not null)
);
create unique index if not exists academy_link_requests_one_open on public.academy_link_requests(academy_id, coach_user_id) where status = 'pending';
create index if not exists academy_link_requests_coach_idx on public.academy_link_requests(coach_user_id, created_at);
alter table public.academy_link_requests enable row level security;
revoke all on public.academy_link_requests from public, anon, authenticated;
-- No policies and no grants: the functions below are the only way in.

create or replace function public.request_academy_link(p_name text, p_area text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare wanted uuid[]; target uuid;
begin
  perform coach_private.fb16_require();
  -- The same rule as the search: only an academy that chose to be found, with the name and area as shown, never your own.
  select pg_catalog.array_agg(a.id) into wanted from public.academies a
    where a.discoverable and a.area is not null and a.owner_id <> auth.uid()
      and pg_catalog.btrim(pg_catalog.regexp_replace(a.name, '\s+', ' ', 'g')) = p_name and pg_catalog.btrim(pg_catalog.regexp_replace(a.area, '\s+', ' ', 'g')) = p_area;
  -- Two academies that look the same cannot be told apart here: those need an invite.
  if wanted is null or pg_catalog.cardinality(wanted) <> 1 then raise exception 'Not available' using errcode = '42501'; end if;
  target := wanted[1];
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 231310));
  if exists (select 1 from public.academy_staff g where g.academy_id = target and g.user_id = auth.uid() and g.revoked_at is null) then return 'linked'; end if;
  if exists (select 1 from public.academy_link_requests r where r.academy_id = target and r.coach_user_id = auth.uid() and r.status = 'pending') then return 'requested'; end if;
  if exists (select 1 from public.academy_link_requests r where r.academy_id = target and r.coach_user_id = auth.uid() and r.status = 'declined' and r.decided_at > now() - interval '30 days')
    or (select count(*) from public.academy_link_requests r where r.coach_user_id = auth.uid() and r.created_at > now() - interval '1 day') >= 5 then
    raise exception 'Please try again later' using errcode = 'P0409';
  end if;
  insert into public.academy_link_requests(academy_id, coach_user_id) values (target, auth.uid());
  return 'requested';
end $$;

create or replace function public.my_academy_link_requests() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not coach_private.fb16_caller_ok() then return '[]'::jsonb; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('academy_name', a.name, 'area', a.area) order by r.created_at)
    from public.academy_link_requests r join public.academies a on a.id = r.academy_id where r.coach_user_id = auth.uid() and r.status = 'pending'), '[]'::jsonb);
end $$;

create or replace function public.list_academy_link_requests(target_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', r.id, 'coach_name', coalesce(p.display_name, 'A coach'), 'requested_at', r.created_at) order by r.created_at)
    from public.academy_link_requests r left join public.profiles p on p.id = r.coach_user_id where r.academy_id = target_academy and r.status = 'pending'), '[]'::jsonb);
end $$;

create or replace function public.decide_academy_link_request(target_request uuid, p_approve boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare r public.academy_link_requests;
begin
  perform coach_private.fb16_require();
  if p_approve is null then raise exception 'Choose approve or decline' using errcode = '22023'; end if;
  select * into r from public.academy_link_requests x where x.id = target_request and coach_private.owns_academy(x.academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'pending' then raise exception 'This request is already answered' using errcode = '22023'; end if;
  if p_approve and not exists (select 1 from public.academy_staff g where g.academy_id = r.academy_id and g.user_id = r.coach_user_id and g.revoked_at is null) then
    -- Every coach has one academy of their own; joining before it exists would skip their set-up.
    if not exists (select 1 from public.academies a where a.owner_id = r.coach_user_id) then raise exception 'They have not finished setting up yet. Try again later.' using errcode = 'P0409'; end if;
    if (select count(*) from public.academy_staff g where g.academy_id = r.academy_id and g.revoked_at is null) >= 30 then raise exception 'Your team is full' using errcode = 'P0409'; end if;
    insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by) values (r.academy_id, r.coach_user_id, 'coach', '{}'::uuid[], auth.uid());
  end if;
  update public.academy_link_requests set status = case when p_approve then 'approved' else 'declined' end, decided_at = now(), decided_by = auth.uid() where id = r.id;
  return true;
end $$;

do $$ declare f text; begin
  foreach f in array array['request_academy_link(text,text)','my_academy_link_requests()','list_academy_link_requests(uuid)','decide_academy_link_request(uuid,boolean)'] loop
    execute pg_catalog.format('revoke all on function public.%s from public, anon', f); execute pg_catalog.format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
