-- CANDIDATE (V4 class day, S-17 T14). Additive; validated on a disposable database only.
-- A class whose attendance is already saved refuses a second save carrying the SAME marks (a double tap or a retry); a real edit still goes through
-- save with the new revision, and corrections keep using correct_class_attendance. The revision never moves on a refused save.
-- ROLLBACK: re-apply public.save_class_attendance_checked from migrations/202611120004_attendance_context.sql.
create or replace function public.save_class_attendance_checked(
  target_session uuid, expected_revision integer, expected_context text, marks jsonb
) returns integer language plpgsql security definer set search_path='' as $$
declare session public.class_sessions; actual_context text; same boolean;
begin
  select * into session from public.class_sessions
    where id=target_session and coach_private.owns_academy(academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode='42501'; end if;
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
