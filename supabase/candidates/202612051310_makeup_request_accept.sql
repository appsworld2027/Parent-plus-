-- CANDIDATE (V4 lane L4, S-35): make-up request by the parent, slot with capacity proposed by the coach, accept by the child's own parent.
-- Additive only. Needs 202611300071_makeup_classes (excused status) and the parent workspace (parent_coach_links). Never changes attendance or the original class.
create table if not exists public.makeup_slots (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null references public.batches(id),
  starts_at timestamptz not null,
  capacity integer not null check (capacity between 1 and 100),
  booked_base integer not null default 0 check (booked_base between 0 and 100),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (id, academy_id)
);
create table if not exists public.makeup_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  student_id uuid not null,
  original_session_id uuid not null,
  reason text not null check (reason in ('excused','cancelled')),
  status text not null default 'requested' check (status in ('requested','proposed','accepted','expired')),
  slot_id uuid,
  requested_by uuid not null references auth.users(id),
  requested_at timestamptz not null default now(),
  proposed_at timestamptz,
  expires_at timestamptz,
  accepted_at timestamptz,
  unique (original_session_id, student_id),
  foreign key (student_id, academy_id) references public.students(id, academy_id),
  foreign key (original_session_id, academy_id) references public.class_sessions(id, academy_id),
  foreign key (slot_id, academy_id) references public.makeup_slots(id, academy_id)
);
alter table public.makeup_slots enable row level security;
alter table public.makeup_requests enable row level security;
revoke all on public.makeup_slots, public.makeup_requests from public, anon, authenticated;
grant select on public.makeup_slots, public.makeup_requests to authenticated;
drop policy if exists makeup_slots_read on public.makeup_slots;
create policy makeup_slots_read on public.makeup_slots for select to authenticated using (coach_private.owns_academy(academy_id));
drop policy if exists makeup_requests_read on public.makeup_requests;
create policy makeup_requests_read on public.makeup_requests for select to authenticated using (
  coach_private.owns_academy(academy_id)
  or exists (select 1 from public.parent_coach_links l where l.academy_id = makeup_requests.academy_id and l.student_id = makeup_requests.student_id and l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)));

create or replace function public.request_makeup(target_session uuid, target_student uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s record; why text; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id, status into s from public.class_sessions where id = target_session;
  if s.id is null or not exists (select 1 from public.parent_coach_links l where l.academy_id = s.academy_id and l.student_id = target_student and l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)) then
    raise exception 'Not available' using errcode = '42501'; end if;
  if s.status = 'cancelled' then why := 'cancelled';
  elsif exists (select 1 from public.attendance a where a.session_id = s.id and a.student_id = target_student and a.status = 'excused') then why := 'excused';
  else raise exception 'Only an excused absence or a cancelled class can have a make-up' using errcode = '22023'; end if;
  insert into public.makeup_requests(academy_id, student_id, original_session_id, reason, requested_by) values (s.academy_id, target_student, s.id, why, auth.uid()) returning id into new_id;
  return new_id;
exception when unique_violation then raise exception 'A make-up was already requested for this class' using errcode = '22023';
end $$;

create or replace function public.create_makeup_slot(target_batch uuid, starts_in timestamptz, capacity_in integer, booked_in integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b record; new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if starts_in is null or capacity_in is null or booked_in is null or capacity_in not between 1 and 100 or booked_in not between 0 and capacity_in then raise exception 'Check the class size' using errcode = '22023'; end if;
  insert into public.makeup_slots(academy_id, batch_id, starts_at, capacity, booked_base, created_by) values (b.academy_id, b.id, starts_in, capacity_in, booked_in, auth.uid()) returning id into new_id;
  return new_id;
end $$;

create or replace function public.propose_makeup_slot(target_request uuid, target_slot uuid)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare r record; sl record; taken integer; until_at timestamptz := now() + interval '7 days';
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id, status into r from public.makeup_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'requested' then raise exception 'This request already has a proposal' using errcode = '22023'; end if;
  select id, capacity, booked_base into sl from public.makeup_slots where id = target_slot and academy_id = r.academy_id for update;
  if sl.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  select sl.booked_base + count(*) into taken from public.makeup_requests where slot_id = sl.id and status = 'accepted';
  if taken >= sl.capacity then raise exception 'That class is full' using errcode = '22023'; end if;
  update public.makeup_requests set status = 'proposed', slot_id = sl.id, proposed_at = now(), expires_at = until_at where id = r.id;
  return until_at;
end $$;

create or replace function public.accept_makeup(target_request uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r record; sl record; taken integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select q.id, q.academy_id, q.student_id, q.status, q.slot_id, q.expires_at into r from public.makeup_requests q where q.id = target_request
    and exists (select 1 from public.parent_coach_links l where l.academy_id = q.academy_id and l.student_id = q.student_id and l.active and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id)) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'proposed' then raise exception 'There is nothing to accept' using errcode = '22023'; end if;
  if r.expires_at <= now() then raise exception 'This proposal has expired' using errcode = '22023'; end if;
  select id, capacity, booked_base into sl from public.makeup_slots where id = r.slot_id for update;
  select sl.booked_base + count(*) into taken from public.makeup_requests where slot_id = sl.id and status = 'accepted';
  if taken >= sl.capacity then raise exception 'That class is full' using errcode = '22023'; end if;
  update public.makeup_requests set status = 'accepted', accepted_at = now() where id = r.id;
  return true;
end $$;
revoke all on function public.request_makeup(uuid,uuid), public.create_makeup_slot(uuid,timestamptz,integer,integer), public.propose_makeup_slot(uuid,uuid), public.accept_makeup(uuid) from public, anon;
grant execute on function public.request_makeup(uuid,uuid), public.create_makeup_slot(uuid,timestamptz,integer,integer), public.propose_makeup_slot(uuid,uuid), public.accept_makeup(uuid) to authenticated;
