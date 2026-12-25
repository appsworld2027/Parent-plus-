-- CANDIDATE (P278, V6 lane W5; review of #741: the owner must be able to see and send an invited coach's saved message). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612171200_staff_coach_access. Independent of 202612231900 and 202612231910.
-- WHY: only the owner may send to families, so an invited coach's approved words are saved. Nothing marked them as waiting, and older staff feedback looks
--   the same, so the owner could not be shown the right ones.
-- WHAT (additive): table public.feedback_for_owner (ids and a state, no words, no direct access) and five functions:
--   v6_ask_owner            the author, not the owner, marks their own recorded note as waiting. Twice is once.
--   v6_waiting_for_owner    owner only: the waiting notes with their words. A note that was sent is no longer listed.
--   v6_give_back            owner only: "not sent". Nothing is deleted; the author sees it in v6_given_back.
--   v6_given_back / v6_give_back_seen   the author reads those and puts them away.
--   Sending stays queue_parent_feedback, unchanged: none of these functions can send anything.
-- ROLLBACK: drop the five functions, then drop table public.feedback_for_owner.
create table if not exists public.feedback_for_owner (
  observation_id uuid primary key references public.observations(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  asked_by uuid not null references auth.users(id) on delete cascade,
  state text not null default 'waiting' check (state in ('waiting', 'returned', 'closed')),
  asked_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists feedback_for_owner_open on public.feedback_for_owner (academy_id, asked_at) where state = 'waiting';
create index if not exists feedback_for_owner_author on public.feedback_for_owner (asked_by);
alter table public.feedback_for_owner enable row level security;
revoke all on public.feedback_for_owner from public, anon, authenticated;

create or replace function coach_private.feedback_was_queued(target_observation uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.parent_feedback_handoffs h where h.observation_id = target_observation and h.state <> 'cancelled');
$$;
revoke all on function coach_private.feedback_was_queued(uuid) from public, anon, authenticated;

create or replace function public.v6_ask_owner(target_observation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.observations;
begin
  select * into o from public.observations where id = target_observation;
  if auth.uid() is null or o.id is null or o.author_id <> auth.uid() or coach_private.owns_academy(o.academy_id) or not coach_private.staff_can_write_feedback(o.academy_id, o.batch_id) then
    raise exception 'Feedback unavailable' using errcode = '42501';
  end if;
  if o.status <> 'recorded' or coach_private.feedback_was_queued(o.id) then raise exception 'This message is not waiting to be sent' using errcode = 'P0409'; end if;
  insert into public.feedback_for_owner(observation_id, academy_id, asked_by) values (o.id, o.academy_id, auth.uid()) on conflict (observation_id) do nothing;
end $$;

create or replace function public.v6_waiting_for_owner(target_academy uuid)
returns table(id uuid, batch_id uuid, note text, revision integer, audience text, student_ids uuid[], coach_name text, asked_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Feedback unavailable' using errcode = '42501'; end if;
  return query select o.id, o.batch_id, o.note, o.revision, o.audience, (select array_agg(r.student_id order by r.student_id) from public.observation_recipients r where r.observation_id = o.id),
      (select p.display_name from public.profiles p where p.id = f.asked_by), f.asked_at
    from public.feedback_for_owner f join public.observations o on o.id = f.observation_id
    where f.academy_id = target_academy and f.state = 'waiting' and o.status = 'recorded' and not coach_private.feedback_was_queued(o.id)
    order by f.asked_at, o.id limit 200;
end $$;

create or replace function public.v6_give_back(target_observation uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.feedback_for_owner;
begin
  select * into f from public.feedback_for_owner where observation_id = target_observation for update;
  if auth.uid() is null or f.observation_id is null or not coach_private.owns_academy(f.academy_id) then raise exception 'Feedback unavailable' using errcode = '42501'; end if;
  if coach_private.feedback_was_queued(f.observation_id) then raise exception 'This message was already sent' using errcode = 'P0409'; end if;
  update public.feedback_for_owner set state = 'returned', decided_at = now() where observation_id = f.observation_id and state = 'waiting';
end $$;

create or replace function public.v6_given_back(target_academy uuid)
returns table(id uuid, batch_id uuid, note text, audience text, student_ids uuid[], decided_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.id, o.batch_id, o.note, o.audience, (select array_agg(r.student_id order by r.student_id) from public.observation_recipients r where r.observation_id = o.id), f.decided_at
    from public.feedback_for_owner f join public.observations o on o.id = f.observation_id
    where f.academy_id = target_academy and f.asked_by = auth.uid() and f.state = 'returned' and coach_private.staff_can_write_feedback(o.academy_id, o.batch_id)
      and not coach_private.feedback_was_queued(o.id) -- sent all the same, from an old screen: "no parent has seen it" would be untrue
    order by f.decided_at, o.id limit 200;
$$;

create or replace function public.v6_give_back_seen(target_observation uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.feedback_for_owner f where f.observation_id = target_observation and f.asked_by = auth.uid()) then
    raise exception 'Feedback unavailable' using errcode = '42501';
  end if;
  update public.feedback_for_owner set state = 'closed' where observation_id = target_observation and state = 'returned';
end $$;
revoke all on function public.v6_ask_owner(uuid), public.v6_waiting_for_owner(uuid), public.v6_give_back(uuid), public.v6_given_back(uuid), public.v6_give_back_seen(uuid) from public, anon;
grant execute on function public.v6_ask_owner(uuid), public.v6_waiting_for_owner(uuid), public.v6_give_back(uuid), public.v6_given_back(uuid), public.v6_give_back_seen(uuid) to authenticated;
