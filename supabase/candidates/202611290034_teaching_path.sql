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
  if st is null or jsonb_typeof(st) is distinct from 'array' or jsonb_array_length(st) not between 1 and 6 then return false; end if;
  for g in select * from jsonb_array_elements(st) loop
    if jsonb_typeof(g) is distinct from 'object' or jsonb_typeof(g->'name') is distinct from 'string' or jsonb_typeof(g->'when') is distinct from 'string'
       or jsonb_typeof(g->'acts') is distinct from 'array' or jsonb_typeof(g->'signs') is distinct from 'array' then return false; end if;
    if btrim(g->>'name') = '' or jsonb_array_length(g->'acts') > 6 or jsonb_array_length(g->'signs') > 6 then return false; end if;
    if char_length(g->>'name') > 120 or char_length(g->>'when') > 120 then return false; end if;
    foreach k in array array['acts','signs'] loop
      for t in select * from jsonb_array_elements(g->k) loop
        if jsonb_typeof(t) is distinct from 'string' or char_length(t #>> '{}') > 120 then return false; end if;
      end loop;
    end loop;
  end loop;
  return true;
end $$;

-- V7 S-06 (6 Dec 2026): the database refuses promise language too, so a direct call cannot store what the app guard refuses.
-- Mirrors src/teachingpath/promise.ts promiseIn (English and Hindi patterns; \y is the Postgres word boundary). Keep both in step.
create or replace function public.text_reads_as_promise(v text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(normalize(v, NFC), '') ~* '\y(will (master|be (able|fluent|ready|perfect|reading|writing|speaking|best)|become|learn|pass|win|read|write|speak|finish)|guarantee[ds]?|guaranteed|promise[ds]?|surely|definitely|certain(ly)? (to|will)|for sure|best in (the )?(class|batch|city)|top of (the )?class|(master|fluent|ready|perfect|proficient)\w* (in|by) (just )?([0-9]+ (weeks?|months?|years?)|age [0-9]+|june|july|[a-z]+ [0-9]{4})|by (the )?age (of )?[0-9]+|by (the )?(end of )?(january|february|march|april|may|june|july|august|september|october|november|december)|(better|worse|faster|slower|smarter|ahead|behind) (than|of) (the )?(other|rest|everyone|all)|than (the )?other (children|kids|students)|compared (to|with) (the )?other)\y'
      or coalesce(normalize(v, NFC), '') ~* '100 ?%'
      or coalesce(normalize(v, NFC), '') ~* '(पक्का|पक्की|ज़रूर|जरूर|गारंटी|वादा|जाएगा|जाएगी|पाएगा|पाएगी|\y(pakka|pakki|zaroor|jaroor|guarantee|vaada|wada)\y|\y(seekh|sikh|ban|bol|padh|likh)\s+(jayega|jayegi|jaega|jaegi|payega|payegi)\y|\y\w+ (jayega|jayegi)\y)'
$$;
create or replace function public.teaching_path_has_promise(st jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_or(public.text_reads_as_promise(x)), false) from (
    select g->>'name' x from jsonb_array_elements(case when jsonb_typeof(st) = 'array' then st else '[]'::jsonb end) g
    union all select g->>'when' from jsonb_array_elements(case when jsonb_typeof(st) = 'array' then st else '[]'::jsonb end) g
    union all select t #>> '{}' from jsonb_array_elements(case when jsonb_typeof(st) = 'array' then st else '[]'::jsonb end) g,
      lateral jsonb_array_elements(case when jsonb_typeof(g->'acts') = 'array' then g->'acts' else '[]'::jsonb end || case when jsonb_typeof(g->'signs') = 'array' then g->'signs' else '[]'::jsonb end) t
  ) s
$$;

create or replace function public.publish_teaching_path(target_batch uuid, new_stages jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare b record; next_version integer; clean jsonb; latest record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id) for update;
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if not public.teaching_path_stages_ok(new_stages) then raise exception 'Teaching path is not valid' using errcode = '22023'; end if;
  if public.teaching_path_has_promise(new_stages) then raise exception 'This reads as a promise about a child. Say what the class works on instead.' using errcode = '22023'; end if;
  -- Keep only the known keys so nothing extra is stored or sent to parents.
  select jsonb_agg(jsonb_build_object('name', g->'name', 'when', g->'when', 'acts', g->'acts', 'signs', g->'signs') order by ord) into clean from jsonb_array_elements(new_stages) with ordinality as x(g, ord);
  -- Sending the same stages again (a retry after a lost reply) returns the existing version instead of adding a copy.
  select version, stages into latest from public.batch_teaching_paths where batch_id = b.id order by version desc limit 1;
  if latest.version is not null and latest.stages = clean then return latest.version; end if;
  select coalesce(max(version), 0) + 1 into next_version from public.batch_teaching_paths where batch_id = b.id;
  insert into public.batch_teaching_paths(academy_id, batch_id, version, stages, created_by) values (b.academy_id, b.id, next_version, clean, auth.uid());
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
   where l.active and l.parent_user_id = auth.uid() and b.archived_at is null
     and (e.starts_on is null or e.starts_on <= current_date) and (e.ends_on is null or e.ends_on >= current_date)
   order by p.batch_id, l.child_id, p.version desc
$$;
revoke all on function public.teaching_path_stages_ok(jsonb), public.publish_teaching_path(uuid,jsonb), public.get_parent_teaching_paths() from public, anon;
revoke all on function public.text_reads_as_promise(text), public.teaching_path_has_promise(jsonb) from public, anon;
grant execute on function public.text_reads_as_promise(text), public.teaching_path_has_promise(jsonb) to authenticated;
grant execute on function public.teaching_path_stages_ok(jsonb), public.publish_teaching_path(uuid,jsonb), public.get_parent_teaching_paths() to authenticated;
