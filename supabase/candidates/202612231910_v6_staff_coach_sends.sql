-- SUPERSEDED, NEVER APPLY (founder, 23 Dec 2026): an invited coach’s message goes to parents only after the owner approves it (202612231920). Applying this file would let a coach send past the owner by calling the server directly (QA-DEF-13384). Kept as history.
-- CANDIDATE (P278, V6 lane W5; V6-ACT-51 for the invited coach). NOT APPLIED. WIDENS WHO MAY SEND: whether an invited coach may approve
-- their own message without the owner is the FOUNDER'S decision. Until it is taken this stays unapplied and the app saves such a message for the owner.
-- APPLY ORDER: after 202612171200_staff_coach_access (coach_private.staff_can_write_feedback). Compare the hosted body with 202611160011 first.
-- WHY: save_observation lets a Coach write feedback for their own class (202612171200, matrix capability message_parents), but queue_parent_feedback
--   still refuses everyone except the owner. An invited coach can write and approve a message and it never reaches the parent.
-- WHAT (one create-or-replace, same signature and grants, body of 202611160011): the entry gate also accepts an Admin, or a Coach assigned to that live
--   class, only for a recorded note they wrote themselves and only without photos. Recipients must still be the note's own saved recipients (unchanged
--   check), so no other family can be reached. A note sent by anyone but the owner is also refused when it says the first name of another current child
--   (save_observation looks for whole names only), and the refusal does not repeat the name. Stale-state errors use P0409 instead of 40001.
-- ROLLBACK: re-run public.queue_parent_feedback from supabase/migrations/202611160011_reviewed_feedback_media.sql.
-- It stops itself (QA-DEF-13384): one statement, so nothing of it is done. Only the tests that show what it would open say on purpose that they run it.
do $never$ begin
if current_setting('coachplus.run_superseded_1910', true) is distinct from 'only in a disposable test database' then raise exception '202612231910 is superseded and must never be applied: a coach''s message goes to parents only after the owner approves it (202612231920)'; end if;
create or replace function public.queue_parent_feedback(target_academy uuid,target_observation uuid,expected_revision integer,target_request uuid,selected_students uuid[],selected_media uuid[])
returns setof uuid language plpgsql security definer set search_path='' as $$
declare saved public.observations; existing coach_private.feedback_review_requests; body jsonb; media public.class_media; child uuid; payload jsonb; held public.parent_feedback_handoffs; result_ids uuid[]:='{}'; result_id uuid;
begin
  -- P278: the owner; or an Admin or the Coach assigned to that class, for a note they wrote themselves and without photos (matrix: message_parents, own classes only).
  if not coach_private.owns_academy(target_academy) and (coalesce(cardinality(selected_media),0)>0 or not exists(
    select 1 from public.observations o where o.id=target_observation and o.academy_id=target_academy and o.author_id=auth.uid()
      and coach_private.staff_can_write_feedback(o.academy_id,o.batch_id))) then raise exception 'Feedback unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  if target_request is null or selected_students is null or selected_media is null or cardinality(selected_students) not between 1 and 500
    or cardinality(selected_media)>30 or (select count(distinct x) from unnest(selected_students) x)<>cardinality(selected_students)
    or (select count(distinct x) from unnest(selected_media) x)<>cardinality(selected_media) then raise exception 'Review selected recipients and media' using errcode='22023'; end if;
  selected_students:=array(select unnest(selected_students) order by 1);
  selected_media:=array(select unnest(selected_media) order by 1);
  body:=jsonb_build_object('observation',target_observation,'revision',expected_revision,'students',to_jsonb(selected_students),'media',to_jsonb(selected_media));
  select * into existing from coach_private.feedback_review_requests where id=target_request;
  if existing.id is not null then
    if existing.academy_id<>target_academy or existing.body<>body then raise exception 'Review retry changed' using errcode='P0409'; end if;
    return query select unnest(existing.handoff_ids); return;
  end if;
  select * into saved from public.observations where id=target_observation and academy_id=target_academy for update;
  if saved.id is null or saved.status<>'recorded' or saved.revision<>expected_revision then raise exception 'Reopen saved feedback before reviewing' using errcode='P0409'; end if;
  -- One word of two letters or more counts as the first name. In a note to one child, that child's own first name is allowed; a group note may say none.
  if not coach_private.owns_academy(target_academy) and exists(
    select 1 from (select s.id,substring(btrim(s.name) from '[^[:space:].]{2,}') as first_name from public.students s where s.academy_id=target_academy and s.archived_at is null) other
    where other.first_name is not null and (saved.audience='batch' or not (other.id=any(selected_students)))
      and not (saved.audience='student' and exists(select 1 from public.students own where own.id=any(selected_students) and lower(substring(btrim(own.name) from '[^[:space:].]{2,}'))=lower(other.first_name)))
      and saved.note ~* ('(^|[^[:alnum:]_])'||pg_catalog.regexp_replace(other.first_name,'([^[:alnum:]])','\\\1','g')||'($|[^[:alnum:]_])')) then
    raise exception 'This note names another child. Take the name out before sending.' using errcode='22023';
  end if;
  if exists(select 1 from unnest(selected_students) x where not exists(select 1 from public.observation_recipients r where r.observation_id=saved.id and r.academy_id=target_academy and r.student_id=x)) then raise exception 'Recipient is outside saved feedback' using errcode='42501'; end if;
  foreach child in array selected_media loop
    select * into media from public.class_media where id=child and academy_id=target_academy;
    if media.id is null or media.state<>'ready' or media.session_id is distinct from saved.session_id
      or not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,true),false)
      or exists(select 1 from unnest(selected_students) recipient where not recipient=any(media.subject_ids)) then
      raise exception 'Media must belong to this class, include each recipient, and have sharing consent from everyone pictured' using errcode='42501';
    end if;
  end loop;
  insert into coach_private.feedback_review_requests(id,academy_id,body) values(target_request,target_academy,body);
  foreach child in array selected_students loop
    -- One recipient per snapshot. Future Parent workers must verify family
    -- authorisation and fresh media consent; contact matching is not a link.
    payload:=jsonb_build_object('schema_version',1,'observation_id',saved.id,'revision',saved.revision,'note',saved.note,
      'recorded_at',saved.recorded_at,'student_id',child,'student_name',(select name from public.students where id=child),
      'academy_name',(select name from public.academies where id=target_academy),'batch_id',saved.batch_id,'session_id',saved.session_id,'media_ids',to_jsonb(selected_media));
    select * into held from public.parent_feedback_handoffs where academy_id=target_academy and observation_id=saved.id and observation_revision=saved.revision and student_id=child and state<>'cancelled';
    if held.id is not null then
      if held.media_ids<>selected_media then raise exception 'Cancel the held review before changing its media' using errcode='P0409'; end if;
      result_ids:=array_append(result_ids,held.id); continue;
    end if;
    insert into public.parent_feedback_handoffs(request_id,academy_id,observation_id,observation_revision,student_id,media_ids,snapshot,reviewed_by)
      values(target_request,target_academy,saved.id,saved.revision,child,selected_media,payload,auth.uid()) returning id into result_id;
    result_ids:=array_append(result_ids,result_id);
  end loop;
  update coach_private.feedback_review_requests set handoff_ids=result_ids where id=target_request;
  return query select unnest(result_ids);
end $$;
revoke all on function public.queue_parent_feedback(uuid,uuid,integer,uuid,uuid[],uuid[]) from public, anon;
grant execute on function public.queue_parent_feedback(uuid,uuid,integer,uuid,uuid[],uuid[]) to authenticated;
end $never$;
