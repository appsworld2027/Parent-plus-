-- CANDIDATE (Coach Plus V6, invited coach: V6-SCR-10 to 14). Apply after 202612211000 and the coach invite candidates 202612161020/1021.
-- Additive: two tables and functions of their own; no existing table, row or function changes. accept_coach_invite is untouched.
--   v6_invite_state      what the holder of a link may see: valid, joined (by this account, unfinished), expired, used, revoked or wrong
--   v6_accept_invite     join the inviting academy without creating one for the coach, and remember where they are
--   v6_invited_step      verify, role, profile, classes, done (done is final)
--   v6_invited_classes   only the classes given to this coach: name, weekdays, sessions in the next 7 days, ages
--   v6_ask_role_change, v6_role_requests, v6_role_request_seen   "Ask the owner to change it"
-- Every function needs a signed-in, verified-email, non-anonymous caller and a secret token or ownership. Access is never given by e-mail address.
-- ROLLBACK: drop the seven functions, coach_private.v6_invite_row(text), tables public.coach_invited_path and public.coach_role_requests.

create table if not exists public.coach_invited_path (
  invite_id uuid primary key references public.academy_invites(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  step text not null default 'verify' check (step in ('verify','role','profile','classes','done')),
  suggested_name text check (length(suggested_name) <= 100),
  updated_at timestamptz not null default now()
);
create table if not exists public.coach_role_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id) on delete cascade,
  coach_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create unique index if not exists coach_role_requests_one_open on public.coach_role_requests(academy_id, coach_user_id) where seen_at is null;
alter table public.coach_invited_path enable row level security;
alter table public.coach_role_requests enable row level security;
revoke all on public.coach_invited_path, public.coach_role_requests from public, anon, authenticated;

create or replace function coach_private.v6_invite_row(p_token text) returns public.academy_invites language sql stable security definer set search_path = '' as $$
  select x.* from public.academy_invites x where x.token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;
revoke all on function coach_private.v6_invite_row(text) from public, anon, authenticated;

create or replace function public.v6_invite_state(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i public.academy_invites; p public.coach_invited_path; st text; out jsonb;
begin
  perform coach_private.fb16_require();
  i := coach_private.v6_invite_row(p_token);
  if i.id is null or coach_private.owns_academy(i.academy_id) then return pg_catalog.jsonb_build_object('status', 'wrong'); end if;
  if i.accepted_by = auth.uid() then
    select * into p from public.coach_invited_path x where x.invite_id = i.id and x.user_id = auth.uid();
    if p.invite_id is null or p.step = 'done' then return pg_catalog.jsonb_build_object('status', 'used'); end if;
    if not exists (select 1 from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.revoked_at is null) then
      return pg_catalog.jsonb_build_object('status', 'revoked');
    end if;
    st := 'joined';
  else
    if not coach_private.fb16_invite_for_me(i.invited_email) then return pg_catalog.jsonb_build_object('status', 'wrong'); end if;
    if i.accepted_at is not null or i.declined_at is not null then return pg_catalog.jsonb_build_object('status', 'used'); end if;
    if i.revoked_at is not null then return pg_catalog.jsonb_build_object('status', 'revoked'); end if;
    if i.expires_at <= now() then return pg_catalog.jsonb_build_object('status', 'expired'); end if;
    if i.batch_id is not null and not exists (select 1 from public.batches b where b.id = i.batch_id and b.academy_id = i.academy_id and b.archived_at is null) then
      return pg_catalog.jsonb_build_object('status', 'revoked');
    end if;
    st := 'valid';
  end if;
  select pg_catalog.jsonb_build_object('status', st, 'academy_name', a.name,
      'owner_name', (select r.display_name from public.profiles r where r.id = a.owner_id),
      'class_name', (select b.name from public.batches b where b.id = i.batch_id),
      -- The academy's main subject, so the screens before the coach's own profile wear the right colours.
      'subject', (select c.expertise[1] from public.coach_profile c where c.user_id = a.owner_id))
    into out from public.academies a where a.id = i.academy_id;
  if st = 'joined' then out := out || pg_catalog.jsonb_build_object('step', p.step, 'suggested_name', p.suggested_name); end if;
  return out;
end $$;

create or replace function public.v6_accept_invite(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.academy_invites; s public.academy_staff; at_step text; nm text;
begin
  perform coach_private.fb16_require();
  i := coach_private.v6_invite_row(p_token);
  -- One accept per invite even when two taps arrive together.
  perform 1 from public.academy_invites x where x.id = i.id for update;
  i := coach_private.v6_invite_row(p_token);
  if i.accepted_by = auth.uid() then
    select x.step into at_step from public.coach_invited_path x where x.invite_id = i.id and x.user_id = auth.uid();
    if at_step is null or not exists (select 1 from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.revoked_at is null) then
      raise exception 'Invite not available' using errcode = '42501';
    end if;
    return pg_catalog.jsonb_build_object('step', at_step);
  end if;
  -- The same checks accept_coach_invite makes. That function stays as it is: it also creates an academy for the coach (the earlier
  -- screens rely on it), and V6 says "You will not get a second workspace".
  if i.id is null or i.accepted_at is not null or i.declined_at is not null or i.revoked_at is not null or i.expires_at <= now()
     or coach_private.owns_academy(i.academy_id) or not coach_private.fb16_invite_for_me(i.invited_email)
     or (i.batch_id is not null and not exists (select 1 from public.batches b where b.id = i.batch_id and b.academy_id = i.academy_id and b.archived_at is null)) then
    raise exception 'Invite not available' using errcode = '42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(i.academy_id::text, 161020)); -- the 30-person limit
  select * into s from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.revoked_at is null;
  if (s.id is not null and s.role <> 'coach')
     or (s.id is null and (select count(*) from public.academy_staff g where g.academy_id = i.academy_id and g.revoked_at is null) >= 30) then
    raise exception 'Invite not available' using errcode = '42501';
  end if;
  nm := nullif(btrim(coalesce(i.proposed_profile->>'name', '')), '');
  insert into public.profiles(id, display_name) values (auth.uid(), coalesce(nm, 'Teacher')) on conflict (id) do nothing;
  if s.id is null then
    insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by)
      values (i.academy_id, auth.uid(), 'coach', case when i.batch_id is null then '{}'::uuid[] else array[i.batch_id] end, i.created_by);
  elsif i.batch_id is not null and not (i.batch_id = any (s.batch_ids)) then
    update public.academy_staff set batch_ids = pg_catalog.array_append(batch_ids, i.batch_id) where id = s.id;
  end if;
  update public.academy_invites set accepted_at = now(), accepted_by = auth.uid(), proposed_profile = null where id = i.id;
  insert into public.coach_invited_path(invite_id, user_id, suggested_name) values (i.id, auth.uid(), nm) on conflict (invite_id) do nothing;
  return pg_catalog.jsonb_build_object('step', 'verify');
end $$;

create or replace function public.v6_invited_step(p_token text, p_step text) returns text language plpgsql security definer set search_path = '' as $$
declare i public.academy_invites; now_at text;
begin
  perform coach_private.fb16_require();
  if p_step is null or p_step not in ('verify','role','profile','classes','done') then raise exception 'Unknown step' using errcode = '22023'; end if;
  i := coach_private.v6_invite_row(p_token);
  update public.coach_invited_path set step = case when step = 'done' then 'done' else p_step end,
      suggested_name = case when p_step = 'done' then null else suggested_name end, updated_at = now()
    where invite_id = i.id and user_id = auth.uid() returning step into now_at;
  if now_at is null then raise exception 'Invite not available' using errcode = '42501'; end if;
  return now_at;
end $$;

create or replace function public.v6_invited_classes(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i public.academy_invites; mine uuid[]; tz text;
begin
  perform coach_private.fb16_require();
  i := coach_private.v6_invite_row(p_token);
  if i.id is null or i.accepted_by is distinct from auth.uid() then return '[]'::jsonb; end if;
  select g.batch_ids into mine from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.role = 'coach' and g.revoked_at is null;
  select a.timezone into tz from public.academies a where a.id = i.academy_id;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'name', b.name,
      'days', coalesce((select pg_catalog.jsonb_agg(d.day order by d.day) from (select distinct extract(isodow from s.starts_at at time zone tz)::int as day
                from public.class_sessions s where s.batch_id = b.id and s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '7 days') d), '[]'::jsonb),
      'sessions', (select count(*)::int from public.class_sessions s where s.batch_id = b.id and s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '7 days'),
      'age_min', ages.lo, 'age_max', ages.hi) order by ages.lo nulls last, b.name)
    from public.batches b
    cross join lateral (select min(c.age_years)::int lo, max(c.age_years)::int hi from public.enrolments e join public.students c on c.id = e.student_id
      where e.batch_id = b.id and c.archived_at is null and (e.ends_on is null or e.ends_on >= current_date)) ages
    where b.academy_id = i.academy_id and b.archived_at is null and b.id = any (coalesce(mine, '{}'::uuid[]))), '[]'::jsonb);
end $$;

create or replace function public.v6_ask_role_change(p_token text) returns boolean language plpgsql security definer set search_path = '' as $$
declare i public.academy_invites;
begin
  perform coach_private.fb16_require();
  i := coach_private.v6_invite_row(p_token);
  if i.id is null or i.accepted_by is distinct from auth.uid()
     or not exists (select 1 from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.revoked_at is null) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  insert into public.coach_role_requests(academy_id, coach_user_id) values (i.academy_id, auth.uid()) on conflict (academy_id, coach_user_id) where seen_at is null do nothing;
  return true;
end $$;

create or replace function public.v6_role_requests(p_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if not coach_private.owns_academy(p_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', r.id, 'name', coalesce(p.display_name, 'A coach'), 'asked_at', r.created_at) order by r.created_at)
    from public.coach_role_requests r left join public.profiles p on p.id = r.coach_user_id where r.academy_id = p_academy and r.seen_at is null), '[]'::jsonb);
end $$;

create or replace function public.v6_role_request_seen(p_request uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform coach_private.fb16_require();
  update public.coach_role_requests set seen_at = now() where id = p_request and seen_at is null and coach_private.owns_academy(academy_id);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Not available' using errcode = '42501'; end if;
  return true;
end $$;

do $$ declare f text; begin
  foreach f in array array['v6_invite_state(text)','v6_accept_invite(text)','v6_invited_step(text,text)','v6_invited_classes(text)','v6_ask_role_change(text)','v6_role_requests(uuid)','v6_role_request_seen(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
