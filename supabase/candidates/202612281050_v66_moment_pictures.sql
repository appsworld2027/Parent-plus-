-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026), file 6 of 6: a picture for a parent, taking it back, and deleting its file (10-V6.6-CHANGES.md 4.6, 6.6; V6-R-87). Design: docs/engineering/DATABASE_CHANGES.md, 28 Dec 2026, section 6.
-- prepare_moment_picture, upload, share_moment_picture: the owner only; one child whose parent agreed to photos and sharing (and videos, for a still of a video), or nobody visible and then the parents of the class; the caption by the rule for messages; sent through
--   save_observation and queue_parent_feedback, so feed, reactions and replies are as they are today. Refused when nobody is connected: nothing waits in the cloud.
-- A share closes by itself as soon as no handoff of it is alive, whoever ended them: withdraw_moment_picture, the agreement, the connection, a child who left. Then the media row is "removed" and the file is on a list that only the server reads.
-- moment_pictures_to_delete / moment_picture_deleted: for the Edge Function that deletes files through the Storage API (202612281060). A file nobody shared within an hour goes the same way.
-- WHAT OF TODAY'S APP CHANGES. class_media: no_child and moment (default false), the state "removed", an empty list of children only with no_child. Four functions get the same text with one condition more, which is true only for the new rows
--   (the file stops when one of them is not the text it was written for): class_media_path_allowed, finish_class_media, queue_parent_feedback, parent_can_read_handoff. Three new triggers act on shared pictures only. No signature, right or policy changes.
-- Additive, safe to run twice. After 202612281000 to 202612281020, 202611160012, 202612051200, 202612171200, 202612231960.
-- ROLLBACK, only when no class_media row has no_child, moment or the state "removed" (else check first what it would strand): supabase/candidates/202612281050_v66_moment_pictures.down.txt
do $$ declare f record; begin
  if to_regclass('public.moment_shares') is null or to_regprocedure('coach_private.v66_refuse(text,text)') is null or to_regprocedure('coach_private.v66_agreed(uuid,uuid,boolean,boolean,boolean)') is null or to_regprocedure('coach_private.class_name_for_families(uuid,text)') is null
    or to_regprocedure('coach_private.child_names(uuid,uuid[])') is null or to_regprocedure('coach_private.child_own_name(uuid)') is null or to_regprocedure('coach_private.student_has_left(uuid,uuid)') is null then raise exception '202612281050: apply the files before it first; nothing applied'; end if;
  for f in select * from (values
      ('coach_private.class_media_path_allowed(text,boolean)', '57f13127e6a27bf2d0eb9169bbc34c61', '367d17ccee10c394fc2f2db50eebb1ff'),
      ('public.finish_class_media(uuid,uuid)', '785fdde9bf5d5a34cc0c14b39b591562', 'ea93c732d81d80e6050a43db51bad925'),
      ('public.queue_parent_feedback(uuid,uuid,integer,uuid,uuid[],uuid[])', '9b333a90704a852abcc6fc24125e4ad7', '7e765a141f97008da0745d6212e100f6'),
      ('coach_private.parent_can_read_handoff(uuid)', '97bc4243807c794a566b8766a52a4a55', 'fe12b0d6b93e070e2837675109f35e9e')) v(sig, before, after) loop
    if (select md5(p.prosrc) from pg_catalog.pg_proc p where p.oid = to_regprocedure(f.sig)) is distinct from f.before and (select md5(p.prosrc) from pg_catalog.pg_proc p where p.oid = to_regprocedure(f.sig)) is distinct from f.after then
      raise exception '202612281050: % is not the text this file was written for; nothing applied', f.sig; end if;
  end loop;
end $$;

-- main is live: rather give way after half a second than hold it up, or stop a parent's answer in a deadlock (that is noticed after one second). Apply as ONE transaction; at 55P03 nothing is done, run it again.
-- The tables in the order in which parent_media_permission and record_coach_media_consent take them.
do $$ begin perform pg_catalog.set_config('lock_timeout', '500ms', true); lock table public.coach_media_consent_events, public.parent_feedback_handoffs, public.class_media in access exclusive mode; end $$;

-- ---- The picture itself ----
alter table public.class_media add column if not exists no_child boolean not null default false, add column if not exists moment boolean not null default false;
alter table public.class_media drop constraint if exists class_media_state_check, drop constraint if exists class_media_check, drop constraint if exists class_media_subject_ids_check, drop constraint if exists class_media_no_child_is_a_moment;
alter table public.class_media add constraint class_media_state_check check (state in ('prepared', 'ready', 'removed')),
  add constraint class_media_check check ((state = 'prepared' and object_id is null) or (state = 'ready' and object_id is not null) or (state = 'removed' and object_id is null and moment)),
  add constraint class_media_subject_ids_check check (case when no_child then cardinality(subject_ids) = 0 else cardinality(subject_ids) between 1 and 500 end),
  add constraint class_media_no_child_is_a_moment check ((not no_child or moment) and (not moment or kind = 'photo'));
create index if not exists class_media_moments on public.class_media(created_at) where moment;

create table if not exists coach_private.picture_deletions (path text primary key, asked_at timestamptz not null default now());
alter table coach_private.picture_deletions enable row level security;
revoke all on coach_private.picture_deletions from public, anon, authenticated, service_role;

create or replace function coach_private.class_media_path_allowed(path text,uploading boolean)
returns boolean language sql stable security definer set search_path='' as $function$
  select exists(select 1 from public.class_media m where m.object_path=path
    and ((uploading and m.state='prepared') or (not uploading and m.state='ready'))
    and coalesce(case when m.no_child then coach_private.owns_academy(m.academy_id) else coach_private.media_consent_allowed(m.academy_id,m.subject_ids,m.kind,false) end,false))
$function$;
create or replace function public.finish_class_media(target_academy uuid,target_media uuid)
returns uuid language plpgsql security definer set search_path='' as $function$
declare media public.class_media; stored uuid;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Media unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  select * into media from public.class_media where id=target_media and academy_id=target_academy for update;
  if media.id is null or (not media.no_child and not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,false),false)) or media.state='removed' then raise exception 'Consent required' using errcode='42501'; end if;
  if media.state='ready' then return media.id; end if;
  select id into stored from storage.objects where bucket_id='parentplus-class-media' and name=media.object_path
    and metadata->>'mimetype'=media.content_type and (metadata->>'size')::bigint=media.byte_size for key share;
  if stored is null then raise exception 'Upload not confirmed' using errcode='22023'; end if;
  update public.class_media set state='ready',object_id=stored where id=media.id;
  return media.id;
end $function$;
create or replace function public.queue_parent_feedback(target_academy uuid,target_observation uuid,expected_revision integer,target_request uuid,selected_students uuid[],selected_media uuid[])
returns setof uuid language plpgsql security definer set search_path='' as $function$
declare saved public.observations; existing coach_private.feedback_review_requests; body jsonb; media public.class_media; child uuid; payload jsonb; held public.parent_feedback_handoffs; result_ids uuid[]:='{}'; result_id uuid;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Feedback unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  if target_request is null or selected_students is null or selected_media is null or cardinality(selected_students) not between 1 and 500
    or cardinality(selected_media)>30 or (select count(distinct x) from unnest(selected_students) x)<>cardinality(selected_students)
    or (select count(distinct x) from unnest(selected_media) x)<>cardinality(selected_media) then raise exception 'Review selected recipients and media' using errcode='22023'; end if;
  selected_students:=array(select unnest(selected_students) order by 1);
  selected_media:=array(select unnest(selected_media) order by 1);
  body:=jsonb_build_object('observation',target_observation,'revision',expected_revision,'students',to_jsonb(selected_students),'media',to_jsonb(selected_media));
  select * into existing from coach_private.feedback_review_requests where id=target_request;
  if existing.id is not null then
    if existing.academy_id<>target_academy or existing.body<>body then raise exception 'Review retry changed' using errcode='P0409'; end if;
    return query select unnest(existing.handoff_ids); return;
  end if;
  select * into saved from public.observations where id=target_observation and academy_id=target_academy for update;
  if saved.id is null or saved.status<>'recorded' or saved.revision<>expected_revision then raise exception 'Reopen saved feedback before reviewing' using errcode='P0409'; end if;
  if exists(select 1 from unnest(selected_students) x where not exists(select 1 from public.observation_recipients r where r.observation_id=saved.id and r.academy_id=target_academy and r.student_id=x)) then raise exception 'Recipient is outside saved feedback' using errcode='42501'; end if;
  foreach child in array selected_media loop
    select * into media from public.class_media where id=child and academy_id=target_academy;
    if media.id is null or media.state<>'ready' or media.session_id is distinct from saved.session_id
      or (not media.no_child and not coalesce(coach_private.media_consent_allowed(target_academy,media.subject_ids,media.kind,true),false))
      or (not media.no_child and exists(select 1 from unnest(selected_students) recipient where not recipient=any(media.subject_ids)))
      or (media.moment and not exists(select 1 from public.moment_shares s where s.media_id=media.id and s.observation_id=saved.id and s.withdrawn_at is null)) then
      raise exception 'Media must belong to this class, include each recipient, and have sharing consent from everyone pictured' using errcode='42501';
    end if;
  end loop;
  insert into coach_private.feedback_review_requests(id,academy_id,body) values(target_request,target_academy,body);
  foreach child in array selected_students loop
    -- One recipient per snapshot. Future Parent workers must verify family
    -- authorisation and fresh media consent; contact matching is not a link.
    payload:=jsonb_build_object('schema_version',1,'observation_id',saved.id,'revision',saved.revision,'note',saved.note,
      'recorded_at',saved.recorded_at,'student_id',child,'student_name',(select name from public.students where id=child),
      'academy_name',(select name from public.academies where id=target_academy),'batch_id',saved.batch_id,'session_id',saved.session_id,'media_ids',to_jsonb(selected_media));
    select * into held from public.parent_feedback_handoffs where academy_id=target_academy and observation_id=saved.id and observation_revision=saved.revision and student_id=child and state<>'cancelled';
    if held.id is not null then
      if held.media_ids<>selected_media then raise exception 'Cancel the held review before changing its media' using errcode='P0409'; end if;
      result_ids:=array_append(result_ids,held.id); continue;
    end if;
    insert into public.parent_feedback_handoffs(request_id,academy_id,observation_id,observation_revision,student_id,media_ids,snapshot,reviewed_by)
      values(target_request,target_academy,saved.id,saved.revision,child,selected_media,payload,auth.uid()) returning id into result_id;
    result_ids:=array_append(result_ids,result_id);
  end loop;
  update coach_private.feedback_review_requests set handoff_ids=result_ids where id=target_request;
  return query select unnest(result_ids);
end $function$;
create or replace function coach_private.parent_can_read_handoff(handoff uuid) returns boolean language sql stable security definer set search_path='' as $function$
  select exists(select 1 from public.parent_feedback_handoffs h join public.parent_coach_links l on l.academy_id=h.academy_id and l.student_id=h.student_id
    join public.family_children child on child.id=l.child_id and child.family_id=l.family_id
    where h.id=handoff and h.state='available_to_parent' and l.active and l.parent_user_id=auth.uid() and child.archived_at is null and coach_private.owns_family(l.family_id)
      and not coach_private.student_has_left(h.academy_id,h.student_id)
      and not exists(select 1 from unnest(h.media_ids) media_id where not exists(select 1 from public.class_media m where m.id=media_id and m.academy_id=h.academy_id and m.state='ready' and ((m.no_child and exists(select 1 from public.students k where k.id=h.student_id and k.archived_at is null)) or coach_private.current_media_permission(m.academy_id,m.subject_ids,m.kind)))))
$function$;

-- ---- Ending a share ----
create or replace function coach_private.v66_drop_picture(target_media uuid) returns void language plpgsql security definer set search_path = '' as $$
declare at text;
begin
  update public.class_media m set state = 'removed', object_id = null where m.id = target_media and m.moment and m.state <> 'removed' returning m.object_path into at;
  if at is not null then insert into coach_private.picture_deletions(path) values (at) on conflict do nothing; end if;
end $$;
-- Is there a family that can still see this picture? Not one whose child is archived or has left (also when a planned last day passed and nobody opened a screen since), and not one that has only a later copy of the words without it.
create or replace function coach_private.v66_still_seen(target_observation uuid, target_media uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.parent_feedback_handoffs h join public.students k on k.id = h.student_id where h.observation_id = target_observation and target_media = any(h.media_ids) and k.archived_at is null and not coach_private.student_has_left(h.academy_id, h.student_id)
    and (h.state = 'available_to_parent' or (h.state = 'awaiting_parent_link' and h.reviewed_at + interval '30 days' > clock_timestamp())))
$$;
-- Closes those of these shares that no parent can see any more. The row is locked first, so that two families that leave at one moment cannot each take the other for the last one.
create or replace function coach_private.v66_close_shares(shares uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  for s in select x.id, x.media_id, x.observation_id from public.moment_shares x where x.id = any(shares) and x.withdrawn_at is null order by x.id for update loop
    if coach_private.v66_still_seen(s.observation_id, s.media_id) then continue; end if;
    update public.moment_shares x set withdrawn_at = now() where x.id = s.id; perform coach_private.v66_drop_picture(s.media_id);
  end loop;
end $$;
create or replace function coach_private.v66_handoffs_ended() returns trigger language plpgsql security definer set search_path = '' as $$
declare over uuid[] := array(select s.id from public.moment_shares s where s.withdrawn_at is null and s.observation_id in (select h.observation_id from changed h where h.state in ('cancelled', 'expired')));
begin if cardinality(over) > 0 then perform coach_private.v66_close_shares(over); end if; return null; end $$;
drop trigger if exists v66_handoffs_ended on public.parent_feedback_handoffs;
create trigger v66_handoffs_ended after update on public.parent_feedback_handoffs referencing new table as changed for each statement execute function coach_private.v66_handoffs_ended();
-- The newest answer of a parent decides. It ends the handoff, and the trigger above does the rest: also for a still of a video when only the yes to videos went, which the older functions do not see.
create or replace function coach_private.v66_agreement_changed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.allow_photos and new.allow_videos and new.allow_parent_sharing then return null; end if;
  update public.parent_feedback_handoffs h set state = 'cancelled' from public.moment_shares s
    where s.academy_id = new.academy_id and s.student_id = new.student_id and s.withdrawn_at is null and (not new.allow_parent_sharing or not new.allow_photos or (s.from_video and not new.allow_videos)) and h.observation_id = s.observation_id and h.state <> 'cancelled';
  return null;
end $$;
drop trigger if exists v66_agreement_changed on public.coach_media_consent_events;
create trigger v66_agreement_changed after insert on public.coach_media_consent_events for each row execute function coach_private.v66_agreement_changed();
create or replace function coach_private.v66_share_deleted() returns trigger language plpgsql security definer set search_path = '' as $$
begin if old.media_id is not null and old.file_deleted_at is null then perform coach_private.v66_drop_picture(old.media_id); end if; return null; end $$;
drop trigger if exists v66_share_deleted on public.moment_shares;
create trigger v66_share_deleted after delete on public.moment_shares for each row execute function coach_private.v66_share_deleted();
-- An academy that is closed by hand: whatever is deleted first, the file is on the list. The row that the job removes itself is already marked "removed".
create or replace function coach_private.v66_picture_row_deleted() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into coach_private.picture_deletions(path) values (old.object_path) on conflict do nothing; return null; end $$;
drop trigger if exists v66_picture_row_deleted on public.class_media;
create trigger v66_picture_row_deleted after delete on public.class_media for each row when (old.moment and old.state <> 'removed') execute function coach_private.v66_picture_row_deleted();
revoke all on function coach_private.v66_still_seen(uuid,uuid), coach_private.v66_picture_row_deleted(), coach_private.v66_drop_picture(uuid), coach_private.v66_close_shares(uuid[]), coach_private.v66_handoffs_ended(), coach_private.v66_agreement_changed(), coach_private.v66_share_deleted() from public, anon, authenticated;

-- ---- Sharing ----
-- The children whose parents would get it now. Refuses what may not be shared: asked before the upload and again before it is sent.
create or replace function coach_private.v66_receivers(cap public.captures, c public.class_sessions, child uuid) returns uuid[] language plpgsql stable security definer set search_path = '' as $$
declare kids uuid[]; got uuid[]; today date;
begin
  if cap.mode not in ('photo', 'video') or c.id is null then perform coach_private.v66_refuse('form'); end if;
  if c.status = 'cancelled' then perform coach_private.v66_refuse('cancelled'); end if;
  -- Exactly the one child the coach said can be seen, or nobody (V6-R-87, OPEN-1).
  if array(select x.student_id from public.capture_students x where x.capture_id = cap.id) <> array_remove(array[child], null) then perform coach_private.v66_refuse('one_child', child::text); end if;
  kids := coach_private.v66_children(c);
  if child is not null then
    if child <> all(kids) then perform coach_private.v66_refuse('child', child::text); end if;
    if not coach_private.v66_agreed(cap.academy_id, child, true, cap.mode = 'video', true) then perform coach_private.v66_refuse('agreement', child::text); end if;
    kids := array[child];
  end if;
  select (now() at time zone a.timezone)::date into today from public.academies a where a.id = cap.academy_id;
  got := array(select s.id from public.students s where s.id = any(kids) and s.academy_id = cap.academy_id and s.archived_at is null
    and exists (select 1 from public.enrolments e where e.academy_id = s.academy_id and e.student_id = s.id and e.batch_id = c.batch_id and (e.ends_on is null or e.ends_on >= today))
    and exists (select 1 from public.parent_coach_links l join public.family_children f on f.id = l.child_id where l.academy_id = s.academy_id and l.student_id = s.id and l.active and f.archived_at is null) order by s.id);
  if cardinality(got) = 0 then perform coach_private.v66_refuse('not_connected'); end if;
  return got;
end $$;
-- The caller's own recording. Only an owner shares until an owner can approve a coach's picture (V6-GAP-26). Holds the academy's row, as every function about media does.
create or replace function coach_private.v66_own_moment(target_capture uuid) returns public.captures language plpgsql security definer set search_path = '' as $$
declare cap public.captures;
begin
  select * into cap from public.captures x where x.id = target_capture and x.coach_id = auth.uid() and x.academy_id in (select coach_private.v66_my_academy_ids());
  if cap.id is null then perform coach_private.v66_refuse('access'); end if;
  if not coalesce(coach_private.owns_academy(cap.academy_id), false) then raise exception 'Only the owner shares pictures' using errcode = '42501', hint = 'owner'; end if;
  perform 1 from public.academies a where a.id = cap.academy_id for update;
  select * into cap from public.captures x where x.id = target_capture for share; if cap.id is null then perform coach_private.v66_refuse('access'); end if;
  return cap;
end $$;

create or replace function public.prepare_moment_picture(p_capture uuid, p_media uuid, p_student uuid, p_bytes bigint) returns text language plpgsql security definer set search_path = '' as $$
declare cap public.captures := coach_private.v66_own_moment(p_capture); c public.class_sessions; had public.class_media; at text; kids uuid[] := array_remove(array[p_student], null);
begin
  if p_media is null or p_bytes is null or p_bytes not between 1 and 5242880 then perform coach_private.v66_refuse('form'); end if;
  if exists (select 1 from public.moment_shares s where s.capture_id = p_capture) then perform coach_private.v66_refuse('different'); end if; -- one picture for a recording
  select * into c from public.class_sessions s where s.id = cap.session_id; perform coach_private.v66_receivers(cap, c, p_student);
  at := cap.academy_id::text || '/' || c.id::text || '/' || p_media::text || '.jpg';
  select * into had from public.class_media m where m.id = p_media;
  if had.id is not null then
    if not had.moment or had.object_path <> at or had.subject_ids <> kids or had.byte_size <> p_bytes or had.state = 'removed' then perform coach_private.v66_refuse('different'); end if; return at;
  end if;
  if (select count(*) from public.class_media m where m.academy_id = cap.academy_id and m.session_id = c.id) >= 30 then perform coach_private.v66_refuse('limit'); end if;
  insert into public.class_media(id, academy_id, session_id, subject_ids, no_child, moment, kind, object_path, content_type, byte_size, created_by) values (p_media, cap.academy_id, c.id, kids, p_student is null, true, 'photo', at, 'image/jpeg', p_bytes, auth.uid());
  return at;
end $$;

create or replace function public.share_moment_picture(p_request uuid, p_capture uuid, p_media uuid, p_student uuid, p_caption text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); cap public.captures := coach_private.v66_own_moment(p_capture); c public.class_sessions; m public.class_media; had coach_private.kept_requests; kids uuid[]; said text; seen_as text; note uuid := pg_catalog.gen_random_uuid(); kind text := case when p_student is null then 'batch' else 'student' end; print bytea; card jsonb; answer jsonb; n integer;
begin
  if p_request is null or p_media is null then perform coach_private.v66_refuse('form'); end if;
  said := coach_private.v66_text(pg_catalog.jsonb_build_object('caption', p_caption), 'caption', 140, true);
  print := pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_capture, p_media, p_student, said)::text, 'UTF8'));
  select * into had from coach_private.kept_requests k where k.id = p_request;
  if had.id is not null then
    if had.coach_id <> me or had.kind <> 'share' then perform coach_private.v66_refuse('access'); end if;
    if had.fingerprint <> print then perform coach_private.v66_refuse('different'); end if;
    if not exists (select 1 from public.moment_shares s where s.id = p_request and s.withdrawn_at is null) then perform coach_private.v66_refuse('deleted'); end if; -- taken back since
    return had.answer;
  end if;
  if exists (select 1 from public.moment_shares s where s.capture_id = p_capture or s.id = p_request) then perform coach_private.v66_refuse('different'); end if;
  select * into c from public.class_sessions s where s.id = cap.session_id; kids := coach_private.v66_receivers(cap, c, p_student);
  select * into m from public.class_media x where x.id = p_media and x.academy_id = cap.academy_id and x.moment for update;
  if m.id is null or m.session_id <> c.id or m.created_by <> me or m.subject_ids <> array_remove(array[p_student], null) or m.state = 'removed' then perform coach_private.v66_refuse('upload'); end if;
  begin perform public.finish_class_media(cap.academy_id, p_media); exception when sqlstate '22023' then perform coach_private.v66_refuse('upload'); end;
  perform public.save_observation(cap.academy_id, note, 0, c.batch_id, c.id, kind, kids, said, 'recorded'); -- no other child's name reaches a parent: its rule
  seen_as := cap.activity_name;
  if coach_private.text_names_child(seen_as, coach_private.child_names(cap.academy_id, array_remove(array[p_student], null)), case when p_student is not null then coach_private.child_own_name(p_student) end) then seen_as := null; end if;
  insert into public.moment_shares(id, academy_id, batch_id, session_id, coach_id, capture_id, student_id, media_id, observation_id, activity_name, caption, from_video) values (p_request, cap.academy_id, c.batch_id, c.id, me, p_capture, p_student, p_media, note, cap.activity_name, said, cap.mode = 'video');
  perform public.queue_parent_feedback(cap.academy_id, note, 1, p_request, kids, array[p_media]);
  card := pg_catalog.jsonb_build_object('share', p_request, 'activity', seen_as, 'class_at', c.starts_at, 'coach_name', (select f.display_name from public.profiles f where f.id = me), 'class_name', (select coach_private.class_name_for_families(b.academy_id, b.name) from public.batches b where b.id = c.batch_id));
  update public.parent_feedback_handoffs h set snapshot = h.snapshot || pg_catalog.jsonb_build_object('moment', card) where h.observation_id = note and h.state = 'available_to_parent';
  get diagnostics n = row_count; if n = 0 then perform coach_private.v66_refuse('not_connected'); end if; -- everybody is paused today
  answer := pg_catalog.jsonb_build_object('id', p_request, 'observation', note, 'parents', n, 'shared_at', now());
  insert into coach_private.kept_requests(id, coach_id, kind, fingerprint, answer) values (p_request, me, 'share', print, answer);
  return answer;
end $$;

create or replace function public.withdraw_moment_picture(p_share uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.moment_shares;
begin
  select * into s from public.moment_shares x where x.id = p_share;
  if s.id is null or not coalesce(coach_private.owns_academy(s.academy_id), false) then perform coach_private.v66_refuse('access'); end if;
  if s.withdrawn_at is null then
    perform 1 from public.academies a where a.id = s.academy_id for update;
    update public.parent_feedback_handoffs h set state = 'cancelled' where h.observation_id = s.observation_id and h.state <> 'cancelled'; -- the trigger closes the share
    perform coach_private.v66_close_shares(array[p_share]); select * into s from public.moment_shares x where x.id = p_share;
  end if;
  return pg_catalog.jsonb_build_object('id', s.id, 'withdrawn_at', s.withdrawn_at);
end $$;

-- ---- The files ----
create or replace function public.moment_pictures_to_delete(p_max integer default 200) returns setof text language plpgsql security definer set search_path = '' as $$
declare one uuid;
begin
  for one in select m.id from public.class_media m where m.moment and m.state <> 'removed' and m.created_at < now() - interval '1 hour' and not exists (select 1 from public.moment_shares s where s.media_id = m.id) for update skip locked loop
    if exists (select 1 from public.moment_shares s where s.media_id = one) then continue; end if; -- shared while this run was at work
    perform coach_private.v66_drop_picture(one);
  end loop;
  perform coach_private.v66_close_shares(array(select s.id from public.moment_shares s where s.withdrawn_at is null and not coach_private.v66_still_seen(s.observation_id, s.media_id)));
  return query select d.path from coach_private.picture_deletions d order by d.asked_at, d.path limit greatest(1, least(coalesce(p_max, 200), 1000));
end $$;
create or replace function public.moment_picture_deleted(p_path text) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from coach_private.picture_deletions d where d.path = p_path; if not found then return; end if;
  update public.moment_shares s set file_deleted_at = now() from public.class_media m where m.object_path = p_path and s.media_id = m.id and s.withdrawn_at is not null;
  delete from public.class_media m where m.object_path = p_path and m.moment and m.state = 'removed';
end $$;

do $$ declare f text; begin
  foreach f in array array['v66_receivers(public.captures,public.class_sessions,uuid)', 'v66_own_moment(uuid)'] loop execute format('revoke all on function coach_private.%s from public, anon, authenticated', f); end loop;
  foreach f in array array['prepare_moment_picture(uuid,uuid,uuid,bigint)', 'share_moment_picture(uuid,uuid,uuid,uuid,text)', 'withdraw_moment_picture(uuid)'] loop execute format('revoke all on function public.%s from public, anon, service_role', f); execute format('grant execute on function public.%s to authenticated', f); end loop;
  foreach f in array array['moment_pictures_to_delete(integer)', 'moment_picture_deleted(text)'] loop execute format('revoke all on function public.%s from public, anon, authenticated', f); execute format('grant execute on function public.%s to service_role', f); end loop;
end $$;
notify pgrst, 'reload schema';
