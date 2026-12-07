-- QA-DEF-1905 (P101, 6 Dec 2026): a recording left during upload or drafting (tab closed, network lost) stayed in state
-- 'uploaded' with its audio for 24 hours, because the draft request is made by the client only.
-- Fix: the hourly sweep also queues the audio of a note that has had no draft for one hour while 'uploaded',
-- 'transcribing' or 'failed'; the existing last step then removes that note row. Drafted and approved notes, and any
-- note with a draft, keep the 24-hour expiry. Additive: replaces the body of purge_expired_voice_data() only, same
-- signature, SECURITY DEFINER, search_path ''. Blobs are still removed only through the Storage API by voice-retention.
-- ROLLBACK: re-run the purge_expired_voice_data definition from 202612050042_voice_no_direct_storage_delete.sql.
create or replace function public.purge_expired_voice_data() returns integer language plpgsql security definer set search_path = '' as $$
declare total integer := 0; step integer;
begin
  delete from public.voice_draft_items where draft_id in (select id from public.voice_drafts where status <> 'approved' and expires_at <= pg_catalog.now());
  delete from public.voice_drafts where status <> 'approved' and expires_at <= pg_catalog.now();
  get diagnostics step = row_count; total := total + step;
  -- QA-DEF-1905: orphaned recordings (no draft one hour after upload) lose their audio early.
  insert into coach_private.voice_object_deletions(path)
    select n.storage_path from public.voice_notes n
     where n.state in ('uploaded','transcribing','failed') and n.audio_deleted_at is null and n.created_at <= pg_catalog.now() - interval '1 hour'
       and not exists(select 1 from public.voice_drafts d where d.voice_note_id = n.id)
    on conflict do nothing;
  update public.voice_notes n set audio_deleted_at = pg_catalog.now()
   where n.state in ('uploaded','transcribing','failed') and n.audio_deleted_at is null and n.created_at <= pg_catalog.now() - interval '1 hour'
     and not exists(select 1 from public.voice_drafts d where d.voice_note_id = n.id);
  get diagnostics step = row_count; total := total + step;
  insert into coach_private.voice_object_deletions(path)
    select storage_path from public.voice_notes where expires_at <= pg_catalog.now() and audio_deleted_at is null on conflict do nothing;
  update public.voice_notes set audio_deleted_at = pg_catalog.now() where expires_at <= pg_catalog.now() and audio_deleted_at is null;
  get diagnostics step = row_count; total := total + step;
  delete from public.voice_notes n where n.audio_deleted_at is not null and n.state <> 'approved'
    and not exists(select 1 from public.voice_drafts d where d.voice_note_id = n.id);
  get diagnostics step = row_count; total := total + step;
  return total;
end $$;
revoke all on function public.purge_expired_voice_data() from public, anon, authenticated;
grant execute on function public.purge_expired_voice_data() to service_role;
