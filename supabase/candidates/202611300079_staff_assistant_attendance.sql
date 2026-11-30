-- CANDIDATE (Coach Plus G7 step 1: read-only assistant, attendance only). Additive only; safe to run twice.
-- Does NOT change coach_private.owns_academy or any existing policy/function: an assistant gets no table access, only the narrow functions below.
-- Validated on a disposable in-memory Postgres by tests/staff-assistant-database.test.ts. Requires migrations 001-014 and the P5 candidate (excused status, attendance history).
create table if not exists public.academy_assistants (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  user_id uuid not null references auth.users(id),
  granted_by uuid not null references auth.users(id),
  granted_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  unique (id, academy_id)
);
create unique index if not exists academy_assistants_one_active on public.academy_assistants(academy_id, user_id) where revoked_at is null;
create index if not exists academy_assistants_user_idx on public.academy_assistants(user_id) where revoked_at is null;
create table if not exists public.academy_assistant_batches (
  assistant_id uuid not null,
  academy_id uuid not null,
  batch_id uuid not null,
  primary key (assistant_id, batch_id),
  foreign key (assistant_id, academy_id) references public.academy_assistants(id, academy_id),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
create table if not exists public.academy_assistant_log (
  id bigint generated always as identity primary key,
  academy_id uuid not null references public.academies(id),
  assistant_id uuid not null,
  actor uuid not null,
  action text not null check (action in ('granted','revoked','attendance_saved')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (assistant_id, academy_id) references public.academy_assistants(id, academy_id)
);
create index if not exists academy_assistant_log_idx on public.academy_assistant_log(academy_id, id);

create or replace function coach_private.assistant_log_immutable() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'The assistant log cannot be changed' using errcode = '42501'; end $$;
revoke all on function coach_private.assistant_log_immutable() from public, anon, authenticated;
drop trigger if exists assistant_log_no_change on public.academy_assistant_log;
create trigger assistant_log_no_change before update or delete on public.academy_assistant_log for each row execute function coach_private.assistant_log_immutable();
drop trigger if exists assistant_log_no_truncate on public.academy_assistant_log;
create trigger assistant_log_no_truncate before truncate on public.academy_assistant_log for each statement execute function coach_private.assistant_log_immutable();

alter table public.academy_assistants enable row level security;
alter table public.academy_assistant_batches enable row level security;
alter table public.academy_assistant_log enable row level security;
revoke all on public.academy_assistants, public.academy_assistant_batches, public.academy_assistant_log from public, anon, authenticated;
-- The owner may read these three tables directly; nobody can write them except through the functions below.
grant select on public.academy_assistants, public.academy_assistant_batches, public.academy_assistant_log to authenticated;
drop policy if exists assistants_owner_read on public.academy_assistants;
create policy assistants_owner_read on public.academy_assistants for select to authenticated using (coach_private.owns_academy(academy_id));
drop policy if exists assistant_batches_owner_read on public.academy_assistant_batches;
create policy assistant_batches_owner_read on public.academy_assistant_batches for select to authenticated using (coach_private.owns_academy(academy_id));
drop policy if exists assistant_log_owner_read on public.academy_assistant_log;
create policy assistant_log_owner_read on public.academy_assistant_log for select to authenticated using (coach_private.owns_academy(academy_id));

-- The caller's active grant (not revoked, not expired) or null.
create or replace function coach_private.active_assistant(for_user uuid) returns table(id uuid, academy_id uuid)
language sql stable security definer set search_path = '' as $$
  select a.id, a.academy_id from public.academy_assistants a
  where a.user_id = for_user and a.revoked_at is null and a.expires_at > now();
$$;
revoke all on function coach_private.active_assistant(uuid) from public, anon, authenticated;

create or replace function public.grant_assistant(target_academy uuid, assistant_email text, batch_ids uuid[], valid_days integer default 90)
returns uuid language plpgsql security definer set search_path = '' as $$
declare em text := pg_catalog.lower(pg_catalog.btrim(coalesce(assistant_email, ''))); target uuid; new_id uuid; n integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 79));
  if valid_days is null or valid_days not between 1 and 365 then raise exception 'Choose 1 to 365 days' using errcode = '22023'; end if;
  if batch_ids is null then raise exception 'Choose 1 to 50 batches' using errcode = '22023'; end if;
  n := coalesce(pg_catalog.cardinality(batch_ids), 0);
  if n not between 1 and 50 or (select count(distinct b) from pg_catalog.unnest(batch_ids) b) <> n then raise exception 'Choose 1 to 50 different batches' using errcode = '22023'; end if;
  if (select count(*) from public.batches b where b.academy_id = target_academy and b.archived_at is null and b.id = any(batch_ids)) <> n then
    raise exception 'Choose batches of this academy that are not archived' using errcode = '22023';
  end if;
  select u.id into target from auth.users u
    where pg_catalog.lower(u.email) = em and em <> '' and u.email_confirmed_at is not null and u.deleted_at is null
      and coalesce(u.is_anonymous, false) = false and (u.banned_until is null or u.banned_until <= now());
  if target is null or target = auth.uid() then raise exception 'That account is not available' using errcode = '22023'; end if;
  if exists(select 1 from public.academy_assistants a where a.academy_id = target_academy and a.user_id = target and a.revoked_at is null) then
    raise exception 'Already an assistant; remove first to change batches' using errcode = '22023';
  end if;
  if (select count(*) from public.academy_assistants a where a.academy_id = target_academy and a.revoked_at is null and a.expires_at > now()) >= 20 then
    raise exception 'Too many assistants; remove some first' using errcode = '22023';
  end if;
  insert into public.academy_assistants(academy_id, user_id, granted_by, expires_at)
    values (target_academy, target, auth.uid(), now() + pg_catalog.make_interval(days => valid_days)) returning id into new_id;
  insert into public.academy_assistant_batches(assistant_id, academy_id, batch_id) select new_id, target_academy, b from pg_catalog.unnest(batch_ids) b;
  insert into public.academy_assistant_log(academy_id, assistant_id, actor, action, detail)
    values (target_academy, new_id, auth.uid(), 'granted', pg_catalog.jsonb_build_object('batches', n, 'days', valid_days));
  return new_id;
end $$;

create or replace function public.revoke_assistant(target_assistant uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare a public.academy_assistants;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into a from public.academy_assistants x where x.id = target_assistant and coach_private.owns_academy(x.academy_id) for update;
  if a.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if a.revoked_at is not null then raise exception 'Already removed' using errcode = '22023'; end if;
  update public.academy_assistants set revoked_at = now() where id = a.id;
  insert into public.academy_assistant_log(academy_id, assistant_id, actor, action) values (a.academy_id, a.id, auth.uid(), 'revoked');
  return true;
end $$;

create or replace function public.list_assistants(target_academy uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  return coalesce((select pg_catalog.jsonb_agg(r order by r->>'granted_at' desc) from (
    select pg_catalog.jsonb_build_object('id', a.id, 'email', u.email, 'granted_at', a.granted_at, 'expires_at', a.expires_at, 'revoked_at', a.revoked_at,
      'status', case when a.revoked_at is not null then 'removed' when a.expires_at <= now() then 'expired' else 'active' end,
      'batches', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', b.id, 'name', b.name) order by b.name) from public.academy_assistant_batches ab join public.batches b on b.id = ab.batch_id and b.academy_id = ab.academy_id where ab.assistant_id = a.id), '[]'::jsonb)) r
    from public.academy_assistants a join auth.users u on u.id = a.user_id where a.academy_id = target_academy order by a.granted_at desc limit 100) q), '[]'::jsonb);
end $$;

-- Classes of the caller's assigned batches in [from_ts, to_ts] (at most 14 days). Nothing else about the academy.
create or replace function public.assistant_classes(from_ts timestamptz, to_ts timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if from_ts is null or to_ts is null or to_ts < from_ts or to_ts - from_ts > interval '14 days' then raise exception 'Choose a window of up to 14 days' using errcode = '22023'; end if;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', s.id, 'batch_id', s.batch_id, 'batch_name', b.name, 'starts_at', s.starts_at, 'ends_at', s.ends_at,
      'room', s.room, 'status', s.status, 'attendance_revision', s.attendance_revision) order by s.starts_at)
    from coach_private.active_assistant(auth.uid()) g
    join public.academy_assistant_batches ab on ab.assistant_id = g.id and ab.academy_id = g.academy_id
    join public.batches b on b.id = ab.batch_id and b.academy_id = ab.academy_id and b.archived_at is null
    join public.class_sessions s on s.batch_id = ab.batch_id and s.academy_id = ab.academy_id
    where s.starts_at >= from_ts and s.starts_at <= to_ts), '[]'::jsonb);
end $$;

-- Which screen to show: null for everyone who is not an active assistant.
create or replace function public.assistant_my_access()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select ag.id, ag.academy_id into g from coach_private.active_assistant(auth.uid()) ag limit 1;
  if g.id is null then return null; end if;
  return (select pg_catalog.jsonb_build_object('academy_id', a.id, 'academy_name', a.name, 'expires_at', x.expires_at,
    'batches', coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', b.id, 'name', b.name) order by b.name) from public.academy_assistant_batches ab join public.batches b on b.id = ab.batch_id and b.academy_id = ab.academy_id and b.archived_at is null where ab.assistant_id = g.id), '[]'::jsonb))
    from public.academy_assistants x join public.academies a on a.id = x.academy_id where x.id = g.id);
end $$;

create or replace function coach_private.assistant_session(target_session uuid) returns public.class_sessions
language sql stable security definer set search_path = '' as $$
  select s.* from coach_private.active_assistant(auth.uid()) g
  join public.academy_assistant_batches ab on ab.assistant_id = g.id and ab.academy_id = g.academy_id
  join public.batches b on b.id = ab.batch_id and b.academy_id = ab.academy_id and b.archived_at is null
  join public.class_sessions s on s.batch_id = ab.batch_id and s.academy_id = ab.academy_id
  where s.id = target_session;
$$;
revoke all on function coach_private.assistant_session(uuid) from public, anon, authenticated;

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
      where e.academy_id = s.academy_id and e.batch_id = s.batch_id and st.archived_at is null and e.starts_on <= day and (e.ends_on is null or e.ends_on >= day)), '[]'::jsonb));
end $$;

create or replace function public.assistant_save_attendance(target_session uuid, expected_revision integer, expected_context text, marks jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare s public.class_sessions; g record; day date; item jsonb; seen uuid[] := '{}'; child uuid; expected_count integer; actual text; next_revision integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  s := coach_private.assistant_session(target_session);
  if s.id is null then raise exception 'Class unavailable' using errcode = '42501'; end if;
  select * into s from public.class_sessions where id = s.id for update;
  select ag.id into g from coach_private.active_assistant(auth.uid()) ag where ag.academy_id = s.academy_id;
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

revoke all on function public.grant_assistant(uuid,text,uuid[],integer), public.revoke_assistant(uuid), public.list_assistants(uuid),
  public.assistant_classes(timestamptz,timestamptz), public.assistant_class_roster(uuid), public.assistant_save_attendance(uuid,integer,text,jsonb), public.assistant_my_access() from public, anon;
grant execute on function public.grant_assistant(uuid,text,uuid[],integer), public.revoke_assistant(uuid), public.list_assistants(uuid),
  public.assistant_classes(timestamptz,timestamptz), public.assistant_class_roster(uuid), public.assistant_save_attendance(uuid,integer,text,jsonb), public.assistant_my_access() to authenticated;
