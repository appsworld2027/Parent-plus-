-- CANDIDATE (P292, V6; follow-up to QA-DEF-13616, review P297 S3). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612141820_session_plans, 202612231830_v6_class_kit (staff_coach_can_act) and the batch_teaching_paths table.
-- WHY: a plan saved before the course was approved gives way to the lesson the coach has seen since. Before somebody answers about the kit or ages of a class, that lesson is saved for the classes already held, so the answer
--   does not change what was taught. Each coach reads only their own saved plans, so where the owner answers, the old plan of the invited coach stayed and the held class could show another lesson.
-- WHAT (additive): two functions for who may answer for the class (the owner, or a coach who may act for it). They reach only plans of somebody else, of a class of the last 16 days that has begun and was not cancelled,
--   saved before an approval that came before the class.
--   v6_old_class_plans: of those plans only the course, the lesson id, the version and the lines of the ideas that were added ("Try this: ..."), in one part without a title. Never the coach's own words, nor a title they
--     reworded or anything else in the plan: a child may be named there (review P266). Nothing says who saved them or that words exist.
--   v6_settle_class_plan: puts the given lesson in place of one, only while it is still the version that was read. The coach's own words stay as they are in the database. The version is not raised: the app's own step is no change
--     by the coach, and words they are typing are not refused. true: written. false: it changed meanwhile, or is no such plan.
--   No table, no policy change, no child data. An app that finds them missing goes on as before.
-- ROLLBACK: drop function public.v6_settle_class_plan(uuid, integer, jsonb); drop function public.v6_old_class_plans(uuid);
create or replace function public.v6_old_class_plans(target_batch uuid) returns table (id uuid, session_id uuid, version integer, plan jsonb)
language sql stable security definer set search_path = '' as $$
  select p.id, p.session_id, p.version, jsonb_build_object('pack', p.pack, 'templateId', p.plan -> 'templateId', 'stages', jsonb_build_array(jsonb_build_object('kind', 'explore', 'title', '', 'minutes', 0, 'steps',
      coalesce((select jsonb_agg(t) from jsonb_path_query(p.plan, 'lax $.stages[*].steps[*]') t where jsonb_typeof(t) = 'string' and t #>> '{}' like 'Try this: %'), '[]'::jsonb))))
    from public.session_plans p join public.class_sessions s on s.id = p.session_id and s.batch_id = p.batch_id join public.batches b on b.id = s.batch_id
   where auth.uid() is not null and b.id = target_batch and b.archived_at is null and (coach_private.owns_academy(b.academy_id) or coach_private.staff_coach_can_act(b.academy_id, b.id))
     and p.coach_id <> auth.uid() and s.status is distinct from 'cancelled' and s.starts_at <= now() and s.starts_at > now() - interval '16 days'
     and exists (select 1 from public.batch_teaching_paths a where a.batch_id = b.id and a.created_at > p.updated_at and a.created_at < s.starts_at)
$$;

create or replace function public.v6_settle_class_plan(target_plan uuid, read_version integer, lesson jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare of_batch uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if lesson is null or jsonb_typeof(lesson) <> 'object' or coalesce(lesson ->> 'templateId', '') = '' or coalesce(lesson ->> 'pack', '') = '' or jsonb_typeof(lesson -> 'stages') is distinct from 'array' then
    raise exception 'A lesson is needed' using errcode = '22023'; end if;
  select p.batch_id into of_batch from public.session_plans p where p.id = target_plan;
  -- The same rule as for reading: what may not be read may not be written either.
  if of_batch is null or not exists (select 1 from public.v6_old_class_plans(of_batch) o where o.id = target_plan and o.version = read_version) then return false; end if;
  update public.session_plans p set pack = lesson ->> 'pack', status = 'approved',
      plan = (lesson - 'own') || jsonb_build_object('batchId', p.batch_id, 'sessionId', p.session_id) || case when p.plan ? 'own' then jsonb_build_object('own', p.plan -> 'own') else '{}'::jsonb end
    where p.id = target_plan and p.version = read_version
      and exists (select 1 from public.batch_teaching_paths a join public.class_sessions s on s.id = p.session_id where a.batch_id = p.batch_id and a.created_at > p.updated_at and a.created_at < s.starts_at);
  return found;
end $$;
revoke all on function public.v6_old_class_plans(uuid), public.v6_settle_class_plan(uuid, integer, jsonb) from public, anon;
grant execute on function public.v6_old_class_plans(uuid), public.v6_settle_class_plan(uuid, integer, jsonb) to authenticated;
