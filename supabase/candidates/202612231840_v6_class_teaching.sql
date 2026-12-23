-- CANDIDATE (P277, V6 lane W4; QA-DEF-13413, V6-R-37). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612051510_staff_roles_matrix, 202612171200_staff_coach_access, the batch_teaching_paths table and 202612231830_v6_class_kit.
-- WHY: which lesson a class gets is counted from the day its course was confirmed and depends on the kit the class has. Only the owner may read batch_teaching_paths, so an invited coach saw "no course yet" and could
--   be shown another lesson than the owner. One answer for both also saves the phone two requests.
-- WHAT (additive): one read function. For each class the caller may see: when its first course was confirmed (null: none yet), the week names its parents were given, and the kit somebody said it has or does not have.
--   No child data, no writes, no policy change. Owner and admin: every class of the academy. Coach: their own classes. Anybody else: nothing.
-- ROLLBACK: drop function public.class_teaching(uuid);
create or replace function public.class_teaching(target_academy uuid) returns table (batch_id uuid, started_at timestamptz, weeks text[], kit text[], no_kit text[])
language sql stable security definer set search_path = '' as $$
  select b.id,
    (select min(p.created_at) from public.batch_teaching_paths p where p.batch_id = b.id),
    (select array(select coalesce(e.s ->> 'name', '') from jsonb_array_elements(n.stages) with ordinality e(s, i) order by e.i) from public.batch_teaching_paths n where n.batch_id = b.id order by n.version desc limit 1),
    array(select k.item from public.class_kit k where k.batch_id = b.id and k.have order by k.item),
    array(select k.item from public.class_kit k where k.batch_id = b.id and not k.have order by k.item)
  from public.batches b
  where auth.uid() is not null and b.academy_id = target_academy and b.archived_at is null
    and (coach_private.owns_academy(target_academy) or b.id = any(coach_private.staff_coach_batches(target_academy)) or public.staff_role(target_academy) = 'admin')
$$;
revoke all on function public.class_teaching(uuid) from public, anon;
grant execute on function public.class_teaching(uuid) to authenticated;
