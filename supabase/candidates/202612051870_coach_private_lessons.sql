-- CANDIDATE (V4 class day, lane L4, S-16): the coach's own private lessons, the "own slot" source for My Week clash and travel warnings.
-- Additive only; replay-safe. Coach-private: readable and writable only by the academy owner who wrote the row; never readable by parents or anon.
-- Times are local wall-clock times in the academy's timezone (My Week converts with the academy offset). No student, fee or note data.
-- ROLLBACK: drop table public.coach_private_lessons;
create table if not exists public.coach_private_lessons (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id) on delete cascade,
  coach_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lesson_date date not null check (lesson_date between date '2020-01-01' and date '2100-01-01'),
  start_time time not null,
  end_time time not null,
  place text not null check (length(btrim(place)) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coach_private_lessons_end_after_start check (end_time > start_time)
);
create index if not exists coach_private_lessons_academy_date on public.coach_private_lessons(academy_id, lesson_date);
alter table public.coach_private_lessons enable row level security;
revoke all on public.coach_private_lessons from public, anon;
grant select, insert, update, delete on public.coach_private_lessons to authenticated;
drop policy if exists coach_private_lessons_owner_read on public.coach_private_lessons;
create policy coach_private_lessons_owner_read on public.coach_private_lessons for select to authenticated
  using (coach_id = auth.uid() and coach_private.owns_academy(academy_id));
drop policy if exists coach_private_lessons_owner_insert on public.coach_private_lessons;
create policy coach_private_lessons_owner_insert on public.coach_private_lessons for insert to authenticated
  with check (coach_id = auth.uid() and coach_private.owns_academy(academy_id));
drop policy if exists coach_private_lessons_owner_update on public.coach_private_lessons;
create policy coach_private_lessons_owner_update on public.coach_private_lessons for update to authenticated
  using (coach_id = auth.uid() and coach_private.owns_academy(academy_id))
  with check (coach_id = auth.uid() and coach_private.owns_academy(academy_id));
drop policy if exists coach_private_lessons_owner_delete on public.coach_private_lessons;
create policy coach_private_lessons_owner_delete on public.coach_private_lessons for delete to authenticated
  using (coach_id = auth.uid() and coach_private.owns_academy(academy_id));
