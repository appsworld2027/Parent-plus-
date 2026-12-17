-- CANDIDATE (FB16 S4b, D1, D6, A5 #6, B1): academy links and coach invites (with or without a class). Additive only; safe to run twice.
-- Apply after 202611270022 (verified email gate), 202612051510 (academy_staff) and 202612161010 (spaces). Never applied by the build lane.
-- Standing rule (S4-DESIGN section 3): every SECURITY DEFINER function here first requires a signed-in, verified-email, non-anonymous caller.
-- academy_staff stays the access grant; academy_links is the "this coach teaches here" record. A trigger keeps the two in step for every path
-- (invite accept, the older grant_staff_role, revoke_staff_role). Existing active coach grants are backfilled as links confirmed by the owner (they granted it).
-- proposed_profile (third-party personal data, B1) is nulled on decline, revoke and accept at once; on expiry it is purged LAZILY (at the owner's next list_coach_invites; an expired invite can no longer be previewed or accepted, so nobody can read it meanwhile). Invites last 14 days; tokens are stored as SHA-256 only.
-- ROLLBACK: drop trigger academy_staff_sync_link on public.academy_staff; drop functions create_coach_invite, preview_coach_invite, accept_coach_invite,
-- decline_coach_invite, revoke_coach_invite, list_coach_invites, end_academy_link, my_academy_links (public) and coach_private.fb16_require, fb16_caller_ok,
-- fb16_profile_ok, sync_coach_link; drop tables public.academy_invites, public.academy_links. No existing table is changed.

create or replace function coach_private.fb16_caller_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and coach_private.caller_email_verified()
    and not exists (select 1 from auth.users u where u.id = auth.uid() and coalesce(u.is_anonymous, false));
$$;
revoke all on function coach_private.fb16_caller_ok() from public, anon;
grant execute on function coach_private.fb16_caller_ok() to authenticated;
create or replace function coach_private.fb16_require() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.fb16_caller_ok() then raise exception 'Not available' using errcode = '42501'; end if;
end $$;
revoke all on function coach_private.fb16_require() from public, anon;
grant execute on function coach_private.fb16_require() to authenticated;

-- An invite made for an email works only for the account with that email; one made without an email is a bearer link (QA #601).
create or replace function coach_private.fb16_invite_for_me(invited text) returns boolean language sql stable security definer set search_path = '' as $$
  select invited is null or exists (select 1 from auth.users u where u.id = auth.uid() and lower(u.email) = invited);
$$;
revoke all on function coach_private.fb16_invite_for_me(text) from public, anon, authenticated;

-- The lean profile an owner may propose for a coach (CP-B1): name, gender M or F, expertise list, phone. Nothing else.
create or replace function coach_private.fb16_profile_ok(p jsonb) returns boolean language sql immutable set search_path = '' as $$
  select p is null or coalesce(
    jsonb_typeof(p) = 'object'
    and not exists (select 1 from jsonb_object_keys(p) k where k not in ('name','gender','expertise','phone'))
    and jsonb_typeof(p->'name') = 'string' and length(btrim(p->>'name')) between 1 and 100
    and (not p ? 'gender' or p->>'gender' in ('M','F'))
    and (not p ? 'phone' or (jsonb_typeof(p->'phone') = 'string' and length(p->>'phone') <= 30))
    and (not p ? 'expertise' or (jsonb_typeof(p->'expertise') = 'array' and jsonb_array_length(p->'expertise') <= 10
         and not exists (select 1 from jsonb_array_elements(p->'expertise') e where jsonb_typeof(e) <> 'string' or length(e #>> '{}') not between 1 and 60))),
    false); -- a missing name or a JSON null makes a test NULL; NULL must mean refused, not accepted (QA #601)
$$;

create table if not exists public.academy_links (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  coach_user_id uuid not null references auth.users(id),
  coach_space_id uuid references public.academies(id),
  status text not null default 'active' check (status in ('active','ended')),
  confirmed_by_owner_at timestamptz,
  show_academy_on_page boolean not null default false,
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check (status = 'active' or ended_at is not null)
);
create unique index if not exists academy_links_one_active on public.academy_links(academy_id, coach_user_id) where status = 'active';
create index if not exists academy_links_coach_idx on public.academy_links(coach_user_id);
alter table public.academy_links enable row level security;
revoke all on public.academy_links from public, anon, authenticated;
grant select on public.academy_links to authenticated;
drop policy if exists academy_links_read on public.academy_links;
create policy academy_links_read on public.academy_links for select to authenticated
  using (coach_private.fb16_caller_ok() and (coach_private.owns_academy(academy_id) or coach_user_id = auth.uid()));

create table if not exists public.academy_invites (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_email text check (length(invited_email) <= 320),
  batch_id uuid,
  proposed_profile jsonb check (coach_private.fb16_profile_ok(proposed_profile)),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  accepted_at timestamptz, accepted_by uuid references auth.users(id),
  declined_at timestamptz, revoked_at timestamptz,
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
create index if not exists academy_invites_academy_idx on public.academy_invites(academy_id, created_at);
alter table public.academy_invites enable row level security;
revoke all on public.academy_invites from public, anon, authenticated;
-- No policies: no direct row access; the owner uses list_coach_invites, the invitee holds the token.

-- Keep links in step with the grant, whichever path changed it.
create or replace function coach_private.sync_coach_link() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role <> 'coach' then return new; end if;
  if new.revoked_at is null then
    insert into public.academy_links(academy_id, coach_user_id, coach_space_id, status, confirmed_by_owner_at)
      values (new.academy_id, new.user_id, (select a.id from public.academies a where a.owner_id = new.user_id), 'active', now())
      on conflict (academy_id, coach_user_id) where status = 'active' do nothing;
  else
    update public.academy_links set status = 'ended', ended_at = now() where academy_id = new.academy_id and coach_user_id = new.user_id and status = 'active';
  end if;
  return new;
end $$;
revoke all on function coach_private.sync_coach_link() from public, anon, authenticated;
drop trigger if exists academy_staff_sync_link on public.academy_staff;
create trigger academy_staff_sync_link after insert or update of revoked_at on public.academy_staff for each row execute function coach_private.sync_coach_link();

-- Backfill: every active coach grant becomes an active link, confirmed by the owner when they granted it. Nothing is deleted or edited.
insert into public.academy_links(academy_id, coach_user_id, coach_space_id, status, confirmed_by_owner_at)
  select s.academy_id, s.user_id, (select a.id from public.academies a where a.owner_id = s.user_id), 'active', s.granted_at
  from public.academy_staff s where s.role = 'coach' and s.revoked_at is null
  on conflict (academy_id, coach_user_id) where status = 'active' do nothing;

create or replace function public.create_coach_invite(target_academy uuid, batch_id_in uuid default null, profile_in jsonb default null, email_in text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare tok text; new_id uuid; exp timestamptz := now() + interval '14 days'; em text := nullif(lower(btrim(coalesce(email_in, ''))), '');
begin
  perform coach_private.fb16_require();
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 161020));
  if not coach_private.fb16_profile_ok(profile_in) then raise exception 'Invalid profile' using errcode = '22023'; end if;
  if em is not null and (length(em) > 320 or em !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$') then raise exception 'Enter a valid email address' using errcode = '22023'; end if;
  if batch_id_in is not null and not exists (select 1 from public.batches b where b.id = batch_id_in and b.academy_id = target_academy and b.archived_at is null) then
    raise exception 'Choose a batch of this academy that is not archived' using errcode = '22023';
  end if;
  if (select count(*) from public.academy_invites i where i.academy_id = target_academy and i.accepted_at is null and i.declined_at is null and i.revoked_at is null and i.expires_at > now()) >= 20 then
    raise exception 'Too many open invites; revoke some first' using errcode = '22023';
  end if;
  tok := pg_catalog.replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.academy_invites(academy_id, token_hash, invited_email, batch_id, proposed_profile, created_by, expires_at)
    values (target_academy, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(tok, 'UTF8')), 'hex'), em, batch_id_in, profile_in, auth.uid(), exp) returning id into new_id;
  return pg_catalog.jsonb_build_object('id', new_id, 'token', tok, 'expires_at', exp);
end $$;

-- What the invitee sees before accepting. Every failure is the same message.
create or replace function public.preview_coach_invite(invite_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i public.academy_invites;
begin
  perform coach_private.fb16_require();
  select * into i from public.academy_invites x where x.token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(invite_token, ''), 'UTF8')), 'hex')
    and x.accepted_at is null and x.declined_at is null and x.revoked_at is null and x.expires_at > now();
  if i.id is null or coach_private.owns_academy(i.academy_id) or not coach_private.fb16_invite_for_me(i.invited_email) then raise exception 'Invite not available' using errcode = '42501'; end if;
  return pg_catalog.jsonb_build_object('academy_name', (select a.name from public.academies a where a.id = i.academy_id),
    'class_name', (select b.name from public.batches b where b.id = i.batch_id), 'profile', i.proposed_profile, 'expires_at', i.expires_at);
end $$;

create or replace function public.accept_coach_invite(invite_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.academy_invites; s public.academy_staff; prof jsonb; own public.academies;
begin
  perform coach_private.fb16_require();
  select * into i from public.academy_invites x where x.token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(invite_token, ''), 'UTF8')), 'hex')
    and x.accepted_at is null and x.declined_at is null and x.revoked_at is null and x.expires_at > now() for update;
  if i.id is null or coach_private.owns_academy(i.academy_id) or not coach_private.fb16_invite_for_me(i.invited_email) then raise exception 'Invite not available' using errcode = '42501'; end if;
  -- Class-access re-check (P232): an invite for a class that was archived or merged after it was sent grants nothing.
  if i.batch_id is not null and not exists (select 1 from public.batches b where b.id = i.batch_id and b.academy_id = i.academy_id and b.archived_at is null) then raise exception 'Invite not available' using errcode = '42501'; end if;
  select * into s from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.revoked_at is null;
  if s.id is not null and s.role <> 'coach' then raise exception 'Invite not available' using errcode = '42501'; end if;
  if s.id is null and (select count(*) from public.academy_staff g where g.academy_id = i.academy_id and g.revoked_at is null) >= 30 then raise exception 'Invite not available' using errcode = '42501'; end if;
  prof := i.proposed_profile;
  own := public.ensure_my_space(null, prof->>'name');
  if s.id is null then
    insert into public.academy_staff(academy_id, user_id, role, batch_ids, granted_by)
      values (i.academy_id, auth.uid(), 'coach', case when i.batch_id is null then '{}'::uuid[] else array[i.batch_id] end, i.created_by);
  elsif i.batch_id is not null and not (i.batch_id = any (s.batch_ids)) then
    update public.academy_staff set batch_ids = pg_catalog.array_append(batch_ids, i.batch_id) where id = s.id;
  end if;
  update public.academy_links set coach_space_id = own.id where academy_id = i.academy_id and coach_user_id = auth.uid() and status = 'active' and coach_space_id is null;
  update public.academy_invites set accepted_at = now(), accepted_by = auth.uid(), proposed_profile = null where id = i.id;
  return pg_catalog.jsonb_build_object('academy_id', i.academy_id, 'academy_name', (select a.name from public.academies a where a.id = i.academy_id), 'class_id', i.batch_id, 'profile', prof);
end $$;

create or replace function public.decline_coach_invite(invite_token text) returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform coach_private.fb16_require();
  update public.academy_invites set declined_at = now(), proposed_profile = null
    where token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(coalesce(invite_token, ''), 'UTF8')), 'hex')
      and accepted_at is null and declined_at is null and revoked_at is null and expires_at > now() and not coach_private.owns_academy(academy_id) and coach_private.fb16_invite_for_me(invited_email);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Invite not available' using errcode = '42501'; end if;
  return true;
end $$;

create or replace function public.revoke_coach_invite(target_invite uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare i public.academy_invites;
begin
  perform coach_private.fb16_require();
  select * into i from public.academy_invites x where x.id = target_invite and coach_private.owns_academy(x.academy_id) for update;
  if i.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if i.accepted_at is not null or i.declined_at is not null or i.revoked_at is not null then raise exception 'Invite is no longer open' using errcode = '22023'; end if;
  update public.academy_invites set revoked_at = now(), proposed_profile = null where id = i.id;
  return true;
end $$;

-- VOLATILE on purpose (it purges expired profiles): the client calls it as a POST RPC.
create or replace function public.list_coach_invites(target_academy uuid) returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  update public.academy_invites set proposed_profile = null where academy_id = target_academy and proposed_profile is not null and expires_at <= now();
  return coalesce((select pg_catalog.jsonb_agg(r order by r->>'created_at' desc) from (
    select pg_catalog.jsonb_build_object('id', i.id, 'created_at', i.created_at, 'expires_at', i.expires_at, 'email', i.invited_email, 'profile', i.proposed_profile,
      'class_name', (select b.name from public.batches b where b.id = i.batch_id),
      'status', case when i.accepted_at is not null then 'accepted' when i.declined_at is not null then 'declined' when i.revoked_at is not null then 'revoked' when i.expires_at <= now() then 'expired' else 'pending' end) r
    from public.academy_invites i where i.academy_id = target_academy order by i.created_at desc limit 50) q), '[]'::jsonb);
end $$;

-- Either side may end a link; it revokes the coach grant (the trigger ends the link too).
create or replace function public.end_academy_link(target_link uuid) returns boolean language plpgsql security definer set search_path = '' as $$
declare l public.academy_links;
begin
  perform coach_private.fb16_require();
  select * into l from public.academy_links x where x.id = target_link and x.status = 'active' and (coach_private.owns_academy(x.academy_id) or x.coach_user_id = auth.uid()) for update;
  if l.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  update public.academy_staff set revoked_at = now() where academy_id = l.academy_id and user_id = l.coach_user_id and role = 'coach' and revoked_at is null;
  update public.academy_links set status = 'ended', ended_at = now() where id = l.id and status = 'active';
  return true;
end $$;

create or replace function public.my_academy_links() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not coach_private.fb16_caller_ok() then return '[]'::jsonb; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', l.id, 'academy_name', a.name, 'status', l.status, 'show_academy_on_page', l.show_academy_on_page, 'confirmed_by_owner_at', l.confirmed_by_owner_at) order by l.created_at desc)
    from public.academy_links l join public.academies a on a.id = l.academy_id where l.coach_user_id = auth.uid()), '[]'::jsonb);
end $$;

do $$ declare f text; begin
  foreach f in array array['create_coach_invite(uuid,uuid,jsonb,text)','preview_coach_invite(text)','accept_coach_invite(text)','decline_coach_invite(text)','revoke_coach_invite(uuid)','list_coach_invites(uuid)','end_academy_link(uuid)','my_academy_links()'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
