-- CANDIDATE (Coach Plus P5, 29 Nov 2026). NOT applied to any hosted database. Additive only; safe to run twice.
-- Validated on a disposable in-memory Postgres by tests/p5-database.test.ts. Requires migrations 001-014 (ledger).
-- NOTE: supabase/candidates/202611170019_workspace_attendance.sql still allows only present/late/absent; update it to include 'excused' before it is ever applied after this file.
-- Contents: 1 excused attendance status; 2 attendance history + correction with reason; 3 restore student/batch;
--           4 leave one batch with end date; 5 instructor; 6 cancel reason.

-- 1. Excused status -------------------------------------------------------------------------------------------
alter table public.attendance drop constraint if exists attendance_status_check;
alter table public.attendance add constraint attendance_status_check check (status in ('present','late','absent','excused'));

create or replace function public.save_attendance(target_session uuid, marks jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; item jsonb; seen uuid[] := '{}'; child uuid; marked integer := 0; session_date date;
begin
  select * into session from public.class_sessions
    where id = target_session and coach_private.owns_academy(academy_id) for update;
  if session.id is null or not coach_private.owns_academy(session.academy_id) then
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
      and e.starts_on <= session_date and (e.ends_on is null or e.ends_on >= session_date) and s.archived_at is null) then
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

-- 2. Attendance history (versions) and correction with a reason ------------------------------------------------
create table if not exists public.attendance_history (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  session_id uuid not null,
  batch_id uuid not null,
  student_id uuid not null,
  version integer not null check (version >= 1),
  previous_status text check (previous_status is null or previous_status in ('present','late','absent','excused')),
  new_status text not null check (new_status in ('present','late','absent','excused')),
  reason text check (reason is null or char_length(reason) between 3 and 300),
  changed_by uuid,
  changed_at timestamptz not null default now(),
  unique (session_id, student_id, version),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id)
);
alter table public.attendance_history enable row level security;
revoke all on public.attendance_history from public, anon, authenticated;
grant select on public.attendance_history to authenticated;
drop policy if exists attendance_history_coach_read on public.attendance_history;
create policy attendance_history_coach_read on public.attendance_history for select to authenticated using (coach_private.owns_academy(academy_id));

-- Every status change is versioned, whichever function made it. The reason comes from the correction function only.
create or replace function coach_private.record_attendance_history() returns trigger
language plpgsql security definer set search_path = '' as $$
declare next_version integer; why text;
begin
  if tg_op = 'INSERT' then
    insert into public.attendance_history(academy_id,session_id,batch_id,student_id,version,previous_status,new_status,changed_by)
      values(new.academy_id,new.session_id,new.batch_id,new.student_id,1,null,new.status,auth.uid()) on conflict do nothing;
    return new;
  end if;
  if new.status is not distinct from old.status then return new; end if;
  select coalesce(max(version),0) into next_version from public.attendance_history where session_id=new.session_id and student_id=new.student_id;
  if next_version = 0 then
    insert into public.attendance_history(academy_id,session_id,batch_id,student_id,version,previous_status,new_status,changed_by,changed_at)
      values(new.academy_id,new.session_id,new.batch_id,new.student_id,1,null,old.status,null,old.updated_at);
    next_version := 1;
  end if;
  why := nullif(pg_catalog.btrim(coalesce(pg_catalog.current_setting('coach.correction_reason', true), '')), '');
  insert into public.attendance_history(academy_id,session_id,batch_id,student_id,version,previous_status,new_status,reason,changed_by)
    values(new.academy_id,new.session_id,new.batch_id,new.student_id,next_version+1,old.status,new.status,why,auth.uid());
  return new;
end $$;
revoke all on function coach_private.record_attendance_history() from public, anon, authenticated;
drop trigger if exists attendance_history_record on public.attendance;
create trigger attendance_history_record after insert or update of status on public.attendance
  for each row execute function coach_private.record_attendance_history();

-- Correct one or more saved marks of a class, with a reason. Atomic; revision-checked like the normal save.
create or replace function public.correct_class_attendance(target_session uuid, expected_revision integer, changes jsonb, change_reason text)
returns integer language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; item jsonb; seen uuid[] := '{}'; child uuid; new_mark text; current_mark text; why text; next_revision integer;
begin
  select * into session from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id) for update;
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

-- 3. Restore a student or a batch ---------------------------------------------------------------------------
-- Archiving never removed enrolments, marks, fees or active parent connections, so a restore only lifts the archive.
-- Invitations revoked at archive time stay revoked: the coach issues a new one. Returns how many parent connections are active.
create or replace function public.restore_student(target_student uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare target_academy uuid; linked integer;
begin
  select academy_id into target_academy from public.students where id = target_student and coach_private.owns_academy(academy_id);
  if target_academy is null then raise exception 'Student unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  update public.students set archived_at = null where id = target_student and academy_id = target_academy and archived_at is not null;
  select count(*)::integer into linked from public.parent_coach_links where academy_id = target_academy and student_id = target_student and active;
  return linked;
end $$;
revoke all on function public.restore_student(uuid) from public, anon;
grant execute on function public.restore_student(uuid) to authenticated;

-- An archived batch takes no new classes, so refuse to archive while a scheduled class is still ahead: families would still expect it.
create or replace function public.archive_batch(target_batch uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare target_academy uuid;
begin
  select academy_id into target_academy from public.batches where id = target_batch and coach_private.owns_academy(academy_id);
  if target_academy is null then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  if exists(select 1 from public.class_sessions where batch_id = target_batch and academy_id = target_academy and status = 'scheduled' and starts_at > now()) then
    raise exception 'Cancel or complete the upcoming classes of this batch first' using errcode = '22023';
  end if;
  update public.batches set archived_at = coalesce(archived_at, now()) where id = target_batch and academy_id = target_academy;
  return true;
end $$;
revoke all on function public.archive_batch(uuid) from public, anon;
grant execute on function public.archive_batch(uuid) to authenticated;

create or replace function public.restore_batch(target_batch uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare target public.batches;
begin
  select * into target from public.batches where id = target_batch and coach_private.owns_academy(academy_id);
  if target.id is null then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target.academy_id for update;
  if exists(select 1 from public.batches b where b.academy_id = target.academy_id and b.id <> target.id and b.archived_at is null
    and pg_catalog.lower(pg_catalog.regexp_replace(pg_catalog.btrim(b.name), '\s+', ' ', 'g')) = pg_catalog.lower(pg_catalog.regexp_replace(pg_catalog.btrim(target.name), '\s+', ' ', 'g'))) then
    raise exception 'An active batch with this name already exists' using errcode = '23505';
  end if;
  update public.batches set archived_at = null where id = target.id;
  return true;
end $$;
revoke all on function public.restore_batch(uuid) from public, anon;
grant execute on function public.restore_batch(uuid) to authenticated;

-- 4. Leave one batch with an end date -------------------------------------------------------------------------
-- end_date null undoes a FUTURE end date. Past marks are never rewritten: an end date before a marked class is refused.
create or replace function public.end_enrolment(target_student uuid, target_batch uuid, end_date date)
returns boolean language plpgsql security definer set search_path = '' as $$
declare target_academy uuid; zone text; today date; enrol public.enrolments;
begin
  select s.academy_id, a.timezone into target_academy, zone from public.students s join public.academies a on a.id = s.academy_id
    where s.id = target_student and coach_private.owns_academy(s.academy_id);
  if target_academy is null then raise exception 'Student unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  today := (pg_catalog.now() at time zone zone)::date;
  select * into enrol from public.enrolments where academy_id = target_academy and student_id = target_student and batch_id = target_batch for update;
  if enrol.id is null then raise exception 'This student is not in that batch' using errcode = '22023'; end if;
  if end_date is null then
    if enrol.ends_on is not null and enrol.ends_on < today then raise exception 'A past end date cannot be undone' using errcode = '22023'; end if;
    update public.enrolments set ends_on = null where id = enrol.id; return true;
  end if;
  if end_date < enrol.starts_on then raise exception 'The end date is before the start date' using errcode = '22023'; end if;
  if exists(select 1 from public.attendance att join public.class_sessions cs on cs.id = att.session_id
    where att.academy_id = target_academy and att.student_id = target_student and att.batch_id = target_batch
    and (cs.starts_at at time zone zone)::date > end_date) then
    raise exception 'This student has attendance recorded after that date' using errcode = '22023';
  end if;
  update public.enrolments set ends_on = end_date where id = enrol.id;
  return true;
end $$;
revoke all on function public.end_enrolment(uuid,uuid,date) from public, anon;
grant execute on function public.end_enrolment(uuid,uuid,date) to authenticated;

-- 5. Instructor ------------------------------------------------------------------------------------------------
alter table public.batches add column if not exists instructor text not null default '' check (char_length(instructor) <= 100);
alter table public.class_sessions add column if not exists instructor text check (instructor is null or char_length(instructor) between 1 and 100);
create or replace function public.set_class_instructor(target_session uuid, instructor_name text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare name text := nullif(pg_catalog.btrim(coalesce(instructor_name, '')), '');
begin
  if name is not null and char_length(name) > 100 then raise exception 'Use up to 100 characters for the instructor' using errcode = '22023'; end if;
  update public.class_sessions set instructor = name where id = target_session and coach_private.owns_academy(academy_id);
  if not found then raise exception 'Class unavailable' using errcode = '42501'; end if;
  return true;
end $$;
revoke all on function public.set_class_instructor(uuid,text) from public, anon;
grant execute on function public.set_class_instructor(uuid,text) to authenticated;

-- 6. Cancel with a reason ------------------------------------------------------------------------------------------
alter table public.class_sessions add column if not exists cancel_reason text check (cancel_reason is null or char_length(cancel_reason) between 3 and 300);
create or replace function coach_private.clear_cancel_reason() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from 'cancelled' then new.cancel_reason := null; end if;
  return new;
end $$;
revoke all on function coach_private.clear_cancel_reason() from public, anon, authenticated;
drop trigger if exists class_sessions_clear_cancel_reason on public.class_sessions;
create trigger class_sessions_clear_cancel_reason before update of status on public.class_sessions for each row execute function coach_private.clear_cancel_reason();

create or replace function public.cancel_class(target_session uuid, reason text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare session public.class_sessions; why text := pg_catalog.btrim(coalesce(reason, ''));
begin
  select * into session from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id) for update;
  if session.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if session.status = 'cancelled' then raise exception 'This class is already cancelled' using errcode = '22023'; end if;
  if char_length(why) < 3 or char_length(why) > 300 then raise exception 'Give a reason of 3 to 300 characters' using errcode = '22023'; end if;
  update public.class_sessions set status = 'cancelled', cancel_reason = why where id = session.id;
  return true;
end $$;
revoke all on function public.cancel_class(uuid,text) from public, anon;
grant execute on function public.cancel_class(uuid,text) to authenticated;
-- 7. Cancelling goes through cancel_class (reason required). The plain class save no longer cancels. -------------------------
create or replace function public.save_class_session(
  target_academy uuid, target_session uuid, target_batch uuid,
  begins_at timestamptz, finishes_at timestamptz, class_room text default '', class_status text default 'scheduled'
) returns uuid language plpgsql security definer set search_path='' as $$
declare existing public.class_sessions;
begin
  if target_session is null or not coach_private.owns_academy(target_academy) then
    raise exception 'Workspace unavailable' using errcode='42501';
  end if;
  if begins_at is null or finishes_at is null or not pg_catalog.isfinite(begins_at) or not pg_catalog.isfinite(finishes_at)
    or finishes_at<=begins_at or length(coalesce(class_room,''))>100
    or class_status is null or class_status not in ('scheduled','completed','cancelled') then
    raise exception 'Check class details' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_session::text,0));
  select * into existing from public.class_sessions where id=target_session for update;
  if existing.id is not null and existing.academy_id<>target_academy then
    raise exception 'Class unavailable' using errcode='42501';
  end if;
  if class_status='cancelled' and (existing.id is null or existing.status<>'cancelled') then
    raise exception 'Cancel a class with a reason' using errcode='22023';
  end if;
  if not exists(select 1 from public.batches where id=target_batch and academy_id=target_academy and archived_at is null) then
    raise exception 'Batch unavailable' using errcode='42501';
  end if;
  if existing.id is not null and exists(select 1 from public.attendance where session_id=target_session)
    and (existing.batch_id<>target_batch or existing.starts_at<>begins_at or existing.ends_at<>finishes_at) then
    raise exception 'Recorded attendance protects class times; cancel and create a replacement class' using errcode='22023';
  end if;
  insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at,room,status)
    values(target_session,target_academy,target_batch,begins_at,finishes_at,trim(coalesce(class_room,'')),class_status)
    on conflict(id) do update set batch_id=excluded.batch_id,starts_at=excluded.starts_at,ends_at=excluded.ends_at,room=excluded.room,status=excluded.status;
  return target_session;
end;
$$;
revoke all on function public.save_class_session(uuid,uuid,uuid,timestamptz,timestamptz,text,text) from public,anon;
grant execute on function public.save_class_session(uuid,uuid,uuid,timestamptz,timestamptz,text,text) to authenticated;
notify pgrst, 'reload schema';
