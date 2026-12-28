-- NOT APPLIED UNTIL V6.6 IS IN main, on the founder's word, with a checkpoint of its own (10-V6.6-CHANGES.md 6.7; V6-R-77: no sound and no video in the cloud). P342, 28 Dec 2026.
-- It takes away what the app of today still uses. FIRST, all of these:
--   1. V6.6 is live in main, and phones have had time to load it: an older app that is still open gets a refusal for a voice note or a video.
--   2. "To parents": Voice AND "Type instead" work without create_voice_note. Today both use it (src/voice/service.ts, uploadAndDraft and draftTyped); the typed way would stop too.
--   3. The class media screen no longer offers a video.
-- WHAT: nobody may make a voice note or upload into the bucket voice-notes; prepare_class_media refuses kind video (22023, as for any file it does not take); the bucket parentplus-class-media takes pictures only.
--   Nothing is deleted. The videos in class_media stay as they are. The sweep voice-retention runs on; when select count(*) from storage.objects where bucket_id = 'voice-notes' and coach_private.voice_object_deletions are both empty, stop it by hand:
--   select cron.unschedule('voice-retention');
-- Safe to run twice. It stops when prepare_class_media is not the text it was written for.
-- WAY BACK: supabase/candidates/202612281900_v66_close_old_ways.down.txt, any time.
do $$ begin
  if to_regprocedure('public.create_voice_note(uuid,uuid,uuid,integer,text)') is null or to_regclass('public.moment_shares') is null then raise exception '202612281900: apply the files of V6.6 first; nothing applied'; end if;
  if (select md5(p.prosrc) from pg_catalog.pg_proc p where p.oid = to_regprocedure('public.prepare_class_media(uuid,uuid,uuid,uuid[],text,text,bigint)')) not in ('f9b6ce38474cd9865279d6c9be8f9d82', 'adef05b3da4b1ee6a9809a6297874a67') then raise exception '202612281900: prepare_class_media is not the text this file was written for; nothing applied'; end if;
end $$;
revoke execute on function public.create_voice_note(uuid,uuid,uuid,integer,text) from public, anon, authenticated;
drop policy if exists voice_notes_audio_insert on storage.objects;
create or replace function public.prepare_class_media(target_academy uuid,target_session uuid,target_media uuid,subjects uuid[],media_kind text,mime text,size_bytes bigint)
returns text language plpgsql security definer set search_path='' as $function$
declare current public.class_media; class public.class_sessions; path text; ext text;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Class unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  select * into class from public.class_sessions where id=target_session and academy_id=target_academy;
  if class.id is null or class.status='cancelled' then raise exception 'Class unavailable' using errcode='22023'; end if;
  if subjects is null or not coalesce(coach_private.media_consent_allowed(target_academy,subjects,media_kind,false),false) then raise exception 'Record guardian permission for everyone in this media first' using errcode='42501'; end if;
  if exists(select 1 from unnest(subjects) child where not exists(select 1 from public.enrolments e join public.academies a on a.id=e.academy_id
    where e.academy_id=target_academy and e.batch_id=class.batch_id and e.student_id=child
      and e.starts_on<=(class.starts_at at time zone a.timezone)::date
      and (e.ends_on is null or e.ends_on>=(class.starts_at at time zone a.timezone)::date))) then raise exception 'Review class students' using errcode='22023'; end if;
  ext:=case mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp' when 'video/mp4' then 'mp4' when 'video/quicktime' then 'mov' when 'video/webm' then 'webm' end;
  if media_kind='video' or ext is null or size_bytes is null or size_bytes<1 or size_bytes>26214400 or (media_kind='photo' and (size_bytes>5242880 or mime not like 'image/%')) or (media_kind='video' and mime not like 'video/%') then raise exception 'Unsupported media' using errcode='22023'; end if;
  path:=target_academy::text||'/'||target_session::text||'/'||target_media::text||'.'||ext;
  select * into current from public.class_media where id=target_media;
  if current.id is not null then
    if current.academy_id<>target_academy or current.session_id<>target_session or current.subject_ids<>subjects or current.kind<>media_kind or current.content_type<>mime or current.byte_size<>size_bytes then raise exception 'Media retry changed' using errcode='P0409'; end if;
    return current.object_path;
  end if;
  if (select count(*) from public.class_media where academy_id=target_academy and session_id=target_session)>=30 then raise exception 'Class media limit reached' using errcode='54000'; end if;
  insert into public.class_media(id,academy_id,session_id,subject_ids,kind,object_path,content_type,byte_size,created_by)
    values(target_media,target_academy,target_session,subjects,media_kind,path,mime,size_bytes,auth.uid());
  return path;
end $function$;
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp'], file_size_limit = 5242880 where id = 'parentplus-class-media';
notify pgrst, 'reload schema';
