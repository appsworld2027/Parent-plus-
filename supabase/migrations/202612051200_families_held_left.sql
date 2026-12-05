-- Lane L3 (families), 5 Dec 2026. ADDITIVE ONLY. Apply to parentplus-dev only, after update 014.
-- 1) Held updates: an approved update for a family that is not connected is held for 30 days (rule: src/contracts/heldUpdate.ts).
--    Connecting after day 30 expires it instead of delivering it. A disconnect already cancels it (no old update revives).
-- 2) Families list for the coach: status counts only, never child content.
-- 3) A child who left (every enrolment ended) loses parent access; restoring the enrolment does not re-enable it.
begin;
do $$ begin
  if not exists(select 1 from coach_private.schema_migrations where version='202611160014') then raise exception 'Apply update014 first'; end if;
end $$;

-- 1) Held expiry -------------------------------------------------------------
alter table public.parent_feedback_handoffs drop constraint if exists parent_feedback_handoffs_state_check;
alter table public.parent_feedback_handoffs add constraint parent_feedback_handoffs_state_check
  check(state in ('awaiting_parent_link','available_to_parent','cancelled','expired'));

create or replace function coach_private.expire_stale_handoff() returns trigger language plpgsql security definer set search_path='' as $$
begin
  -- Day 30 exactly is expired (contract: now >= expiresAt).
  if old.state='awaiting_parent_link' and new.state='available_to_parent' and old.reviewed_at + interval '30 days' <= clock_timestamp() then
    new.state:='expired';
  end if;
  return new;
end $$;
revoke all on function coach_private.expire_stale_handoff() from public,anon,authenticated;
drop trigger if exists expire_stale_handoff on public.parent_feedback_handoffs;
create trigger expire_stale_handoff before update of state on public.parent_feedback_handoffs for each row execute function coach_private.expire_stale_handoff();

create or replace function public.expire_held_updates(target_academy uuid) returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode='42501'; end if;
  update public.parent_feedback_handoffs set state='expired' where academy_id=target_academy and state='awaiting_parent_link' and reviewed_at + interval '30 days' <= clock_timestamp();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.expire_held_updates(uuid) from public,anon;
grant execute on function public.expire_held_updates(uuid) to authenticated;

-- 3) Child leaves -------------------------------------------------------------
alter table public.parent_coach_links add column if not exists ended_reason text check(ended_reason in ('left'));
alter table public.parent_coach_links add column if not exists ended_at timestamptz;

-- "Left" = has enrolments and none of them is current today in the academy's own time zone.
create or replace function coach_private.student_has_left(academy uuid,student uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.enrolments e where e.academy_id=academy and e.student_id=student)
    and not exists(select 1 from public.enrolments e join public.academies a on a.id=e.academy_id
      where e.academy_id=academy and e.student_id=student and e.starts_on <= (now() at time zone a.timezone)::date
        and (e.ends_on is null or e.ends_on >= (now() at time zone a.timezone)::date))
    and not exists(select 1 from public.enrolments e join public.academies a on a.id=e.academy_id
      where e.academy_id=academy and e.student_id=student and e.starts_on > (now() at time zone a.timezone)::date)
$$;
revoke all on function coach_private.student_has_left(uuid,uuid) from public,anon,authenticated;
-- Caller-safe variant for the security-invoker parent view: answers only for the academy owner or the linked parent, otherwise false.
create or replace function coach_private.student_left_for_caller(academy uuid,student uuid) returns boolean language sql stable security definer set search_path='' as $$
  select (coach_private.owns_academy(academy) or exists(select 1 from public.parent_coach_links l where l.academy_id=academy and l.student_id=student and l.parent_user_id=auth.uid()))
    and coach_private.student_has_left(academy,student)
$$;
revoke all on function coach_private.student_left_for_caller(uuid,uuid) from public,anon;
grant execute on function coach_private.student_left_for_caller(uuid,uuid) to authenticated;

-- Ends access permanently (active=false is never set back by any function) and cancels what was shared or held.
create or replace function coach_private.end_left_access(only_student uuid default null) returns integer language plpgsql security definer set search_path='' as $$
declare n integer:=0; r record;
begin
  for r in select l.id,l.academy_id,l.student_id from public.parent_coach_links l
    where l.active and (only_student is null or l.student_id=only_student) and coach_private.student_has_left(l.academy_id,l.student_id) loop
    update public.parent_coach_links set active=false,ended_reason='left',ended_at=now() where id=r.id and active;
    update public.parent_feedback_handoffs set state='cancelled' where academy_id=r.academy_id and student_id=r.student_id and state<>'cancelled';
    update coach_private.parent_link_invites set revoked=true where academy_id=r.academy_id and student_id=r.student_id and consumed_at is null;
    n:=n+1;
  end loop;
  return n;
end $$;
revoke all on function coach_private.end_left_access(uuid) from public,anon,authenticated;

create or replace function public.sweep_left_parent_access(target_academy uuid) returns integer language plpgsql security definer set search_path='' as $$
declare n integer:=0; r record;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode='42501'; end if;
  for r in select distinct student_id from public.parent_coach_links where academy_id=target_academy and active loop
    n:=n+coach_private.end_left_access(r.student_id);
  end loop;
  return n;
end $$;
revoke all on function public.sweep_left_parent_access(uuid) from public,anon;
grant execute on function public.sweep_left_parent_access(uuid) to authenticated;

-- Restore guard: putting an already-ended enrolment back (or moving its end date to today or later) first ends the parent link for good.
create or replace function coach_private.guard_enrolment_restore() returns trigger language plpgsql security definer set search_path='' as $$
declare today date;
begin
  select (now() at time zone a.timezone)::date into today from public.academies a where a.id=old.academy_id;
  if old.ends_on is not null and old.ends_on < today and (new.ends_on is null or new.ends_on >= today) then
    -- the student counts as left up to this very statement: end access using the old state
    update public.parent_coach_links set active=false,ended_reason='left',ended_at=now() where academy_id=old.academy_id and student_id=old.student_id and active and coach_private.student_has_left(old.academy_id,old.student_id);
    update public.parent_feedback_handoffs set state='cancelled' where academy_id=old.academy_id and student_id=old.student_id and state<>'cancelled' and not exists(select 1 from public.parent_coach_links l where l.academy_id=old.academy_id and l.student_id=old.student_id and l.active);
  end if;
  return new;
end $$;
revoke all on function coach_private.guard_enrolment_restore() from public,anon,authenticated;
drop trigger if exists guard_enrolment_restore on public.enrolments;
create trigger guard_enrolment_restore before update of ends_on on public.enrolments for each row execute function coach_private.guard_enrolment_restore();

-- Parent reads stop at once for a child who left, even before the sweep has run.
create or replace function coach_private.parent_can_read_handoff(handoff uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.parent_feedback_handoffs h join public.parent_coach_links l on l.academy_id=h.academy_id and l.student_id=h.student_id
    join public.family_children child on child.id=l.child_id and child.family_id=l.family_id
    where h.id=handoff and h.state='available_to_parent' and l.active and l.parent_user_id=auth.uid() and child.archived_at is null and coach_private.owns_family(l.family_id)
      and not coach_private.student_has_left(h.academy_id,h.student_id)
      and not exists(select 1 from unnest(h.media_ids) media_id where not exists(select 1 from public.class_media m where m.id=media_id and m.academy_id=h.academy_id and m.state='ready' and coach_private.current_media_permission(m.academy_id,m.subject_ids,m.kind))))
$$;
revoke all on function coach_private.parent_can_read_handoff(uuid) from public,anon;
grant execute on function coach_private.parent_can_read_handoff(uuid) to authenticated;
create or replace view public.parent_feedback_feed with(security_invoker=true) as
  select h.id,l.child_id,h.snapshot,h.reviewed_at from public.parent_feedback_handoffs h
    join public.parent_coach_links l on l.academy_id=h.academy_id and l.student_id=h.student_id
    where l.active and l.parent_user_id=auth.uid() and h.state='available_to_parent' and not coach_private.student_left_for_caller(h.academy_id,h.student_id);

-- The parent's own connection list ends left links first, so every other parent read that checks `active` stops too.
drop function if exists public.get_parent_coach_connections();
create or replace function public.get_parent_coach_connections() returns table(id uuid,academy_id uuid,student_id uuid,child_id uuid,active boolean,academy_name text,student_name text) language plpgsql security definer set search_path='' as $$
begin
  perform coach_private.end_left_access(l.student_id) from public.parent_coach_links l where l.active and l.parent_user_id=auth.uid();
  return query select l.id,l.academy_id,l.student_id,l.child_id,l.active,a.name,s.name from public.parent_coach_links l
    join public.academies a on a.id=l.academy_id join public.students s on s.id=l.student_id and s.academy_id=l.academy_id
    where l.active and l.parent_user_id=auth.uid() and coach_private.owns_family(l.family_id);
end $$;
revoke all on function public.get_parent_coach_connections() from public,anon;
grant execute on function public.get_parent_coach_connections() to authenticated;

-- 2) Families list for the coach (counts and dates only; no child content) ----
create or replace function public.get_coach_families(target_academy uuid) returns table(
  student_id uuid,student_name text,status text,link_id uuid,request_id uuid,held_count integer,oldest_held_expires_at timestamptz
) language plpgsql security definer set search_path='' as $$
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Academy unavailable' using errcode='42501'; end if;
  perform coach_private.end_left_access(l.student_id) from public.parent_coach_links l where l.academy_id=target_academy and l.active;
  return query
  select s.id,s.name,
    case when l.id is not null then 'connected'
         when r.id is not null then 'requested'
         when coach_private.student_has_left(s.academy_id,s.id) then 'left'
         when exists(select 1 from coach_private.parent_link_invites i where i.academy_id=s.academy_id and i.student_id=s.id and not i.revoked and i.consumed_at is null and i.expires_at>now()) then 'invited'
         else 'not_invited' end,
    l.id,r.id,
    (select count(*)::integer from public.parent_feedback_handoffs h where h.academy_id=s.academy_id and h.student_id=s.id and h.state='awaiting_parent_link' and h.reviewed_at + interval '30 days' > clock_timestamp()),
    (select min(h.reviewed_at + interval '30 days') from public.parent_feedback_handoffs h where h.academy_id=s.academy_id and h.student_id=s.id and h.state='awaiting_parent_link' and h.reviewed_at + interval '30 days' > clock_timestamp())
  from public.students s
  left join public.parent_coach_links l on l.academy_id=s.academy_id and l.student_id=s.id and l.active
  left join public.parent_connection_requests r on r.academy_id=s.academy_id and r.student_id=s.id and r.status='pending'
  where s.academy_id=target_academy and s.archived_at is null
  order by s.name;
end $$;
revoke all on function public.get_coach_families(uuid) from public,anon;
grant execute on function public.get_coach_families(uuid) to authenticated;

insert into coach_private.schema_migrations(version) values('202612051200') on conflict do nothing;
notify pgrst,'reload schema';
commit;
