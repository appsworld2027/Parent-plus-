-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P280 on 00210f3ce): a child who left a class can come back to it, and while a child is paused the family is sent no class message.
-- 1. add_batch_students refused a child whose last day in that class had passed, for ever: one child has one record per class. Now the same record opens again from today and the days
--    away are kept as a pause marked `away` (one new column), so attendance and fees leave them out and the history stays. Parent access ended when the child left and stays ended (trigger guard_enrolment_restore):
--    the family is connected again. A child whose last day is still to come is refused as before (that is "undo leaving").
-- 2. get_parent_announcements (body of 202612231960): a message sent on a paused day is left out while the child is still paused, and is there once the child is back.
--    A message sent while the child had LEFT the class is never shown, also after they return (P125, 24 Dec, provisional).
-- 3. push_targets (body of 202611290050): no alert to the family for a class the child is paused in.
-- Same arguments, columns and grants. Additive, no data changed, safe to run again. Apply after 202611150007, 202612020010, 202612051200, 202611290050 and 202612231960.
-- Rollback: the column may stay. Run add_batch_students of 202611150007, get_parent_announcements of 202612231960 and push_targets of 202611290050 again.
do $$ begin
  if to_regprocedure('coach_private.enrolment_paused_on(uuid,date)') is null or to_regprocedure('coach_private.guard_enrolment_restore()') is null
    or to_regprocedure('coach_private.class_name_for_families(uuid,text)') is null or to_regprocedure('public.push_targets(uuid)') is null
    or to_regprocedure('public.add_batch_students(uuid,uuid,uuid[])') is null then
    raise exception '202612231980: apply 202611150007, 202612020010, 202612051200, 202611290050 and 202612231960 first; nothing applied'; end if;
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
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and a.created_at > now() - interval '7 days'
       and (a.created_at at time zone 'Asia/Kolkata')::date >= e.starts_on and (e.ends_on is null or (a.created_at at time zone 'Asia/Kolkata')::date <= e.ends_on)
       and not (coach_private.enrolment_paused_on(e.id, (now() at time zone 'Asia/Kolkata')::date) and coach_private.enrolment_paused_on(e.id, (a.created_at at time zone 'Asia/Kolkata')::date))
       and not exists (select 1 from public.enrolment_pauses p where p.enrolment_id = e.id and p.away and p.cancelled_at is null and (a.created_at at time zone 'Asia/Kolkata')::date between p.paused_from and p.paused_until)
     order by a.id, l.child_id
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.ann, m.kid, s.title, m.words, m.at from mine m join said s on s.bid = m.bid order by m.ann, m.kid
$$;
revoke all on function public.get_parent_announcements() from public, anon;
grant execute on function public.get_parent_announcements() to authenticated;

create or replace function public.push_targets(target_batch uuid)
returns table(endpoint text, p256dh text, auth text) language sql stable security definer set search_path = '' as $$
  select distinct s.endpoint, s.p256dh, s.auth
    from public.batches b
    join public.enrolments e on e.academy_id = b.academy_id and e.batch_id = b.id
      and e.starts_on <= (now() at time zone 'Asia/Kolkata')::date and (e.ends_on is null or e.ends_on >= (now() at time zone 'Asia/Kolkata')::date)
      and not coach_private.enrolment_paused_on(e.id, (now() at time zone 'Asia/Kolkata')::date)
    join public.parent_coach_links l on l.academy_id = e.academy_id and l.student_id = e.student_id
    join public.push_subscriptions s on s.user_id = l.parent_user_id
   where b.id = target_batch and b.archived_at is null
     and coach_private.parent_link_ok(l.parent_user_id, l.academy_id, l.student_id)
$$;
revoke all on function public.push_targets(uuid) from public, anon, authenticated;
grant execute on function public.push_targets(uuid) to service_role;
notify pgrst,'reload schema';
