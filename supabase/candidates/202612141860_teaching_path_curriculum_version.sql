-- CANDIDATE (Coach Plus V4+ W2.7, lane L2, requirement 13.08). Additive only. NOT applied to any hosted project: the
-- orchestrator applies it to parentplus-dev after merge with a checkpoint (AGENTS.md C2, C8) and records it in
-- docs/engineering/DATABASE_CHANGES.md. Validated on a disposable PGlite database by tests/v4plus/teachingpath-bridge-db.test.ts.
-- Requires 202611290034_teaching_path.sql and 202612010050_coach_teaching_path_read.sql.
-- What it adds: the curriculum (pack) version an approved roadmap was built from, stored with the approved teaching path
-- version, so an approved assignment keeps its version until the coach accepts an update. Parents never read it.
-- ROLLBACK:
--   drop function if exists public.get_coach_teaching_path_curriculum(uuid);
--   drop function if exists public.publish_teaching_path_versioned(uuid, jsonb, integer);
--   alter table public.batch_teaching_paths drop column if exists curriculum_version;

alter table public.batch_teaching_paths add column if not exists curriculum_version integer
  check (curriculum_version is null or curriculum_version >= 1);

-- Publishes through the existing publish_teaching_path (same owner check, stage and promise guards, retry dedupe, 20-version
-- cap), then records the curriculum version on that version. A version never goes down: a retry with an older number
-- leaves the stored one unchanged.
create or replace function public.publish_teaching_path_versioned(target_batch uuid, new_stages jsonb, new_curriculum_version integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare v integer;
begin
  if new_curriculum_version is null or new_curriculum_version < 1 then raise exception 'Curriculum version is not valid' using errcode = '22023'; end if;
  v := public.publish_teaching_path(target_batch, new_stages);
  update public.batch_teaching_paths
     set curriculum_version = new_curriculum_version
   where batch_id = target_batch and version = v
     and (curriculum_version is null or curriculum_version < new_curriculum_version);
  return v;
end $$;
revoke all on function public.publish_teaching_path_versioned(uuid, jsonb, integer) from public, anon;
grant execute on function public.publish_teaching_path_versioned(uuid, jsonb, integer) to authenticated;

-- Owner only: the latest approved version of a batch and its curriculum version (null for a hand-written path).
create or replace function public.get_coach_teaching_path_curriculum(target_batch uuid)
returns table(version integer, curriculum_version integer)
language sql stable security definer set search_path = '' as $$
  select p.version, p.curriculum_version
    from public.batch_teaching_paths p
    join public.batches b on b.id = p.batch_id and b.academy_id = p.academy_id
   where p.batch_id = target_batch and b.archived_at is null and auth.uid() is not null and coach_private.owns_academy(p.academy_id)
   order by p.version desc limit 1
$$;
revoke all on function public.get_coach_teaching_path_curriculum(uuid) from public, anon;
grant execute on function public.get_coach_teaching_path_curriculum(uuid) to authenticated;
