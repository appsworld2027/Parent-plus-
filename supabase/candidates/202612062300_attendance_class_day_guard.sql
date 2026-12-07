-- CANDIDATE (QA-DEF-2601, V4 S-17 Given "attendance on its class day"). Additive create-or-replace; validated on a disposable database only. NOT APPLIED.
-- Attendance for a class whose local day (academy time zone) is still in the future is refused with 22023 "Attendance opens on the class day".
-- Today's and past classes are unchanged (past classes stay open for the Missing attendance list). Everything else is 202612051810 verbatim.
-- ROLLBACK: re-apply supabase/candidates/202612051810_attendance_no_double_save.sql.
create or replace function public.save_class_attendance_checked(
  target_session uuid, expected_revision integer, expected_context text, marks jsonb
) returns integer language plpgsql security definer set search_path='' as $$
declare session public.class_sessions; actual_context text; same boolean; tz text;
begin
  select * into session from public.class_sessions
    where id=target_session and coach_private.owns_academy(academy_id) for update;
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
