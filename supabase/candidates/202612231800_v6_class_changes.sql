-- CANDIDATE (P277, V6 lane W4; V6-R-20 to 23, V6-FIX-12, OD-7). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612051820_cancel_day_notice_state (notice_state) and 202612231700_v6_class_runs (class_runs).
-- WHY: OD-7: a class that is over cannot be cancelled. Moving one date had no function of its own, so nothing recorded that
--   families still have to be told about the move.
-- WHAT (additive): cancel_class refuses a class that has ended or was started; new move_class moves one date and marks it "not told".
--   Neither sends anything: telling families stays a separate, approved step (send_batch_announcement, then mark_class_notice_sent).
-- ROLLBACK: drop function public.move_class(uuid, timestamptz, timestamptz); re-apply cancel_class from 202612051820.
create or replace function public.cancel_class(target_session uuid, reason text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; why text := pg_catalog.btrim(coalesce(reason, ''));
begin
  select * into session from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if session.status = 'cancelled' then raise exception 'This class is already cancelled' using errcode = '22023'; end if;
  if session.attendance_revision > 0 or exists (select 1 from public.attendance a where a.session_id = session.id) then
    raise exception 'Attendance exists. This class cannot be cancelled.' using errcode = '22023'; end if;
  if session.ends_at <= now() or exists (select 1 from public.class_runs r where r.session_id = session.id) then
    raise exception 'This class has already been taught' using errcode = 'P0409'; end if;
  if char_length(why) < 3 or char_length(why) > 300 then raise exception 'Give a reason of 3 to 300 characters' using errcode = '22023'; end if;
  update public.class_sessions set status = 'cancelled', cancel_reason = why, notice_state = 'not_sent', notice_sent_at = null where id = session.id;
  return true;
end $$;
revoke all on function public.cancel_class(uuid,text) from public, anon;
grant execute on function public.cancel_class(uuid,text) to authenticated;

create or replace function public.move_class(target_session uuid, begins_at timestamptz, finishes_at timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions;
begin
  select * into session from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if begins_at is null or finishes_at is null or not pg_catalog.isfinite(begins_at) or not pg_catalog.isfinite(finishes_at)
    or finishes_at <= begins_at or finishes_at - begins_at > interval '12 hours' or begins_at <= now() or begins_at > now() + interval '1 year' then
    raise exception 'Choose a time that is still to come' using errcode = '22023'; end if;
  if session.status <> 'scheduled' or session.ends_at <= now() or session.attendance_revision > 0
    or exists (select 1 from public.attendance a where a.session_id = session.id) or exists (select 1 from public.class_runs r where r.session_id = session.id) then
    raise exception 'This class can no longer be moved' using errcode = 'P0409'; end if;
  if session.starts_at = begins_at and session.ends_at = finishes_at then return false; end if;
  update public.class_sessions set starts_at = begins_at, ends_at = finishes_at, notice_state = 'not_sent', notice_sent_at = null where id = session.id;
  return true;
end $$;
revoke all on function public.move_class(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.move_class(uuid, timestamptz, timestamptz) to authenticated;
