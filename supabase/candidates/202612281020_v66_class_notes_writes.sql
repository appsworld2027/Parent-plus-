-- CANDIDATE, NOT APPLIED. Coach Plus V6.6 (P342, 28 Dec 2026), file 3 of 6: saving and deleting class reviews, moments, recordings (words only) and ticks (10-V6.6-CHANGES.md 4.3, 4.7, 6.4). Design: docs/engineering/DATABASE_CHANGES.md, 28 Dec 2026.
-- Requests, answers, limits and hints: src/contracts/classReview.ts. A request is taken whole or not at all. Unknown keys are refused, so nothing a phone sends (an address, a file name, a transcript) is dropped in silence or kept by accident.
-- Refusals: 42501 access (not signed in, not yours, not there: one answer), 42501 agreement, 22023 form / limit / child / empty, P0409 changed / deleted / different / shared.
-- Order of locks: class and coach, then the recording, then rows. Two calls of one coach for one class wait for each other.
-- Additive: new functions only. Safe to run twice. After 202612281010.
-- ROLLBACK: supabase/candidates/202612281000_v66_class_notes.down.txt (files 1000 to 1040 together, after the way back of 1050).
do $$ begin if to_regclass('coach_private.kept_requests') is null then raise exception '202612281020: apply 202612281010 first; nothing applied'; end if; end $$;

-- ---- Reading a request: every value is looked at before it is turned into an id, a number or a word ----
create or replace function coach_private.v66_refuse(why text, about text default null) returns void language plpgsql set search_path = '' as $$
begin
  raise exception '%', case why when 'access' then 'Not available' when 'changed' then 'This was changed on another phone' when 'deleted' then 'This was deleted' when 'different' then 'This number was used for something else' when 'shared' then 'Take the shared picture back first'
      when 'child' then 'This child was not in the class on that date' when 'agreement' then 'The parent has not agreed to this' when 'limit' then 'Too much for one request' when 'empty' then 'There is nothing to keep' when 'one_child' then 'Exactly the one child who can be seen, or nobody' when 'cancelled' then 'This class was cancelled' when 'not_connected' then 'No parent is connected' when 'upload' then 'The picture did not arrive' else 'Check what is sent' end
    using errcode = case when why in ('access', 'agreement') then '42501' when why in ('changed', 'deleted', 'different', 'shared', 'cancelled', 'not_connected', 'upload') then 'P0409' else '22023' end, hint = why, detail = coalesce(about, '');
end $$;
create or replace function coach_private.v66_only(o jsonb, keys text[]) returns void language plpgsql immutable set search_path = '' as $$
begin if o is null or pg_catalog.jsonb_typeof(o) <> 'object' or o - keys <> '{}'::jsonb then perform coach_private.v66_refuse('form'); end if; end $$;
create or replace function coach_private.v66_text(o jsonb, k text, most integer, must boolean default false) returns text language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if coalesce(pg_catalog.jsonb_typeof(o -> k), 'null') = 'null' then if must then perform coach_private.v66_refuse('form', k); end if; return null; end if;
  if pg_catalog.jsonb_typeof(o -> k) <> 'string' then perform coach_private.v66_refuse('form', k); end if;
  v := pg_catalog.btrim(o ->> k, E' \t\r\n');
  if char_length(v) > most or v ~ '[\u0001-\u0008\u000b\u000c\u000e-\u001f\u007f]' or (must and v = '') then perform coach_private.v66_refuse('form', k); end if;
  return nullif(v, '');
end $$;
create or replace function coach_private.v66_word(o jsonb, k text, allowed text[], must boolean default false) returns text language plpgsql immutable set search_path = '' as $$
declare v text := coach_private.v66_text(o, k, 40, must); begin if v <> all(allowed) then perform coach_private.v66_refuse('form', k); end if; return v; end $$;
create or replace function coach_private.v66_int(o jsonb, k text, least_ integer, most integer) returns integer language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(pg_catalog.jsonb_typeof(o -> k), 'null') = 'null' then return null; end if;
  if pg_catalog.jsonb_typeof(o -> k) <> 'number' or o ->> k !~ '\A[0-9]{1,6}\Z' or (o ->> k)::integer not between least_ and most then perform coach_private.v66_refuse('form', k); end if;
  return (o ->> k)::integer;
end $$;
-- A time in a recording. Parts of a second are cut off: speech services and players give them, and a save must not be stuck in the outbox for one.
create or replace function coach_private.v66_seconds(o jsonb, k text) returns integer language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(pg_catalog.jsonb_typeof(o -> k), 'null') = 'null' then return null; end if;
  if pg_catalog.jsonb_typeof(o -> k) <> 'number' or (o ->> k)::numeric not between 0 and 36000 then perform coach_private.v66_refuse('form', k); end if;
  return pg_catalog.floor((o ->> k)::numeric)::integer;
end $$;
create or replace function coach_private.v66_id(o jsonb, k text, must boolean default false) returns uuid language plpgsql immutable set search_path = '' as $$
declare v text := coach_private.v66_text(o, k, 36, must); begin if v !~* '\A[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\Z' then perform coach_private.v66_refuse('form', k); end if; return v::uuid; end $$;
create or replace function coach_private.v66_flag(o jsonb, k text) returns boolean language plpgsql immutable set search_path = '' as $$
begin if coalesce(pg_catalog.jsonb_typeof(o -> k), 'null') = 'null' then return null; end if; if pg_catalog.jsonb_typeof(o -> k) <> 'boolean' then perform coach_private.v66_refuse('form', k); end if; return (o -> k)::boolean; end $$;
-- A list of ids; nothing there is an empty list.
create or replace function coach_private.v66_list(o jsonb, k text, most integer) returns uuid[] language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(pg_catalog.jsonb_typeof(o -> k), 'null') = 'null' then return '{}'; end if; if pg_catalog.jsonb_typeof(o -> k) <> 'array' then perform coach_private.v66_refuse('form', k); end if;
  if pg_catalog.jsonb_array_length(o -> k) > most then perform coach_private.v66_refuse('limit', k); end if;
  return array(select coach_private.v66_id(pg_catalog.jsonb_build_object('id', e), 'id', true) from pg_catalog.jsonb_array_elements(o -> k) e);
end $$;
-- lib:course:lesson:place, or own:the coach's own words cleaned by the app (ACTIVITY_KEY in the contract).
create or replace function coach_private.v66_activity(k text) returns boolean language sql immutable set search_path = '' as $$
  select k is not null and (k ~ '\Alib:[a-z_]{2,40}:[a-z0-9-]{1,60}:[0-9]{1,2}\Z' or (k ~ '\Aown:\S(.*\S)?\Z' and char_length(k) <= 124 and k !~ '[\u0001-\u001f\u007f-\u009f]'))
$$;
create or replace function coach_private.v66_lock(what text) returns void language sql set search_path = '' as $$ select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(what, 202612281020)) $$;

-- Puts the lines, skills and My teaching lines of one request in place. class_ empty: a recording without a class, then only My teaching lines. A known id is changed only when it is this coach's line of this very class; a recording may bring new ones only.
create or replace function coach_private.v66_put_lines(target_academy uuid, class_ public.class_sessions, me uuid, review uuid, capture uuid, lines jsonb, skills jsonb, mine jsonb) returns void language plpgsql set search_path = '' as $$
declare l jsonb; kids uuid[]; one uuid; child uuid; ids uuid[] := '{}'; kid_lines uuid[] := '{}'; own uuid[] := '{}'; akey text; aname text; ok boolean; was public.class_notes; moved uuid[] := '{}'; part text; n integer; word text; pack_ text;
begin
  if pg_catalog.jsonb_typeof(lines) is distinct from 'array' or pg_catalog.jsonb_typeof(skills) is distinct from 'array' or pg_catalog.jsonb_typeof(mine) is distinct from 'array' then perform coach_private.v66_refuse('form'); end if;
  if pg_catalog.jsonb_array_length(lines) > 200 or pg_catalog.jsonb_array_length(mine) > 30 or pg_catalog.jsonb_array_length(skills) > 1600 then perform coach_private.v66_refuse('limit'); end if;
  if class_.id is null and pg_catalog.jsonb_array_length(lines) > 0 then perform coach_private.v66_refuse('form'); end if;
  if class_.id is not null then kids := coach_private.v66_children(class_); end if;
  for l in select e from pg_catalog.jsonb_array_elements(lines) e loop
    perform coach_private.v66_only(l, array['id', 'section', 'student', 'activity_key', 'activity_name', 'worked', 'body', 'source', 'quote', 'at_seconds', 'edited', 'safety']);
    one := coach_private.v66_id(l, 'id', true); part := coach_private.v66_word(l, 'section', array['class', 'student', 'next'], true); child := coach_private.v66_id(l, 'student');
    akey := coach_private.v66_text(l, 'activity_key', 160); aname := coach_private.v66_text(l, 'activity_name', 160); ok := coach_private.v66_flag(l, 'worked');
    if one = any(ids) or (part = 'student') <> (child is not null) or (akey is null) <> (aname is null) or (akey is not null and not coach_private.v66_activity(akey)) or (ok is not null and (part <> 'class' or akey is null)) then perform coach_private.v66_refuse('form', one::text); end if;
    -- The enrolment is asked for a new line or another child, not again for a line that is there: its class may have moved, or an end date been put back, since it was kept.
    select * into was from public.class_notes x where x.id = one and x.coach_id = me and x.session_id = class_.id;
    if child is not null and child is distinct from was.student_id and child <> all(kids) then perform coach_private.v66_refuse('child', child::text); end if;
    if was.id is not null and child is distinct from was.student_id then moved := moved || one; end if; ids := ids || one; if child is not null then kid_lines := kid_lines || one; end if;
    if capture is not null and exists (select 1 from public.class_notes x where x.id = one) then perform coach_private.v66_refuse('access'); end if;
    insert into public.class_notes as t (id, academy_id, batch_id, session_id, coach_id, review_id, capture_id, section, student_id, activity_key, activity_name, worked, body, source, quote, at_seconds, edited, safety)
      values (one, target_academy, class_.batch_id, class_.id, me, review, capture, part, child, akey, aname, ok, coach_private.v66_text(l, 'body', 500, true), coach_private.v66_word(l, 'source', array['said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea'], true),
        coach_private.v66_text(l, 'quote', 500), coach_private.v66_seconds(l, 'at_seconds'), coalesce(coach_private.v66_flag(l, 'edited'), false), coach_private.v66_word(l, 'safety', array['injury', 'distress', 'harm', 'disclosure']))
      on conflict (id) do update set section = excluded.section, student_id = excluded.student_id, activity_key = excluded.activity_key, activity_name = excluded.activity_name, worked = excluded.worked, body = excluded.body, source = excluded.source,
        quote = excluded.quote, at_seconds = excluded.at_seconds, edited = excluded.edited, safety = excluded.safety, updated_at = now() where t.coach_id = me and t.session_id = excluded.session_id and t.review_id is not distinct from excluded.review_id;
    if not found then perform coach_private.v66_refuse('access'); end if;
  end loop;
  -- "Which Mira?": the recording a line came from goes over to the child the line is about now, and leaves the other child when nothing in it is about them. In a photo or video the list says who can be seen, so there it stays;
  -- the line loses its link to the picture when the parent of the new child has not agreed to one.
  insert into public.capture_students(capture_id, academy_id, student_id) select distinct k.id, k.academy_id, x.student_id from public.class_notes x join public.captures k on k.id = x.capture_id where x.id = any(moved) and x.student_id is not null and k.purpose = 'student' and k.mode not in ('photo', 'video') on conflict do nothing;
  delete from public.capture_students y using public.class_notes x join public.captures k on k.id = x.capture_id where x.id = any(moved) and x.student_id is not null and k.purpose = 'student' and k.mode not in ('photo', 'video') and y.capture_id = k.id and not exists (select 1 from public.class_notes z where z.capture_id = k.id and z.student_id = y.student_id);
  update public.class_notes x set capture_id = null from public.captures k where x.id = any(moved) and k.id = x.capture_id and k.mode in ('photo', 'video') and x.student_id is not null and not coach_private.v66_agreed(target_academy, x.student_id, k.mode = 'photo', k.mode = 'video', false);
  delete from public.class_note_skills s where s.note_id = any(ids);
  for l in select e from pg_catalog.jsonb_array_elements(skills) e loop
    perform coach_private.v66_only(l, array['note', 'pack', 'skill', 'value']); one := coach_private.v66_id(l, 'note', true); pack_ := coach_private.v66_text(l, 'pack', 40, true); word := pg_catalog.regexp_replace(coach_private.v66_text(l, 'skill', 200, true), '\s+', ' ', 'g');
    if one <> all(kid_lines) or pack_ !~ '\A[a-z_]{2,40}\Z' or char_length(word) > 60 or exists (select 1 from public.class_note_skills s where s.note_id = one and lower(s.skill) = lower(word)) then perform coach_private.v66_refuse('form', one::text); end if;
    insert into public.class_note_skills(note_id, academy_id, pack, skill, value) values (one, target_academy, pack_, word, coach_private.v66_word(l, 'value', array['up', 'work'], true));
  end loop;
  if exists (select 1 from public.class_note_skills s where s.note_id = any(kid_lines) group by s.note_id having count(*) > 8) then perform coach_private.v66_refuse('limit'); end if;
  for l in select e from pg_catalog.jsonb_array_elements(mine) e loop
    perform coach_private.v66_only(l, array['id', 'body', 'theme', 'source', 'quote', 'at_seconds']); one := coach_private.v66_id(l, 'id', true);
    if one = any(own) then perform coach_private.v66_refuse('form', one::text); end if; own := own || one;
    if capture is not null and exists (select 1 from public.coach_reflections x where x.id = one) then perform coach_private.v66_refuse('access'); end if;
    insert into public.coach_reflections as t (id, academy_id, session_id, review_id, capture_id, coach_id, body, theme, source, quote, at_seconds)
      values (one, target_academy, class_.id, review, capture, me, coach_private.v66_text(l, 'body', 500, true), coach_private.v66_text(l, 'theme', 60), coach_private.v66_word(l, 'source', array['said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea'], true),
        coach_private.v66_text(l, 'quote', 500), coach_private.v66_seconds(l, 'at_seconds'))
      on conflict (id) do update set body = excluded.body, theme = excluded.theme, source = excluded.source, quote = excluded.quote, at_seconds = excluded.at_seconds where t.coach_id = me and t.session_id = excluded.session_id and t.review_id is not distinct from excluded.review_id;
    if not found then perform coach_private.v66_refuse('access'); end if;
  end loop;
  if review is not null then select count(*) into n from public.class_notes x where x.review_id = review; if n > 400 then perform coach_private.v66_refuse('limit'); end if; end if;
end $$;
revoke all on function coach_private.v66_refuse(text,text), coach_private.v66_only(jsonb,text[]), coach_private.v66_text(jsonb,text,integer,boolean), coach_private.v66_word(jsonb,text,text[],boolean), coach_private.v66_int(jsonb,text,integer,integer), coach_private.v66_seconds(jsonb,text), coach_private.v66_id(jsonb,text,boolean),
  coach_private.v66_flag(jsonb,text), coach_private.v66_list(jsonb,text,integer), coach_private.v66_activity(text), coach_private.v66_lock(text), coach_private.v66_put_lines(uuid,public.class_sessions,uuid,uuid,uuid,jsonb,jsonb,jsonb) from public, anon, authenticated;

-- ---- The class review ----
create or replace function public.save_class_review(p_review jsonb, p_lines jsonb, p_skills jsonb, p_reflections jsonb, p_expected_revision integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.class_sessions; r public.class_reviews; had coach_private.kept_requests; one uuid; gone uuid[]; print bytea; answer jsonb; waited integer := 0; n integer;
begin
  if me is null then perform coach_private.v66_refuse('access'); end if;
  perform coach_private.v66_only(p_review, array['id', 'session', 'mode', 'seconds', 'aim', 'pace', 'topic', 'course', 'course_month', 'course_week', 'lesson', 'removed']);
  one := coach_private.v66_id(p_review, 'id', true); c := coach_private.v66_class(coach_private.v66_id(p_review, 'session', true)); gone := coach_private.v66_list(p_review, 'removed', 400);
  if p_expected_revision is null or p_expected_revision < 0 then perform coach_private.v66_refuse('form', 'revision'); end if;
  if coach_private.v66_text(p_review, 'course', 40) !~ '\A[a-z_]{2,40}\Z' then perform coach_private.v66_refuse('form', 'course'); end if;
  print := pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_review, p_lines, p_skills, p_reflections, p_expected_revision)::text, 'UTF8'));
  perform coach_private.v66_lock(c.id::text || me::text);
  select * into had from coach_private.kept_requests k where k.id = one;
  if had.id is not null then
    if had.coach_id <> me or had.kind <> 'review' then perform coach_private.v66_refuse('access'); end if;
    if had.deleted_at is not null then perform coach_private.v66_refuse('deleted'); end if;
    if had.fingerprint = print then return had.answer; end if;
  end if;
  perform 1 from public.class_sessions x where x.id = c.id for key share; c := coach_private.v66_class(c.id); -- before the review, as an owner who moves the class to another group does
  select * into r from public.class_reviews x where x.session_id = c.id and x.coach_id = me for update;
  if r.id is null then
    if had.id is not null or exists (select 1 from public.class_reviews x where x.id = one) then perform coach_private.v66_refuse('access'); end if; -- the review of another class
    if p_expected_revision <> 0 then perform coach_private.v66_refuse('changed'); end if;
    insert into public.class_reviews(id, academy_id, batch_id, session_id, coach_id, mode, seconds, aim, pace, topic, course, course_month, course_week, lesson)
      values (one, c.academy_id, c.batch_id, c.id, me, coach_private.v66_word(p_review, 'mode', array['voice', 'file', 'write', 'taps'], true), coach_private.v66_seconds(p_review, 'seconds'), coach_private.v66_word(p_review, 'aim', array['yes', 'part', 'no']), coach_private.v66_word(p_review, 'pace', array['short', 'right', 'long']),
        coach_private.v66_text(p_review, 'topic', 200), coach_private.v66_text(p_review, 'course', 40), coach_private.v66_int(p_review, 'course_month', 1, 60), coach_private.v66_int(p_review, 'course_week', 1, 60), coach_private.v66_text(p_review, 'lesson', 120)) returning * into r;
  else
    if r.id <> one or r.revision <> p_expected_revision then perform coach_private.v66_refuse('changed', pg_catalog.jsonb_build_object('id', r.id, 'revision', r.revision)::text); end if;
    update public.class_reviews x set mode = coach_private.v66_word(p_review, 'mode', array['voice', 'file', 'write', 'taps'], true), seconds = coach_private.v66_seconds(p_review, 'seconds'), aim = coach_private.v66_word(p_review, 'aim', array['yes', 'part', 'no']),
      pace = coach_private.v66_word(p_review, 'pace', array['short', 'right', 'long']), revision = x.revision + 1, saved_at = now() where x.id = one returning * into r;
  end if;
  -- Taken out by the coach, then what waits is taken over, then the lines of this request are put in.
  delete from public.class_notes x where x.id = any(gone) and x.coach_id = me and x.session_id = c.id;
  delete from public.coach_reflections x where x.id = any(gone) and x.coach_id = me and x.session_id = c.id;
  update public.class_notes x set review_id = one where x.session_id = c.id and x.coach_id = me and x.review_id is null; get diagnostics waited = row_count;
  update public.coach_reflections x set review_id = one where x.session_id = c.id and x.coach_id = me and x.review_id is null; get diagnostics n = row_count; waited := waited + n;
  perform coach_private.v66_put_lines(c.academy_id, c, me, one, null, p_lines, p_skills, p_reflections);
  if r.revision = 1 and r.aim is null and r.pace is null and not exists (select 1 from public.class_notes x where x.review_id = one) and not exists (select 1 from public.coach_reflections x where x.review_id = one) then perform coach_private.v66_refuse('empty'); end if;
  answer := pg_catalog.jsonb_build_object('id', one, 'revision', r.revision, 'saved_at', r.saved_at, 'joined', waited);
  insert into coach_private.kept_requests(id, coach_id, kind, fingerprint, answer) values (one, me, 'review', print, answer) on conflict (id) do update set fingerprint = excluded.fingerprint, answer = excluded.answer where kept_requests.deleted_at is null;
  if not found then perform coach_private.v66_refuse('deleted'); end if; -- deleted while this was on its way
  return answer;
end $$;

-- The lines and My teaching lines go with the review, by their keys. The recordings and ticks stay.
create or replace function public.delete_class_review(p_review uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); had coach_private.kept_requests; r public.class_reviews; said jsonb;
begin
  if me is null or not exists (select 1 from coach_private.v66_my_academy_ids()) then perform coach_private.v66_refuse('access'); end if; -- no staff anywhere: one answer for every number, and nothing is written
  select * into had from coach_private.kept_requests k where k.id = p_review;
  if had.id is null then
    -- Not here yet: the save may still be on its way. The mark waits for one that is just being written, and stops one that comes later.
    said := pg_catalog.jsonb_build_object('id', p_review, 'pictures', 0);
    if p_review is null then perform coach_private.v66_refuse('form'); end if;
    insert into coach_private.kept_requests(id, coach_id, kind, fingerprint, answer, deleted_at) values (p_review, me, 'review', '', said, now()) on conflict (id) do nothing;
    if found then return said; end if;
    select * into had from coach_private.kept_requests k where k.id = p_review;
  end if;
  if had.coach_id is distinct from me or had.kind <> 'review' then perform coach_private.v66_refuse('access'); end if;
  if had.deleted_at is not null then return had.answer; end if;
  select * into r from public.class_reviews x where x.id = p_review;
  if r.id is null then return pg_catalog.jsonb_build_object('id', p_review, 'pictures', 0); end if; -- gone with its class
  if r.academy_id not in (select coach_private.v66_my_academy_ids()) then perform coach_private.v66_refuse('access'); end if; perform coach_private.v66_lock(r.session_id::text || me::text);
  said := pg_catalog.jsonb_build_object('id', p_review, 'pictures', (select count(*) from public.moment_shares s where s.session_id = r.session_id and s.coach_id = me and s.withdrawn_at is null));
  delete from public.class_reviews x where x.id = p_review;
  update coach_private.kept_requests k set deleted_at = coalesce(k.deleted_at, now()), answer = said where k.id = p_review;
  return said;
end $$;

-- ---- Recordings: words only ----
create or replace function public.save_capture(p_capture jsonb, p_lines jsonb, p_skills jsonb, p_reflections jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.class_sessions; had coach_private.kept_requests; r public.class_reviews; one uuid; academy uuid; session uuid; kids uuid[]; seen uuid[]; whom uuid; l jsonb; points jsonb := '[]'; what text; how text; akey text; aname text; sound boolean; print bytea; answer jsonb; any_line boolean;
begin
  if me is null then perform coach_private.v66_refuse('access'); end if;
  perform coach_private.v66_only(p_capture, array['id', 'academy', 'session', 'students', 'mode', 'purpose', 'title', 'words', 'points', 'seconds', 'activity_key', 'activity_name', 'has_sound', 'from_file', 'with_ai']);
  one := coach_private.v66_id(p_capture, 'id', true); academy := coach_private.v66_id(p_capture, 'academy', true); session := coach_private.v66_id(p_capture, 'session'); seen := array(select distinct x from unnest(coach_private.v66_list(p_capture, 'students', 30)) x);
  what := coach_private.v66_word(p_capture, 'purpose', array['class', 'student', 'me', 'keep', 'review'], true); how := coach_private.v66_word(p_capture, 'mode', array['audio', 'video', 'photo', 'file', 'text'], true); sound := coalesce(coach_private.v66_flag(p_capture, 'has_sound'), false);
  akey := coach_private.v66_text(p_capture, 'activity_key', 160); aname := coach_private.v66_text(p_capture, 'activity_name', 160);
  if session is not null then c := coach_private.v66_class(session); end if;
  if (session is not null and c.academy_id <> academy) or academy not in (select coach_private.v66_my_academy_ids()) then perform coach_private.v66_refuse('access'); end if;
  print := pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_capture, p_lines, p_skills, p_reflections)::text, 'UTF8'));
  if session is not null then perform coach_private.v66_lock(session::text || me::text); end if; perform coach_private.v66_lock(one::text);
  select * into had from coach_private.kept_requests k where k.id = one;
  if had.id is not null then
    if had.coach_id <> me or had.kind <> 'capture' then perform coach_private.v66_refuse('access'); end if;
    if had.deleted_at is not null then perform coach_private.v66_refuse('deleted'); end if;
    if had.fingerprint = print then return had.answer; end if;
    perform coach_private.v66_refuse('different');
  end if;
  if (akey is null) <> (aname is null) or (akey is not null and not coach_private.v66_activity(akey)) or (sound and how not in ('audio', 'video', 'file')) or (pg_catalog.jsonb_typeof(p_lines) is distinct from 'array') or (pg_catalog.jsonb_typeof(p_reflections) is distinct from 'array') then perform coach_private.v66_refuse('form'); end if;
  -- My teaching goes nowhere else, but an idea of it may wait for the next class. Others is linked to nothing. The sound of a review is only a mark in the list.
  if (what in ('me', 'keep', 'review') and cardinality(seen) > 0) or (what = 'student' and cardinality(seen) = 0) or (what in ('keep', 'review') and (p_lines <> '[]'::jsonb or p_reflections <> '[]'::jsonb)) or (what = 'keep' and session is not null)
    or (what = 'review' and (session is null or coach_private.v66_text(p_capture, 'words', 3000) is not null or coalesce(p_capture -> 'points', '[]'::jsonb) not in ('[]'::jsonb, 'null'::jsonb)))
    or (what = 'me' and exists (select 1 from pg_catalog.jsonb_array_elements(p_lines) e where e ->> 'section' is distinct from 'next')) then perform coach_private.v66_refuse('form'); end if;
  if coalesce(pg_catalog.jsonb_typeof(p_capture -> 'points'), 'null') not in ('null', 'array') then perform coach_private.v66_refuse('form', 'points'); end if;
  if pg_catalog.jsonb_typeof(p_capture -> 'points') = 'array' then
    if pg_catalog.jsonb_array_length(p_capture -> 'points') > 7 then perform coach_private.v66_refuse('limit', 'points'); end if;
    for l in select e from pg_catalog.jsonb_array_elements(p_capture -> 'points') e loop
      perform coach_private.v66_only(l, array['body', 'source', 'quote', 'at_seconds']);
      points := points || pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object('body', coach_private.v66_text(l, 'body', 500, true), 'source', coach_private.v66_word(l, 'source', array['said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea'], true), 'quote', coach_private.v66_text(l, 'quote', 500), 'at_seconds', coach_private.v66_seconds(l, 'at_seconds')));
    end loop;
  end if;
  -- Which children: those of the class on its date, or without a class those the coach teaches.
  kids := case when session is not null then coach_private.v66_children(c) else array(select s.id from public.students s where s.id = any(seen) and s.academy_id = academy and s.archived_at is null and (coach_private.staff_can_write_feedback(academy, null) or coach_private.staff_coach_sees_student(academy, s.id))) end;
  foreach whom in array seen loop if whom <> all(kids) then perform coach_private.v66_refuse('child', whom::text); end if; end loop;
  insert into public.captures(id, academy_id, coach_id, batch_id, session_id, mode, purpose, title, words, points, seconds, activity_key, activity_name, has_sound, from_file, with_ai)
    values (one, academy, me, c.batch_id, session, how, what, coach_private.v66_text(p_capture, 'title', 80, true), coalesce(coach_private.v66_text(p_capture, 'words', 3000), ''), points, coach_private.v66_seconds(p_capture, 'seconds'), akey, aname, sound, coalesce(coach_private.v66_flag(p_capture, 'from_file'), false), coalesce(coach_private.v66_flag(p_capture, 'with_ai'), false));
  insert into public.capture_students(capture_id, academy_id, student_id) select one, academy, x from unnest(seen) x;
  if session is not null then select * into r from public.class_reviews x where x.session_id = session and x.coach_id = me for update; end if;
  perform coach_private.v66_put_lines(academy, c, me, r.id, one, p_lines, p_skills, p_reflections);
  -- A photo or video is kept with a child only when their parent agreed, whoever of the two names the child: the coach, or a line.
  if how in ('photo', 'video') then
    for whom in select unnest(seen) union select n.student_id from public.class_notes n where n.capture_id = one loop
      if whom is not null and not coach_private.v66_agreed(academy, whom, how = 'photo', how = 'video', false) then perform coach_private.v66_refuse('agreement', whom::text); end if;
    end loop;
  end if;
  any_line := session is not null and (p_lines <> '[]'::jsonb or p_reflections <> '[]'::jsonb);
  if any_line and r.id is not null then update public.class_reviews x set revision = x.revision + 1 where x.id = r.id returning * into r; end if;
  answer := pg_catalog.jsonb_build_object('id', one, 'state', case when not any_line then 'alone' when r.id is not null then 'joined' else 'waiting' end, 'review', case when any_line then r.id end, 'revision', case when any_line then r.revision end);
  insert into coach_private.kept_requests(id, coach_id, kind, fingerprint, answer) values (one, me, 'capture', print, answer) on conflict (id) do nothing;
  if not found then perform coach_private.v66_refuse('deleted'); end if; -- deleted while this was on its way
  return answer;
end $$;

create or replace function public.change_capture(p_capture uuid, p_title text, p_words text, p_has_sound boolean, p_expected_revision integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare cap public.captures; o jsonb := pg_catalog.jsonb_build_object('title', p_title, 'words', p_words); called text; said text; sound boolean;
begin
  perform coach_private.v66_lock(p_capture::text);
  select * into cap from public.captures x where x.id = p_capture and x.coach_id = auth.uid() and x.academy_id in (select coach_private.v66_my_academy_ids()) for update;
  if cap.id is null then perform coach_private.v66_refuse('access'); end if;
  if cap.purpose = 'review' and coach_private.v66_text(o, 'words', 3000) is not null then perform coach_private.v66_refuse('form', 'words'); end if; -- it says only that the sound is there
  if p_has_sound and not cap.has_sound then perform coach_private.v66_refuse('form', 'has_sound'); end if; -- a sound that is gone does not come back
  called := coalesce(coach_private.v66_text(o, 'title', 80, p_title is not null), cap.title); said := case when p_words is null then cap.words else coalesce(coach_private.v66_text(o, 'words', 3000), '') end; sound := coalesce(p_has_sound, cap.has_sound);
  if (called, said, sound) = (cap.title, cap.words, cap.has_sound) then return pg_catalog.jsonb_build_object('id', p_capture, 'revision', cap.revision); end if; -- nothing new, or the same change once more
  if cap.revision <> p_expected_revision then perform coach_private.v66_refuse('changed', pg_catalog.jsonb_build_object('id', cap.id, 'revision', cap.revision)::text); end if;
  update public.captures x set title = called, words = said, has_sound = sound, revision = x.revision + 1, updated_at = now() where x.id = p_capture returning * into cap;
  return pg_catalog.jsonb_build_object('id', p_capture, 'revision', cap.revision);
end $$;

-- What still waits for a review goes with the recording. Lines of a saved review stay there, as the coach is told before.
create or replace function public.delete_capture(p_capture uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); had coach_private.kept_requests; cap public.captures; answer jsonb := pg_catalog.jsonb_build_object('id', p_capture);
begin
  if me is null or not exists (select 1 from coach_private.v66_my_academy_ids()) then perform coach_private.v66_refuse('access'); end if;
  select * into had from coach_private.kept_requests k where k.id = p_capture;
  if had.id is null then
    if p_capture is null then perform coach_private.v66_refuse('form'); end if;
    insert into coach_private.kept_requests(id, coach_id, kind, fingerprint, answer, deleted_at) values (p_capture, me, 'capture', '', answer, now()) on conflict (id) do nothing; -- as in delete_class_review
    if found then return answer; end if;
    select * into had from coach_private.kept_requests k where k.id = p_capture;
  end if;
  if had.coach_id is distinct from me or had.kind <> 'capture' then perform coach_private.v66_refuse('access'); end if;
  select * into cap from public.captures x where x.id = p_capture;
  if had.deleted_at is not null or cap.id is null then return answer; end if;
  if cap.academy_id not in (select coach_private.v66_my_academy_ids()) then perform coach_private.v66_refuse('access'); end if;
  if cap.session_id is not null then perform coach_private.v66_lock(cap.session_id::text || me::text); end if; perform coach_private.v66_lock(p_capture::text);
  perform 1 from public.captures x where x.id = p_capture for update;
  if exists (select 1 from public.moment_shares s where s.capture_id = p_capture and s.withdrawn_at is null) then perform coach_private.v66_refuse('shared'); end if;
  delete from public.class_notes x where x.capture_id = p_capture and x.review_id is null;
  delete from public.coach_reflections x where x.capture_id = p_capture and x.review_id is null;
  delete from public.captures x where x.id = p_capture;
  update coach_private.kept_requests k set deleted_at = coalesce(k.deleted_at, now()) where k.id = p_capture;
  return answer;
end $$;

-- ---- "We did it" ----
create or replace function public.set_activity_done(p_session uuid, p_activity text, p_name text, p_done boolean) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.class_sessions; called text;
begin
  c := coach_private.v66_class(p_session); called := coach_private.v66_text(pg_catalog.jsonb_build_object('name', p_name), 'name', 160, true);
  if p_done is null or not coach_private.v66_activity(p_activity) then perform coach_private.v66_refuse('form'); end if;
  if not p_done then delete from public.class_activity_ticks t where t.session_id = c.id and t.activity_key = p_activity and t.coach_id = me; return false; end if;
  perform coach_private.v66_lock(c.id::text || me::text);
  if not exists (select 1 from public.class_activity_ticks t where t.session_id = c.id and t.activity_key = p_activity and t.coach_id = me) then
    if (select count(*) from public.class_activity_ticks t where t.session_id = c.id and t.coach_id = me) >= 60 then perform coach_private.v66_refuse('limit'); end if;
    insert into public.class_activity_ticks(session_id, activity_key, activity_name, coach_id, academy_id, batch_id) values (c.id, p_activity, called, me, c.academy_id, c.batch_id);
  end if;
  return true;
end $$;
do $$ declare f text; begin
  foreach f in array array['save_class_review(jsonb,jsonb,jsonb,jsonb,integer)', 'delete_class_review(uuid)', 'save_capture(jsonb,jsonb,jsonb,jsonb)', 'change_capture(uuid,text,text,boolean,integer)', 'delete_capture(uuid)', 'set_activity_done(uuid,text,text,boolean)'] loop
    execute format('revoke all on function public.%s from public, anon, service_role', f); execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
notify pgrst, 'reload schema';
