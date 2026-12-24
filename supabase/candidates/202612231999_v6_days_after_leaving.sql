-- CANDIDATE, NOT APPLIED. Coach Plus V6 (review of 202612231996, S4): a child was paused in a class and left that class during the pause, but is still in another class of the academy.
-- A message sent to the first class during the pause stayed hidden while the pause ran, and appeared once the last day had passed: a day after leaving counted as a day in class. Now only days up to the last day count.
-- Only get_parent_announcements; same arguments, columns and grants. No data changed. Safe to run again. Apply after 202612231996. Rollback: run get_parent_announcements of 202612231996 again.
do $$ begin
  if to_regprocedure('public.get_parent_announcements()') is null or to_regprocedure('coach_private.end_access_before_joining()') is null then raise exception '202612231999: apply 202612231996 first; nothing applied'; end if;
end $$;

create or replace function public.get_parent_announcements()
returns table(id uuid, child_id uuid, batch_name text, body text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with mine as materialized (
    select distinct on (a.id, l.child_id) a.id as ann, l.child_id as kid, b.id as bid, b.academy_id as aid, b.name as bname, a.body as words, a.created_at as at
      from public.parent_coach_links l
      join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
      join public.batch_announcements a on a.batch_id = e.batch_id and a.academy_id = e.academy_id
      join public.batches b on b.id = a.batch_id and b.academy_id = a.academy_id and b.archived_at is null
      join public.academies ac on ac.id = b.academy_id
     where l.parent_user_id = auth.uid() and coach_private.parent_link_ok(auth.uid(), l.academy_id, l.student_id)
       and a.created_at > now() - interval '7 days'
       and (a.created_at at time zone ac.timezone)::date >= e.starts_on and (e.ends_on is null or (a.created_at at time zone ac.timezone)::date <= e.ends_on)
       -- Hidden while the pause the message fell in still runs: until there has been a day in class since. A day after the child's last day in this class is none.
       and exists (select 1 from generate_series((a.created_at at time zone ac.timezone)::date::timestamp, (now() at time zone ac.timezone)::date::timestamp, interval '1 day') d where (e.ends_on is null or d::date <= e.ends_on) and not coach_private.enrolment_paused_on(e.id, d::date))
       and not exists (select 1 from public.enrolment_pauses p where p.enrolment_id = e.id and p.away and p.cancelled_at is null and (a.created_at at time zone ac.timezone)::date between p.paused_from and p.paused_until)
     order by a.id, l.child_id
  ), said as materialized (select d.bid, coach_private.class_name_for_families(d.aid, d.bname) as title from (select distinct bid, aid, bname from mine) d)
  select m.ann, m.kid, s.title, m.words, m.at from mine m join said s on s.bid = m.bid order by m.ann, m.kid
$$;
notify pgrst, 'reload schema';
