-- CANDIDATE (P247, C2, C9, 17 Dec 2026): QA-DEF-6345 and QA-DEF-6346 (QA W1b: Q70-D01, Q70-D02). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612051610 (save_observation, migration), 202612051510 (academy_staff, staff_role), 202612070320 (staff_coach_batches,
-- staff_coach_sees_student) and 202612070330 (staff_is_admin). It is independent of the FB16 candidates 202612161010 to 202612171100.
-- ROOT CAUSE (found by reading hosted parentplus-dev with SELECT only, then reproduced on a disposable database):
--   1. public.save_observation refuses everyone except the academy owner (owns_academy at its first line). A Coach or Admin therefore gets a 403 (42501)
--      on every save. It was never given the staff branch that attendance (202612070600) and the read policies (202612070320) have.
--   2. public.student_safety_notes has one row policy, owns_academy. A Coach reading the note gets ZERO ROWS, not an error, so the profile said
--      "Safety facts: not provided" while the owner had recorded a peanut allergy. (student_safety_flags already has a Coach branch and works.)
--   The empty batch list is client-side (batches has no Coach row policy on purpose: fees); see src/staff/staffBatches.ts and the client change in this PR.
-- WHAT THIS DOES (additive; two create-or-replace bodies plus one helper and one SELECT-only policy):
--   a. coach_private.staff_can_write_feedback(academy, batch): owner or Admin of that academy, or a Coach whose active grant lists that LIVE batch.
--   b. save_observation: same signature, grants and body as 202612051610; only the entry gate changes, plus one new rule: a non-owner may change only a
--      note they wrote, while its batch is still theirs. Recipients must still be enrolled in the chosen batch (unchanged check), so a Coach cannot reach a child outside it.
--   c. policy staff_coach_read on student_safety_notes: SELECT only, for children currently in the Coach's assigned live batches (staff_coach_sees_student:
--      not archived, enrolment started and not ended, active grant). Writing and clearing a note stay owner-only (save_student_safety_note unchanged).
-- NOT CHANGED: get_student_safety_card (emergency contact and pickup) stays owner-only; Admin read of safety notes is out of scope.
-- STALE-STATE CODE: the three 'Observation changed; reload' raises use P0409, not 40001 (PostgREST retries 40001 and hangs; see 202612170110_stale_state_sqlstate.sql).
-- ROLLBACK: drop policy staff_coach_read on public.student_safety_notes; re-run public.save_observation from supabase/migrations/202612051610_observation_other_child_guard.sql;
--   drop function coach_private.staff_can_write_feedback(uuid, uuid).

create or replace function coach_private.staff_can_write_feedback(target_academy uuid, target_batch uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    coach_private.owns_academy(target_academy)
    or coach_private.staff_is_admin(target_academy)
    or (target_batch is not null and target_batch = any(coach_private.staff_coach_batches(target_academy))));
$$;
revoke all on function coach_private.staff_can_write_feedback(uuid, uuid) from public, anon;
grant execute on function coach_private.staff_can_write_feedback(uuid, uuid) to authenticated;

drop policy if exists staff_coach_read on public.student_safety_notes;
create policy staff_coach_read on public.student_safety_notes for select to authenticated
  using (coach_private.staff_coach_sees_student(academy_id, student_id));

create or replace function public.save_observation(
  target_academy uuid, target_observation uuid, expected_revision integer, target_batch uuid,
  target_session uuid, audience_kind text, recipient_ids uuid[], note_text text, desired_status text
) returns public.observations language plpgsql security definer set search_path='' as $$
declare existing public.observations; result public.observations; selected uuid[]; previous_ids uuid[];
  child uuid; local_day date; new_revision integer;
begin
  -- P247: the owner, an Admin, or a Coach assigned to target_batch may write feedback (matrix: message_parents). Everyone else, a revoked
  -- grant and a Coach on any other batch are refused before anything is read or written (fail closed).
  if target_observation is null or not coach_private.staff_can_write_feedback(target_academy, target_batch) then
    raise exception 'Observation unavailable' using errcode='42501';
  end if;
  if expected_revision is null or expected_revision<0 or note_text is null or length(note_text)>10000
    or audience_kind is null or audience_kind not in ('student','batch')
    or desired_status is null or desired_status not in ('draft','recorded')
    or recipient_ids is null or cardinality(recipient_ids)>500 or array_position(recipient_ids,null) is not null
    or (desired_status='recorded' and (note_text !~ '[^[:space:]]' or cardinality(recipient_ids)=0))
    or (audience_kind='student' and cardinality(recipient_ids)>1) then
    raise exception 'Check observation details and selected students' using errcode='22023';
  end if;
  select coalesce(array_agg(distinct r order by r),'{}'::uuid[]) into selected from unnest(recipient_ids) r;
  if cardinality(selected)<>cardinality(recipient_ids) then raise exception 'Repeated recipient' using errcode='22023'; end if;
  -- S-23 database guard (P57): a recorded note must never name another enrolled child, so a direct API call cannot queue it to a family.
  if desired_status='recorded' then
    perform coach_private.assert_note_names_no_other_child(target_academy, audience_kind, selected, note_text);
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_observation::text,0));
  select * into existing from public.observations where id=target_observation for update;
  if existing.id is not null and existing.academy_id<>target_academy then raise exception 'Observation unavailable' using errcode='42501'; end if;
  -- P247: a non-owner changes only a note they wrote themselves, and only while its batch is still theirs to write for.
  if existing.id is not null and not coach_private.owns_academy(target_academy)
     and (existing.author_id is distinct from auth.uid() or not coach_private.staff_can_write_feedback(target_academy, existing.batch_id)) then
    raise exception 'Observation unavailable' using errcode='42501';
  end if;
  select coalesce(array_agg(student_id order by student_id),'{}'::uuid[]) into previous_ids
    from public.observation_recipients where observation_id=target_observation;
  -- Recorded recipients and class context are immutable, including edits after
  -- enrolments end or students are archived. Only the note text can be revised.
  if existing.status='recorded' and (desired_status<>'recorded' or target_batch is distinct from existing.batch_id
    or target_session is distinct from existing.session_id or audience_kind<>existing.audience or selected<>previous_ids) then
    raise exception 'Recorded observation recipients and class are locked' using errcode='22023';
  end if;
  if existing.id is null then
    if expected_revision<>0 then raise exception 'Observation changed; reload' using errcode='P0409'; end if;
    new_revision:=1;
  else
    if expected_revision>existing.revision then raise exception 'Observation changed; reload' using errcode='P0409'; end if;
    -- Lost-response retry: confirm the same complete state without duplicating
    -- records, history or publication timestamps. Never accept a changed stale edit.
    if existing.note=note_text and existing.status=desired_status and existing.batch_id=target_batch
      and existing.session_id is not distinct from target_session and existing.audience=audience_kind and selected=previous_ids then return existing; end if;
    if expected_revision<>existing.revision then raise exception 'Observation changed; reload' using errcode='P0409'; end if;
    new_revision:=existing.revision+1;
  end if;
  if existing.status is distinct from 'recorded' then
    if not exists(select 1 from public.batches where id=target_batch and academy_id=target_academy and archived_at is null) then
      raise exception 'Batch unavailable' using errcode='42501';
    end if;
    if target_session is not null then
      select (c.starts_at at time zone a.timezone)::date into local_day
        from public.class_sessions c join public.academies a on a.id=c.academy_id
        where c.id=target_session and c.academy_id=target_academy and c.batch_id=target_batch and c.status<>'cancelled';
      if local_day is null then raise exception 'Class unavailable' using errcode='22023'; end if;
    else
      select (now() at time zone timezone)::date into local_day from public.academies where id=target_academy;
    end if;
    foreach child in array selected loop
      if not exists(select 1 from public.enrolments e join public.students s on s.id=e.student_id
        where e.academy_id=target_academy and e.batch_id=target_batch and e.student_id=child and s.archived_at is null
        and e.starts_on<=local_day and (e.ends_on is null or e.ends_on>=local_day)) then
        raise exception 'Selected students changed; review recipients' using errcode='22023';
      end if;
    end loop;
  end if;
  insert into public.observations(id,academy_id,author_id,batch_id,session_id,note,status,audience,revision,updated_at,updated_by,recorded_at)
    values(target_observation,target_academy,auth.uid(),target_batch,target_session,note_text,desired_status,audience_kind,new_revision,now(),auth.uid(),case when desired_status='recorded' then now() else null end)
    on conflict(id) do update set note=excluded.note,status=excluded.status,batch_id=excluded.batch_id,session_id=excluded.session_id,
      audience=excluded.audience,revision=excluded.revision,updated_at=excluded.updated_at,updated_by=excluded.updated_by,
      recorded_at=coalesce(public.observations.recorded_at,excluded.recorded_at)
    returning * into result;
  if existing.status is distinct from 'recorded' then
    delete from public.observation_recipients where observation_id=target_observation;
    foreach child in array selected loop
      insert into public.observation_recipients(academy_id,observation_id,student_id,batch_id) values(target_academy,target_observation,child,target_batch);
    end loop;
  end if;
  insert into public.observation_versions(observation_id,academy_id,revision,note,status,audience,recipient_ids,author_id)
    values(target_observation,target_academy,new_revision,note_text,desired_status,audience_kind,selected,auth.uid());
  return result;
end;
$$;
revoke all on function public.save_observation(uuid,uuid,integer,uuid,uuid,text,uuid[],text,text) from public,anon;
grant execute on function public.save_observation(uuid,uuid,integer,uuid,uuid,text,uuid[],text,text) to authenticated;
