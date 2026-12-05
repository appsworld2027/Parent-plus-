-- CANDIDATE (V6 growth, lane L6, S-09 S-10 S-12): seat capacity, 48 h seat hold, trial expiry, oldest-first waitlist offer.
-- Additive only; builds on 202611290035, 202611300070, 202612010003. Coach-private. ROLLBACK: re-run those three files (create or replace);
-- the added columns and the 'expired' status are harmless when unused. Validate on a disposable database only; apply to parentplus-dev after a checkpoint.
alter table public.batches add column if not exists capacity integer check (capacity is null or capacity between 1 and 500);
alter table public.trial_requests add column if not exists hold_expires_at timestamptz;
alter table public.trial_requests add column if not exists proposal_expires_at timestamptz;
alter table public.trial_requests add column if not exists waitlisted_at timestamptz;
alter table public.trial_requests drop constraint if exists trial_requests_status_check;
alter table public.trial_requests add constraint trial_requests_status_check check (status in ('requested','waitlisted','accepted','declined','enrolled','expired'));

-- Closed states are final: declined, enrolled, expired. Seats used = live enrolments + live holds (accepted or offered, not past hold_expires_at).
create or replace function coach_private.trial_expire(target_batch uuid) returns void language sql volatile security definer set search_path = '' as $$
  -- an unanswered hold or offer ends, the seat returns, the request is Expired
  update public.trial_requests set status = 'expired', decided_at = now()
   where batch_id = target_batch and status in ('accepted','waitlisted') and hold_expires_at is not null and hold_expires_at <= now() and family_reply is distinct from 'accepted';
  -- a proposed time nobody answered ends too
  update public.trial_requests set status = 'expired', decided_at = now()
   where batch_id = target_batch and status = 'requested' and proposal_expires_at is not null and proposal_expires_at <= now();
$$;
revoke all on function coach_private.trial_expire(uuid) from public, anon, authenticated;

create or replace function coach_private.trial_seats_free(target_batch uuid, ignore_request uuid) returns integer language sql stable security definer set search_path = '' as $$
  select case when b.capacity is null then 2147483647 else b.capacity
    - (select count(*) from public.enrolments e where e.batch_id = b.id and (e.ends_on is null or e.ends_on >= current_date))
    - (select count(*) from public.trial_requests t where t.batch_id = b.id and t.id is distinct from ignore_request and t.status in ('accepted','waitlisted')
         and t.hold_expires_at is not null and t.hold_expires_at > now()) end
  from public.batches b where b.id = target_batch;
$$;
revoke all on function coach_private.trial_seats_free(uuid, uuid) from public, anon, authenticated;

-- Persisting sweep: a function that raises rolls back its own lazy expiry, so the app calls this on load (and after any refusal) to make Expired stick.
create or replace function public.sweep_trial_requests(target_academy uuid) returns integer language plpgsql security definer set search_path = '' as $$
declare b uuid; n integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  for b in select id from public.batches where academy_id = target_academy loop perform 1 from public.batches where id = b for update; perform coach_private.trial_expire(b); end loop;
  select count(*) into n from public.trial_requests where academy_id = target_academy and status = 'expired';
  return n;
end $$;
revoke all on function public.sweep_trial_requests(uuid) from public, anon; grant execute on function public.sweep_trial_requests(uuid) to authenticated;

create or replace function public.propose_trial_time(target_request uuid, proposal_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record; p text := btrim(coalesce(proposal_in, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, academy_id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id);
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform coach_private.trial_expire(r.batch_id);
  select id, status, academy_id, batch_id into r from public.trial_requests where id = target_request for update;
  if r.status in ('declined','enrolled','expired') then raise exception 'Request is closed' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  if char_length(p) not between 1 and 120 then raise exception 'Proposal must be 1 to 120 characters' using errcode = '22023'; end if;
  -- PROVISIONAL rule D-trial-expiry: a proposed time lapses after 7 days without a family reply.
  update public.trial_requests set proposed_time = p, proposal_expires_at = case when status = 'requested' then now() + interval '7 days' else proposal_expires_at end where id = r.id;
  return p;
end $$;

-- Accept = hold one seat for 48 hours. The batch row is locked first so two accepts for the last seat are serialised: one wins, the other is refused.
create or replace function public.decide_trial_request(target_request uuid, decision text, note_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id);
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform 1 from public.batches where id = r.batch_id for update;
  perform coach_private.trial_expire(r.batch_id);
  select id, status, proposed_time, batch_id into r from public.trial_requests where id = target_request for update;
  if decision not in ('accepted','declined','waitlisted') then raise exception 'Unknown decision' using errcode = '22023'; end if;
  -- closed states are final; an accepted request may still be declined, which releases its held seat at once
  if r.status in ('declined','enrolled','expired') or r.status = decision or (r.status = 'accepted' and decision <> 'declined') then raise exception 'Already decided' using errcode = '22023'; end if;
  if decision = 'accepted' and r.proposed_time is null then raise exception 'Propose a time first' using errcode = '22023'; end if;
  if char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  if decision = 'accepted' then
    if coach_private.trial_seats_free(r.batch_id, r.id) < 1 then raise exception 'No seat is free. Offer another time or join the waitlist' using errcode = '22023'; end if;
    update public.trial_requests set status = 'accepted', hold_expires_at = now() + interval '48 hours', proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  elsif decision = 'waitlisted' then
    update public.trial_requests set status = 'waitlisted', waitlisted_at = now(), decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  else
    update public.trial_requests set status = 'declined', hold_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id; -- releases a held seat at once
  end if;
  return decision;
end $$;

-- Waitlist: the offer goes to the oldest waiting family, one open offer per batch, and only when a seat is free.
create or replace function public.offer_trial_seat(target_request uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r record; oldest uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id);
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform 1 from public.batches where id = r.batch_id for update;
  perform coach_private.trial_expire(r.batch_id);
  select id, status, seat_offered_at, academy_id, batch_id into r from public.trial_requests where id = target_request for update;
  if r.status <> 'waitlisted' or r.seat_offered_at is not null then raise exception 'Only a waitlisted request without an offer can be offered a seat' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  if exists (select 1 from public.trial_requests o where o.batch_id = r.batch_id and o.id <> r.id and o.status = 'waitlisted' and o.seat_offered_at is not null and o.family_reply is null and o.hold_expires_at > now()) then
    raise exception 'Another family already has an open offer. Wait for their reply' using errcode = '22023'; end if;
  select t.id into oldest from public.trial_requests t where t.batch_id = r.batch_id and t.status = 'waitlisted' and t.seat_offered_at is null order by coalesce(t.waitlisted_at, t.created_at), t.created_at, t.id limit 1;
  if oldest is distinct from r.id then raise exception 'The oldest waiting family is offered first' using errcode = '22023'; end if;
  if coach_private.trial_seats_free(r.batch_id, r.id) < 1 then raise exception 'No seat is free yet' using errcode = '22023'; end if;
  update public.trial_requests set seat_offered_at = now(), hold_expires_at = now() + interval '48 hours', family_reply = null where id = r.id;
  return true;
end $$;

create or replace function public.log_seat_reply(target_request uuid, reply_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id);
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform 1 from public.batches where id = r.batch_id for update;
  perform coach_private.trial_expire(r.batch_id);
  select id, status, seat_offered_at, family_reply, proposed_time into r from public.trial_requests where id = target_request for update;
  if reply_in not in ('accepted','declined') then raise exception 'Unknown reply' using errcode = '22023'; end if;
  if r.status = 'expired' then raise exception 'This offer has expired' using errcode = '22023'; end if;
  if r.family_reply is not null or not ((r.status = 'waitlisted' and r.seat_offered_at is not null) or (r.status = 'accepted' and r.proposed_time is not null)) then raise exception 'No open offer' using errcode = '22023'; end if;
  if reply_in = 'declined' then update public.trial_requests set family_reply = 'declined', status = 'declined', hold_expires_at = null, decided_at = now() where id = r.id;
  else update public.trial_requests set family_reply = 'accepted' where id = r.id; end if;
  return reply_in;
end $$;

-- Enrol: enrol_trial_child (202612010003, same-name rule S-11) is left as is. This trigger adds the seat rule: enrolling needs a free seat
-- (the request's own hold counts as its own), serialised on the batch row, and an expired request can never enrol.
create or replace function coach_private.trial_enrol_seat_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'enrolled' and old.status is distinct from 'enrolled' then
    perform 1 from public.batches where id = new.batch_id for update;
    if old.status in ('expired','declined') then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
    perform coach_private.trial_expire(new.batch_id);
    if coach_private.trial_seats_free(new.batch_id, new.id) < 1 then raise exception 'No seat is free in this batch' using errcode = '22023'; end if;
  end if;
  return new;
end $$;
revoke all on function coach_private.trial_enrol_seat_guard() from public, anon, authenticated;
drop trigger if exists trial_enrol_seat_guard on public.trial_requests;
create trigger trial_enrol_seat_guard before update on public.trial_requests for each row execute function coach_private.trial_enrol_seat_guard();

revoke all on function public.propose_trial_time(uuid,text), public.offer_trial_seat(uuid), public.log_seat_reply(uuid,text), public.decide_trial_request(uuid,text,text) from public, anon;
grant execute on function public.propose_trial_time(uuid,text), public.offer_trial_seat(uuid), public.log_seat_reply(uuid,text), public.decide_trial_request(uuid,text,text) to authenticated;
