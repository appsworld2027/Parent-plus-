-- CANDIDATE (P120 item 3, C9, 7 Dec 2026): a Coach-role staff member marks and corrects attendance for their ASSIGNED live batches.
-- NOT APPLIED. Apply AFTER 202612070320_staff_coach_read (staff_coach_batches), 202612020010_enrolment_pause_resume,
-- 202612051810_attendance_no_double_save and 202612062300_attendance_class_day_guard.
-- Matrix (src/staff/roles.ts MATRIX.coach): attendance_first, attendance_correct, roster_view, message_parents, trials_manage; own batches only.
-- Problem: every attendance write was owner-only (coach_private.owns_academy), so a Coach could see a class but not save it.
-- Rule: the owner path is unchanged; ONE added condition per function lets the caller act when the session's batch is in
-- coach_private.staff_coach_batches(academy): an ACTIVE grant (revoked_at is null), role 'coach', batch assigned in batch_ids, batch not
-- archived, same academy. Everything else (class-day guard, revision, roster count, pauses, correction reason, history and family
-- triggers on public.attendance) is the previous body verbatim, so a Coach's marks reach families exactly like the owner's.
-- An Admin is NOT given writes here (P119 decision: Admin writes are a separate follow-up). Fees and roster writes stay owner-only.
-- Function bodies are copied from: save_attendance and save_class_attendance (202612020010), save_class_attendance_checked
-- (202612062300), correct_class_attendance (202611290034).
-- ROLLBACK: re-apply those four bodies from the files above; drop function coach_private.staff_coach_can_act(uuid, uuid).
-- Test: tests/staff-coach-writes-candidate.test.ts (disposable PGlite database, fictional data).

-- True only when target_batch is one of the caller's assigned live batches under an active Coach grant in target_academy.
create or replace function coach_private.staff_coach_can_act(target_academy uuid, target_batch uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select target_batch is not null and target_batch = any(coach_private.staff_coach_batches(target_academy));
$$;
revoke all on function coach_private.staff_coach_can_act(uuid, uuid) from public, anon;
grant execute on function coach_private.staff_coach_can_act(uuid, uuid) to authenticated;

create or replace function public.save_attendance(target_session uuid, marks jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; item jsonb; seen uuid[] := '{}'; child uuid; marked integer := 0; session_date date;
begin
  select * into session from public.class_sessions
    where id = target_session and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, batch_id)) for update;
  if session.id is null or not (coach_private.owns_academy(session.academy_id) or coach_private.staff_coach_can_act(session.academy_id, session.batch_id)) then
    raise exception 'Session unavailable' using errcode = '42501';
  end if;
  if session.status = 'cancelled' then raise exception 'Session is cancelled' using errcode = '22023'; end if;
  if marks is null or jsonb_typeof(marks) <> 'array' then raise exception 'Attendance must be a list' using errcode = '22023'; end if;
  if jsonb_array_length(marks) < 1 or jsonb_array_length(marks) > 500 then
    raise exception 'Choose between 1 and 500 students' using errcode = '22023';
  end if;
  -- Shared academy lock: archive_batch / end_enrolment take it exclusively, so a mark cannot slip past a concurrent end date or archive.
  perform 1 from public.academies where id = session.academy_id for share;
  select (session.starts_at at time zone timezone)::date into session_date from public.academies where id = session.academy_id;
  for item in select value from jsonb_array_elements(marks) loop
    child := (item->>'student_id')::uuid;
    if child is null or child = any(seen) or item->>'status' is null or item->>'status' not in ('present','late','absent','excused') then
      raise exception 'Invalid or repeated attendance entry' using errcode = '22023';
    end if;
    if not exists(select 1 from public.enrolments e join public.students s on s.id = e.student_id
      where e.academy_id = session.academy_id and e.batch_id = session.batch_id and e.student_id = child
      and e.starts_on <= session_date and (e.ends_on is null or e.ends_on >= session_date) and s.archived_at is null
      and not coach_private.enrolment_paused_on(e.id, session_date)) then
      raise exception 'Student is not enrolled for this session' using errcode = '22023';
    end if;
    -- Changing a saved mark needs a reason: only correct_class_attendance sets coach.correction_reason.
    if exists(select 1 from public.attendance a where a.session_id = session.id and a.student_id = child and a.status <> item->>'status')
      and coalesce(pg_catalog.current_setting('coach.correction_reason', true), '') = '' then
      raise exception 'Use a correction with a reason to change a saved mark' using errcode = '22023';
    end if;
    insert into public.attendance(academy_id, session_id, student_id, batch_id, status)
      values(session.academy_id, session.id, child, session.batch_id, item->>'status')
      on conflict(session_id,student_id) do update set status = excluded.status, updated_at = now();
    seen := array_append(seen,child); marked := marked + 1;
  end loop;
  return marked;
end;
$$;
revoke all on function public.save_attendance(uuid,jsonb) from public, anon, authenticated;

create or replace function public.save_class_attendance(target_session uuid, expected_revision integer, marks jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare session public.class_sessions; next_revision integer; expected_count integer; session_day date;
begin
  select * into session from public.class_sessions
    where id=target_session and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, batch_id)) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode='42501'; end if;
  if expected_revision is null or expected_revision<>session.attendance_revision then
    raise exception 'Attendance changed; reload before saving' using errcode='40001';
  end if;
  -- Reuse the owner/enrolment/date/cancellation validation in the original
  -- atomic function, then advance the revision in this same transaction.
  perform public.save_attendance(target_session,marks);
  select (session.starts_at at time zone timezone)::date into session_day from public.academies where id=session.academy_id;
  select count(*) into expected_count from public.enrolments e join public.students s on s.id=e.student_id
    where e.academy_id=session.academy_id and e.batch_id=session.batch_id and s.archived_at is null
    and e.starts_on<=session_day and (e.ends_on is null or e.ends_on>=session_day)
    and not coach_private.enrolment_paused_on(e.id,session_day);
  if jsonb_array_length(marks)<>expected_count then
    raise exception 'Roster changed; reopen the class and mark every enrolled student' using errcode='40001';
  end if;
  update public.class_sessions set attendance_revision=attendance_revision+1 where id=target_session returning attendance_revision into next_revision;
  return next_revision;
end;
$$;
revoke all on function public.save_class_attendance(uuid,integer,jsonb) from public,anon,authenticated;

create or replace function public.save_class_attendance_checked(
  target_session uuid, expected_revision integer, expected_context text, marks jsonb
) returns integer language plpgsql security definer set search_path='' as $$
declare session public.class_sessions; actual_context text; same boolean; tz text;
begin
  select * into session from public.class_sessions
    where id=target_session and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, batch_id)) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode='42501'; end if;
  select a.timezone into tz from public.academies a where a.id = session.academy_id;
  if (session.starts_at at time zone coalesce(tz, 'Asia/Kolkata'))::date > (pg_catalog.now() at time zone coalesce(tz, 'Asia/Kolkata'))::date then
    raise exception 'Attendance opens on the class day' using errcode='22023';
  end if;
  actual_context := session.batch_id::text || '|' ||
    pg_catalog.to_char(session.starts_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' ||
    pg_catalog.to_char(session.ends_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || session.status;
  if expected_context is null or expected_context<>actual_context then
    raise exception 'Class changed; reopen before saving attendance' using errcode='40001';
  end if;
  if session.attendance_revision > 0 and jsonb_typeof(marks) = 'array' then
    select (select count(*) from public.attendance a where a.session_id = target_session) = jsonb_array_length(marks)
       and not exists (select 1 from jsonb_to_recordset(marks) m(student_id uuid, status text)
                       where not exists (select 1 from public.attendance a where a.session_id = target_session and a.student_id = m.student_id and a.status = m.status))
      into same;
    if same then raise exception 'Attendance is already saved with these marks' using errcode='22023'; end if;
  end if;
  return public.save_class_attendance(target_session,expected_revision,marks);
end;
$$;
revoke all on function public.save_class_attendance_checked(uuid,integer,text,jsonb) from public,anon;
grant execute on function public.save_class_attendance_checked(uuid,integer,text,jsonb) to authenticated;

create or replace function public.correct_class_attendance(target_session uuid, expected_revision integer, changes jsonb, change_reason text)
returns integer language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; item jsonb; seen uuid[] := '{}'; child uuid; new_mark text; current_mark text; why text; next_revision integer;
begin
  select * into session from public.class_sessions where id = target_session and (coach_private.owns_academy(academy_id) or coach_private.staff_coach_can_act(academy_id, batch_id)) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if session.status = 'cancelled' then raise exception 'Class is cancelled' using errcode = '22023'; end if;
  if expected_revision is null or expected_revision <> session.attendance_revision then
    raise exception 'Attendance changed; reload before correcting' using errcode = '40001';
  end if;
  why := pg_catalog.btrim(coalesce(change_reason, ''));
  if char_length(why) < 3 or char_length(why) > 300 then raise exception 'Give a reason of 3 to 300 characters' using errcode = '22023'; end if;
  if changes is null or jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) < 1 or jsonb_array_length(changes) > 500 then
    raise exception 'Choose between 1 and 500 corrections' using errcode = '22023';
  end if;
  perform pg_catalog.set_config('coach.correction_reason', why, true);
  for item in select value from jsonb_array_elements(changes) loop
    child := (item->>'student_id')::uuid; new_mark := item->>'status';
    if child is null or child = any(seen) or new_mark is null or new_mark not in ('present','late','absent','excused') then
      raise exception 'Invalid or repeated correction' using errcode = '22023';
    end if;
    select status into current_mark from public.attendance where session_id = session.id and student_id = child and academy_id = session.academy_id;
    if current_mark is null then raise exception 'No saved mark for this student' using errcode = '22023'; end if;
    if current_mark = new_mark then raise exception 'A correction must change the mark' using errcode = '22023'; end if;
    update public.attendance set status = new_mark, updated_at = now() where session_id = session.id and student_id = child;
    seen := array_append(seen, child);
  end loop;
  perform pg_catalog.set_config('coach.correction_reason', '', true);
  update public.class_sessions set attendance_revision = attendance_revision + 1 where id = session.id returning attendance_revision into next_revision;
  return next_revision;
end $$;
revoke all on function public.correct_class_attendance(uuid,integer,jsonb,text) from public, anon;
grant execute on function public.correct_class_attendance(uuid,integer,jsonb,text) to authenticated;
