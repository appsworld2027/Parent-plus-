-- CANDIDATE, NOT APPLIED. Coach Plus V6: three points of the second review of 202612231980 (P125, 24 Dec), in a file of their own so that the reviewed ones do not change.
-- 1. get_parent_today_signals and send_parent_signal (202611290050) take "today" from the academy, not from India; and a parent cannot say "running late" for a class the child is paused in, as it is not shown either.
-- 2. get_parent_announcements: messages of an earlier, finished pause stay when a new pause starts. Two pauses that touch count as one.
-- 3. A note held for a parent who is not connected ends when a child who had left comes back through another class too, as it already did through the same class (guard_enrolment_restore).
-- Same arguments, answers and grants. Additive, safe to run again; no data changed by running it. Apply after 202612231980. Rollback: run those bodies of 202612231980 and 202611290050 again.
do $$ begin
  if to_regprocedure('coach_private.end_access_before_joining()') is null or to_regprocedure('public.send_parent_signal(uuid,uuid,text)') is null then
    raise exception '202612231996: apply 202612231980 and 202611290050 first; nothing applied'; end if;
end $$;

create or replace function public.get_parent_today_signals()
returns table(session_id uuid, student_id uuid, child_id uuid, batch_name text, starts_at timestamptz, kind text, changed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select distinct on (cs.id, l.student_id) cs.id as sid, l.student_id as stu, l.child_id as kid, b.id as bid, b.academy_id as aid, b.name as bname, cs.starts_at as at, ps.kind as k, ps.changed_at as changed
      from public.parent_coach_links l
      join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
      join public.class_sessions cs on cs.batch_id = e.batch_id and cs.academy_id = e.academy_id
      join public.batches b on b.id = cs.batch_id and b.academy_id = cs.academy_id and b.archived_at is null
      join public.academies ac on ac.id = b.academy_id
      left join public.parent_signals ps on ps.session_id = cs.id and ps.student_id = l.student_id
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and cs.status = 'scheduled' and not coach_private.enrolment_paused_on(e.id, (now() at time zone ac.timezone)::date)
       and e.starts_on <= (now() at time zone ac.timezone)::date and (e.ends_on is null or e.ends_on >= (now() at time zone ac.timezone)::date)
       and (cs.starts_at at time zone ac.timezone)::date = (now() at time zone ac.timezone)::date
     order by cs.id, l.student_id, cs.starts_at
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.sid, m.stu, m.kid, s.title, m.at, m.k, m.changed from mine m join said s on s.bid = m.bid order by m.sid, m.stu
$$;

create or replace function public.send_parent_signal(target_session uuid, target_student uuid, signal text)
returns void language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if signal is null or signal not in ('running_late','missing_today','dropped_off') then raise exception 'Unknown signal' using errcode = '22023'; end if;
  select cs.id, cs.academy_id into s from public.class_sessions cs
    join public.batches b on b.id = cs.batch_id and b.academy_id = cs.academy_id and b.archived_at is null
    join public.academies ac on ac.id = cs.academy_id
    join public.enrolments e on e.batch_id = cs.batch_id and e.academy_id = cs.academy_id and e.student_id = target_student
   where cs.id = target_session and cs.status = 'scheduled'
     and coach_private.parent_link_ok(auth.uid(), cs.academy_id, target_student)
     and e.starts_on <= (now() at time zone ac.timezone)::date and (e.ends_on is null or e.ends_on >= (now() at time zone ac.timezone)::date)
     and (cs.starts_at at time zone ac.timezone)::date = (now() at time zone ac.timezone)::date
     and not coach_private.enrolment_paused_on(e.id, (now() at time zone ac.timezone)::date)
     -- L2: not after the class has ended.
     and now() < cs.ends_at;
  if s.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  insert into public.parent_signals(academy_id, session_id, student_id, parent_user_id, kind)
    values (s.academy_id, target_session, target_student, auth.uid(), signal)
  on conflict (session_id, student_id) do update set kind = excluded.kind, changed_at = now()
    where public.parent_signals.parent_user_id = auth.uid();
end $$;

create or replace function public.get_parent_announcements()
returns table(id uuid, child_id uuid, batch_name text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select distinct on (a.id, l.child_id) a.id as ann, l.child_id as kid, b.id as bid, b.academy_id as aid, b.name as bname, a.body as words, a.created_at as at
      from public.parent_coach_links l
      join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
      join public.batch_announcements a on a.batch_id = e.batch_id and a.academy_id = e.academy_id
      join public.batches b on b.id = a.batch_id and b.academy_id = a.academy_id and b.archived_at is null
      join public.academies ac on ac.id = b.academy_id
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and a.created_at > now() - interval '7 days'
       and (a.created_at at time zone ac.timezone)::date >= e.starts_on and (e.ends_on is null or (a.created_at at time zone ac.timezone)::date <= e.ends_on)
       -- Hidden while the pause the message fell in still runs: until there has been a day in class since.
       and exists (select 1 from generate_series((a.created_at at time zone ac.timezone)::date::timestamp, (now() at time zone ac.timezone)::date::timestamp, interval '1 day') d where not coach_private.enrolment_paused_on(e.id, d::date))
       and not exists (select 1 from public.enrolment_pauses p where p.enrolment_id = e.id and p.away and p.cancelled_at is null and (a.created_at at time zone ac.timezone)::date between p.paused_from and p.paused_until)
     order by a.id, l.child_id
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.ann, m.kid, s.title, m.words, m.at from mine m join said s on s.bid = m.bid order by m.ann, m.kid
$$;

create or replace function coach_private.end_access_before_joining() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coach_private.student_has_left(new.academy_id, new.student_id) then
    perform coach_private.end_left_access(new.student_id);
    update public.parent_feedback_handoffs set state = 'cancelled' where academy_id = new.academy_id and student_id = new.student_id and state = 'awaiting_parent_link';
  end if;
  return new;
end $$;
revoke all on function coach_private.end_access_before_joining() from public, anon, authenticated;
notify pgrst, 'reload schema';
