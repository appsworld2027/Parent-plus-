-- CANDIDATE (Coach Plus, voice feedback W1 gap, 5 Dec 2026, P35). NOT applied until the checkpoint is pushed. Additive only; safe to run twice.
-- Requires 202612040010_voice_notes.sql. Validated on a disposable in-memory Postgres by tests/voice-batch-safety-database.test.ts.
-- PROVISIONAL product decisions (founder blanket approval, logged in SESSION_STATE.md gate register):
--  1. A group remark is a BATCH-scoped draft item (scope 'batch', student_id null). The tutor approves it; the app then creates one in-app
--     update for the batch's enrolled families. It never names a child.
--  2. A safety remark carries a flag category (injury, distress, harm, disclosure). Such an item is a coach-only flag: it can never be approved
--     for parents (finish_voice_draft refuses). Wording flags (ranking, label-word) only warn the tutor and may still be sent after editing.
-- ROLLBACK: restore finish_voice_draft, assign_voice_draft_item and save_voice_draft from 202612040010_voice_notes.sql (create or replace);
-- the two columns may stay (inert, nullable or defaulted).

alter table public.voice_draft_items add column if not exists scope text not null default 'student';
alter table public.voice_draft_items add column if not exists flag_category text;
do $$ begin
  if not exists(select 1 from pg_catalog.pg_constraint where conname = 'voice_draft_items_scope_check') then
    alter table public.voice_draft_items add constraint voice_draft_items_scope_check check (scope in ('student','batch'));
  end if;
  if not exists(select 1 from pg_catalog.pg_constraint where conname = 'voice_draft_items_flag_check') then
    alter table public.voice_draft_items add constraint voice_draft_items_flag_check
      check (flag_category is null or flag_category in ('injury','distress','harm','disclosure','ranking','label-word'));
  end if;
  if not exists(select 1 from pg_catalog.pg_constraint where conname = 'voice_draft_items_batch_no_child_check') then
    alter table public.voice_draft_items add constraint voice_draft_items_batch_no_child_check check (scope <> 'batch' or student_id is null);
  end if;
end $$;

-- Same signature as before. Elements of draft_items: {studentId, text, flag?, scope?}. scope 'batch' means a whole-group note.
create or replace function public.save_voice_draft(target_note uuid, transcript_text text, detected_language text, draft_items jsonb, unassigned_text text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare n public.voice_notes; d uuid; it jsonb; sid uuid; sc text; fl text;
begin
  select * into n from public.voice_notes where id = target_note for update;
  if n.id is null or n.state in ('discarded','approved') then raise exception 'Voice note unavailable' using errcode = '42501'; end if;
  if draft_items is null or pg_catalog.jsonb_typeof(draft_items) <> 'array' then raise exception 'Draft items must be a list' using errcode = '22023'; end if;
  select id into d from public.voice_drafts where voice_note_id = n.id;
  if d is not null then return d; end if;   -- a retried call returns the draft that already exists
  insert into public.voice_drafts(voice_note_id, academy_id, transcript, language) values (n.id, n.academy_id, transcript_text, detected_language) returning id into d;
  for it in select * from pg_catalog.jsonb_array_elements(draft_items) loop
    sid := nullif(it->>'studentId', '')::uuid;
    sc := case when it->>'scope' = 'batch' then 'batch' else 'student' end;
    fl := nullif(it->>'flag', '');
    if sc = 'batch' then sid := null; end if;
    if sid is not null and not exists(select 1 from public.enrolments e where e.student_id = sid and e.batch_id = n.batch_id and e.academy_id = n.academy_id) then
      raise exception 'Child is not in this batch' using errcode = '42501';
    end if;
    insert into public.voice_draft_items(draft_id, academy_id, student_id, name_unclear, text, scope, flag_category)
      values (d, n.academy_id, sid, sid is null and sc <> 'batch', coalesce(it->>'text', ''), sc, fl);
  end loop;
  if unassigned_text is not null and pg_catalog.length(pg_catalog.btrim(unassigned_text)) > 0 then
    insert into public.voice_draft_items(draft_id, academy_id, student_id, name_unclear, text) values (d, n.academy_id, null, true, unassigned_text);
  end if;
  insert into coach_private.voice_object_deletions(path) values (n.storage_path) on conflict do nothing;
  update public.voice_notes set state = 'drafted', audio_deleted_at = coalesce(audio_deleted_at, pg_catalog.now()) where id = n.id;
  return d;
end $$;
revoke all on function public.save_voice_draft(uuid,text,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.save_voice_draft(uuid,text,text,jsonb,text) to service_role;

-- A batch item has no child to assign; every other rule is unchanged.
create or replace function public.assign_voice_draft_item(target_item uuid, target_student uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare i public.voice_draft_items; b uuid;
begin
  select * into i from public.voice_draft_items where id = target_item for update;
  if i.id is null or auth.uid() is null or not coach_private.owns_academy(i.academy_id) then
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
revoke all on function public.assign_voice_draft_item(uuid,uuid) from public, anon;
grant execute on function public.assign_voice_draft_item(uuid,uuid) to authenticated;

-- Closing a draft. New rules: an item with a safety flag can never be approved for parents; a batch item may be approved without a child.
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
revoke all on function public.finish_voice_draft(uuid,uuid[],uuid[]) from public, anon;
grant execute on function public.finish_voice_draft(uuid,uuid[],uuid[]) to authenticated;
