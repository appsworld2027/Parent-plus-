-- CANDIDATE (Coach Plus B3 teaching path). Additive only. Validated on a disposable in-memory database; see docs/product/teaching-path/CHECKPOINT.md for any hosted application.
-- Only APPROVED versions are ever stored; drafts stay on the coach's device. Parents read the latest version of their child's batch through a function, never the table.
create table if not exists public.batch_teaching_paths (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null,
  version integer not null check (version >= 1),
  stages jsonb not null check (jsonb_typeof(stages) = 'array' and jsonb_array_length(stages) between 1 and 6),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (batch_id, version),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
alter table public.batch_teaching_paths enable row level security;
revoke all on public.batch_teaching_paths from public, anon, authenticated;
grant select on public.batch_teaching_paths to authenticated;
drop policy if exists teaching_paths_read on public.batch_teaching_paths;
create policy teaching_paths_read on public.batch_teaching_paths for select to authenticated using (coach_private.owns_academy(academy_id));

-- Mirrors src/teachingpath/path.ts validateStages: 1-6 stages, name required, up to 6 activities and 6 signs, 120 characters per line.
create or replace function public.teaching_path_stages_ok(st jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare g jsonb; t jsonb; k text;
begin
  if st is null or jsonb_typeof(st) <> 'array' or jsonb_array_length(st) not between 1 and 6 then return false; end if;
  for g in select * from jsonb_array_elements(st) loop
    if jsonb_typeof(g) <> 'object' or jsonb_typeof(g->'name') <> 'string' or jsonb_typeof(g->'when') <> 'string'
       or jsonb_typeof(g->'acts') <> 'array' or jsonb_typeof(g->'signs') <> 'array' then return false; end if;
    if btrim(g->>'name') = '' or jsonb_array_length(g->'acts') > 6 or jsonb_array_length(g->'signs') > 6 then return false; end if;
    if char_length(g->>'name') > 120 or char_length(g->>'when') > 120 then return false; end if;
    foreach k in array array['acts','signs'] loop
      for t in select * from jsonb_array_elements(g->k) loop
        if jsonb_typeof(t) <> 'string' or char_length(t #>> '{}') > 120 then return false; end if;
      end loop;
    end loop;
  end loop;
  return true;
end $$;

create or replace function public.publish_teaching_path(target_batch uuid, new_stages jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare b record; next_version integer;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id) for update;
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if not public.teaching_path_stages_ok(new_stages) then raise exception 'Teaching path is not valid' using errcode = '22023'; end if;
  select coalesce(max(version), 0) + 1 into next_version from public.batch_teaching_paths where batch_id = b.id;
  insert into public.batch_teaching_paths(academy_id, batch_id, version, stages, created_by) values (b.academy_id, b.id, next_version, new_stages, auth.uid());
  delete from public.batch_teaching_paths where batch_id = b.id and version <= next_version - 20;
  return next_version;
end $$;

-- Latest approved version only, for batches the parent's actively linked child is enrolled in.
create or replace function public.get_parent_teaching_paths()
returns table(batch_id uuid, child_id uuid, batch_name text, version integer, stages jsonb, approved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (p.batch_id, l.child_id) p.batch_id, l.child_id, b.name, p.version, p.stages, p.created_at
    from public.parent_coach_links l
    join public.enrolments e on e.academy_id = l.academy_id and e.student_id = l.student_id
    join public.batch_teaching_paths p on p.batch_id = e.batch_id and p.academy_id = e.academy_id
    join public.batches b on b.id = p.batch_id and b.academy_id = p.academy_id
   where l.active and l.parent_user_id = auth.uid()
   order by p.batch_id, l.child_id, p.version desc
$$;
revoke all on function public.teaching_path_stages_ok(jsonb), public.publish_teaching_path(uuid,jsonb), public.get_parent_teaching_paths() from public, anon;
grant execute on function public.teaching_path_stages_ok(jsonb), public.publish_teaching_path(uuid,jsonb), public.get_parent_teaching_paths() to authenticated;
