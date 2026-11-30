-- CANDIDATE (Coach Plus G3: make-up classes). Additive only. Coach-private. Needs the excused attendance status (P5, 202611290034).
-- A make-up offer is its own record. It never changes attendance, the original class or the enrolment.
create table if not exists public.makeup_offers (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null,
  student_id uuid not null,
  original_session_id uuid not null,
  reason text not null check (reason in ('excused','cancelled')),
  proposed_time text not null check (char_length(proposed_time) between 1 and 120),
  status text not null default 'offered' check (status in ('offered','accepted','declined','completed')),
  decided_at timestamptz,
  completed_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (original_session_id, student_id),
  foreign key (student_id, academy_id) references public.students(id, academy_id),
  foreign key (original_session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id)
);
create index if not exists makeup_offers_batch_idx on public.makeup_offers(academy_id, batch_id, created_at);
alter table public.makeup_offers enable row level security;
revoke all on public.makeup_offers from public, anon, authenticated;
grant select on public.makeup_offers to authenticated;
drop policy if exists makeup_offers_read on public.makeup_offers;
create policy makeup_offers_read on public.makeup_offers for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.offer_makeup(target_session uuid, target_student uuid, proposed_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare s record; why text; class_day date; t text := btrim(coalesce(proposed_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id, batch_id, status into s from public.class_sessions where id = target_session and coach_private.owns_academy(academy_id);
  if s.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(t) not between 1 and 120 then raise exception 'Time must be 1 to 120 characters' using errcode = '22023'; end if;
  select (cs.starts_at at time zone a.timezone)::date into class_day from public.class_sessions cs join public.academies a on a.id = cs.academy_id where cs.id = s.id;
  if not exists (select 1 from public.enrolments e join public.students st on st.id = e.student_id where e.student_id = target_student and e.batch_id = s.batch_id and e.academy_id = s.academy_id and st.archived_at is null and e.starts_on <= class_day and (e.ends_on is null or e.ends_on >= class_day)) then
    raise exception 'Student is not in this batch' using errcode = '22023'; end if;
  if s.status = 'cancelled' then why := 'cancelled';
  elsif exists (select 1 from public.attendance a where a.session_id = s.id and a.student_id = target_student and a.status = 'excused') then why := 'excused';
  else raise exception 'Only excused students or cancelled classes can have a make-up' using errcode = '22023'; end if;
  insert into public.makeup_offers(academy_id, batch_id, student_id, original_session_id, reason, proposed_time, created_by)
    values (s.academy_id, s.batch_id, target_student, s.id, why, t, auth.uid()) returning id into new_id;
  return new_id;
exception when unique_violation then raise exception 'A make-up was already offered for this class' using errcode = '22023';
end $$;

create or replace function public.log_makeup_reply(target_offer uuid, reply_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare o record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into o from public.makeup_offers where id = target_offer and coach_private.owns_academy(academy_id) for update;
  if o.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if reply_in not in ('accepted','declined') then raise exception 'Unknown reply' using errcode = '22023'; end if;
  if o.status <> 'offered' then raise exception 'Reply already logged' using errcode = '22023'; end if;
  update public.makeup_offers set status = reply_in, decided_at = now() where id = o.id;
  return reply_in;
end $$;

create or replace function public.complete_makeup(target_offer uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare o record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into o from public.makeup_offers where id = target_offer and coach_private.owns_academy(academy_id) for update;
  if o.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if o.status <> 'accepted' then raise exception 'The family has not said yes' using errcode = '22023'; end if;
  update public.makeup_offers set status = 'completed', completed_at = now() where id = o.id;
  return true;
end $$;
revoke all on function public.offer_makeup(uuid,uuid,text), public.log_makeup_reply(uuid,text), public.complete_makeup(uuid) from public, anon;
grant execute on function public.offer_makeup(uuid,uuid,text), public.log_makeup_reply(uuid,text), public.complete_makeup(uuid) to authenticated;
