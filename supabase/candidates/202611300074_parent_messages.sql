-- CANDIDATE (Coach Plus G5b: parent messages). Additive only. One thread per active coach-parent link (one child). In-app only: no provider, no delivery or read claims.
create or replace function coach_private.message_side(target_link uuid) returns text language sql stable security definer set search_path = '' as $$
  select case when coach_private.owns_academy(l.academy_id) then 'coach'
              when l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id) then 'parent' end
  from public.parent_coach_links l where l.id = target_link
$$;
revoke all on function coach_private.message_side(uuid) from public, anon;
grant execute on function coach_private.message_side(uuid) to authenticated;

create table if not exists public.family_messages (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.parent_coach_links(id),
  academy_id uuid not null references public.academies(id),
  sender text not null check (sender in ('coach','parent')),
  sender_user uuid not null references auth.users(id),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists family_messages_link_idx on public.family_messages(link_id, created_at desc);
create table if not exists public.family_thread_states (
  link_id uuid primary key references public.parent_coach_links(id),
  blocked_by text not null check (blocked_by in ('coach','parent')),
  blocked_at timestamptz not null default now()
);
create table if not exists public.family_thread_reports (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.parent_coach_links(id),
  reporter text not null check (reporter in ('coach','parent')),
  reporter_user uuid not null references auth.users(id),
  reason text not null check (char_length(btrim(reason)) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.family_messages enable row level security; alter table public.family_thread_states enable row level security; alter table public.family_thread_reports enable row level security;
revoke all on public.family_messages, public.family_thread_states, public.family_thread_reports from public, anon, authenticated;
grant select on public.family_messages, public.family_thread_states to authenticated; -- reports: no grant and no policy, nobody reads them through the app
drop policy if exists family_messages_read on public.family_messages;
create policy family_messages_read on public.family_messages for select to authenticated using (coach_private.message_side(link_id) is not null);
drop policy if exists family_thread_states_read on public.family_thread_states;
create policy family_thread_states_read on public.family_thread_states for select to authenticated using (coach_private.message_side(link_id) is not null);

create or replace function public.send_family_message(target_link uuid, body_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare side text; l record; b text := btrim(coalesce(body_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  side := coach_private.message_side(target_link); if side is null then raise exception 'Not available' using errcode = '42501'; end if;
  select id, academy_id, active into l from public.parent_coach_links where id = target_link for update;
  if not l.active then raise exception 'This connection has ended' using errcode = '22023'; end if;
  if exists (select 1 from public.family_thread_states where link_id = l.id) then raise exception 'This conversation is blocked' using errcode = '22023'; end if;
  if char_length(b) not between 1 and 1000 then raise exception 'Message must be 1 to 1000 characters' using errcode = '22023'; end if;
  if (select count(*) from public.family_messages where link_id = l.id and sender = side and created_at > now() - interval '1 hour') >= 60 then raise exception 'Too many messages this hour' using errcode = '22023'; end if;
  insert into public.family_messages(link_id, academy_id, sender, sender_user, body) values (l.id, l.academy_id, side, auth.uid(), b) returning id into new_id;
  return new_id;
end $$;

create or replace function public.block_family_thread(target_link uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare side text;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  side := coach_private.message_side(target_link); if side is null then raise exception 'Not available' using errcode = '42501'; end if;
  if exists (select 1 from public.family_thread_states where link_id = target_link and blocked_by <> side) then raise exception 'The other side already blocked this conversation' using errcode = '22023'; end if;
  insert into public.family_thread_states(link_id, blocked_by) values (target_link, side) on conflict (link_id) do nothing;
  return true;
end $$;

create or replace function public.unblock_family_thread(target_link uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare side text; n integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  side := coach_private.message_side(target_link); if side is null then raise exception 'Not available' using errcode = '42501'; end if;
  delete from public.family_thread_states where link_id = target_link and blocked_by = side; get diagnostics n = row_count;
  if n = 0 then raise exception 'Only the side that blocked can unblock' using errcode = '22023'; end if;
  return true;
end $$;

create or replace function public.report_family_thread(target_link uuid, reason_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare side text; r text := btrim(coalesce(reason_in, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  side := coach_private.message_side(target_link); if side is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(r) not between 1 and 300 then raise exception 'Reason must be 1 to 300 characters' using errcode = '22023'; end if;
  if (select count(*) from public.family_thread_reports where link_id = target_link and reporter = side and created_at > now() - interval '1 hour') >= 10 then raise exception 'Too many reports this hour' using errcode = '22023'; end if;
  insert into public.family_thread_reports(link_id, reporter, reporter_user, reason) values (target_link, side, auth.uid(), r);
  return true;
end $$;
revoke all on function public.send_family_message(uuid,text), public.block_family_thread(uuid), public.unblock_family_thread(uuid), public.report_family_thread(uuid,text) from public, anon;
grant execute on function public.send_family_message(uuid,text), public.block_family_thread(uuid), public.unblock_family_thread(uuid), public.report_family_thread(uuid,text) to authenticated;
