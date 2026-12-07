-- CANDIDATE (Coach Plus, voice G2 fix 1, 5 Dec 2026, P38). Additive (create or replace); safe to run twice. Requires 202612040010 and 202612050040.
-- FOUND on parentplus-dev: hosted Supabase refuses SQL deletes on storage.objects (trigger storage.protect_delete: "Use the Storage API instead"),
-- so purge_expired_voice_data() and discard_voice_note() as written in 202612040010 fail on the hosted project and retention never ran.
-- Fix: both functions only queue the blob in coach_private.voice_object_deletions; the voice-retention Edge Function removes it through the
-- Storage API and clears the queue row afterwards. Everything else in the two functions is unchanged.
-- ROLLBACK: restore both functions from 202612040010_voice_notes.sql (they fail on the hosted project).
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
  insert into coach_private.voice_object_deletions(path) values (n.storage_path) on conflict do nothing;
  update public.voice_notes set state = case when state = 'approved' then state else 'discarded' end,
    audio_deleted_at = coalesce(audio_deleted_at, pg_catalog.now()) where id = n.id;
end $$;
revoke all on function public.discard_voice_note(uuid) from public, anon;
grant execute on function public.discard_voice_note(uuid) to authenticated;

create or replace function public.purge_expired_voice_data()
returns integer language plpgsql security definer set search_path = '' as $$
declare total integer := 0; step integer;
begin
  delete from public.voice_draft_items where draft_id in (select id from public.voice_drafts where status <> 'approved' and expires_at <= pg_catalog.now());
  delete from public.voice_drafts where status <> 'approved' and expires_at <= pg_catalog.now();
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
