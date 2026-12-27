-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P125, after 202612231990): the five functions that count places or ages, or write a day, also follow the academy's own day.
-- They used the server's UTC day, which in India is yesterday until 05:30: a child whose last day has passed still took a place, and a merged class ended a day early.
--   coach_private.trial_seats_free (202612070700), coach_private.trial_enrol_seat_guard (202612070300), public.v6_invited_classes (202612231610),
--   coach_private.fb16_apply_merge (202612161040), public.coach_reminder_inputs (202612160400: its window of two days either way hid the fault; changed to be the same everywhere).
-- fb16_apply_merge also keeps the days away of a child who had once left the kept class, through back_in_class of 202612231980 (P125, 24 Dec).
-- Otherwise the bodies are those of the files named with only the day changed; same arguments, answers and grants. Additive, no data changed, safe to run again. Apply after 202612231990, 202612231980 and those files.
-- Rollback: run those five bodies again.
do $$ begin
  if to_regprocedure('coach_private.academy_today(uuid)') is null or to_regprocedure('coach_private.back_in_class(uuid,date)') is null or to_regprocedure('coach_private.trial_seats_free(uuid,uuid)') is null or to_regprocedure('coach_private.trial_enrol_seat_guard()') is null
    or to_regprocedure('public.v6_invited_classes(text)') is null or to_regprocedure('coach_private.fb16_apply_merge(public.class_merges)') is null or to_regprocedure('public.coach_reminder_inputs(uuid)') is null then
    raise exception '202612231995: apply 202612231990, 202612231980, 202612070700, 202612070300, 202612231610, 202612161040 and 202612160400 first; nothing applied'; end if;
end $$;

create or replace function coach_private.trial_seats_free(target_batch uuid, ignore_request uuid) returns integer language sql stable security definer set search_path = '' as $$
  select case when b.capacity is null then 2147483647 else b.capacity
    - (select count(*) from public.enrolments e where e.batch_id = b.id and (e.ends_on is null or e.ends_on >= coach_private.academy_today(b.academy_id)))
    - (select count(*) from public.trial_requests t where t.batch_id = b.id and t.id is distinct from ignore_request and t.status in ('accepted','waitlisted')
         and (t.family_reply = 'accepted' or (t.hold_expires_at is not null and t.hold_expires_at > now()))) end
  from public.batches b where b.id = target_batch;
$$;

create or replace function coach_private.trial_enrol_seat_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare own integer := 0;
begin
  if new.status = 'enrolled' and old.status is distinct from 'enrolled' then
    perform 1 from public.batches where id = new.batch_id for update;
    if old.status in ('expired','declined','cancelled') then raise exception 'Not ready to enrol' using errcode = '22023'; end if;
    perform coach_private.trial_expire(new.batch_id);
    if new.enrolled_student_id is not null then
      select count(*) into own from public.enrolments e
       where e.batch_id = new.batch_id and e.student_id = new.enrolled_student_id and (e.ends_on is null or e.ends_on >= coach_private.academy_today(new.academy_id));
    end if;
    if coach_private.trial_seats_free(new.batch_id, new.id)::bigint + least(own, 1) < 1 then raise exception 'No seat is free in this batch' using errcode = '22023'; end if;
  end if;
  return new;
end $$;

create or replace function public.v6_invited_classes(p_token text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i public.academy_invites; mine uuid[]; tz text;
begin
  perform coach_private.fb16_require();
  i := coach_private.v6_invite_row(p_token);
  if i.id is null or i.accepted_by is distinct from auth.uid() then return '[]'::jsonb; end if;
  select g.batch_ids into mine from public.academy_staff g where g.academy_id = i.academy_id and g.user_id = auth.uid() and g.role = 'coach' and g.revoked_at is null;
  select a.timezone into tz from public.academies a where a.id = i.academy_id;
  return coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'name', b.name, 'days', week.days, 'sessions', week.sessions, 'age_min', ages.lo, 'age_max', ages.hi) order by ages.lo nulls last, b.name)
    from public.batches b
    cross join lateral (
      select coalesce(pg_catalog.jsonb_agg(distinct slot.day), '[]'::jsonb) days, count(slot.day)::int sessions
      from (select distinct extract(isodow from s.starts_at at time zone tz)::int as day, (s.starts_at at time zone tz)::time as at
            from public.class_sessions s where s.batch_id = b.id and s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '14 days') slot) week
    cross join lateral (select min(c.age_years)::int lo, max(c.age_years)::int hi from public.enrolments e join public.students c on c.id = e.student_id
      where e.batch_id = b.id and c.archived_at is null and (e.ends_on is null or e.ends_on >= coach_private.academy_today(i.academy_id))) ages
    where b.academy_id = i.academy_id and b.archived_at is null and b.id = any (coalesce(mine, '{}'::uuid[]))), '[]'::jsonb);
end $$;

create or replace function coach_private.fb16_apply_merge(m public.class_merges) returns void language plpgsql security definer set search_path = '' as $$
begin
  if m.claim_id is null then
    insert into public.enrolments(academy_id, student_id, batch_id, starts_on)
      select e.academy_id, e.student_id, m.keep_batch_id, coach_private.academy_today(m.academy_id) from public.enrolments e
      where e.academy_id = m.academy_id and e.batch_id = m.drop_batch_id and (e.ends_on is null or e.ends_on >= coach_private.academy_today(m.academy_id))
      on conflict (academy_id, student_id, batch_id) do nothing;
    -- A child who had once left the kept class comes back to it: the days away are kept, as when a coach adds them again (202612231980).
    perform coach_private.back_in_class(k.id, coach_private.academy_today(m.academy_id)) from public.enrolments k join public.enrolments e on e.academy_id = k.academy_id and e.student_id = k.student_id and e.batch_id = m.drop_batch_id
      where k.academy_id = m.academy_id and k.batch_id = m.keep_batch_id and k.ends_on < coach_private.academy_today(m.academy_id) and (e.ends_on is null or e.ends_on >= coach_private.academy_today(m.academy_id));
    update public.enrolments set ends_on = case when starts_on > coach_private.academy_today(m.academy_id) then starts_on else coach_private.academy_today(m.academy_id) end where academy_id = m.academy_id and batch_id = m.drop_batch_id and (ends_on is null or ends_on > coach_private.academy_today(m.academy_id));
    update public.academy_staff set batch_ids = case when m.keep_batch_id = any (batch_ids) then pg_catalog.array_remove(batch_ids, m.drop_batch_id)
        else pg_catalog.array_append(pg_catalog.array_remove(batch_ids, m.drop_batch_id), m.keep_batch_id) end
      where academy_id = m.academy_id and m.drop_batch_id = any (batch_ids);
  else
    update public.class_claims set status = 'merged', decided_at = now() where id = m.claim_id;
  end if;
  update public.batches set merged_into = m.keep_batch_id, archived_at = coalesce(archived_at, now()) where id = m.drop_batch_id;
  update public.class_merges set status = 'applied', applied_at = now() where id = m.id;
end $$;

create or replace function public.coach_reminder_inputs(target_academy uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sessions', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'batch_id', c.batch_id, 'starts_at', c.starts_at, 'ends_at', c.ends_at, 'room', c.room, 'status', c.status, 'attendance_revision', c.attendance_revision))
                from (select * from public.class_sessions where academy_id = target_academy and starts_at >= now() - interval '30 hours' and starts_at < now() + interval '30 hours' order by starts_at limit 200) c), '[]'::jsonb),
    'batchNames', coalesce((select jsonb_object_agg(b.id::text, b.name) from (select id, name from public.batches where academy_id = target_academy and archived_at is null limit 1000) b), '{}'::jsonb),
    'holidayDates', coalesce((select jsonb_agg(h.on_date) from public.academy_holidays h where h.academy_id = target_academy and h.on_date between coach_private.academy_today(target_academy) - 2 and coach_private.academy_today(target_academy) + 2), '[]'::jsonb),
    'drafts', (select count(*) from (select 1 from public.observations o where o.academy_id = target_academy and o.status = 'draft' limit 100) d))
$$;

revoke all on function coach_private.trial_seats_free(uuid, uuid), coach_private.trial_enrol_seat_guard(), coach_private.fb16_apply_merge(public.class_merges) from public, anon, authenticated;
revoke all on function public.v6_invited_classes(text) from public, anon;
grant execute on function public.v6_invited_classes(text) to authenticated;
revoke all on function public.coach_reminder_inputs(uuid) from public, anon, authenticated;
grant execute on function public.coach_reminder_inputs(uuid) to service_role;
notify pgrst, 'reload schema';
