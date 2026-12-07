-- CANDIDATE (P121, 7 Dec 2026): G6 finding F3, founder decision 7 Dec 2026 ("Go ahead with all 5 Recommendation"). NOT APPLIED.
-- Validate on a disposable database only; P28 applies it to parentplus-dev after review and a checkpoint.
-- Builds on 202612051500, 202612051540, 202612061300 and 202612070300 (applied 7 Dec). Additive only: one create-or-replace body.
-- ROLLBACK: re-run coach_private.trial_seats_free from 202612051500_trial_seat_holds.sql.
--
-- F3: trial_expire never expires a request the family confirmed (family_reply = 'accepted'), but the seat count only counted a
-- hold while hold_expires_at > now(). After 48 hours the confirmed seat stopped counting, another family could be accepted into
-- it, and enrolling the confirmed child then failed with "No seat is free in this batch".
-- Rule now (same condition as trial_expire): an accepted or offered request takes a seat while its hold is live OR while the
-- family has confirmed it, until it is enrolled (then it counts as an enrolment), declined or cancelled. Unanswered holds still
-- stop counting after 48 hours and trial_expire still closes them, as before.
-- Callers that pick this up unchanged: decide_trial_request, offer_trial_seat, trial_enrol_seat_guard, get_shared_page_batches.
create or replace function coach_private.trial_seats_free(target_batch uuid, ignore_request uuid) returns integer language sql stable security definer set search_path = '' as $$
  select case when b.capacity is null then 2147483647 else b.capacity
    - (select count(*) from public.enrolments e where e.batch_id = b.id and (e.ends_on is null or e.ends_on >= current_date))
    - (select count(*) from public.trial_requests t where t.batch_id = b.id and t.id is distinct from ignore_request and t.status in ('accepted','waitlisted')
         and (t.family_reply = 'accepted' or (t.hold_expires_at is not null and t.hold_expires_at > now()))) end
  from public.batches b where b.id = target_batch;
$$;
revoke all on function coach_private.trial_seats_free(uuid, uuid) from public, anon, authenticated;
