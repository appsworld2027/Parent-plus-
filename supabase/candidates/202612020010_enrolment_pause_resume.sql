-- CANDIDATE (Coach Plus, Pause / Resume enrolment, V3 3.2-F5, 2 Dec 2026). NOT applied to any hosted database. Additive only; safe to run twice.
-- Requires: migrations 001-014, candidate 202611290034 (P5), 202611300079 and 202611300081 (assistant attendance). Generated functions below are
-- those files' current versions with ONE added condition each (see section 3); nothing else in them changed.
-- Validated on a disposable in-memory Postgres by tests/enrolment-pause-database.test.ts.
--
-- ROLLBACK (never deletes data): re-run the earlier definitions of save_attendance (202611290034), save_class_attendance (202611120003 then
-- revoke from authenticated as in 202611120004), assistant_class_roster (202611300079), assistant_save_attendance (202611300081) and
-- create_fee_invoice (202611140006); then `drop function public.pause_enrolment(uuid,uuid,date,date), public.resume_enrolment(uuid,uuid),
-- coach_private.enrolment_paused_on(uuid,date), coach_private.enrolment_paused_all_month(uuid,date);`. The table public.enrolment_pauses
-- may stay (it is inert without the functions); drop it only after the founder agrees the pause history is not wanted.

-- 1. Pause history: one row per pause, never deleted ------------------------------------------------------------
create table if not exists public.enrolment_pauses (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  enrolment_id uuid not null references public.enrolments(id),
  paused_from date not null,
  paused_until date,                      -- inclusive last paused day; null = until resumed
  created_by uuid,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,               -- Resume before the pause began cancels it; the row stays
  check (paused_until is null or paused_until >= paused_from)
);
create index if not exists enrolment_pauses_enrolment_idx on public.enrolment_pauses(enrolment_id);
alter table public.enrolment_pauses enable row level security;
revoke all on public.enrolment_pauses from public, anon, authenticated;
grant select on public.enrolment_pauses to authenticated;
drop policy if exists enrolment_pauses_owner_read on public.enrolment_pauses;
create policy enrolment_pauses_owner_read on public.enrolment_pauses for select to authenticated using (coach_private.owns_academy(academy_id));

-- 2. Rules and the two owner actions ---------------------------------------------------------------------------
create or replace function coach_private.enrolment_paused_on(target_enrolment uuid, on_day date)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.enrolment_pauses p where p.enrolment_id = target_enrolment and p.cancelled_at is null
    and p.paused_from <= on_day and (p.paused_until is null or p.paused_until >= on_day));
$$;
revoke all on function coach_private.enrolment_paused_on(uuid,date) from public, anon, authenticated;

-- True only when EVERY day of the month is paused.
create or replace function coach_private.enrolment_paused_all_month(target_enrolment uuid, month_start date)
returns boolean language sql stable security definer set search_path = '' as $$
  select month_start is not null and not exists(
    select 1 from pg_catalog.generate_series(month_start, (month_start + interval '1 month' - interval '1 day')::date, interval '1 day') d
    where not coach_private.enrolment_paused_on(target_enrolment, d::date));
$$;
revoke all on function coach_private.enrolment_paused_all_month(uuid,date) from public, anon, authenticated;

create or replace function public.pause_enrolment(target_student uuid, target_batch uuid, from_day date, until_day date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare target_academy uuid; zone text; today date; start_day date; enrol public.enrolments; arch timestamptz; new_id uuid;
begin
  select s.academy_id, a.timezone, s.archived_at into target_academy, zone, arch from public.students s join public.academies a on a.id = s.academy_id
    where s.id = target_student and coach_private.owns_academy(s.academy_id);
  if target_academy is null then raise exception 'Student unavailable' using errcode = '42501'; end if;
  -- Same exclusive academy lock as end_enrolment/archive_batch; attendance saves take it shared, so a mark cannot slip past a pause.
  perform 1 from public.academies where id = target_academy for update;
  if arch is not null then raise exception 'Student is archived' using errcode = '22023'; end if;
  today := (pg_catalog.now() at time zone zone)::date;
  start_day := coalesce(from_day, today);
  select * into enrol from public.enrolments where academy_id = target_academy and student_id = target_student and batch_id = target_batch for update;
  if enrol.id is null then raise exception 'This student is not in that batch' using errcode = '22023'; end if;
  if start_day < today or start_day > today + 366 then raise exception 'Choose a start date from today to a year ahead' using errcode = '22023'; end if;
  if until_day is not null and (until_day < start_day or until_day > start_day + 366) then raise exception 'The last paused day must be on or after the start and within a year' using errcode = '22023'; end if;
  if enrol.ends_on is not null and enrol.ends_on < start_day then raise exception 'This enrolment has ended' using errcode = '22023'; end if;
  if exists(select 1 from public.attendance att join public.class_sessions cs on cs.id = att.session_id
    where att.academy_id = target_academy and att.student_id = target_student and att.batch_id = target_batch
    and (cs.starts_at at time zone zone)::date >= start_day and (until_day is null or (cs.starts_at at time zone zone)::date <= until_day)) then
    raise exception 'Attendance is already recorded in that period' using errcode = '22023';
  end if;
  -- A class that already ended in the span but has no mark for this child would silently lose its mark: mark it first.
  if exists(select 1 from public.class_sessions cs where cs.academy_id = target_academy and cs.batch_id = target_batch and cs.status <> 'cancelled'
    and cs.ends_at <= pg_catalog.now() and cs.starts_at >= enrol.created_at and (cs.starts_at at time zone zone)::date >= enrol.starts_on and (cs.starts_at at time zone zone)::date >= start_day and (until_day is null or (cs.starts_at at time zone zone)::date <= until_day)
    and not exists(select 1 from public.attendance att where att.session_id = cs.id and att.student_id = target_student)) then
    raise exception 'A class that has already ended has no attendance for this child' using errcode = '22023';
  end if;
  if exists(select 1 from public.enrolment_pauses p where p.enrolment_id = enrol.id and p.cancelled_at is null
    and p.paused_from <= coalesce(until_day, date 'infinity') and coalesce(p.paused_until, date 'infinity') >= start_day) then
    raise exception 'This enrolment is already paused in that period' using errcode = '22023';
  end if;
  insert into public.enrolment_pauses(academy_id, enrolment_id, paused_from, paused_until, created_by)
    values(target_academy, enrol.id, start_day, until_day, auth.uid()) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.pause_enrolment(uuid,uuid,date,date) from public, anon;
grant execute on function public.pause_enrolment(uuid,uuid,date,date) to authenticated;

-- Resume ends every pause that covers today or starts later: a running pause ends yesterday, a future pause is cancelled. Rows are kept.
create or replace function public.resume_enrolment(target_student uuid, target_batch uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare target_academy uuid; zone text; today date; enrol public.enrolments; changed integer := 0; p public.enrolment_pauses;
begin
  select s.academy_id, a.timezone into target_academy, zone from public.students s join public.academies a on a.id = s.academy_id
    where s.id = target_student and coach_private.owns_academy(s.academy_id);
  if target_academy is null then raise exception 'Student unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  today := (pg_catalog.now() at time zone zone)::date;
  select * into enrol from public.enrolments where academy_id = target_academy and student_id = target_student and batch_id = target_batch for update;
  if enrol.id is null then raise exception 'This student is not in that batch' using errcode = '22023'; end if;
  for p in select * from public.enrolment_pauses where enrolment_id = enrol.id and cancelled_at is null and (paused_until is null or paused_until >= today) for update loop
    if p.paused_from < today then update public.enrolment_pauses set paused_until = today - 1 where id = p.id;
    else update public.enrolment_pauses set cancelled_at = pg_catalog.now() where id = p.id; end if;
    changed := changed + 1;
  end loop;
  if changed = 0 then raise exception 'This enrolment is not paused' using errcode = '22023'; end if;
  return true;
end $$;
revoke all on function public.resume_enrolment(uuid,uuid) from public, anon;
grant execute on function public.resume_enrolment(uuid,uuid) to authenticated;

-- 3. Read changes: the same functions as today with one added condition each (paused children are not on the roster; no invoice for a fully paused month) ---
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
    where id=target_session and coach_private.owns_academy(academy_id) for update;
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

create or replace function public.assistant_class_roster(target_session uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.class_sessions; day date;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  s := coach_private.assistant_session(target_session);
  if s.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  if s.starts_at < now() - interval '3 days' or s.starts_at > now() + interval '1 day' then raise exception 'Outside the attendance window' using errcode = '22023'; end if;
  select (s.starts_at at time zone a.timezone)::date into day from public.academies a where a.id = s.academy_id;
  return pg_catalog.jsonb_build_object('id', s.id, 'status', s.status, 'revision', s.attendance_revision,
    'context', s.batch_id::text || '|' || pg_catalog.to_char(s.starts_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || pg_catalog.to_char(s.ends_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || s.status,
    'students', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', st.id, 'name', st.name, 'mark', t.status) order by st.name, st.id)
      from public.enrolments e join public.students st on st.id = e.student_id and st.academy_id = e.academy_id
      left join public.attendance t on t.session_id = s.id and t.student_id = st.id
      where e.academy_id = s.academy_id and e.batch_id = s.batch_id and st.archived_at is null and e.starts_on <= day and (e.ends_on is null or e.ends_on >= day)
        and not coach_private.enrolment_paused_on(e.id, day)), '[]'::jsonb));
end $$;
revoke all on function public.assistant_class_roster(uuid) from public, anon;
grant execute on function public.assistant_class_roster(uuid) to authenticated;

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
      where e.academy_id = s.academy_id and e.batch_id = s.batch_id and e.student_id = child and e.starts_on <= day and (e.ends_on is null or e.ends_on >= day) and st.archived_at is null
        and not coach_private.enrolment_paused_on(e.id, day)) then
      raise exception 'Student is not enrolled for this class' using errcode = '22023';
    end if;
    seen := pg_catalog.array_append(seen, child);
  end loop;
  select count(*) into expected_count from public.enrolments e join public.students st on st.id = e.student_id
    where e.academy_id = s.academy_id and e.batch_id = s.batch_id and st.archived_at is null and e.starts_on <= day and (e.ends_on is null or e.ends_on >= day)
    and not coach_private.enrolment_paused_on(e.id, day);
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

create or replace function public.create_fee_invoice(target_academy uuid, target_invoice uuid,
  target_enrolment uuid, month_start date, due_date date, expected_fee_paise bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare existing public.fee_invoices; fee bigint; child text; batch text;
begin
  if not coach_private.owns_academy(target_academy) or target_invoice is null then
    raise exception 'Invoice unavailable' using errcode='42501';
  end if;
  -- All billing mutations lock the same academy first, serializing balance
  -- decisions and exact-request retries on concurrent devices.
  perform 1 from public.academies where id=target_academy for update;
  select * into existing from public.fee_invoices where id=target_invoice;
  if existing.id is not null then
    if existing.academy_id<>target_academy then raise exception 'Invoice unavailable' using errcode='42501'; end if;
    if existing.enrolment_id is distinct from target_enrolment or existing.billing_month is distinct from month_start
      or existing.due_on is distinct from due_date or existing.amount_paise is distinct from expected_fee_paise then
      raise exception 'Request details changed' using errcode='22023';
    end if;
    return existing.id;
  end if;
  if month_start is null or month_start not between date '2000-01-01' and date '2100-12-01'
    or extract(day from month_start)<>1 or due_date is null or due_date not between date '2000-01-01' and date '2100-12-31'
    or expected_fee_paise is null or expected_fee_paise not between 1 and 100000000000 then
    raise exception 'Check billing month, fee and due date' using errcode='22023';
  end if;
  select b.monthly_fee_paise,s.name,b.name into fee,child,batch from public.enrolments e
    join public.students s on s.id=e.student_id join public.batches b on b.id=e.batch_id
    where e.id=target_enrolment and e.academy_id=target_academy and s.archived_at is null and b.archived_at is null
      and e.starts_on<(month_start+interval '1 month')::date and (e.ends_on is null or e.ends_on>=month_start)
    for share of e,s,b;
  if fee is null then raise exception 'Enrolment unavailable for this month' using errcode='22023'; end if;
  -- Pause/Resume: a month paused for every day is not billed. A partly paused month is billed in full (the coach adjusts by voiding).
  if coach_private.enrolment_paused_all_month(target_enrolment,month_start) then raise exception 'Enrolment is paused for this month' using errcode='22023'; end if;
  if fee<>expected_fee_paise then raise exception 'Fee changed; review current fee' using errcode='40001'; end if;
  insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by)
    values(target_invoice,target_academy,target_enrolment,month_start,due_date,fee,child,batch,auth.uid());
  return target_invoice;
end $$;
revoke all on function public.create_fee_invoice(uuid,uuid,uuid,date,date,bigint) from public,anon;
grant execute on function public.create_fee_invoice(uuid,uuid,uuid,date,date,bigint) to authenticated;

notify pgrst, 'reload schema';
