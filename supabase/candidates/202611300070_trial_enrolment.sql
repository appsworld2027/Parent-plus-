-- CANDIDATE (Coach Plus G1: trial enrolment). Additive only; builds on 202611290035_trial_requests.sql. Coach-private.
-- Propose a time, send a seat offer (waitlisted only), log the family reply, and enrol the child (student + contact + enrolment) in one step.
alter table public.trial_requests add column if not exists proposed_time text check (proposed_time is null or char_length(proposed_time) between 1 and 120);
alter table public.trial_requests add column if not exists seat_offered_at timestamptz;
alter table public.trial_requests add column if not exists family_reply text check (family_reply is null or family_reply in ('accepted','declined'));
alter table public.trial_requests add column if not exists enrolled_student_id uuid;
alter table public.trial_requests add column if not exists enrolled_at timestamptz;
alter table public.trial_requests drop constraint if exists trial_requests_status_check;
alter table public.trial_requests add constraint trial_requests_status_check check (status in ('requested','waitlisted','accepted','declined','enrolled'));

create or replace function public.decide_trial_request(target_request uuid, decision text, note_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if decision not in ('accepted','declined','waitlisted') then raise exception 'Unknown decision' using errcode = '22023'; end if;
  if r.status in ('accepted','declined','enrolled') or r.status = decision then raise exception 'Already decided' using errcode = '22023'; end if;
  if char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  update public.trial_requests set status = decision, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  return decision;
end $$;

create or replace function public.propose_trial_time(target_request uuid, proposal_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record; p text := btrim(coalesce(proposal_in, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, academy_id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status in ('declined','enrolled') then raise exception 'Request is closed' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  if char_length(p) not between 1 and 120 then raise exception 'Proposal must be 1 to 120 characters' using errcode = '22023'; end if;
  update public.trial_requests set proposed_time = p where id = r.id;
  return p;
end $$;

create or replace function public.offer_trial_seat(target_request uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, seat_offered_at, academy_id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'waitlisted' or r.seat_offered_at is not null then raise exception 'Only a waitlisted request without an offer can be offered a seat' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  update public.trial_requests set seat_offered_at = now(), family_reply = null where id = r.id;
  return true;
end $$;

create or replace function public.log_seat_reply(target_request uuid, reply_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, seat_offered_at, family_reply into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if reply_in not in ('accepted','declined') then raise exception 'Unknown reply' using errcode = '22023'; end if;
  if r.status <> 'waitlisted' or r.seat_offered_at is null or r.family_reply is not null then raise exception 'No open seat offer' using errcode = '22023'; end if;
  if reply_in = 'declined' then update public.trial_requests set family_reply = 'declined', status = 'declined', decided_at = now() where id = r.id;
  else update public.trial_requests set family_reply = 'accepted' where id = r.id; end if;
  return reply_in;
end $$;

create or replace function public.enrol_trial_child(target_request uuid, guardian_name_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r record; g text := btrim(coalesce(guardian_name_in, '')); sid uuid := gen_random_uuid(); local_day date;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select t.id, t.academy_id, t.batch_id, t.child_name, t.guardian_phone, t.status, t.seat_offered_at, t.family_reply into r
    from public.trial_requests t where t.id = target_request and coach_private.owns_academy(t.academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if not (r.status = 'accepted' or (r.status = 'waitlisted' and r.seat_offered_at is not null and r.family_reply = 'accepted')) then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
  if char_length(g) > 100 then raise exception 'Guardian name too long' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches where id = r.batch_id and academy_id = r.academy_id and archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  insert into public.students(id, academy_id, name) values (sid, r.academy_id, btrim(r.child_name));
  if g <> '' then insert into public.student_contacts(academy_id, student_id, name, phone, is_primary) values (r.academy_id, sid, g, r.guardian_phone, true); end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = r.academy_id;
  insert into public.enrolments(academy_id, student_id, batch_id, starts_on) values (r.academy_id, sid, r.batch_id, local_day);
  update public.trial_requests set status = 'enrolled', enrolled_student_id = sid, enrolled_at = now(), decided_at = coalesce(decided_at, now()) where id = r.id;
  return sid;
end $$;
revoke all on function public.propose_trial_time(uuid,text), public.offer_trial_seat(uuid), public.log_seat_reply(uuid,text), public.enrol_trial_child(uuid,text), public.decide_trial_request(uuid,text,text) from public, anon;
grant execute on function public.propose_trial_time(uuid,text), public.offer_trial_seat(uuid), public.log_seat_reply(uuid,text), public.enrol_trial_child(uuid,text), public.decide_trial_request(uuid,text,text) to authenticated;
