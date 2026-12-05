-- CANDIDATE (V6 growth, lane L6, P69): fixes from the first independent G6 review (P66, 5 Dec 2026).
--   S-09 T1: the refusal uses the pack wording "The last place is taken. Propose another time."
--   S-09 T5: accepting a request on an archived batch is refused and holds nothing.
--   S-10: pack 08 status model. Requested -> Proposed (time proposed, 7 day reply window) -> Accepted (seat held 48 h) -> Enrolled;
--         Cancelled is a stored closed state the coach can set from Requested, Proposed, Waitlisted or Accepted (a held seat is released at once).
--   S-11: enrol never reuses an existing child by name, even when the phone matches. Same name: refused with a warning unless the coach
--         confirms (after asking the family) that it is a different child; confirmed, a NEW child record is always created.
-- Additive only (create or replace, widened check). Builds on 202611290035, 202611300070, 202612010003, 202612051500.
-- ROLLBACK: re-run 202612051500 and 202612010003 (create or replace); drop function public.enrol_trial_child(uuid,text,boolean);
-- the wider status check is harmless when unused. Validate on a disposable database only; apply to parentplus-dev after a checkpoint.
alter table public.trial_requests drop constraint if exists trial_requests_status_check;
alter table public.trial_requests add constraint trial_requests_status_check check (status in ('requested','proposed','waitlisted','accepted','declined','enrolled','expired','cancelled'));

create or replace function coach_private.trial_expire(target_batch uuid) returns void language sql volatile security definer set search_path = '' as $$
  -- an unanswered hold or offer ends, the seat returns, the request is Expired
  update public.trial_requests set status = 'expired', decided_at = now()
   where batch_id = target_batch and status in ('accepted','waitlisted') and hold_expires_at is not null and hold_expires_at <= now() and family_reply is distinct from 'accepted';
  -- a proposed time nobody answered ends too ('requested' covers rows proposed before the Proposed status existed)
  update public.trial_requests set status = 'expired', decided_at = now()
   where batch_id = target_batch and status in ('requested','proposed') and proposal_expires_at is not null and proposal_expires_at <= now();
$$;
revoke all on function coach_private.trial_expire(uuid) from public, anon, authenticated;

create or replace function public.propose_trial_time(target_request uuid, proposal_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record; p text := btrim(coalesce(proposal_in, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, academy_id, batch_id into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id);
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  perform coach_private.trial_expire(r.batch_id);
  select id, status, academy_id, batch_id into r from public.trial_requests where id = target_request for update;
  if r.status in ('declined','enrolled','expired','cancelled') then raise exception 'Request is closed' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  if char_length(p) not between 1 and 120 then raise exception 'Proposal must be 1 to 120 characters' using errcode = '22023'; end if;
  -- PROVISIONAL rule D-trial-expiry: a proposed time lapses after 7 days without a family reply. A new time restarts the window.
  update public.trial_requests set proposed_time = p,
    status = case when status in ('requested','proposed') then 'proposed' else status end,
    proposal_expires_at = case when status in ('requested','proposed') then now() + interval '7 days' else proposal_expires_at end
   where id = r.id;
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
  select id, status, proposed_time, batch_id, academy_id into r from public.trial_requests where id = target_request for update;
  if decision not in ('accepted','declined','waitlisted','cancelled') then raise exception 'Unknown decision' using errcode = '22023'; end if;
  -- closed states are final; an accepted request may still be declined or cancelled, which releases its held seat at once
  if r.status in ('declined','enrolled','expired','cancelled') or r.status = decision or (r.status = 'accepted' and decision not in ('declined','cancelled')) then raise exception 'Already decided' using errcode = '22023'; end if;
  if decision = 'accepted' and r.proposed_time is null then raise exception 'Propose a time first' using errcode = '22023'; end if;
  if char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  if decision = 'accepted' then
    if not exists (select 1 from public.batches b where b.id = r.batch_id and b.academy_id = r.academy_id and b.archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
    if coach_private.trial_seats_free(r.batch_id, r.id) < 1 then raise exception 'The last place is taken. Propose another time.' using errcode = '22023'; end if;
    update public.trial_requests set status = 'accepted', hold_expires_at = now() + interval '48 hours', proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  elsif decision = 'waitlisted' then
    update public.trial_requests set status = 'waitlisted', waitlisted_at = now(), proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  else -- declined or cancelled: closed, any held seat is released at once
    update public.trial_requests set status = decision, hold_expires_at = null, proposal_expires_at = null, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  end if;
  return decision;
end $$;

-- Enrol. Never reuses an existing child by name (S-11, R-J3). confirm_new_child = the coach checked with the family that this is a different child.
create or replace function public.enrol_trial_child(target_request uuid, guardian_name_in text, confirm_new_child boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r record; g text := btrim(coalesce(guardian_name_in, '')); sid uuid; local_day date; digits text; n int;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select t.id, t.academy_id, t.batch_id, t.child_name, t.guardian_phone, t.status, t.seat_offered_at, t.family_reply, t.proposed_time into r
    from public.trial_requests t where t.id = target_request and coach_private.owns_academy(t.academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if not (((r.status = 'accepted' or (r.status = 'waitlisted' and r.seat_offered_at is not null)) and coalesce(r.family_reply, '') = 'accepted' and r.proposed_time is not null)) then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
  if char_length(g) > 100 then raise exception 'Guardian name too long' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches where id = r.batch_id and academy_id = r.academy_id and archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  if not coalesce(confirm_new_child, false) then
    digits := regexp_replace(coalesce(r.guardian_phone, ''), '\D', '', 'g');
    select count(*) into n from public.students s
      where s.academy_id = r.academy_id and s.archived_at is null and lower(btrim(s.name)) = lower(btrim(r.child_name)) and digits <> ''
        and exists (select 1 from public.student_contacts c where c.student_id = s.id and c.academy_id = s.academy_id and regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') = digits);
    if n > 1 then raise exception 'More than one child matches this name; resolve it in the roster first' using errcode = '22023'; end if;
    if n = 1 then raise exception 'A child named % is already in your academy with this phone. Ask the family: if it is a different child, confirm to enrol a new child; if it is the same child, add them from the roster', btrim(r.child_name) using errcode = '22023'; end if;
    -- Same name but a phone is missing on either side: neither guess nor duplicate without confirmation.
    if exists (select 1 from public.students s
      where s.academy_id = r.academy_id and s.archived_at is null and lower(btrim(s.name)) = lower(btrim(r.child_name))
        and (digits = '' or not exists (select 1 from public.student_contacts c where c.student_id = s.id and c.academy_id = s.academy_id and regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') <> ''))) then
      raise exception 'A child with this name already exists without a matching phone. Add the phone in the roster or confirm the child first' using errcode = '22023';
    end if;
  end if;
  -- Always a new child record: records are never merged by name.
  sid := gen_random_uuid();
  insert into public.students(id, academy_id, name) values (sid, r.academy_id, btrim(r.child_name));
  if g <> '' then insert into public.student_contacts(academy_id, student_id, name, phone, is_primary) values (r.academy_id, sid, g, r.guardian_phone, true); end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = r.academy_id;
  insert into public.enrolments(academy_id, student_id, batch_id, starts_on) values (r.academy_id, sid, r.batch_id, local_day);
  update public.trial_requests set status = 'enrolled', enrolled_student_id = sid, enrolled_at = now(), decided_at = coalesce(decided_at, now()) where id = r.id;
  return sid;
end $$;

-- The two-argument form keeps working for older clients and now never merges either.
create or replace function public.enrol_trial_child(target_request uuid, guardian_name_in text)
returns uuid language sql security definer set search_path = '' as $$ select public.enrol_trial_child(target_request, guardian_name_in, false) $$;

create or replace function coach_private.trial_enrol_seat_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'enrolled' and old.status is distinct from 'enrolled' then
    perform 1 from public.batches where id = new.batch_id for update;
    if old.status in ('expired','declined','cancelled') then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
    perform coach_private.trial_expire(new.batch_id);
    if coach_private.trial_seats_free(new.batch_id, new.id) < 1 then raise exception 'No seat is free in this batch' using errcode = '22023'; end if;
  end if;
  return new;
end $$;
revoke all on function coach_private.trial_enrol_seat_guard() from public, anon, authenticated;

revoke all on function public.propose_trial_time(uuid,text), public.decide_trial_request(uuid,text,text), public.enrol_trial_child(uuid,text), public.enrol_trial_child(uuid,text,boolean) from public, anon;
grant execute on function public.propose_trial_time(uuid,text), public.decide_trial_request(uuid,text,text), public.enrol_trial_child(uuid,text), public.enrol_trial_child(uuid,text,boolean) to authenticated;
