-- CANDIDATE (Coach Plus, voice feedback W1-T3, 4 Dec 2026). NOT applied to any hosted database. Additive only; safe to run twice.
-- Requires migrations 001-014 (owns_academy, academies, batches, class_sessions, students) and the Supabase storage schema.
-- Validated on a disposable in-memory Postgres by tests/voice-notes-database.test.ts.
-- ROLLBACK: drop function public.create_voice_note(uuid,uuid,uuid,integer), public.discard_voice_note(uuid), public.purge_expired_voice_data(),
-- coach_private.voice_path_allowed(text); drop policies voice_notes_audio_insert and voice_notes_audio_read on storage.objects.
-- The tables may stay (inert without the functions). Audio is deleted by design after 24 h; unapproved drafts after 7 days.

-- 1. Tables: owner-only; no parent, anon or other-academy access --------------------------------------------------
create table if not exists public.voice_notes (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null references public.batches(id),
  session_id uuid references public.class_sessions(id),
  created_by uuid not null,
  storage_path text not null,
  state text not null default 'uploaded' check (state in ('uploaded','transcribing','drafted','approved','discarded','failed')),
  duration_seconds integer not null check (duration_seconds between 1 and 180),
  audio_deleted_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create table if not exists public.voice_drafts (
  id uuid primary key default gen_random_uuid(),
  voice_note_id uuid not null references public.voice_notes(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  transcript text,
  status text not null default 'draft' check (status in ('draft','approved','discarded')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create table if not exists public.voice_draft_items (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.voice_drafts(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  student_id uuid references public.students(id),
  name_unclear boolean not null default false,
  text text not null,
  status text not null default 'pending' check (status in ('pending','approved','skipped'))
);
create index if not exists voice_notes_academy_idx on public.voice_notes(academy_id, created_at);
create index if not exists voice_drafts_note_idx on public.voice_drafts(voice_note_id);
create index if not exists voice_draft_items_draft_idx on public.voice_draft_items(draft_id);

-- Blob paths the caller (Storage API) must remove; filled by discard and purge. Service role only.
create table if not exists coach_private.voice_object_deletions (
  path text primary key,
  requested_at timestamptz not null default now()
);
revoke all on coach_private.voice_object_deletions from public, anon, authenticated;
grant select, delete on coach_private.voice_object_deletions to service_role;

do $$ declare t text; begin
  foreach t in array array['voice_notes','voice_drafts','voice_draft_items'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);   -- no direct insert, update or delete: RPCs and service role only
    execute format('drop policy if exists %I on public.%I', t || '_owner_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (coach_private.owns_academy(academy_id))', t || '_owner_read', t);
  end loop;
end $$;

-- 2. Private bucket and path rule ---------------------------------------------------------------------------------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('voice-notes', 'voice-notes', false, 10485760, array['audio/webm','audio/mp4','audio/mpeg','audio/wav'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = excluded.allowed_mime_types;

-- A path is `<academy>/<note>.audio`; allowed only for a live note of an academy the caller owns, naming exactly this path.
create or replace function coach_private.voice_path_allowed(object_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.voice_notes n
    where n.storage_path = object_name and n.audio_deleted_at is null and n.state <> 'discarded'
    and coach_private.owns_academy(n.academy_id));
$$;
revoke all on function coach_private.voice_path_allowed(text) from public, anon;
grant execute on function coach_private.voice_path_allowed(text) to authenticated;

drop policy if exists voice_notes_audio_insert on storage.objects;
create policy voice_notes_audio_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'voice-notes' and coach_private.voice_path_allowed(name));
drop policy if exists voice_notes_audio_read on storage.objects;
create policy voice_notes_audio_read on storage.objects for select to authenticated
  using (bucket_id = 'voice-notes' and coach_private.voice_path_allowed(name));

-- 3. RPCs ---------------------------------------------------------------------------------------------------------
create or replace function public.create_voice_note(target_academy uuid, target_batch uuid, target_session uuid, seconds integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid := pg_catalog.gen_random_uuid();
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then
    raise exception 'Academy unavailable' using errcode = '42501';
  end if;
  if seconds is null or seconds < 1 or seconds > 180 then
    raise exception 'A voice note must be between 1 and 180 seconds' using errcode = '22023';
  end if;
  if not exists(select 1 from public.batches b where b.id = target_batch and b.academy_id = target_academy) then
    raise exception 'Batch unavailable' using errcode = '42501';
  end if;
  if target_session is not null and not exists(select 1 from public.class_sessions s where s.id = target_session and s.batch_id = target_batch and s.academy_id = target_academy) then
    raise exception 'Session unavailable' using errcode = '42501';
  end if;
  insert into public.voice_notes(id, academy_id, batch_id, session_id, created_by, storage_path, duration_seconds)
    values (new_id, target_academy, target_batch, target_session, auth.uid(), target_academy::text || '/' || new_id::text || '.audio', seconds);
  return new_id;
end $$;
revoke all on function public.create_voice_note(uuid,uuid,uuid,integer) from public, anon;
grant execute on function public.create_voice_note(uuid,uuid,uuid,integer) to authenticated;

-- Marks discarded, removes unapproved drafts and items, deletes the storage row and queues the blob for removal.
create or replace function public.discard_voice_note(target_note uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare n public.voice_notes;
begin
  select * into n from public.voice_notes where id = target_note for update;
  if n.id is null or auth.uid() is null or not coach_private.owns_academy(n.academy_id) then
    raise exception 'Voice note unavailable' using errcode = '42501';
  end if;
  delete from public.voice_draft_items where draft_id in (select id from public.voice_drafts where voice_note_id = n.id and status <> 'approved');
  delete from public.voice_drafts where voice_note_id = n.id and status <> 'approved';
  delete from storage.objects where bucket_id = 'voice-notes' and name = n.storage_path;
  insert into coach_private.voice_object_deletions(path) values (n.storage_path) on conflict do nothing;
  update public.voice_notes set state = case when state = 'approved' then state else 'discarded' end,
    audio_deleted_at = coalesce(audio_deleted_at, pg_catalog.now()) where id = n.id;
end $$;
revoke all on function public.discard_voice_note(uuid) from public, anon;
grant execute on function public.discard_voice_note(uuid) to authenticated;

-- Scheduled job only (service_role). Audio past 24 h and unapproved drafts past 7 days; returns rows removed or changed.
-- The caller removes the blobs listed in coach_private.voice_object_deletions through the Storage API, then deletes those rows.
create or replace function public.purge_expired_voice_data()
returns integer language plpgsql security definer set search_path = '' as $$
declare total integer := 0; step integer;
begin
  delete from public.voice_draft_items where draft_id in (select id from public.voice_drafts where status <> 'approved' and expires_at <= pg_catalog.now());
  delete from public.voice_drafts where status <> 'approved' and expires_at <= pg_catalog.now();
  get diagnostics step = row_count; total := total + step;
  insert into coach_private.voice_object_deletions(path)
    select storage_path from public.voice_notes where expires_at <= pg_catalog.now() and audio_deleted_at is null on conflict do nothing;
  delete from storage.objects where bucket_id = 'voice-notes'
    and name in (select storage_path from public.voice_notes where expires_at <= pg_catalog.now() and audio_deleted_at is null);
  update public.voice_notes set audio_deleted_at = pg_catalog.now() where expires_at <= pg_catalog.now() and audio_deleted_at is null;
  get diagnostics step = row_count; total := total + step;
  delete from public.voice_notes n where n.audio_deleted_at is not null and n.state <> 'approved'
    and not exists(select 1 from public.voice_drafts d where d.voice_note_id = n.id);
  get diagnostics step = row_count; total := total + step;
  return total;
end $$;
revoke all on function public.purge_expired_voice_data() from public, anon, authenticated;
grant execute on function public.purge_expired_voice_data() to service_role;
