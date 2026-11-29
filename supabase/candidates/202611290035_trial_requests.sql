-- CANDIDATE (Coach Plus item 7: trial requests and waitlist). Additive only. Coach-private: parents never read this table.
-- Accepting records a decision only. It never creates a student or an enrolment and never holds a seat (the coach enrols by hand).
create table if not exists public.trial_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null,
  child_name text not null check (char_length(btrim(child_name)) between 1 and 80),
  guardian_phone text check (guardian_phone is null or char_length(guardian_phone) <= 30),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'requested' check (status in ('requested','waitlisted','accepted','declined')),
  decision_note text check (decision_note is null or char_length(decision_note) <= 300),
  decided_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
create index if not exists trial_requests_batch_idx on public.trial_requests(academy_id, batch_id, created_at);
alter table public.trial_requests enable row level security;
revoke all on public.trial_requests from public, anon, authenticated;
grant select on public.trial_requests to authenticated;
drop policy if exists trial_requests_read on public.trial_requests;
create policy trial_requests_read on public.trial_requests for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.log_trial_request(target_batch uuid, name_in text, phone_in text, note_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b record; n text := btrim(coalesce(name_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(n) not between 1 and 80 then raise exception 'Child name must be 1 to 80 characters' using errcode = '22023'; end if;
  if char_length(coalesce(phone_in, '')) > 30 or char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  insert into public.trial_requests(academy_id, batch_id, child_name, guardian_phone, note, created_by)
    values (b.academy_id, b.id, n, nullif(btrim(phone_in), ''), nullif(btrim(note_in), ''), auth.uid()) returning id into new_id;
  return new_id;
end $$;

-- requested -> accepted | declined | waitlisted; waitlisted -> accepted | declined. Accepted and declined are final.
create or replace function public.decide_trial_request(target_request uuid, decision text, note_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if decision not in ('accepted','declined','waitlisted') then raise exception 'Unknown decision' using errcode = '22023'; end if;
  if r.status in ('accepted','declined') or r.status = decision then raise exception 'Already decided' using errcode = '22023'; end if;
  if char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  update public.trial_requests set status = decision, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  return decision;
end $$;
revoke all on function public.log_trial_request(uuid,text,text,text), public.decide_trial_request(uuid,text,text) from public, anon;
grant execute on function public.log_trial_request(uuid,text,text,text), public.decide_trial_request(uuid,text,text) to authenticated;
