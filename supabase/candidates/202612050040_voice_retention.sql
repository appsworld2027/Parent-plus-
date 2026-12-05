-- CANDIDATE (Coach Plus, voice G2 fix, 5 Dec 2026, P38). NOT applied until the checkpoint is pushed. Additive; safe to run twice.
-- Requires 202612040010_voice_notes.sql. Validated on a disposable in-memory Postgres by tests/voice-retention-database.test.ts.
--  1. Retention: three service-role RPCs let the voice-retention Edge Function read the blob-deletion queue, clear a row only after the blob is
--     gone, and let voice-draft queue a blob whose delete failed (so a failed delete is retried, not forgotten).
--  2. audio/ogg (Firefox recordings) is accepted by the column check, create_voice_note and the private bucket.
-- ROLLBACK: drop function public.queue_voice_audio_deletion(text), public.voice_pending_deletions(integer), public.voice_clear_deletion(text);
-- restore the mime check, create_voice_note and the bucket allow-list from 202612040010_voice_notes.sql (without audio/ogg).

alter table public.voice_notes drop constraint if exists voice_notes_mime_check;
alter table public.voice_notes add constraint voice_notes_mime_check check (mime in ('audio/webm','audio/mp4','audio/mpeg','audio/wav','audio/ogg'));
update storage.buckets set allowed_mime_types = array['audio/webm','audio/mp4','audio/mpeg','audio/wav','audio/ogg'] where id = 'voice-notes';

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
  if note_mime is null or note_mime not in ('audio/webm','audio/mp4','audio/mpeg','audio/wav','audio/ogg') then
    raise exception 'Unsupported recording type' using errcode = '22023';
  end if;
  insert into public.voice_notes(id, academy_id, batch_id, session_id, created_by, storage_path, duration_seconds, mime)
    values (new_id, target_academy, target_batch, target_session, auth.uid(), target_academy::text || '/' || new_id::text || '.audio', seconds, note_mime);
  return new_id;
end $$;
revoke all on function public.create_voice_note(uuid,uuid,uuid,integer,text) from public, anon;
grant execute on function public.create_voice_note(uuid,uuid,uuid,integer,text) to authenticated;

-- Queue a blob for removal. Only a path inside the voice-notes bucket path rule (<academy uuid>/<note uuid>.audio) is accepted.
create or replace function public.queue_voice_audio_deletion(target_path text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if target_path is null or target_path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.audio$' then
    raise exception 'Invalid path' using errcode = '22023';
  end if;
  insert into coach_private.voice_object_deletions(path) values (target_path) on conflict do nothing;
end $$;
revoke all on function public.queue_voice_audio_deletion(text) from public, anon, authenticated;
grant execute on function public.queue_voice_audio_deletion(text) to service_role;

create or replace function public.voice_pending_deletions(max_rows integer default 200)
returns setof text language sql security definer set search_path = '' as $$
  select d.path from coach_private.voice_object_deletions d order by d.requested_at limit greatest(1, least(coalesce(max_rows, 200), 1000));
$$;
revoke all on function public.voice_pending_deletions(integer) from public, anon, authenticated;
grant execute on function public.voice_pending_deletions(integer) to service_role;

create or replace function public.voice_clear_deletion(target_path text)
returns void language sql security definer set search_path = '' as $$
  delete from coach_private.voice_object_deletions where path = target_path;
$$;
revoke all on function public.voice_clear_deletion(text) from public, anon, authenticated;
grant execute on function public.voice_clear_deletion(text) to service_role;
