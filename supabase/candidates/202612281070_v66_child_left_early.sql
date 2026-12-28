-- CANDIDATE, NOT APPLIED. Coach Plus V6.6, repair of QA-DEF-15108 (S3; found by P360, 28 Dec 2026): a coach's words about a child whose last day was put back meanwhile. Design: docs/engineering/DATABASE_CHANGES.md, 28 Dec 2026, section 13.
-- Before: a class review or a recording that named a child whose last day had since been put back to before that class was refused whole ("child"), and the coach's words stayed on the phone.
-- Now, for words: a child who had joined this class by the date of it may be named, whatever their last day says today, and also when they came back and those days became days away. The coach must be allowed to write for the class, as before.
-- Still refused, the whole request: a child who joined after that date, of another class only, or of another academy.
-- Exactly as strict as before, because v66_children is not touched: class_media_agreements, v66_receivers (sharing), and who can be named in a photo or video. A line that goes over from a photo to such a child keeps its words and loses its link to the photo.
-- What parents, other coaches and other children's pages see does not change: no table, row rule or reading function is touched.
-- Two functions get the same text with these conditions: coach_private.v66_put_lines, public.save_capture. The file stops when one of them, or v66_children, is not the text it was written for. New: coach_private.v66_joined, for these two only.
-- Additive, no data changed, same signatures and rights, safe to run twice. After 202612281000 to 202612281050. Apply as ONE transaction; at 55P03 nothing is done, run it again. Whoever runs 202612281020 again must run this file after it.
-- ROLLBACK: supabase/candidates/202612281070_v66_child_left_early.down.txt
do $$ declare f record; begin
  for f in select * from (values
      ('coach_private.v66_children(public.class_sessions)', 'e9b5d59505b7dc7d51c2b9a3832a305a', 'e9b5d59505b7dc7d51c2b9a3832a305a'),
      ('coach_private.v66_put_lines(uuid,public.class_sessions,uuid,uuid,uuid,jsonb,jsonb,jsonb)', 'c1492362267e3c725e3fec8b13b9b46a', '8d271394041f6ba7362d20db1bc5dd5f'),
      ('public.save_capture(jsonb,jsonb,jsonb,jsonb)', '984588af380602906eee59cfd708466b', 'f1722bb69a0498e157ff6fab8a509607')) v(sig, before, after) loop
    if coalesce((select md5(p.prosrc) from pg_catalog.pg_proc p where p.oid = to_regprocedure(f.sig)), '') not in (f.before, f.after) then
      raise exception '202612281070: % is not the text this file was written for; nothing applied', f.sig; end if;
  end loop;
end $$;

-- main is live: rather give way after half a second than hold it up.
do $$ begin perform pg_catalog.set_config('lock_timeout', '500ms', true); end $$;

-- The children who had joined that class by its date, in the academy's own time. The start of an enrolment never moves; its last day and the days away can be set afterwards, so they are not asked. For words only: who may be in a picture is v66_children.
create or replace function coach_private.v66_joined(c public.class_sessions) returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(e.student_id), '{}') from public.enrolments e join public.academies a on a.id = e.academy_id
   where e.academy_id = c.academy_id and e.batch_id = c.batch_id and e.starts_on <= (c.starts_at at time zone a.timezone)::date
$$;
revoke all on function coach_private.v66_joined(public.class_sessions) from public, anon, authenticated;

-- The text of 202612281020; different: the list of children, and the link of a line to a photo.
create or replace function coach_private.v66_put_lines(target_academy uuid, class_ public.class_sessions, me uuid, review uuid, capture uuid, lines jsonb, skills jsonb, mine jsonb) returns void language plpgsql set search_path = '' as $$
declare l jsonb; kids uuid[]; one uuid; child uuid; ids uuid[] := '{}'; kid_lines uuid[] := '{}'; own uuid[] := '{}'; akey text; aname text; ok boolean; was public.class_notes; moved uuid[] := '{}'; part text; n integer; word text; pack_ text;
begin
  if pg_catalog.jsonb_typeof(lines) is distinct from 'array' or pg_catalog.jsonb_typeof(skills) is distinct from 'array' or pg_catalog.jsonb_typeof(mine) is distinct from 'array' then perform coach_private.v66_refuse('form'); end if;
  if pg_catalog.jsonb_array_length(lines) > 200 or pg_catalog.jsonb_array_length(mine) > 30 or pg_catalog.jsonb_array_length(skills) > 1600 then perform coach_private.v66_refuse('limit'); end if;
  if class_.id is null and pg_catalog.jsonb_array_length(lines) > 0 then perform coach_private.v66_refuse('form'); end if;
  if class_.id is not null then kids := coach_private.v66_joined(class_); end if;
  for l in select e from pg_catalog.jsonb_array_elements(lines) e loop
    perform coach_private.v66_only(l, array['id', 'section', 'student', 'activity_key', 'activity_name', 'worked', 'body', 'source', 'quote', 'at_seconds', 'edited', 'safety']);
    one := coach_private.v66_id(l, 'id', true); part := coach_private.v66_word(l, 'section', array['class', 'student', 'next'], true); child := coach_private.v66_id(l, 'student');
    akey := coach_private.v66_text(l, 'activity_key', 160); aname := coach_private.v66_text(l, 'activity_name', 160); ok := coach_private.v66_flag(l, 'worked');
    if one = any(ids) or (part = 'student') <> (child is not null) or (akey is null) <> (aname is null) or (akey is not null and not coach_private.v66_activity(akey)) or (ok is not null and (part <> 'class' or akey is null)) then perform coach_private.v66_refuse('form', one::text); end if;
    -- Asked for a new line or another child only: had the child joined this class by its date. Not their last day: it may have been put back since the coach spoke (QA-DEF-15108). Not again for a line that is there: its class may have moved since.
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
  -- the line loses its link to the picture when the parent of the new child has not agreed to one, or the child was not in the class on its date.
  insert into public.capture_students(capture_id, academy_id, student_id) select distinct k.id, k.academy_id, x.student_id from public.class_notes x join public.captures k on k.id = x.capture_id where x.id = any(moved) and x.student_id is not null and k.purpose = 'student' and k.mode not in ('photo', 'video') on conflict do nothing;
  delete from public.capture_students y using public.class_notes x join public.captures k on k.id = x.capture_id where x.id = any(moved) and x.student_id is not null and k.purpose = 'student' and k.mode not in ('photo', 'video') and y.capture_id = k.id and not exists (select 1 from public.class_notes z where z.capture_id = k.id and z.student_id = y.student_id);
  update public.class_notes x set capture_id = null from public.captures k where x.id = any(moved) and k.id = x.capture_id and k.mode in ('photo', 'video') and x.student_id is not null and not (x.student_id = any(coach_private.v66_children(class_)) and coach_private.v66_agreed(target_academy, x.student_id, k.mode = 'photo', k.mode = 'video', false));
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

-- The text of 202612281020; different: the list of children, strict for a photo or video, also for the children its lines name.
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
  -- Which children: those who had joined the class by its date, for a photo or video only those who were in it on that date; without a class those the coach teaches.
  kids := case when session is not null and how in ('photo', 'video') then coach_private.v66_children(c) when session is not null then coach_private.v66_joined(c) else array(select s.id from public.students s where s.id = any(seen) and s.academy_id = academy and s.archived_at is null and (coach_private.staff_can_write_feedback(academy, null) or coach_private.staff_coach_sees_student(academy, s.id))) end;
  foreach whom in array seen loop if whom <> all(kids) then perform coach_private.v66_refuse('child', whom::text); end if; end loop;
  insert into public.captures(id, academy_id, coach_id, batch_id, session_id, mode, purpose, title, words, points, seconds, activity_key, activity_name, has_sound, from_file, with_ai)
    values (one, academy, me, c.batch_id, session, how, what, coach_private.v66_text(p_capture, 'title', 80, true), coalesce(coach_private.v66_text(p_capture, 'words', 3000), ''), points, coach_private.v66_seconds(p_capture, 'seconds'), akey, aname, sound, coalesce(coach_private.v66_flag(p_capture, 'from_file'), false), coalesce(coach_private.v66_flag(p_capture, 'with_ai'), false));
  insert into public.capture_students(capture_id, academy_id, student_id) select one, academy, x from unnest(seen) x;
  if session is not null then select * into r from public.class_reviews x where x.session_id = session and x.coach_id = me for update; end if;
  perform coach_private.v66_put_lines(academy, c, me, r.id, one, p_lines, p_skills, p_reflections);
  -- A photo or video is kept with a child only when their parent agreed, whoever of the two names the child: the coach, or a line.
  if how in ('photo', 'video') then
    for whom in select unnest(seen) union select n.student_id from public.class_notes n where n.capture_id = one loop
      if whom is not null and session is not null and whom <> all(kids) then perform coach_private.v66_refuse('child', whom::text); end if;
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
