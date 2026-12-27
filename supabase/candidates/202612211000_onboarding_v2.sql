-- CANDIDATE (Onboarding v2, db lane, 21 Dec 2026; ONB-R13, R15, R26, D-ONB-13/14/15; C2, C9). NOT APPLIED to any project. The orchestrator applies it later, one change at a time, to parentplus-dev only.
-- APPLY ORDER: after 202611270022 (verified email gate), 202612051510 (academy_staff), 202612161010 (spaces) and 202612161020/1021 (coach invites). Additive and safe to run twice.
-- WHAT THIS ADDS
--   1. public.coach_onboarding (one row per user: step profile|academy|launchpad|done, updated_at) + RPCs coach_onboarding_get() and coach_onboarding_set(step).
--      SECURITY INVOKER: the table's own RLS (user_id = auth.uid()) is the guard, so only the owner can read or write. "done" is final; Back may move to an earlier step.
--   2. academies.discoverable (boolean, default false) and academies.area (text, optional, 2 to 60 chars; required while discoverable) + owner RPC academy_set_discovery(discoverable, area)
--      (SECURITY INVOKER; the existing own_academy policy is the guard) + academy_lookup(p_query) (SECURITY DEFINER, because academies rows are owner-only):
--      needs a verified, non-anonymous caller; fewer than 3 characters after trimming returns nothing and uses no allowance; only discoverable academies with an area, never the caller's own;
--      returns name and area ONLY (no id, owner, staff, child or contact data); the query is matched as plain text (no wildcards).
--      RATE LIMIT (choice documented): at most 10 lookups per caller in any 60 seconds, counted in public.academy_lookup_attempts (user id and time only, never the query text;
--      rows older than 1 day are purged on use). The 11th raises P0409 "Please slow down and try again in a minute" (the repo's calm stale/limit code, never 40001: PostgREST retries 40001 and hangs).
--      The figure 10 per 60 s is a first choice, Unknown until tuned with real use.
--   3. public.invite_preview(p_token) returns {status: valid|expired|used|wrong} and, ONLY when valid, academy_name and area. It reuses public.academy_invites (token hash, expiry, accepted, declined,
--      revoked, invited email); an unknown, revoked or someone-else's invite and the owner's own invite all read "wrong" (one answer, nothing to probe). A valid invite shows the academy even when it
--      is not discoverable: the invite link is the permission (D-ONB-15). Joining stays with the existing accept_coach_invite, which already keeps the coach's OWN academy (ensure_my_space) and adds
--      a coach grant plus academy_links row on the other academy (requirement 2.1-F1), so NO new member-join path is added. Invite tokens are 128-bit random; guessing is not practical.
--   4. public.coach_home_ready() is true when the caller has at least one live class or one live student in their own academy, or a live batch assigned through a coach grant on a linked academy.
-- NOT BUILT (needs a founder or PM decision, reported): "Link" on a lookup result. A lookup result carries no academy id on purpose, so the client cannot link from it; the safe route is a request the
--   academy owner approves (or an invite). Until decided, linking works through invite code or link only.
-- ROLLBACK: drop functions public.coach_onboarding_get, coach_onboarding_set, academy_set_discovery, academy_lookup, invite_preview, coach_home_ready; drop tables public.coach_onboarding,
--   public.academy_lookup_attempts; alter table public.academies drop constraint academies_discovery_needs_area, drop column discoverable, drop column area.

-- 1. Server-side onboarding step ------------------------------------------------------------------------------------------------------------
create table if not exists public.coach_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  step text not null check (step in ('profile','academy','launchpad','done')),
  updated_at timestamptz not null default now()
);
alter table public.coach_onboarding enable row level security;
revoke all on public.coach_onboarding from public, anon, authenticated;
grant select, insert, update on public.coach_onboarding to authenticated;
drop policy if exists coach_onboarding_owner on public.coach_onboarding;
create policy coach_onboarding_owner on public.coach_onboarding for all to authenticated
  using (coach_private.fb16_caller_ok() and user_id = (select auth.uid()))
  with check (coach_private.fb16_caller_ok() and user_id = (select auth.uid()));

create or replace function public.coach_onboarding_get() returns text language plpgsql stable security invoker set search_path = '' as $$
declare s text;
begin
  perform coach_private.fb16_require();
  select o.step into s from public.coach_onboarding o where o.user_id = auth.uid();
  return s;
end $$;

create or replace function public.coach_onboarding_set(p_step text) returns text language plpgsql volatile security invoker set search_path = '' as $$
declare s text;
begin
  perform coach_private.fb16_require();
  if p_step is null or p_step not in ('profile','academy','launchpad','done') then raise exception 'Unknown onboarding step' using errcode = '22023'; end if;
  insert into public.coach_onboarding(user_id, step, updated_at) values (auth.uid(), p_step, now())
    on conflict (user_id) do update set step = excluded.step, updated_at = now() where public.coach_onboarding.step <> 'done'
    returning step into s;
  if s is null then select o.step into s from public.coach_onboarding o where o.user_id = auth.uid(); end if; -- done is final: report it unchanged
  return s;
end $$;

-- 2. Academy discoverability and guarded lookup -----------------------------------------------------------------------------------------------
alter table public.academies add column if not exists discoverable boolean not null default false;
alter table public.academies add column if not exists area text;
do $$ begin
  if not exists (select 1 from pg_catalog.pg_constraint where conname = 'academies_discovery_needs_area' and conrelid = 'public.academies'::regclass) then
    alter table public.academies add constraint academies_discovery_needs_area
      check ((area is null or char_length(btrim(area)) between 2 and 60) and (not discoverable or area is not null));
  end if;
end $$;

create or replace function public.academy_set_discovery(p_discoverable boolean, p_area text default null) returns boolean language plpgsql volatile security invoker set search_path = '' as $$
declare a text := nullif(btrim(coalesce(p_area, '')), ''); n integer;
begin
  perform coach_private.fb16_require();
  if p_discoverable is null then raise exception 'Choose on or off' using errcode = '22023'; end if;
  if a is not null and char_length(a) not between 2 and 60 then raise exception 'Area must be 2 to 60 characters' using errcode = '22023'; end if;
  if p_discoverable and a is null then raise exception 'Add your area to be found by other coaches' using errcode = '22023'; end if;
  update public.academies set discoverable = p_discoverable, area = coalesce(a, area) where owner_id = auth.uid();
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Not available' using errcode = '42501'; end if;
  return p_discoverable;
end $$;

create table if not exists public.academy_lookup_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists academy_lookup_attempts_user_at on public.academy_lookup_attempts(user_id, at);
alter table public.academy_lookup_attempts enable row level security;
revoke all on public.academy_lookup_attempts from public, anon, authenticated;
-- No policies and no grants: only academy_lookup (SECURITY DEFINER) reads or writes it.

create or replace function public.academy_lookup(p_query text) returns table(name text, area text) language plpgsql volatile security definer set search_path = '' as $$
declare q text := btrim(coalesce(p_query, '')); used integer;
begin
  perform coach_private.fb16_require();
  if char_length(q) < 3 then return; end if; -- too short: nothing, and no allowance used
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 211000));
  delete from public.academy_lookup_attempts t where t.at < now() - interval '1 day';
  select count(*) into used from public.academy_lookup_attempts t where t.user_id = auth.uid() and t.at > now() - interval '60 seconds';
  if used >= 10 then raise exception 'Please slow down and try again in a minute' using errcode = 'P0409'; end if;
  insert into public.academy_lookup_attempts(user_id) values (auth.uid());
  return query select a.name, a.area from public.academies a
    where a.discoverable and a.area is not null and a.owner_id <> auth.uid() and pg_catalog.strpos(pg_catalog.lower(a.name), pg_catalog.lower(q)) > 0
    order by a.name limit 10;
end $$;

-- 3. Invite validation -------------------------------------------------------------------------------------------------------------------------
create or replace function public.invite_preview(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i public.academy_invites;
begin
  perform coach_private.fb16_require();
  select * into i from public.academy_invites x
    where x.token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  if i.id is null or i.revoked_at is not null or coach_private.owns_academy(i.academy_id) or not coach_private.fb16_invite_for_me(i.invited_email) then
    return pg_catalog.jsonb_build_object('status', 'wrong');
  end if;
  if i.accepted_at is not null or i.declined_at is not null then return pg_catalog.jsonb_build_object('status', 'used'); end if;
  if i.expires_at <= now() then return pg_catalog.jsonb_build_object('status', 'expired'); end if;
  return pg_catalog.jsonb_build_object('status', 'valid',
    'academy_name', (select a.name from public.academies a where a.id = i.academy_id),
    'area', (select a.area from public.academies a where a.id = i.academy_id));
end $$;

-- 4. Home gate -----------------------------------------------------------------------------------------------------------------------------------
create or replace function public.coach_home_ready() returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  return exists (select 1 from public.academies a join public.batches b on b.academy_id = a.id and b.archived_at is null where a.owner_id = auth.uid())
    or exists (select 1 from public.academies a join public.students s on s.academy_id = a.id and s.archived_at is null where a.owner_id = auth.uid())
    or exists (select 1 from public.academy_staff g join public.batches b on b.academy_id = g.academy_id and b.id = any (g.batch_ids) and b.archived_at is null
               where g.user_id = auth.uid() and g.role = 'coach' and g.revoked_at is null);
end $$;

do $$ declare f text; begin
  foreach f in array array['coach_onboarding_get()','coach_onboarding_set(text)','academy_set_discovery(boolean,text)','academy_lookup(text)','invite_preview(text)','coach_home_ready()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
