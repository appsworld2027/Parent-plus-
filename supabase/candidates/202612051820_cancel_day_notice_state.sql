-- CANDIDATE (V4 class day, S-33 D4-D6, S-34 D5). Apply AFTER 202611290034_coach_plus_p5.sql. Additive; validated on a disposable database only.
-- ROLLBACK: drop function public.cancel_classes_for_day(uuid,date), public.mark_class_notice_sent(uuid); drop trigger class_notice_reset on public.class_sessions;
--           drop function coach_private.class_notice_reset(); alter table public.class_sessions drop column notice_state, drop column notice_sent_at; re-apply cancel_class from p5.
-- 1. The family notice state is stored: 'none' (nothing to tell), 'not_sent' (a cancel the coach has not told families about yet), 'sent'.
alter table public.class_sessions add column if not exists notice_state text not null default 'none' check (notice_state in ('none','not_sent','sent'));
alter table public.class_sessions add column if not exists notice_sent_at timestamptz;
-- Restoring a cancelled class clears the notice state (nothing is owed to families).
create or replace function coach_private.class_notice_reset() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'cancelled' and new.status <> 'cancelled' then new.notice_state := 'none'; new.notice_sent_at := null; end if;
  return new;
end $$;
drop trigger if exists class_notice_reset on public.class_sessions;
create trigger class_notice_reset before update on public.class_sessions for each row execute function coach_private.class_notice_reset();
-- 2. cancel_class refuses a class whose attendance is already saved, and leaves the family notice as "not yet sent".
create or replace function public.cancel_class(target_session uuid, reason text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; why text := pg_catalog.btrim(coalesce(reason, ''));
begin
  select * into session from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if session.status = 'cancelled' then raise exception 'This class is already cancelled' using errcode = '22023'; end if;
  if session.attendance_revision > 0 or exists (select 1 from public.attendance a where a.session_id = session.id) then
    raise exception 'Attendance exists. This class cannot be cancelled.' using errcode = '22023'; end if;
  if char_length(why) < 3 or char_length(why) > 300 then raise exception 'Give a reason of 3 to 300 characters' using errcode = '22023'; end if;
  update public.class_sessions set status = 'cancelled', cancel_reason = why, notice_state = 'not_sent', notice_sent_at = null where id = session.id;
  return true;
end $$;
revoke all on function public.cancel_class(uuid,text) from public, anon;
grant execute on function public.cancel_class(uuid,text) to authenticated;
-- 3. Telling families is recorded once: the first call flips not_sent to sent and returns true; a second call changes nothing and returns false.
create or replace function public.mark_class_notice_sent(target_session uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  update public.class_sessions set notice_state = 'sent', notice_sent_at = now()
   where id = target_session and notice_state = 'not_sent' and coach_private.owns_academy(academy_id);
  get diagnostics n = row_count; return n = 1;
end $$;
revoke all on function public.mark_class_notice_sent(uuid) from public, anon;
grant execute on function public.mark_class_notice_sent(uuid) to authenticated;
-- 4. One call cancels every class still left on a day for the academy, all or nothing, with a neutral reason (never a health reason). Returns how many.
create or replace function public.cancel_classes_for_day(target_academy uuid, day date)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer; tz text;
begin
  if auth.uid() is null or day is null or not coach_private.owns_academy(target_academy) then raise exception 'Workspace unavailable' using errcode = '42501'; end if;
  select a.timezone into tz from public.academies a where a.id = target_academy;
  update public.class_sessions c set status = 'cancelled', cancel_reason = 'Coach unavailable', notice_state = 'not_sent', notice_sent_at = null
   where c.academy_id = target_academy and c.status = 'scheduled' and c.attendance_revision = 0 and c.ends_at > now()
     and (c.starts_at at time zone coalesce(tz, 'UTC'))::date = day
     and not exists (select 1 from public.attendance a where a.session_id = c.id);
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.cancel_classes_for_day(uuid,date) from public, anon;
grant execute on function public.cancel_classes_for_day(uuid,date) to authenticated;
