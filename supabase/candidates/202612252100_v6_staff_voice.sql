-- CANDIDATE (Coach Plus V6, P295, 24 Dec 2026; QA-DEF-14206, V6-SCR-28). NOT applied to any hosted database. No data changed; safe to run twice.
-- V6 draws Voice for every coach; until now every step of a voice note was the owner's alone. Now a voice note, its audio, its draft and its lines belong to the coach who
-- spoke, for as long as they may write feedback for that class (coach_private.staff_can_write_feedback: the owner, an Admin, a Coach whose active access lists the class).
--   * An invited coach can record for their own classes only, and lines can be given only to children of that class (unchanged check).
--   * NOTHING goes to a family by this: the approved words are saved with save_observation and wait for the owner (v6_ask_owner, 202612231920).
--   * NEW, tighter: a recording that was not approved yet is read by its speaker only. The owner does not see an invited coach's unapproved draft, so it is never offered to
--     the owner for sending, and nobody else reads what the coach said by mistake. Every voice note so far was the owner's own, so nothing the owner sees today goes away.
--   * When access ends, the draft is closed to that coach at once and goes with the ordinary clean-up (audio 24 hours, drafts 7 days).
-- The Edge Function voice-draft needs no change: it reads the note with the caller's own token and already refuses anyone but its speaker.
-- The month's limit of 300 notes stays one limit for the whole academy.
-- Requires 202612040010, 202612050030, 202612050040, 202612050042 and 202612171200. Tests: tests/v6-staff-voice-candidate.test.ts.
-- ROLLBACK: re-run create_voice_note (202612050040), assign_voice_draft_item and finish_voice_draft (202612050030), discard_voice_note (202612050042), and
--   voice_path_allowed and the three *_owner_read policies (202612040010); drop policies voice_notes_speaker_read, voice_drafts_speaker_read, voice_draft_items_speaker_read
--   and the functions coach_private.voice_note_mine(uuid), coach_private.voice_draft_mine(uuid).
do $$ begin
  if to_regprocedure('coach_private.staff_can_write_feedback(uuid,uuid)') is null or to_regprocedure('public.create_voice_note(uuid,uuid,uuid,integer,text)') is null
    or not exists(select 1 from pg_catalog.pg_attribute where attrelid = 'public.voice_draft_items'::regclass and attname = 'scope') then
    raise exception 'Apply 202612171200 and the voice candidates first';
  end if;
end $$;

create or replace function coach_private.voice_note_mine(target_note uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.voice_notes n where n.id = target_note and n.created_by = auth.uid()
    and coach_private.staff_can_write_feedback(n.academy_id, n.batch_id));
$$;
create or replace function coach_private.voice_draft_mine(target_draft uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.voice_drafts d where d.id = target_draft and coach_private.voice_note_mine(d.voice_note_id));
$$;
revoke all on function coach_private.voice_note_mine(uuid), coach_private.voice_draft_mine(uuid) from public, anon;
grant execute on function coach_private.voice_note_mine(uuid), coach_private.voice_draft_mine(uuid) to authenticated;

drop policy if exists voice_notes_owner_read on public.voice_notes;
drop policy if exists voice_notes_speaker_read on public.voice_notes;
create policy voice_notes_speaker_read on public.voice_notes for select to authenticated using (coach_private.voice_note_mine(id));
drop policy if exists voice_drafts_owner_read on public.voice_drafts;
drop policy if exists voice_drafts_speaker_read on public.voice_drafts;
create policy voice_drafts_speaker_read on public.voice_drafts for select to authenticated using (coach_private.voice_draft_mine(id));
drop policy if exists voice_draft_items_owner_read on public.voice_draft_items;
drop policy if exists voice_draft_items_speaker_read on public.voice_draft_items;
create policy voice_draft_items_speaker_read on public.voice_draft_items for select to authenticated using (coach_private.voice_draft_mine(draft_id));

-- The audio: same rule, used by the two storage policies of 202612040010.
create or replace function coach_private.voice_path_allowed(object_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.voice_notes n
    where n.storage_path = object_name and n.audio_deleted_at is null and n.state <> 'discarded'
    and coach_private.voice_note_mine(n.id));
$$;

-- The four steps, word for word as before; only who may take them changed (first check of each).
create or replace function public.create_voice_note(target_academy uuid, target_batch uuid, target_session uuid, seconds integer, note_mime text default 'audio/webm')
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid := pg_catalog.gen_random_uuid();
begin
  if auth.uid() is null or target_academy is null or not coach_private.staff_can_write_feedback(target_academy, target_batch) then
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

create or replace function public.assign_voice_draft_item(target_item uuid, target_student uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare i public.voice_draft_items; b uuid;
begin
  select * into i from public.voice_draft_items where id = target_item for update;
  if i.id is null or auth.uid() is null or not coach_private.voice_draft_mine(i.draft_id) then
    raise exception 'Voice draft unavailable' using errcode = '42501';
  end if;
  if i.scope = 'batch' then raise exception 'A group note has no single child' using errcode = '22023'; end if;
  select n.batch_id into b from public.voice_drafts d join public.voice_notes n on n.id = d.voice_note_id where d.id = i.draft_id and d.status = 'draft';
  if b is null then raise exception 'Voice draft is closed' using errcode = '22023'; end if;
  if i.status <> 'pending' or target_student is null or not exists(select 1 from public.enrolments e where e.student_id = target_student and e.batch_id = b and e.academy_id = i.academy_id) then
    raise exception 'Child is not in this batch' using errcode = '42501';
  end if;
  update public.voice_draft_items set student_id = target_student, name_unclear = false where id = i.id;
end $$;

create or replace function public.finish_voice_draft(target_draft uuid, approved_items uuid[], skipped_items uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare d public.voice_drafts; total integer; decided integer;
begin
  select * into d from public.voice_drafts where id = target_draft for update;
  if d.id is null or auth.uid() is null or not coach_private.voice_draft_mine(d.id) then
    raise exception 'Voice draft unavailable' using errcode = '42501';
  end if;
  approved_items := coalesce(approved_items, '{}'); skipped_items := coalesce(skipped_items, '{}');
  select count(*) into total from public.voice_draft_items where draft_id = d.id;
  select count(*) into decided from public.voice_draft_items where draft_id = d.id and id = any(approved_items || skipped_items);
  if cardinality(approved_items || skipped_items) <> total or decided <> total
     or (select count(distinct x) from unnest(approved_items || skipped_items) x) <> total then
    raise exception 'Decide every item before finishing' using errcode = '22023';
  end if;
  if exists(select 1 from public.voice_draft_items where id = any(approved_items) and student_id is null and scope <> 'batch') then
    raise exception 'Choose a child before approving' using errcode = '22023';
  end if;
  if exists(select 1 from public.voice_draft_items where id = any(approved_items) and flag_category in ('injury','distress','harm','disclosure')) then
    raise exception 'A safety note is never sent to parents' using errcode = '22023';
  end if;
  update public.voice_draft_items set status = case when id = any(approved_items) then 'approved' else 'skipped' end where draft_id = d.id;
  update public.voice_drafts set status = 'approved' where id = d.id;
  update public.voice_notes set state = 'approved' where id = d.voice_note_id and state <> 'discarded';
end $$;

create or replace function public.discard_voice_note(target_note uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare n public.voice_notes;
begin
  select * into n from public.voice_notes where id = target_note for update;
  if n.id is null or auth.uid() is null or not coach_private.voice_note_mine(n.id) then
    raise exception 'Voice note unavailable' using errcode = '42501';
  end if;
  delete from public.voice_draft_items where draft_id in (select id from public.voice_drafts where voice_note_id = n.id and status <> 'approved');
  delete from public.voice_drafts where voice_note_id = n.id and status <> 'approved';
  insert into coach_private.voice_object_deletions(path) values (n.storage_path) on conflict do nothing;
  update public.voice_notes set state = case when state = 'approved' then state else 'discarded' end,
    audio_deleted_at = coalesce(audio_deleted_at, pg_catalog.now()) where id = n.id;
end $$;
