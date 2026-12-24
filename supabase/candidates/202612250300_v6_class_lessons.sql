-- CANDIDATE (P299, V6 lesson picker; QA-DEF-13601, 13603, 13606; review P297). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612171200_staff_coach_access, 202612141820_session_plans, the batch_teaching_paths table and 202612231840_v6_class_teaching.
-- WHY: a class goes on from one month to the next, and a lesson that was taught stays. Only the owner may read the approved months, and each coach only their own saved plans, so owner and invited coach could be shown
--   different lessons for one class.
-- WHAT (additive): one read function. For each class the caller may see: its first date and its first one after the first approval, every approved month (when, the week names and the lesson names, which families already read), and for the class dates of the last
--   100 days and those to come the course and the lesson id that is saved, and when. A draft counts like an approved plan: it is what the coach will teach. A plan counts if it is of the class's own coach (first), of the caller, or of the owner;
--   for a date in the past also one of a coach who has since left, so that what was taught stays. Never the coach's own words, never a child, never who saved it.
--   No table, no write, no policy change. Owner and admin: every class of the academy. Coach: their own classes. Anybody else: nothing.
--   Older app builds do not call it. An app that finds it missing reads batch_teaching_paths and session_plans under their own row rules.
-- ROLLBACK: drop function public.class_lessons(uuid);
create or replace function public.class_lessons(target_academy uuid) returns table (batch_id uuid, first_class timestamptz, course_from timestamptz, months jsonb, taught jsonb)
language sql stable security definer set search_path = '' as $$
  select b.id,
    (select min(s.starts_at) from public.class_sessions s where s.batch_id = b.id),
    (select min(s.starts_at) from public.class_sessions s where s.batch_id = b.id and s.starts_at >= (select min(p.created_at) from public.batch_teaching_paths p where p.batch_id = b.id)),
    coalesce((select jsonb_agg(jsonb_build_object('at', p.created_at, 'weeks', (select coalesce(jsonb_agg(jsonb_build_object('name', coalesce(e.s ->> 'name', ''), 'lessons', case when jsonb_typeof(e.s -> 'acts') = 'array' then e.s -> 'acts' else '[]'::jsonb end) order by e.i), '[]'::jsonb)
        from jsonb_array_elements(p.stages) with ordinality e(s, i))) order by p.version) from public.batch_teaching_paths p where p.batch_id = b.id), '[]'::jsonb),
    coalesce((select jsonb_object_agg(l.session_id, jsonb_build_object('pack', l.pack, 'lesson', l.lesson, 'at', l.updated_at)) from (
        select distinct on (sp.session_id) sp.session_id, sp.pack, left(coalesce(sp.plan ->> 'templateId', ''), 60) as lesson, sp.updated_at
          from public.session_plans sp join public.class_sessions s on s.id = sp.session_id and s.batch_id = b.id
         where s.starts_at > now() - interval '100 days' and (sp.coach_id in (a.owner_id, own.coach, auth.uid()) or s.starts_at < now())
         order by sp.session_id, (sp.coach_id = own.coach) desc nulls last, (sp.coach_id = auth.uid()) desc, (sp.coach_id = a.owner_id) desc, sp.updated_at desc) l), '{}'::jsonb)
  from public.batches b join public.academies a on a.id = b.academy_id
  left join lateral (select case when count(*) = 1 then (array_agg(st.user_id))[1] end as coach from public.academy_staff st
     where st.academy_id = b.academy_id and st.role = 'coach' and st.revoked_at is null and b.id = any(st.batch_ids)) own on true
  where auth.uid() is not null and b.academy_id = target_academy and b.archived_at is null
    and (coach_private.owns_academy(target_academy) or b.id = any(coach_private.staff_coach_batches(target_academy)) or public.staff_role(target_academy) = 'admin')
$$;
revoke all on function public.class_lessons(uuid) from public, anon;
grant execute on function public.class_lessons(uuid) to authenticated;
