-- CANDIDATE (Coach Plus V6, QA-DEF-13343). Apply after 202612231600. Replaces only v6_invited_classes (same signature and grants); no table or row changes.
-- The weekdays of a class are its weekly pattern, so they are read over the next two weeks: one holiday or cancelled date no longer
-- removes a day. "Sessions a week" is the number of different weekday-and-time slots in that window.
-- ROLLBACK: re-run the create or replace of public.v6_invited_classes from 202612231600_v6_invited.sql.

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
      where e.batch_id = b.id and c.archived_at is null and (e.ends_on is null or e.ends_on >= current_date)) ages
    where b.academy_id = i.academy_id and b.archived_at is null and b.id = any (coalesce(mine, '{}'::uuid[]))), '[]'::jsonb);
end $$;
revoke all on function public.v6_invited_classes(text) from public, anon;
grant execute on function public.v6_invited_classes(text) to authenticated;
