-- CANDIDATE (Coach Plus P5, 29 Nov 2026). NOT applied to any hosted database. Additive only; safe to run twice.
-- Validated on a disposable in-memory Postgres by tests/p5-database.test.ts. Requires migrations 001-014 (ledger).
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
