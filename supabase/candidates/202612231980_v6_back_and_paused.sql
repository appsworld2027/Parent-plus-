-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P280 on 00210f3ce): a child who left a class can come back to it, and while a child is paused the family is sent no class message.
-- 1. add_batch_students refused a child whose last day in that class had passed, for ever: one child has one record per class. Now the same record opens again from today and the days
--    away are kept as a pause marked `away` (one new column), so attendance and fees leave them out and the history stays. Parent access ended when the child left and stays ended (trigger guard_enrolment_restore):
--    the family is connected again. A child whose last day is still to come is refused as before (that is "undo leaving").
-- 2. get_parent_announcements (body of 202612231960): a message sent on a paused day is left out while the child is still paused, and is there once the child is back.
--    A message sent while the child had LEFT the class is never shown, also after they return (P125, 24 Dec, provisional).
-- 3. push_targets (body of 202611290050): no alert to the family for a class the child is paused in.
-- 4. Found in review: the parent's old access also ends when the child comes back through another class; the parent sees no class of the days away or paused; no make-up for a class cancelled then;
--    whole-class feedback and the count of a class message leave a paused family out; every day here is the academy's own, not India's.
-- Same arguments, columns and grants. Additive, no data changed, safe to run again. Apply after 202611150007, 202611300071, 202612020010, 202612051200, 202612051310, 202612051320, 202612070610, 202611290050 and 202612231960.
-- Rollback: the column may stay. Run add_batch_students of 202611150007, get_parent_announcements, get_parent_today_signals and parent_attendance_sessions of 202612231960, push_targets of 202611290050 and the four functions of the files named above them again; drop the triggers end_access_before_joining and whole_class_not_paused.
do $$ begin
  if to_regprocedure('coach_private.enrolment_paused_on(uuid,date)') is null or to_regprocedure('coach_private.guard_enrolment_restore()') is null
    or to_regprocedure('coach_private.class_name_for_families(uuid,text)') is null or to_regprocedure('public.push_targets(uuid)') is null
    or to_regprocedure('public.add_batch_students(uuid,uuid,uuid[])') is null or to_regprocedure('public.offer_makeup(uuid,uuid,text)') is null or to_regprocedure('public.request_makeup(uuid,uuid)') is null
    or to_regprocedure('public.announcement_audience(uuid)') is null or to_regprocedure('coach_private.staff_coach_can_act(uuid,uuid)') is null or to_regprocedure('public.send_batch_announcement(uuid,text,uuid)') is null then
    raise exception '202612231980: apply the files named in its first lines first; nothing applied'; end if;
end $$;

alter table public.enrolment_pauses add column if not exists away boolean not null default false;
comment on column public.enrolment_pauses.away is 'The child had left the class in these days and came back later: not a pause the coach set.';

-- Opens an enrolment that has ended again from `today`; the days since its last day are kept as days away. The caller has checked who may, and holds the academy's lock.
create or replace function coach_private.back_in_class(target_enrolment uuid, today date) returns void language plpgsql security definer set search_path = '' as $$
declare was public.enrolments;
begin
  select * into was from public.enrolments where id = target_enrolment and ends_on < today for update;
  if not found then return; end if;
  -- A pause that was still open when the child left ends with the days away.
  update public.enrolment_pauses set paused_until = today - 1 where enrolment_id = was.id and cancelled_at is null and paused_from < today and (paused_until is null or paused_until >= today);
  update public.enrolment_pauses set cancelled_at = now() where enrolment_id = was.id and cancelled_at is null and paused_from >= today;
  if was.ends_on + 1 < today then
    insert into public.enrolment_pauses(academy_id, enrolment_id, paused_from, paused_until, created_by, away) values (was.academy_id, was.id, was.ends_on + 1, today - 1, auth.uid(), true);
  end if;
  update public.enrolments set ends_on = null where id = was.id;
end $$;
revoke all on function coach_private.back_in_class(uuid, date) from public, anon, authenticated;

create or replace function public.add_batch_students(target_academy uuid,target_batch uuid,student_ids uuid[])
returns integer language plpgsql security definer set search_path='' as $$
declare child uuid; local_day date; added integer:=0; changed integer; was uuid;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Batch unavailable' using errcode='42501'; end if;
  -- The academy first, as end_enrolment and pause_enrolment do: a leave, a pause and a return never cross.
  perform 1 from public.academies where id=target_academy for update;
  perform 1 from public.batches where id=target_batch and academy_id=target_academy and archived_at is null for update;
  if not found then raise exception 'Batch unavailable' using errcode='42501'; end if;
  if student_ids is null or cardinality(student_ids) not between 1 and 500 or array_position(student_ids,null) is not null then
    raise exception 'Choose students' using errcode='22023';
  end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id=target_academy;
  foreach child in array student_ids loop
    if not exists(select 1 from public.students where id=child and academy_id=target_academy and archived_at is null)
      or exists(select 1 from public.enrolments where academy_id=target_academy and student_id=child and batch_id=target_batch and ends_on>=local_day) then
      raise exception 'Review selected students and enrolment dates' using errcode='22023';
    end if;
    select id into was from public.enrolments where academy_id=target_academy and student_id=child and batch_id=target_batch and ends_on<local_day;
    if was is not null then
      perform coach_private.back_in_class(was, local_day); added:=added+1;
    else
      insert into public.enrolments(academy_id,student_id,batch_id,starts_on)
        values(target_academy,child,target_batch,local_day) on conflict(academy_id,student_id,batch_id) do nothing;
      get diagnostics changed=row_count; added:=added+changed;
    end if;
  end loop;
  return added;
end $$;
revoke all on function public.add_batch_students(uuid,uuid,uuid[]) from public,anon;
grant execute on function public.add_batch_students(uuid,uuid,uuid[]) to authenticated;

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
       and not (coach_private.enrolment_paused_on(e.id, (now() at time zone ac.timezone)::date) and coach_private.enrolment_paused_on(e.id, (a.created_at at time zone ac.timezone)::date))
       and not exists (select 1 from public.enrolment_pauses p where p.enrolment_id = e.id and p.away and p.cancelled_at is null and (a.created_at at time zone ac.timezone)::date between p.paused_from and p.paused_until)
     order by a.id, l.child_id
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.ann, m.kid, s.title, m.words, m.at from mine m join said s on s.bid = m.bid order by m.ann, m.kid
$$;
revoke all on function public.get_parent_announcements() from public, anon;
grant execute on function public.get_parent_announcements() to authenticated;

create or replace function public.push_targets(target_batch uuid)
returns table(endpoint text, p256dh text, auth text) language sql stable security definer set search_path = '' as $$
  select distinct s.endpoint, s.p256dh, s.auth
    from public.batches b join public.academies a on a.id = b.academy_id
    join public.enrolments e on e.academy_id = b.academy_id and e.batch_id = b.id
      and e.starts_on <= (now() at time zone a.timezone)::date and (e.ends_on is null or e.ends_on >= (now() at time zone a.timezone)::date)
      and not coach_private.enrolment_paused_on(e.id, (now() at time zone a.timezone)::date)
    join public.parent_coach_links l on l.academy_id = e.academy_id and l.student_id = e.student_id
    join public.push_subscriptions s on s.user_id = l.parent_user_id
   where b.id = target_batch and b.archived_at is null
     and coach_private.parent_link_ok(l.parent_user_id, l.academy_id, l.student_id)
$$;
revoke all on function public.push_targets(uuid) from public, anon, authenticated;
grant execute on function public.push_targets(uuid) to service_role;
-- 4 to 8: what the review of #805 found.
-- A child who comes back through ANOTHER class: a last day that simply passed had not ended the parent's access yet, and a new record woke it. It ends before the child joins, whichever way (P266).
create or replace function coach_private.end_access_before_joining() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform coach_private.end_left_access(new.student_id); return new; end $$;
revoke all on function coach_private.end_access_before_joining() from public, anon, authenticated;
drop trigger if exists end_access_before_joining on public.enrolments;
create trigger end_access_before_joining before insert on public.enrolments for each row execute function coach_private.end_access_before_joining();

-- The parent is shown no class of a day the child was paused or away, unless a mark was given (bodies of 202612231960).
create or replace function coach_private.parent_attendance_sessions(
 target_child uuid,target_day date,after_start timestamptz default null,after_id uuid default null
) returns table(session_id uuid,academy_id uuid,academy_name text,batch_name text,starts_at timestamptz,ends_at timestamptz,session_status text,attendance_status text)
language plpgsql volatile security definer set search_path='' as $$
begin
 if not coach_private.parent_attendance_actor_eligible() then raise exception 'Parent operation not permitted' using errcode='42501'; end if;
 if target_child is null or target_day is null or (after_start is null)<>(after_id is null) then
   raise exception 'Invalid session request' using errcode='22023';
 end if;
 return query
 with mine as materialized (
  select c.id as sid,a.id as aid,a.name as aname,b.id as bid,b.name as bname,c.starts_at as begins,c.ends_at as finishes,c.status as state,t.status as mark
  from public.parent_coach_links l
  join public.parent_families f on f.id=l.family_id and f.owner_id=auth.uid()
  join public.family_children child on child.id=l.child_id and child.family_id=f.id and child.archived_at is null
  join public.parent_connection_requests r on r.id=l.approval_request_id and r.status='approved'
    and r.link_id=l.id and r.child_id=l.child_id and r.family_id=l.family_id
    and r.student_id=l.student_id and r.academy_id=l.academy_id and r.parent_user_id=l.parent_user_id
  join public.students s on s.id=l.student_id and s.academy_id=l.academy_id and s.archived_at is null
  join public.academies a on a.id=l.academy_id
  join public.enrolments e on e.student_id=s.id and e.academy_id=a.id
  join public.batches b on b.id=e.batch_id and b.academy_id=a.id and b.archived_at is null
  join public.class_sessions c on c.academy_id=a.id and c.batch_id=b.id
  left join public.attendance t on t.academy_id=a.id and t.session_id=c.id and t.student_id=s.id
  where l.child_id=target_child and l.parent_user_id=auth.uid() and l.active
    and l.guardian_email=coach_private.verified_guardian_email(auth.uid())
    and (c.starts_at at time zone a.timezone)::date=target_day
    and e.starts_on<=target_day and (e.ends_on is null or e.ends_on>=target_day)
    and (t.status is not null or not coach_private.enrolment_paused_on(e.id,target_day))
    and (after_start is null or (c.starts_at,c.id)>(after_start,after_id))
  order by c.starts_at,c.id limit 50
 ), said as materialized (select d.bid,coach_private.class_name_for_families(d.aid,d.bname) as title from (select distinct m.bid,m.aid,m.bname from mine m) d)
 select m.sid,m.aid,m.aname,s.title,m.begins,m.finishes,m.state,m.mark from mine m join said s on s.bid=m.bid order by m.begins,m.sid;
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
      left join public.parent_signals ps on ps.session_id = cs.id and ps.student_id = l.student_id
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and cs.status = 'scheduled' and not coach_private.enrolment_paused_on(e.id, (now() at time zone (select a.timezone from public.academies a where a.id = e.academy_id))::date)
       and e.starts_on <= (now() at time zone 'Asia/Kolkata')::date and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
       and (cs.starts_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date
     order by cs.id, l.student_id, cs.starts_at
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.sid, m.stu, m.kid, s.title, m.at, m.k, m.changed from mine m join said s on s.bid = m.bid order by m.sid, m.stu
$$;

-- No make-up for a class cancelled on such a day (202611300071, 202612051310).
create or replace function public.offer_makeup(target_session uuid, target_student uuid, proposed_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s record; why text; class_day date; t text := btrim(coalesce(proposed_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id, batch_id, status into s from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id);
  if s.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(t) not between 1 and 120 then raise exception 'Time must be 1 to 120 characters' using errcode = '22023'; end if;
  select (cs.starts_at at time zone a.timezone)::date into class_day from public.class_sessions cs join public.academies a on a.id = cs.academy_id where cs.id = s.id;
  if not exists (select 1 from public.enrolments e join public.students st on st.id = e.student_id where e.student_id = target_student and e.batch_id = s.batch_id and e.academy_id = s.academy_id and st.archived_at is null and e.starts_on <= class_day and (e.ends_on is null or e.ends_on >= class_day)) then
    raise exception 'Student is not in this batch' using errcode = '22023'; end if;
  if s.status = 'cancelled' and exists (select 1 from public.enrolments e where e.student_id = target_student and e.batch_id = s.batch_id and e.academy_id = s.academy_id and coach_private.enrolment_paused_on(e.id, class_day)) then
    raise exception 'The child was away on that day' using errcode = '22023'; end if;
  if s.status = 'cancelled' then why := 'cancelled';
  elsif exists (select 1 from public.attendance a where a.session_id = s.id and a.student_id = target_student and a.status = 'excused') then why := 'excused';
  else raise exception 'Only excused students or cancelled classes can have a make-up' using errcode = '22023'; end if;
  insert into public.makeup_offers(academy_id, batch_id, student_id, original_session_id, reason, proposed_time, created_by)
    values (s.academy_id, s.batch_id, target_student, s.id, why, t, auth.uid()) returning id into new_id;
  return new_id;
exception when unique_violation then raise exception 'A make-up was already offered for this class' using errcode = '22023';
end $$;

create or replace function public.request_makeup(target_session uuid, target_student uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s record; why text; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id, status into s from public.class_sessions where id = target_session;
  if s.id is null or not exists (select 1 from public.parent_coach_links l where l.academy_id = s.academy_id and l.student_id = target_student and l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  if s.status = 'cancelled' and exists (select 1 from public.class_sessions cs join public.academies a on a.id = cs.academy_id join public.enrolments e on e.batch_id = cs.batch_id and e.academy_id = cs.academy_id and e.student_id = target_student
      where cs.id = s.id and coach_private.enrolment_paused_on(e.id, (cs.starts_at at time zone a.timezone)::date)) then
    raise exception 'The child was away on that day' using errcode = '22023'; end if;
  if s.status = 'cancelled' then why := 'cancelled';
  elsif exists (select 1 from public.attendance a where a.session_id = s.id and a.student_id = target_student and a.status = 'excused') then why := 'excused';
  else raise exception 'Only an excused absence or a cancelled class can have a make-up' using errcode = '22023'; end if;
  insert into public.makeup_requests(academy_id, student_id, original_session_id, reason, requested_by) values (s.academy_id, target_student, s.id, why, auth.uid()) returning id into new_id;
  return new_id;
exception when unique_violation then raise exception 'A make-up was already requested for this class' using errcode = '22023';
end $$;

-- A note for the whole class, sent by any screen, is kept from the family of a child who is paused in it: the row is written, cancelled, so that the sender's count still fits. A note about the child goes as before.
-- The name puts it after publish_linked_parent_feedback, which decides the state.
create or replace function coach_private.whole_class_not_paused() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.observations o join public.enrolments e on e.academy_id = o.academy_id and e.batch_id = o.batch_id and e.student_id = new.student_id join public.academies a on a.id = o.academy_id
      where o.id = new.observation_id and o.audience = 'batch' and coach_private.enrolment_paused_on(e.id, (now() at time zone a.timezone)::date)) then new.state := 'cancelled'; end if;
  return new;
end $$;
revoke all on function coach_private.whole_class_not_paused() from public, anon, authenticated;
drop trigger if exists whole_class_not_paused on public.parent_feedback_handoffs;
create trigger whole_class_not_paused before insert on public.parent_feedback_handoffs for each row execute function coach_private.whole_class_not_paused();

-- A class message is counted for the children who are in the class today and not paused (202612051320, 202612070610). Before, also for those who had left.
create or replace function public.announcement_audience(target_batch uuid)
returns table(student_id uuid, student_name text, connected boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.batches b where b.id = target_batch and b.archived_at is null and coach_private.owns_academy(b.academy_id)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  return query select s.id, s.name, exists (select 1 from public.parent_coach_links l where l.academy_id = e.academy_id and l.student_id = s.id and l.active)
    from public.enrolments e join public.students s on s.id = e.student_id and s.academy_id = e.academy_id
    join public.academies a on a.id = e.academy_id cross join lateral (select (now() at time zone a.timezone)::date as today) d
   where e.batch_id = target_batch and s.archived_at is null and e.starts_on <= d.today and (e.ends_on is null or e.ends_on >= d.today) and not coach_private.enrolment_paused_on(e.id, d.today) order by s.name;
end $$;

create or replace function public.send_batch_announcement(target_batch uuid, message text, key_in uuid)
returns table(announcement_id uuid, duplicate boolean, recipients int)
language plpgsql security definer set search_path = '' as $$
declare b record; clean text := btrim(coalesce(message, '')); aid uuid; dup boolean := false;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if key_in is null then raise exception 'Request key required' using errcode = '22023'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, id));
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 500 or clean ~ '\{[^{}]*\}' then raise exception 'Message must be 1 to 500 characters with no {placeholder}' using errcode = '22023'; end if;
  select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in;
  if aid is not null then dup := true;
  else
    perform coach_private.claim_broadcast(b.id, 'announcement');
    insert into public.batch_announcements(academy_id, batch_id, body, created_by, request_key) values (b.academy_id, b.id, clean, auth.uid(), key_in)
      on conflict (created_by, request_key) where request_key is not null do nothing returning id into aid;
    if aid is null then select a.id into aid from public.batch_announcements a where a.created_by = auth.uid() and a.request_key = key_in; dup := true;
    else
      insert into public.announcement_deliveries(announcement_id, academy_id, student_id)
        select aid, b.academy_id, e.student_id from public.enrolments e join public.academies a on a.id = e.academy_id cross join lateral (select (now() at time zone a.timezone)::date as today) d
         where e.batch_id = b.id and e.academy_id = b.academy_id and e.starts_on <= d.today and (e.ends_on is null or e.ends_on >= d.today) and not coach_private.enrolment_paused_on(e.id, d.today)
           and exists (select 1 from public.parent_coach_links l where l.academy_id = e.academy_id and l.student_id = e.student_id and l.active)
        on conflict do nothing;
    end if;
  end if;
  return query select aid, dup, (select count(*)::int from public.announcement_deliveries d where d.announcement_id = aid);
end $$;

notify pgrst,'reload schema';
