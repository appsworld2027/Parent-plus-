-- CANDIDATE (audit DEF-A2). Additive only: one read function. NOT applied to any hosted project; the controller applies it and records it in docs/engineering/DATABASE_CHANGES.md.
-- Lets the owning coach read the latest approved teaching path of a batch, so the coach screen shows what parents actually see.
-- Requires 202611290034_teaching_path.sql.
-- ROLLBACK: drop function if exists public.get_coach_teaching_path(uuid);
create or replace function public.get_coach_teaching_path(target_batch uuid)
returns table(version integer, stages jsonb, approved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.version, p.stages, p.created_at
    from public.batch_teaching_paths p
    join public.batches b on b.id = p.batch_id and b.academy_id = p.academy_id
   where p.batch_id = target_batch and b.archived_at is null and auth.uid() is not null and coach_private.owns_academy(p.academy_id)
   order by p.version desc limit 1
$$;
revoke all on function public.get_coach_teaching_path(uuid) from public, anon;
grant execute on function public.get_coach_teaching_path(uuid) to authenticated;
