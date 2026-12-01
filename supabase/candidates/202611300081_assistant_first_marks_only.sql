-- CANDIDATE (Coach Plus remediation DEF-B1, 30 Nov 2026). Additive: a new version of one function; no table or grant changes. Requires candidate 079.
-- The attendance assistant may save FIRST marks only; once any mark exists for the class, or the revision is above 0, the assistant is refused (decision D-15).
-- Validated on a disposable in-memory Postgres by tests/staff-assistant-database.test.ts.
create or replace function public.assistant_save_attendance(target_session uuid, expected_revision integer, expected_context text, marks jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare s public.class_sessions; g record; day date; item jsonb; seen uuid[] := '{}'; child uuid; expected_count integer; actual text; next_revision integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  s := coach_private.assistant_session(target_session);
  if s.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  select * into s from public.class_sessions where id = s.id for update;
  select ag.id into g from coach_private.active_assistant(auth.uid()) ag where ag.academy_id = s.academy_id;
  -- DEF-B1 (decision D-15): only the coach corrects saved attendance, with a reason. The assistant saves first marks only.
  if exists(select 1 from public.attendance t where t.session_id = s.id) or s.attendance_revision > 0 then raise exception 'Attendance is already saved; ask the coach to correct it' using errcode = '22023'; end if;
  if s.status = 'cancelled' then raise exception 'Class is cancelled' using errcode = '22023'; end if;
  if s.starts_at < now() - interval '3 days' or s.starts_at > now() + interval '1 day' then raise exception 'Outside the attendance window' using errcode = '22023'; end if;
  actual := s.batch_id::text || '|' || pg_catalog.to_char(s.starts_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || pg_catalog.to_char(s.ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || s.status;
  if expected_context is null or expected_context <> actual then raise exception 'Class changed; reopen before saving attendance' using errcode = '40001'; end if;
  if expected_revision is null or expected_revision <> s.attendance_revision then raise exception 'Attendance changed; reload before saving' using errcode = '40001'; end if;
  if marks is null or pg_catalog.jsonb_typeof(marks) <> 'array' or pg_catalog.jsonb_array_length(marks) not between 1 and 500 then raise exception 'Choose between 1 and 500 students' using errcode = '22023'; end if;
  select (s.starts_at at time zone a.timezone)::date into day from public.academies a where a.id = s.academy_id;
  for item in select value from pg_catalog.jsonb_array_elements(marks) loop
    if pg_catalog.jsonb_typeof(item) <> 'object' or (item->>'student_id') is null or (item->>'student_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Invalid attendance entry' using errcode = '22023'; end if;
    child := (item->>'student_id')::uuid;
    if child = any(seen) or item->>'status' is null or item->>'status' not in ('present','late','absent','excused') then raise exception 'Invalid or repeated attendance entry' using errcode = '22023'; end if;
    if not exists(select 1 from public.enrolments e join public.students st on st.id = e.student_id
      where e.academy_id = s.academy_id and e.batch_id = s.batch_id and e.student_id = child and e.starts_on <= day and (e.ends_on is null or e.ends_on >= day) and st.archived_at is null) then
      raise exception 'Student is not enrolled for this class' using errcode = '22023';
    end if;
    seen := pg_catalog.array_append(seen, child);
  end loop;
  select count(*) into expected_count from public.enrolments e join public.students st on st.id = e.student_id
    where e.academy_id = s.academy_id and e.batch_id = s.batch_id and st.archived_at is null and e.starts_on <= day and (e.ends_on is null or e.ends_on >= day);
  if pg_catalog.jsonb_array_length(marks) <> expected_count then raise exception 'Roster changed; reopen the class and mark every enrolled student' using errcode = '40001'; end if;
  for item in select value from pg_catalog.jsonb_array_elements(marks) loop
    insert into public.attendance(academy_id, session_id, student_id, batch_id, status) values (s.academy_id, s.id, (item->>'student_id')::uuid, s.batch_id, item->>'status')
      on conflict (session_id, student_id) do update set status = excluded.status, updated_at = now();
  end loop;
  update public.class_sessions set attendance_revision = attendance_revision + 1 where id = s.id returning attendance_revision into next_revision;
  insert into public.academy_assistant_log(academy_id, assistant_id, actor, action, detail)
    values (s.academy_id, g.id, auth.uid(), 'attendance_saved', pg_catalog.jsonb_build_object('session', s.id, 'marked', pg_catalog.jsonb_array_length(marks), 'revision', next_revision));
  return next_revision;
end $$;

revoke all on function public.assistant_save_attendance(uuid,integer,text,jsonb) from public, anon;
grant execute on function public.assistant_save_attendance(uuid,integer,text,jsonb) to authenticated;
