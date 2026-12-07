-- QA-DEF-2410 (P100, 6 Dec 2026): an accepted trial whose hold is the batch's last seat could not be enrolled.
-- Cause: enrol_trial_child (202612051540) inserts the child's enrolment first, then marks the request 'enrolled'. The seat guard
-- below then counted that brand-new enrolment as an occupied seat, so the last seat always looked taken.
-- Fix: the guard adds back the request's own enrolment (the seat it is about to fill). Additive: replaces one guard function only.
-- ROLLBACK: re-run the trial_enrol_seat_guard definition from 202612051540_trial_fixes.sql.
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
    if coach_private.trial_seats_free(new.batch_id, new.id) + least(own, 1) < 1 then raise exception 'No seat is free in this batch' using errcode = '22023'; end if;
  end if;
  return new;
end $$;
revoke all on function coach_private.trial_enrol_seat_guard() from public, anon, authenticated;
