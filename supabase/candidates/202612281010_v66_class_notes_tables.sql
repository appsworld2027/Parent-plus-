-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026), file 2 of 6: the tables of class review, class memory, My teaching, Recordings and shared pictures (10-V6.6-CHANGES.md 6.3). Design: docs/engineering/DATABASE_CHANGES.md, 28 Dec 2026.
-- Nobody writes them directly: the functions of the next files do. Reading, by row security: class notes by the coach who wrote them (while they belong to the academy) and the academy's owner;
--   My teaching and Recordings by the coach alone, in tables of their own, so that no rule for owners can open them by mistake (V6-R-85). No sound, no video, no path, address or file name has a place here (V6-R-77).
-- Every row goes with its academy and its class, so these tables never hold a removal back. When a coach's account goes, the class notes stay with the academy without a name; their private lines go.
-- Additive: new tables, indexes and row rules only. Safe to run twice. After 202612281000.
-- ROLLBACK: supabase/candidates/202612281000_v66_class_notes.down.txt (files 1000 to 1040 together, after the way back of 1050).
do $$ begin
  if to_regprocedure('coach_private.v66_my_academy_ids()') is null then raise exception '202612281010: apply 202612281000 first; nothing applied'; end if;
end $$;

-- main is live: rather give way after half a second than hold it up, or stop a parent's answer in a deadlock (that is noticed after one second). Apply as ONE transaction; at 55P03 nothing is done, run it again.
do $$ begin perform pg_catalog.set_config('lock_timeout', '500ms', true); end $$;
create table if not exists public.class_reviews (
  id uuid primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  coach_id uuid references auth.users(id) on delete set null,
  revision integer not null default 1 check (revision >= 1),
  mode text not null check (mode in ('voice', 'file', 'write', 'taps')),
  seconds integer check (seconds between 0 and 36000),
  aim text check (aim in ('yes', 'part', 'no')),
  pace text check (pace in ('short', 'right', 'long')),
  -- As it was on that day: a later change of the course does not rewrite it.
  topic text check (char_length(topic) between 1 and 200),
  course text check (course ~ '^[a-z_]{2,40}$'),
  course_month smallint check (course_month between 1 and 60),
  course_week smallint check (course_week between 1 and 60),
  lesson text check (char_length(lesson) between 1 and 120),
  saved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (session_id, coach_id),
  unique (id, academy_id),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id) on update cascade on delete cascade
);
create index if not exists class_reviews_batch on public.class_reviews(academy_id, batch_id, session_id);
create index if not exists class_reviews_coach on public.class_reviews(coach_id);

create table if not exists public.captures (
  id uuid primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  coach_id uuid not null references auth.users(id) on delete cascade,
  batch_id uuid,
  session_id uuid,
  revision integer not null default 1 check (revision >= 1),
  mode text not null check (mode in ('audio', 'video', 'photo', 'file', 'text')),
  purpose text not null check (purpose in ('class', 'student', 'me', 'keep', 'review')),
  title text not null check (char_length(title) between 1 and 80),
  words text not null default '' check (char_length(words) <= 3000),
  points jsonb not null default '[]' check (jsonb_typeof(points) = 'array' and jsonb_array_length(points) <= 7),
  seconds integer check (seconds between 0 and 36000),
  activity_key text check (char_length(activity_key) <= 160),
  activity_name text check (char_length(activity_name) between 1 and 160),
  has_sound boolean not null default false, -- the sound is on the phone it was recorded with, never here
  from_file boolean not null default false,
  with_ai boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy_id),
  check ((session_id is null) = (batch_id is null)),
  check ((activity_key is null) = (activity_name is null)),
  check (purpose <> 'keep' or session_id is null),
  check (not has_sound or mode in ('audio', 'video', 'file')),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id) on update cascade on delete cascade
);
create index if not exists captures_coach_at on public.captures(coach_id, academy_id, created_at desc);
create index if not exists captures_session on public.captures(session_id, academy_id, batch_id);
create index if not exists captures_academy on public.captures(academy_id);

-- The children a recording is about, or who could be seen in it. A list of its own, so that a child who is deleted goes from it, and with them a recording that was about nobody else.
create table if not exists public.capture_students (
  capture_id uuid not null,
  academy_id uuid not null,
  student_id uuid not null,
  primary key (capture_id, student_id),
  foreign key (capture_id, academy_id) references public.captures(id, academy_id) on delete cascade,
  foreign key (student_id, academy_id) references public.students(id, academy_id) on delete cascade
);
create index if not exists capture_students_student on public.capture_students(student_id, academy_id);
create index if not exists capture_students_academy on public.capture_students(academy_id);
create or replace function coach_private.v66_child_deleted() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.captures c where c.id = old.capture_id and c.purpose = 'student' and not exists (select 1 from public.capture_students s where s.capture_id = c.id); return null; end $$;
revoke all on function coach_private.v66_child_deleted() from public, anon, authenticated;
drop trigger if exists v66_child_deleted on public.capture_students;
create trigger v66_child_deleted after delete on public.capture_students for each row execute function coach_private.v66_child_deleted();

create table if not exists public.class_notes (
  id uuid primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  coach_id uuid references auth.users(id) on delete set null,
  review_id uuid references public.class_reviews(id) on delete cascade, -- empty: a moment that waits for the review
  capture_id uuid references public.captures(id) on delete set null,
  section text not null check (section in ('class', 'student', 'next')),
  student_id uuid,
  activity_key text check (char_length(activity_key) <= 160),
  activity_name text check (char_length(activity_name) between 1 and 160),
  worked boolean,
  body text not null check (char_length(body) between 1 and 500),
  source text not null check (source in ('said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea')),
  quote text check (char_length(quote) between 1 and 500),
  at_seconds integer check (at_seconds between 0 and 36000),
  edited boolean not null default false,
  safety text check (safety in ('injury', 'distress', 'harm', 'disclosure')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, academy_id),
  check ((section = 'student') = (student_id is not null)),
  check ((activity_key is null) = (activity_name is null)),
  check (worked is null or (section = 'class' and activity_key is not null)),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id) on update cascade on delete cascade,
  foreign key (student_id, academy_id) references public.students(id, academy_id) on delete cascade
);
create index if not exists class_notes_batch on public.class_notes(academy_id, batch_id, session_id);
create index if not exists class_notes_session on public.class_notes(session_id, coach_id);
create index if not exists class_notes_student on public.class_notes(student_id, academy_id, session_id) where student_id is not null;
create index if not exists class_notes_review on public.class_notes(review_id);
create index if not exists class_notes_capture on public.class_notes(capture_id) where capture_id is not null;
create index if not exists class_notes_coach on public.class_notes(coach_id);
create index if not exists class_notes_waiting on public.class_notes(academy_id, coach_id, session_id) where review_id is null;

create table if not exists public.class_note_skills (
  note_id uuid not null,
  academy_id uuid not null,
  pack text not null check (pack ~ '^[a-z_]{2,40}$'),
  skill text not null check (char_length(skill) between 1 and 60),
  value text not null check (value in ('up', 'work')),
  primary key (note_id, skill),
  foreign key (note_id, academy_id) references public.class_notes(id, academy_id) on delete cascade
);
create unique index if not exists class_note_skills_once on public.class_note_skills(note_id, lower(skill));
create index if not exists class_note_skills_academy on public.class_note_skills(academy_id);

create table if not exists public.coach_reflections (
  id uuid primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  session_id uuid,
  review_id uuid references public.class_reviews(id) on delete cascade,
  capture_id uuid references public.captures(id) on delete set null,
  coach_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  theme text check (char_length(theme) between 1 and 60),
  source text not null check (source in ('said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea')),
  quote text check (char_length(quote) between 1 and 500),
  at_seconds integer check (at_seconds between 0 and 36000),
  created_at timestamptz not null default now(),
  foreign key (session_id, academy_id) references public.class_sessions(id, academy_id) on delete cascade
);
create index if not exists coach_reflections_coach on public.coach_reflections(coach_id, academy_id, created_at desc);
create index if not exists coach_reflections_session on public.coach_reflections(session_id, academy_id);
create index if not exists coach_reflections_review on public.coach_reflections(review_id);
create index if not exists coach_reflections_capture on public.coach_reflections(capture_id) where capture_id is not null;
create index if not exists coach_reflections_academy on public.coach_reflections(academy_id);

create table if not exists public.class_activity_ticks (
  session_id uuid not null,
  activity_key text not null check (char_length(activity_key) between 1 and 160),
  activity_name text not null check (char_length(activity_name) between 1 and 160),
  coach_id uuid not null references auth.users(id) on delete cascade,
  academy_id uuid not null references public.academies(id) on delete cascade,
  batch_id uuid not null,
  done_at timestamptz not null default now(),
  primary key (session_id, activity_key, coach_id),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id) on update cascade on delete cascade
);
create index if not exists class_activity_ticks_coach on public.class_activity_ticks(coach_id);
create index if not exists class_activity_ticks_academy on public.class_activity_ticks(academy_id, batch_id);

-- The one exception of V6-R-77: a still picture a coach shared with parents. The file itself is in class_media and its private bucket.
create table if not exists public.moment_shares (
  id uuid primary key,
  academy_id uuid not null references public.academies(id) on delete cascade,
  batch_id uuid not null,
  session_id uuid not null,
  coach_id uuid references auth.users(id) on delete set null,
  capture_id uuid unique references public.captures(id) on delete set null,
  student_id uuid, -- empty: no child can be seen, it went to the whole class
  media_id uuid unique references public.class_media(id) on delete set null,
  observation_id uuid unique,
  activity_name text check (char_length(activity_name) between 1 and 160),
  caption text not null check (char_length(caption) between 1 and 140),
  from_video boolean not null default false,
  shared_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  file_deleted_at timestamptz,
  check (file_deleted_at is null or withdrawn_at is not null),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id) on update cascade on delete cascade,
  foreign key (student_id, academy_id) references public.students(id, academy_id) on delete cascade,
  foreign key (observation_id, academy_id) references public.observations(id, academy_id) on delete cascade
);
create index if not exists moment_shares_session on public.moment_shares(session_id, academy_id, batch_id);
create index if not exists moment_shares_student on public.moment_shares(student_id, academy_id);
create index if not exists moment_shares_academy on public.moment_shares(academy_id, shared_at desc);
create index if not exists moment_shares_coach on public.moment_shares(coach_id);
create index if not exists moment_shares_live on public.moment_shares(id) where withdrawn_at is null;

-- What the phone sent last for an id: a fingerprint and the answer (ids and numbers), never a word of it. A deleted id stays known as deleted, so that a late retry cannot bring a child's note back.
create table if not exists coach_private.kept_requests (
  id uuid primary key,
  coach_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('review', 'capture', 'share')),
  fingerprint bytea not null,
  answer jsonb not null,
  deleted_at timestamptz
);
create index if not exists kept_requests_coach on coach_private.kept_requests(coach_id);

do $$ declare t text; begin
  foreach t in array array['class_reviews', 'captures', 'capture_students', 'class_notes', 'class_note_skills', 'coach_reflections', 'class_activity_ticks', 'moment_shares'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
    execute format('grant select on public.%I to authenticated, service_role', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
  end loop;
end $$;
alter table coach_private.kept_requests enable row level security;
revoke all on coach_private.kept_requests from public, anon, authenticated, service_role;

-- What the caller may do is worked out once for a whole read, not once for a row.
do $$ declare t text; begin
  foreach t in array array['class_reviews', 'class_notes', 'class_activity_ticks'] loop
    execute format($p$create policy %I on public.%I for select to authenticated using (academy_id = any(array(select coach_private.owned_academy_ids()))
      or (coach_id = (select auth.uid()) and academy_id = any(array(select coach_private.v66_my_academy_ids()))))$p$, t || '_read', t);
  end loop;
end $$;
create policy class_note_skills_read on public.class_note_skills for select to authenticated using (exists (select 1 from public.class_notes n where n.id = note_id)); -- the row rule of the line itself decides
create policy coach_reflections_read on public.coach_reflections for select to authenticated using (coach_id = (select auth.uid()) and academy_id = any(array(select coach_private.v66_my_academy_ids())));
create policy captures_read on public.captures for select to authenticated using (coach_id = (select auth.uid()) and academy_id = any(array(select coach_private.v66_my_academy_ids())));
create policy capture_students_read on public.capture_students for select to authenticated using (exists (select 1 from public.captures c where c.id = capture_id));
create policy moment_shares_read on public.moment_shares for select to authenticated using (academy_id = any(array(select coach_private.owned_academy_ids())));
notify pgrst, 'reload schema';
