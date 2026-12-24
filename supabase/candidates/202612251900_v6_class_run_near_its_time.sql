-- CANDIDATE (P292, V6; QA-DEF-14608, S3, and QA-DEF-14613, S4; review P304 of #763). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612231700_v6_class_runs. Before or after the app.
-- WHY: a coach could start, and end, a class up to 12 hours before its time. The owner could then neither cancel nor move it ("already been taught"), although nobody had come yet.
--   And a class could be cancelled and started within the same moment: start_class read it before the cancellation was finished.
-- WHAT: coach_private.class_run_session, the check behind start_class and end_class, re-created with the same argument, answer and rights:
--   a class can be started or ended from 30 minutes before its time (was 12 hours); until 12 hours after its end, as before.
--   It holds the class (for share) until start_class or end_class is done, so a cancellation or a move that is under way is finished first, and the class is judged as it then is. For that it is no longer "stable".
--   Only who may run the class can hold it. No table, policy, grant or data changes. A class that was started too early before this file stays as it is.
-- ROLLBACK: run the function of 202612231700_v6_class_runs again.
create or replace function coach_private.class_run_session(target_session uuid) returns public.class_sessions
language plpgsql volatile security definer set search_path = '' as $$
declare c public.class_sessions;
begin
  if auth.uid() is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  select * into c from public.class_sessions s where s.id = target_session and coach_private.staff_can_write_feedback(s.academy_id, s.batch_id) for share;
  if c.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if c.status = 'cancelled' then raise exception 'This class was cancelled' using errcode = 'P0409'; end if;
  if now() < c.starts_at - interval '30 minutes' or now() > c.ends_at + interval '12 hours' then
    raise exception 'This class is not on now' using errcode = 'P0409';
  end if;
  return c;
end $$;
revoke all on function coach_private.class_run_session(uuid) from public, anon, authenticated;
