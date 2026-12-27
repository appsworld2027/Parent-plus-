-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P280, privacy): who is in a class "today" is decided by the academy's own day, not the server's UTC day.
-- In India the UTC day changes at 05:30, so until then a coach still read a child who had left the day before: name, family contact and safety note. West of Greenwich a child was hidden on the evening of the last day.
-- New: coach_private.academy_today(academy). Used in the five places that decide who a member of staff, or the voice service, may see or act on:
--   coach_private.staff_coach_sees_student (202612070320; behind the row rules on students, contacts, safety notes, parent links, feedback and feedback facts, and get_coach_families),
--   the row rule staff_coach_read on public.enrolments (202612070320), public.student_safety_flags (202612070330: the assistant's list),
--   coach_private.fb16_proposer_may (202612161030: which child a coach may propose a change for), public.voice_note_roster (202612040010: the names a voice note is matched with).
-- The bodies are those of the files named, with only the day changed; same arguments, answers and grants. Additive, no data changed, safe to run again. Apply after those files.
-- Not changed, because they only count places or ages: trial_seats_free, trial_enrol_seat_guard, v6_invited_classes, fb16_apply_merge, coach_reminder_inputs.
-- Rollback: run those bodies and the policy again; then drop function coach_private.academy_today(uuid).
do $$ begin
  if to_regprocedure('coach_private.staff_coach_sees_student(uuid,uuid)') is null or to_regprocedure('coach_private.staff_is_admin(uuid)') is null or to_regprocedure('public.student_safety_flags(uuid)') is null
    or to_regprocedure('coach_private.fb16_proposer_may(uuid,uuid,text,uuid)') is null or to_regprocedure('public.voice_note_roster(uuid)') is null then
    raise exception '202612231990: apply 202612040010, 202612070320, 202612070330 and 202612161030 first; nothing applied'; end if;
end $$;

-- An unknown academy has no day: every comparison is then unknown and nobody is shown. For signed-in people too, because a row rule calls it; it tells a date and nothing else.
create or replace function coach_private.academy_today(target_academy uuid) returns date language sql stable security definer set search_path = '' as $$
  select (pg_catalog.now() at time zone a.timezone)::date from public.academies a where a.id = target_academy;
$$;
revoke all on function coach_private.academy_today(uuid) from public, anon;
grant execute on function coach_private.academy_today(uuid) to authenticated;

create or replace function coach_private.staff_coach_sees_student(target_academy uuid, target_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrolments e join public.students st on st.id = e.student_id and st.academy_id = e.academy_id
    where e.academy_id = target_academy and e.student_id = target_student and st.archived_at is null
      and e.starts_on <= coach_private.academy_today(target_academy) and (e.ends_on is null or e.ends_on >= coach_private.academy_today(target_academy))
      and e.batch_id = any(coach_private.staff_coach_batches(target_academy)));
$$;
revoke all on function coach_private.staff_coach_sees_student(uuid, uuid) from public, anon;
grant execute on function coach_private.staff_coach_sees_student(uuid, uuid) to authenticated;

alter policy staff_coach_read on public.enrolments
  using (starts_on <= coach_private.academy_today(academy_id) and (ends_on is null or ends_on >= coach_private.academy_today(academy_id)) and batch_id = any(coach_private.staff_coach_batches(academy_id))
    and coach_private.staff_coach_sees_student(academy_id, student_id));

create or replace function public.student_safety_flags(target_academy uuid)
returns setof uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  -- P119: an active Admin gets the academy's flags (ids only, never the note text), like the owner's list.
  if coach_private.owns_academy(target_academy) or coach_private.staff_is_admin(target_academy) then
    return query select n.student_id from public.student_safety_notes n where n.academy_id = target_academy;
    return;
  end if;
  if exists (select 1 from coach_private.active_assistant(auth.uid()) x where x.academy_id = target_academy) then
    return query select n.student_id from public.student_safety_notes n
      where n.academy_id = target_academy
        and exists (select 1 from public.enrolments e
          join public.academy_assistant_batches ab on ab.batch_id = e.batch_id and ab.academy_id = e.academy_id
          join coach_private.active_assistant(auth.uid()) x on x.id = ab.assistant_id and x.academy_id = target_academy
          join public.students st on st.id = e.student_id and st.academy_id = e.academy_id and st.archived_at is null
          where e.student_id = n.student_id and e.academy_id = target_academy
            and e.starts_on <= coach_private.academy_today(target_academy) and (e.ends_on is null or e.ends_on >= coach_private.academy_today(target_academy)));
    return;
  end if;
  -- P116: a Coach-role staff member gets the flagged children currently in their assigned batches (ids only, never text).
  if cardinality(coach_private.staff_coach_batches(target_academy)) > 0 then
    return query select n.student_id from public.student_safety_notes n
      where n.academy_id = target_academy and coach_private.staff_coach_sees_student(target_academy, n.student_id)
        and exists (select 1 from public.students st where st.id = n.student_id and st.academy_id = target_academy and st.archived_at is null);
    return;
  end if;
  raise exception 'Not available' using errcode = '42501';
end $$;
revoke all on function public.student_safety_flags(uuid) from public, anon;
grant execute on function public.student_safety_flags(uuid) to authenticated;

create or replace function coach_private.fb16_proposer_may(academy uuid, who uuid, entity text, eid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.academy_staff g where g.academy_id = academy and g.user_id = who and g.role = 'coach' and g.revoked_at is null
    and exists (select 1 from public.academy_links l where l.academy_id = academy and l.coach_user_id = who and l.status = 'active') and (
      (entity = 'batch' and eid is null)
      or (entity = 'batch' and eid = any (g.batch_ids))
      or (entity = 'student' and exists (select 1 from public.enrolments e where e.academy_id = academy and e.student_id = eid and e.batch_id = any (g.batch_ids) and e.starts_on <= coach_private.academy_today(academy) and (e.ends_on is null or e.ends_on >= coach_private.academy_today(academy))))
      or (entity = 'guardian_phone' and exists (select 1 from public.student_contacts c join public.enrolments e on e.student_id = c.student_id and e.academy_id = c.academy_id
            where c.id = eid and c.academy_id = academy and e.batch_id = any (g.batch_ids) and e.starts_on <= coach_private.academy_today(academy) and (e.ends_on is null or e.ends_on >= coach_private.academy_today(academy))))));
$$;
revoke all on function coach_private.fb16_proposer_may(uuid, uuid, text, uuid) from public, anon, authenticated;

create or replace function public.voice_note_roster(target_note uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb)
  from public.voice_notes n
  join public.enrolments e on e.batch_id = n.batch_id and e.academy_id = n.academy_id
    and (e.ends_on is null or e.ends_on >= coach_private.academy_today(n.academy_id))
  join public.students s on s.id = e.student_id and s.academy_id = n.academy_id and s.archived_at is null
  where n.id = target_note;
$$;
revoke all on function public.voice_note_roster(uuid) from public, anon, authenticated;
grant execute on function public.voice_note_roster(uuid) to service_role;
notify pgrst, 'reload schema';
