-- CANDIDATE (Coach Plus G4: venue notes and reschedule history). Additive only. Coach-private; the Parent app never reads these tables.
create table if not exists public.batch_venue_notes (
  academy_id uuid not null references public.academies(id),
  batch_id uuid primary key,
  venue text not null default '' check (char_length(venue) <= 200),
  rent_note text not null default '' check (char_length(rent_note) <= 300),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
alter table public.batch_venue_notes enable row level security;
revoke all on public.batch_venue_notes from public, anon, authenticated;
grant select on public.batch_venue_notes to authenticated;
drop policy if exists batch_venue_notes_read on public.batch_venue_notes;
create policy batch_venue_notes_read on public.batch_venue_notes for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.save_venue_note(target_batch uuid, venue_in text, rent_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare b record; v text := btrim(coalesce(venue_in, '')); r text := btrim(coalesce(rent_in, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, academy_id into b from public.batches where id = target_batch and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(v) > 200 or char_length(r) > 300 then raise exception 'Too long' using errcode = '22023'; end if;
  if v = '' and r = '' then delete from public.batch_venue_notes where batch_id = b.id; return true; end if;
  insert into public.batch_venue_notes(academy_id, batch_id, venue, rent_note, updated_by) values (b.academy_id, b.id, v, r, auth.uid())
    on conflict (batch_id) do update set venue = excluded.venue, rent_note = excluded.rent_note, updated_by = excluded.updated_by, updated_at = now();
  return true;
end $$;
revoke all on function public.save_venue_note(uuid,text,text) from public, anon;
grant execute on function public.save_venue_note(uuid,text,text) to authenticated;

create table if not exists public.class_reschedules (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  session_id uuid not null,
  batch_id uuid not null,
  old_starts_at timestamptz not null, old_ends_at timestamptz not null,
  new_starts_at timestamptz not null, new_ends_at timestamptz not null,
  note text check (note is null or char_length(note) <= 200),
  changed_by uuid,
  created_at timestamptz not null default now(),
  foreign key (session_id, academy_id, batch_id) references public.class_sessions(id, academy_id, batch_id)
);
create index if not exists class_reschedules_batch_idx on public.class_reschedules(academy_id, batch_id, created_at desc);
alter table public.class_reschedules enable row level security;
revoke all on public.class_reschedules from public, anon, authenticated;
grant select on public.class_reschedules to authenticated;
drop policy if exists class_reschedules_read on public.class_reschedules;
create policy class_reschedules_read on public.class_reschedules for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function coach_private.record_reschedule() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at then
    insert into public.class_reschedules(academy_id, session_id, batch_id, old_starts_at, old_ends_at, new_starts_at, new_ends_at, changed_by)
      values (new.academy_id, new.id, new.batch_id, old.starts_at, old.ends_at, new.starts_at, new.ends_at, auth.uid());
  end if;
  return new;
end $$;
revoke all on function coach_private.record_reschedule() from public, anon, authenticated;
drop trigger if exists class_sessions_record_reschedule on public.class_sessions;
create trigger class_sessions_record_reschedule after update of starts_at, ends_at on public.class_sessions for each row execute function coach_private.record_reschedule();
