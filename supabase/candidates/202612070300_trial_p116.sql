-- CANDIDATE (P116, 7 Dec 2026): QA-DEF-5901 and G6 re-review finding F1. NOT APPLIED. Validate on a disposable database only;
-- P28 applies it to parentplus-dev after review and a checkpoint. Builds on 202612051500, 202612051540 and 202612061300.
-- Additive only: two create-or-replace function bodies, no table change. ROLLBACK: re-run trial_enrol_seat_guard from
-- 202612061300_trial_last_seat.sql and decide_trial_request from 202612051540_trial_fixes.sql.
--
-- QA-DEF-5901: a batch with no capacity counts 2147483647 free seats (the integer maximum). The QA-DEF-2410 guard then added the
-- request's own seat (+1), which overflowed: enrol_trial_child returned 22003 "integer out of range". The sum is now done in bigint.
create or replace function coach_private.trial_enrol_seat_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare own integer := 0;
begin
  if new.status = 'enrolled' and old.status is distinct from 'enrolled' then
    perform 1 from public.batches where id = new.batch_id for update;
    if old.status in ('expired','declined','cancelled') then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
    perform coach_private.trial_expire(new.batch_id);
    if new.enrolled_student_id is not null then
      select count(*) into own from public.enrolments e
       where e.batch_id = new.batch_id and e.student_id = new.enrolled_student_id and (e.ends_on is null or e.ends_on >= current_date);
    end if;
    if coach_private.trial_seats_free(new.batch_id, new.id)::bigint + least(own, 1) < 1 then raise exception 'No seat is free in this batch' using errcode = '22023'; end if;
  end if;
  return new;
end $$;
revoke all on function coach_private.trial_enrol_seat_guard() from public, anon, authenticated;

-- F1: accepting a WAITLISTED request must respect the same oldest-first rule as offer_trial_seat: no other family has an open
-- offer, and this request is the oldest waiting one (unless it is the request that was offered the seat).
-- The batch row is still locked first, before any seat count or write (F2 tests read this order from the function source).
create or replace function public.decide_trial_request(target_request uuid, decision text, note_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record; oldest uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id);
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform 1 from public.batches where id = r.batch_id for update;
  perform coach_private.trial_expire(r.batch_id);
  select id, status, proposed_time, batch_id, academy_id, seat_offered_at into r from public.trial_requests where id = target_request for update;
  if decision not in ('accepted','declined','waitlisted','cancelled') then raise exception 'Unknown decision' using errcode = '22023'; end if;
  -- closed states are final; an accepted request may still be declined or cancelled, which releases its held seat at once
  if r.status in ('declined','enrolled','expired','cancelled') or r.status = decision or (r.status = 'accepted' and decision not in ('declined','cancelled')) then raise exception 'Already decided' using errcode = '22023'; end if;
  if decision = 'accepted' and r.proposed_time is null then raise exception 'Propose a time first' using errcode = '22023'; end if;
  if char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  if decision = 'accepted' then
    if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
    if r.status = 'waitlisted' and r.seat_offered_at is null then
      if exists (select 1 from public.trial_requests o where o.batch_id = r.batch_id and o.id <> r.id and o.status = 'waitlisted' and o.seat_offered_at is not null and o.family_reply is null and o.hold_expires_at > now()) then
        raise exception 'Another family already has an open offer. Wait for their reply' using errcode = '22023'; end if;
      select t.id into oldest from public.trial_requests t where t.batch_id = r.batch_id and t.status = 'waitlisted' and t.seat_offered_at is null order by coalesce(t.waitlisted_at, t.created_at), t.created_at, t.id limit 1;
      if oldest is distinct from r.id then raise exception 'The oldest waiting family is offered first' using errcode = '22023'; end if;
    end if;
    if coach_private.trial_seats_free(r.batch_id, r.id) < 1 then raise exception 'The last place is taken. Propose another time.' using errcode = '22023'; end if;
    update public.trial_requests set status = 'accepted', hold_expires_at = now() + interval '48 hours', proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  elsif decision = 'waitlisted' then
    update public.trial_requests set status = 'waitlisted', waitlisted_at = now(), proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  else -- declined or cancelled: closed, any held seat is released at once
    update public.trial_requests set status = decision, hold_expires_at = null, proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  end if;
  return decision;
end $$;
revoke all on function public.decide_trial_request(uuid,text,text) from public, anon;
grant execute on function public.decide_trial_request(uuid,text,text) to authenticated;
