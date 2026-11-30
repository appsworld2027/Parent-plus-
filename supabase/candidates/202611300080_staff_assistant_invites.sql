-- CANDIDATE (Coach Plus G7 step 2: invite an assistant by link). Additive only; safe to run twice. Requires candidate 079.
-- A token is made on the server, shown once, and only its SHA-256 is stored. Every redeem failure raises the same message.
-- Validated on a disposable in-memory Postgres by tests/staff-assistant-invites-database.test.ts.
create table if not exists public.academy_assistant_invites (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  valid_days integer not null check (valid_days between 1 and 365),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users(id),
  revoked_at timestamptz,
  unique (id, academy_id),
  check (redeemed_at is null or revoked_at is null)
);
create index if not exists academy_assistant_invites_academy_idx on public.academy_assistant_invites(academy_id, created_at);
create table if not exists public.academy_assistant_invite_batches (
  invite_id uuid not null,
  academy_id uuid not null,
  batch_id uuid not null,
  primary key (invite_id, batch_id),
  foreign key (invite_id, academy_id) references public.academy_assistant_invites(id, academy_id),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
alter table public.academy_assistant_invites enable row level security;
alter table public.academy_assistant_invite_batches enable row level security;
revoke all on public.academy_assistant_invites, public.academy_assistant_invite_batches from public, anon, authenticated;
-- No client can read the token hash; the owner uses list_assistant_invites. No policies means no direct row access.

create or replace function public.create_assistant_invite(target_academy uuid, batch_ids uuid[], valid_days integer default 90)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare n integer; tok text; new_id uuid; exp timestamptz := now() + interval '7 days';
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 80));
  if valid_days is null or valid_days not between 1 and 365 then raise exception 'Choose 1 to 365 days' using errcode = '22023'; end if;
  if batch_ids is null then raise exception 'Choose 1 to 50 batches' using errcode = '22023'; end if;
  n := coalesce(pg_catalog.cardinality(batch_ids), 0);
  if n not between 1 and 50 or (select count(distinct b) from pg_catalog.unnest(batch_ids) b) <> n then raise exception 'Choose 1 to 50 different batches' using errcode = '22023'; end if;
  if (select count(*) from public.batches b where b.academy_id = target_academy and b.archived_at is null and b.id = any(batch_ids)) <> n then
    raise exception 'Choose batches of this academy that are not archived' using errcode = '22023';
  end if;
  if (select count(*) from public.academy_assistant_invites i where i.academy_id = target_academy and i.redeemed_at is null and i.revoked_at is null and i.expires_at > now()) >= 20 then
    raise exception 'Too many open invites; revoke some first' using errcode = '22023';
  end if;
  tok := pg_catalog.replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.academy_assistant_invites(academy_id, token_hash, valid_days, created_by, expires_at)
    values (target_academy, pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(tok, 'UTF8')), 'hex'), valid_days, auth.uid(), exp) returning id into new_id;
  insert into public.academy_assistant_invite_batches(invite_id, academy_id, batch_id) select new_id, target_academy, b from pg_catalog.unnest(batch_ids) b;
  return pg_catalog.jsonb_build_object('id', new_id, 'token', tok, 'expires_at', exp);
end $$;

create or replace function public.revoke_assistant_invite(target_invite uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare i public.academy_assistant_invites;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into i from public.academy_assistant_invites x where x.id = target_invite and coach_private.owns_academy(x.academy_id) for update;
  if i.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if i.redeemed_at is not null or i.revoked_at is not null then raise exception 'Invite is no longer open' using errcode = '22023'; end if;
  update public.academy_assistant_invites set revoked_at = now() where id = i.id;
  return true;
end $$;

create or replace function public.list_assistant_invites(target_academy uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select pg_catalog.jsonb_agg(r order by r->>'created_at' desc) from (
    select pg_catalog.jsonb_build_object('id', i.id, 'created_at', i.created_at, 'expires_at', i.expires_at, 'valid_days', i.valid_days,
      'status', case when i.redeemed_at is not null then 'redeemed' when i.revoked_at is not null then 'revoked' when i.expires_at <= now() then 'expired' else 'pending' end,
      'batches', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', b.id, 'name', b.name) order by b.name) from public.academy_assistant_invite_batches ib join public.batches b on b.id = ib.batch_id and b.academy_id = ib.academy_id where ib.invite_id = i.id), '[]'::jsonb)) r
    from public.academy_assistant_invites i where i.academy_id = target_academy order by i.created_at desc limit 50) q), '[]'::jsonb);
end $$;

create or replace function public.redeem_assistant_invite(invite_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.academy_assistant_invites; me uuid := auth.uid(); new_id uuid; kept uuid[]; academy_label text;
begin
  if me is null then raise exception 'Invite unavailable' using errcode = '42501'; end if;
  if invite_token is null or invite_token !~ '^[0-9a-f]{64}$' then raise exception 'Invite unavailable' using errcode = '42501'; end if;
  select * into i from public.academy_assistant_invites x where x.token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(invite_token, 'UTF8')), 'hex') for update;
  if i.id is null or i.redeemed_at is not null or i.revoked_at is not null or i.expires_at <= now() then raise exception 'Invite unavailable' using errcode = '42501'; end if;
  if not exists(select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null and u.deleted_at is null and coalesce(u.is_anonymous, false) = false and (u.banned_until is null or u.banned_until <= now())) then
    raise exception 'Invite unavailable' using errcode = '42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(i.academy_id::text, 79));
  if coach_private.owns_academy(i.academy_id) or exists(select 1 from public.academy_assistants a where a.academy_id = i.academy_id and a.user_id = me and a.revoked_at is null and a.expires_at > now()) then
    raise exception 'Invite unavailable' using errcode = '42501';
  end if;
  -- An expired grant that was never removed would block the unique active index: close it so the fresh invite can replace it.
  with closed as (update public.academy_assistants a set revoked_at = now() where a.academy_id = i.academy_id and a.user_id = me and a.revoked_at is null and a.expires_at <= now() returning a.id)
    insert into public.academy_assistant_log(academy_id, assistant_id, actor, action, detail) select i.academy_id, closed.id, me, 'revoked', pg_catalog.jsonb_build_object('why', 'expired grant replaced by invite') from closed;
  if (select count(*) from public.academy_assistants a where a.academy_id = i.academy_id and a.revoked_at is null and a.expires_at > now()) >= 20 then raise exception 'Invite unavailable' using errcode = '42501'; end if;
  select pg_catalog.array_agg(b.id) into kept from public.academy_assistant_invite_batches ib join public.batches b on b.id = ib.batch_id and b.academy_id = ib.academy_id and b.archived_at is null where ib.invite_id = i.id;
  if kept is null then raise exception 'Invite unavailable' using errcode = '42501'; end if;
  insert into public.academy_assistants(academy_id, user_id, granted_by, expires_at) values (i.academy_id, me, i.created_by, now() + pg_catalog.make_interval(days => i.valid_days)) returning id into new_id;
  insert into public.academy_assistant_batches(assistant_id, academy_id, batch_id) select new_id, i.academy_id, b from pg_catalog.unnest(kept) b;
  insert into public.academy_assistant_log(academy_id, assistant_id, actor, action, detail)
    values (i.academy_id, new_id, me, 'granted', pg_catalog.jsonb_build_object('via', 'invite', 'invite', i.id, 'batches', pg_catalog.cardinality(kept), 'days', i.valid_days));
  update public.academy_assistant_invites set redeemed_at = now(), redeemed_by = me where id = i.id;
  select a.name into academy_label from public.academies a where a.id = i.academy_id;
  return pg_catalog.jsonb_build_object('academy_name', academy_label);
end $$;

revoke all on function public.create_assistant_invite(uuid,uuid[],integer), public.revoke_assistant_invite(uuid), public.list_assistant_invites(uuid), public.redeem_assistant_invite(text) from public, anon;
grant execute on function public.create_assistant_invite(uuid,uuid[],integer), public.revoke_assistant_invite(uuid), public.list_assistant_invites(uuid), public.redeem_assistant_invite(text) to authenticated;
