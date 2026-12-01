-- CANDIDATE (audit DEF-A4, DEF-A11: trials). Additive only: replaces three functions from 202611300070_trial_enrolment.sql, no table or column changes.
-- DEF-A4: accepting needs a proposed time; enrolling needs a proposed time AND a family "yes"; a family reply can be logged on an accepted request.
-- DEF-A11: enrolling reuses an existing active child only on same name AND same guardian phone (digits, both non-empty); same name with a missing phone is refused with a clear message; a different non-empty phone is a different child.
-- ROLLBACK: re-run supabase/candidates/202611300070_trial_enrolment.sql (create or replace restores the earlier function bodies). No data is changed by this file.
create or replace function public.decide_trial_request(target_request uuid, decision text, note_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, proposed_time into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if decision not in ('accepted','declined','waitlisted') then raise exception 'Unknown decision' using errcode = '22023'; end if;
  if r.status in ('accepted','declined','enrolled') or r.status = decision then raise exception 'Already decided' using errcode = '22023'; end if;
  if decision = 'accepted' and r.proposed_time is null then raise exception 'Propose a time first' using errcode = '22023'; end if;
  if char_length(coalesce(note_in, '')) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  update public.trial_requests set status = decision, decision_note = nullif(btrim(note_in), ''), decided_at = now() where id = r.id;
  return decision;
end $$;

create or replace function public.log_seat_reply(target_request uuid, reply_in text)
returns text language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, seat_offered_at, family_reply, proposed_time into r from public.trial_requests where id = target_request and coach_private.owns_academy(academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if reply_in not in ('accepted','declined') then raise exception 'Unknown reply' using errcode = '22023'; end if;
  if r.family_reply is not null or not ((r.status = 'waitlisted' and r.seat_offered_at is not null) or (r.status = 'accepted' and r.proposed_time is not null)) then raise exception 'No open offer' using errcode = '22023'; end if;
  if reply_in = 'declined' then update public.trial_requests set family_reply = 'declined', status = 'declined', decided_at = now() where id = r.id;
  else update public.trial_requests set family_reply = 'accepted' where id = r.id; end if;
  return reply_in;
end $$;

create or replace function public.enrol_trial_child(target_request uuid, guardian_name_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r record; g text := btrim(coalesce(guardian_name_in, '')); sid uuid; local_day date; digits text; n int; e record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select t.id, t.academy_id, t.batch_id, t.child_name, t.guardian_phone, t.status, t.seat_offered_at, t.family_reply, t.proposed_time into r
    from public.trial_requests t where t.id = target_request and coach_private.owns_academy(t.academy_id) for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if not (((r.status = 'accepted' or (r.status = 'waitlisted' and r.seat_offered_at is not null)) and coalesce(r.family_reply, '') = 'accepted' and r.proposed_time is not null)) then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
  if char_length(g) > 100 then raise exception 'Guardian name too long' using errcode = '22023'; end if;
  if not exists (select 1 from public.batches where id = r.batch_id and academy_id = r.academy_id and archived_at is null) then raise exception 'Batch unavailable' using errcode = '22023'; end if;
  digits := regexp_replace(coalesce(r.guardian_phone, ''), '\D', '', 'g');
  -- Same active child only on name (ignoring case and spaces) AND a positive phone match (digits equal, both sides non-empty).
  select count(*), min(s.id::text)::uuid into n, sid from public.students s
    where s.academy_id = r.academy_id and s.archived_at is null and lower(btrim(s.name)) = lower(btrim(r.child_name)) and digits <> ''
      and exists (select 1 from public.student_contacts c where c.student_id = s.id and c.academy_id = s.academy_id and regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') = digits);
  if n > 1 then raise exception 'More than one child matches this name; resolve it in the roster first' using errcode = '22023'; end if;
  -- Same name but a phone is missing on either side: neither guess nor duplicate.
  if n = 0 and exists (select 1 from public.students s
    where s.academy_id = r.academy_id and s.archived_at is null and lower(btrim(s.name)) = lower(btrim(r.child_name))
      and (digits = '' or not exists (select 1 from public.student_contacts c where c.student_id = s.id and c.academy_id = s.academy_id and regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') <> ''))) then
    raise exception 'A child with this name already exists without a matching phone. Add the phone in the roster or confirm the child first' using errcode = '22023';
  end if;
  if n = 0 then
    sid := gen_random_uuid();
    insert into public.students(id, academy_id, name) values (sid, r.academy_id, btrim(r.child_name));
    if g <> '' then insert into public.student_contacts(academy_id, student_id, name, phone, is_primary) values (r.academy_id, sid, g, r.guardian_phone, true); end if;
  end if;
  select id, ends_on into e from public.enrolments where academy_id = r.academy_id and student_id = sid and batch_id = r.batch_id;
  if e.id is not null and e.ends_on is not null then raise exception 'Review the ended enrolment before rejoining' using errcode = '22023'; end if;
  if e.id is null then
    select (now() at time zone timezone)::date into local_day from public.academies where id = r.academy_id;
    insert into public.enrolments(academy_id, student_id, batch_id, starts_on) values (r.academy_id, sid, r.batch_id, local_day);
  end if;
  update public.trial_requests set status = 'enrolled', enrolled_student_id = sid, enrolled_at = now(), decided_at = coalesce(decided_at, now()) where id = r.id;
  return sid;
end $$;
revoke all on function public.log_seat_reply(uuid,text), public.enrol_trial_child(uuid,text), public.decide_trial_request(uuid,text,text) from public, anon;
grant execute on function public.log_seat_reply(uuid,text), public.enrol_trial_child(uuid,text), public.decide_trial_request(uuid,text,text) to authenticated;
