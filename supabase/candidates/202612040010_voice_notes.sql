-- CANDIDATE (Coach Plus, voice feedback W1-T3, 4 Dec 2026). NOT applied to any hosted database. Additive only; safe to run twice.
-- Requires migrations 001-014 (owns_academy, academies, batches, class_sessions, students) and the Supabase storage schema.
-- Validated on a disposable in-memory Postgres by tests/voice-notes-database.test.ts.
-- ROLLBACK: drop function public.create_voice_note(uuid,uuid,uuid,integer,text), public.reserve_voice_note(uuid), public.voice_note_roster(uuid), public.save_voice_draft(uuid,text,text,jsonb,text), public.finish_voice_draft(uuid,uuid[],uuid[]), public.assign_voice_draft_item(uuid,uuid), public.discard_voice_note(uuid), public.purge_expired_voice_data(),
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
  mime text not null default 'audio/webm' check (mime in ('audio/webm','audio/mp4','audio/mpeg','audio/wav')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create table if not exists public.voice_drafts (
  id uuid primary key default gen_random_uuid(),
  voice_note_id uuid not null references public.voice_notes(id) on delete cascade,
  academy_id uuid not null references public.academies(id),
  transcript text,
  language text,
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
create unique index if not exists voice_drafts_note_idx on public.voice_drafts(voice_note_id);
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
create or replace function public.create_voice_note(target_academy uuid, target_batch uuid, target_session uuid, seconds integer, note_mime text default 'audio/webm')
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
  if note_mime is null or note_mime not in ('audio/webm','audio/mp4','audio/mpeg','audio/wav') then
    raise exception 'Unsupported recording type' using errcode = '22023';
  end if;
  insert into public.voice_notes(id, academy_id, batch_id, session_id, created_by, storage_path, duration_seconds, mime)
    values (new_id, target_academy, target_batch, target_session, auth.uid(), target_academy::text || '/' || new_id::text || '.audio', seconds, note_mime);
  return new_id;
end $$;
-- Older 4-argument form (from the first draft of this candidate), if it was ever created, is removed so calls are unambiguous.
drop function if exists public.create_voice_note(uuid,uuid,uuid,integer);
revoke all on function public.create_voice_note(uuid,uuid,uuid,integer,text) from public, anon;
grant execute on function public.create_voice_note(uuid,uuid,uuid,integer,text) to authenticated;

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

-- 4. Service-role RPCs for the voice-draft Edge Function ------------------------------------------------------------
-- Monthly cap (300 notes per academy per calendar month). P0002 = monthly limit reached; the function answers 429.
create or replace function public.reserve_voice_note(target_academy uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.voice_notes where academy_id = target_academy
      and created_at >= pg_catalog.date_trunc('month', pg_catalog.now())) >= 300 then
    raise exception 'Monthly voice note limit reached' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.reserve_voice_note(uuid) from public, anon, authenticated;
grant execute on function public.reserve_voice_note(uuid) to service_role;

-- Children enrolled in the note's batch (current, not archived), as [{id,name}] for the name splitter.
create or replace function public.voice_note_roster(target_note uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb)
  from public.voice_notes n
  join public.enrolments e on e.batch_id = n.batch_id and e.academy_id = n.academy_id
    and (e.ends_on is null or e.ends_on >= current_date)
  join public.students s on s.id = e.student_id and s.academy_id = n.academy_id and s.archived_at is null
  where n.id = target_note;
$$;
revoke all on function public.voice_note_roster(uuid) from public, anon, authenticated;
grant execute on function public.voice_note_roster(uuid) to service_role;

-- Stores the transcript and one pending item per child plus one for any unassigned text; at most one draft per note.
create or replace function public.save_voice_draft(target_note uuid, transcript_text text, detected_language text, draft_items jsonb, unassigned_text text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare n public.voice_notes; d uuid; it jsonb; sid uuid;
begin
  select * into n from public.voice_notes where id = target_note for update;
  if n.id is null or n.state in ('discarded','approved') then raise exception 'Voice note unavailable' using errcode = '42501'; end if;
  if draft_items is null or pg_catalog.jsonb_typeof(draft_items) <> 'array' then raise exception 'Draft items must be a list' using errcode = '22023'; end if;
  select id into d from public.voice_drafts where voice_note_id = n.id;
  if d is not null then return d; end if;   -- a retried call returns the draft that already exists
  insert into public.voice_drafts(voice_note_id, academy_id, transcript, language) values (n.id, n.academy_id, transcript_text, detected_language) returning id into d;
  for it in select * from pg_catalog.jsonb_array_elements(draft_items) loop
    sid := nullif(it->>'studentId', '')::uuid;
    if sid is not null and not exists(select 1 from public.enrolments e where e.student_id = sid and e.batch_id = n.batch_id and e.academy_id = n.academy_id) then
      raise exception 'Child is not in this batch' using errcode = '42501';
    end if;
    insert into public.voice_draft_items(draft_id, academy_id, student_id, name_unclear, text)
      values (d, n.academy_id, sid, sid is null, coalesce(it->>'text', ''));
  end loop;
  if unassigned_text is not null and pg_catalog.length(pg_catalog.btrim(unassigned_text)) > 0 then
    insert into public.voice_draft_items(draft_id, academy_id, student_id, name_unclear, text) values (d, n.academy_id, null, true, unassigned_text);
  end if;
  -- Safety net: queue the blob for removal in case the function's own delete fails (the wave 6 purge job removes queued blobs).
  insert into coach_private.voice_object_deletions(path) values (n.storage_path) on conflict do nothing;
  update public.voice_notes set state = 'drafted', audio_deleted_at = coalesce(audio_deleted_at, pg_catalog.now()) where id = n.id;
  return d;
end $$;
revoke all on function public.save_voice_draft(uuid,text,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.save_voice_draft(uuid,text,text,jsonb,text) to service_role;

-- 5. Closing a reviewed draft (W1-T7) -------------------------------------------------------------------------------
-- The app approves each child with the existing save_observation + queue_parent_feedback (item id = observation id = request id,
-- so retries are safe), then calls this to mark every item approved or skipped. Every item must be decided, an approved item
-- must have a child, and repeating the same call is a no-op. Only the owning coach.
create or replace function public.finish_voice_draft(target_draft uuid, approved_items uuid[], skipped_items uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare d public.voice_drafts; total integer; decided integer;
begin
  select * into d from public.voice_drafts where id = target_draft for update;
  if d.id is null or auth.uid() is null or not coach_private.owns_academy(d.academy_id) then
    raise exception 'Voice draft unavailable' using errcode = '42501';
  end if;
  approved_items := coalesce(approved_items, '{}'); skipped_items := coalesce(skipped_items, '{}');
  select count(*) into total from public.voice_draft_items where draft_id = d.id;
  select count(*) into decided from public.voice_draft_items where draft_id = d.id and id = any(approved_items || skipped_items);
  if cardinality(approved_items || skipped_items) <> total or decided <> total
     or (select count(distinct x) from unnest(approved_items || skipped_items) x) <> total then
    raise exception 'Decide every item before finishing' using errcode = '22023';
  end if;
  if exists(select 1 from public.voice_draft_items where id = any(approved_items) and student_id is null) then
    raise exception 'Choose a child before approving' using errcode = '22023';
  end if;
  update public.voice_draft_items set status = case when id = any(approved_items) then 'approved' else 'skipped' end where draft_id = d.id;
  update public.voice_drafts set status = 'approved' where id = d.id;
  update public.voice_notes set state = 'approved' where id = d.voice_note_id and state <> 'discarded';
end $$;
revoke all on function public.finish_voice_draft(uuid,uuid[],uuid[]) from public, anon;
grant execute on function public.finish_voice_draft(uuid,uuid[],uuid[]) to authenticated;

-- 6. Choosing a child for unassigned text (W1-T7 review fix) -----------------------------------------------------------
-- The app calls this BEFORE sending anything to a parent, so finish_voice_draft sees the same child the parent got.
create or replace function public.assign_voice_draft_item(target_item uuid, target_student uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare i public.voice_draft_items; b uuid;
begin
  select * into i from public.voice_draft_items where id = target_item for update;
  if i.id is null or auth.uid() is null or not coach_private.owns_academy(i.academy_id) then
    raise exception 'Voice draft unavailable' using errcode = '42501';
  end if;
  select n.batch_id into b from public.voice_drafts d join public.voice_notes n on n.id = d.voice_note_id where d.id = i.draft_id and d.status = 'draft';
  if b is null then raise exception 'Voice draft is closed' using errcode = '22023'; end if;
  if i.status <> 'pending' or target_student is null or not exists(select 1 from public.enrolments e where e.student_id = target_student and e.batch_id = b and e.academy_id = i.academy_id) then
    raise exception 'Child is not in this batch' using errcode = '42501';
  end if;
  update public.voice_draft_items set student_id = target_student, name_unclear = false where id = i.id;
end $$;
revoke all on function public.assign_voice_draft_item(uuid,uuid) from public, anon;
grant execute on function public.assign_voice_draft_item(uuid,uuid) to authenticated;
