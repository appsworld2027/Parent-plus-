-- CANDIDATE (P278, V6 lane W5; V6-SCR-27 Progress). NOT APPLIED. P125 applies it to parentplus-dev only.
-- APPLY ORDER: after 202612171200_staff_coach_access (coach_private.staff_can_write_feedback) and 202612070320 (staff_coach_sees_student).
-- WHY: a student's page shows "3 of 5 skills growing" and the last milestone. The coach picks both while writing feedback for that child,
--   but only the finished sentence was stored, and founders may reword that sentence at any time, so it cannot be read back from the text.
-- WHAT (additive): table public.feedback_facts, one row per sent message about ONE child, and one function. A group message has no row:
--   it is about no child (V6-R-26). Parents have no access: they read the approved words only.
-- ROLLBACK: drop function public.v6_save_feedback_facts(uuid, text[], text); drop table public.feedback_facts;
create table if not exists public.feedback_facts (
  observation_id uuid primary key references public.observations(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  student_id uuid not null references public.students(id) on delete cascade,
  skills text[] not null default '{}' check (cardinality(skills) <= 8),
  milestone text not null default '' check (length(milestone) <= 300),
  recorded_at timestamptz not null
);
create index if not exists feedback_facts_child on public.feedback_facts (academy_id, student_id, recorded_at desc);
create index if not exists feedback_facts_student on public.feedback_facts (student_id);
alter table public.feedback_facts enable row level security;
revoke all on public.feedback_facts from public, anon, authenticated;
grant select on public.feedback_facts to authenticated;
drop policy if exists feedback_facts_read on public.feedback_facts;
create policy feedback_facts_read on public.feedback_facts for select to authenticated
  using (coach_private.owns_academy(academy_id) or coach_private.staff_is_admin(academy_id) or coach_private.staff_coach_sees_student(academy_id, student_id));

create or replace function public.v6_save_feedback_facts(target_observation uuid, seen_skills text[], reached_milestone text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.observations; child uuid; clean text[];
begin
  select * into o from public.observations where id = target_observation;
  if auth.uid() is null or o.id is null or not coach_private.staff_can_write_feedback(o.academy_id, o.batch_id)
     or (o.author_id <> auth.uid() and not coach_private.owns_academy(o.academy_id)) then
    raise exception 'Feedback unavailable' using errcode = '42501';
  end if;
  if o.status <> 'recorded' or o.audience <> 'student' then raise exception 'Only a sent message about one child has progress' using errcode = 'P0409'; end if;
  select student_id into child from public.observation_recipients where observation_id = o.id;
  if child is null then raise exception 'Only a sent message about one child has progress' using errcode = 'P0409'; end if;
  select coalesce(array_agg(distinct s order by s), '{}') into clean from (select pg_catalog.btrim(x) as s from pg_catalog.unnest(coalesce(seen_skills, '{}')) x) q where s <> '';
  if cardinality(clean) > 8 or exists (select 1 from pg_catalog.unnest(clean) s where length(s) > 60) or length(coalesce(reached_milestone, '')) > 300 then
    raise exception 'Check the skills and the milestone' using errcode = '22023';
  end if;
  insert into public.feedback_facts(observation_id, academy_id, student_id, skills, milestone, recorded_at)
    values (o.id, o.academy_id, child, clean, pg_catalog.btrim(coalesce(reached_milestone, '')), coalesce(o.recorded_at, now()))
    on conflict (observation_id) do update set skills = excluded.skills, milestone = excluded.milestone;
end $$;
revoke all on function public.v6_save_feedback_facts(uuid, text[], text) from public, anon;
grant execute on function public.v6_save_feedback_facts(uuid, text[], text) to authenticated;
