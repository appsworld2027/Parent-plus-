-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 before real families (QA-DEF-13739, 13719, 13720; P125's ruling of 24 Dec 2026, provisional; V6-R-27, V6-R-37, AGENTS.md A8; 05-DECISIONS.md section 19).
-- "How do you write it in your language?": no rule of sound finds every name, so the coach says once per child, and per script they write in, how they write a name that is typed in another script. Skipping is an answer too.
-- 1. New private table coach_private.child_spellings: child, script, spelling (null: skipped), who and when, and a hash of the name it was given for: after a correction of the name the answer counts no more. Deleted with the child.
-- 2. The spelling counts like the typed name wherever names are checked: child_names gives it as a name of its own, child_own_name as the child's own. So it is refused where the name is, also in the class names families read.
-- 3. New public.v6_save_child_spelling(child, name on the screen, script, spelling or null): for who may correct the name (v6_rename_student). 42501, 22023 (not 2 to 60 letters of that script), P0409 (the name has changed).
--    New public.v6_child_spellings(academy): the answers for the children whose name the caller may read (the owner all, an invited coach those of their classes), and the scripts the caller themselves wrote to families in. No text and no name.
-- Not covered: the public page and the coach's own name (they read learner_names), a child without an answer, nicknames.
-- Additive, re-runnable, no data changed. Apply after 202612251400 and 202612231950. An app that does not know it works as before. Rollback: run child_names of 202612231997 and assert_note_names_no_other_child, message_children and
-- v6_words_to_ask of 202612251000 again; the table may stay.
create table if not exists coach_private.child_spellings (student_id uuid not null references public.students(id) on delete cascade, script text not null, written text check (char_length(written) between 2 and 60), name_hash text not null,
  written_by uuid references auth.users(id) on delete set null, written_at timestamptz not null default now(), primary key (student_id, script));
alter table coach_private.child_spellings enable row level security;
revoke all on coach_private.child_spellings from public, anon, authenticated;

create or replace function coach_private.spelling_name_hash(name text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(coalesce(name, ''), 'UTF8')), 'hex') $$;
-- The letters of each script, without its digits. Same as LETTERS in src/shared/ownSpelling.ts.
create or replace function coach_private.spelling_letters() returns table(script text, letters text) language sql immutable set search_path = '' as $$
  values ('latin', 'A-Za-z\u00C0-\u024F\u1E00-\u1EFF'),
    ('devanagari', '\u0900-\u0963\u0970-\u097F'),
    ('bengali', '\u0980-\u09E5\u09F0-\u09FF'),
    ('gurmukhi', '\u0A00-\u0A65\u0A70-\u0A7F'),
    ('gujarati', '\u0A80-\u0AE5\u0AF0-\u0AFF'),
    ('odia', '\u0B00-\u0B65\u0B70-\u0B7F'),
    ('tamil', '\u0B80-\u0BE5'),
    ('telugu', '\u0C00-\u0C65\u0C70-\u0C7F'),
    ('kannada', '\u0C80-\u0CE5\u0CF0-\u0CFF'),
    ('malayalam', '\u0D00-\u0D65\u0D70-\u0D7F'),
    ('urdu', '\u0620-\u065F\u066E-\u06D3\u06D5-\u06EF\u06FA-\u06FF')
$$;
-- Same as scriptsOf(): Latin only when no other script is there.
create or replace function coach_private.text_scripts(said text) returns text[] language sql immutable set search_path = '' as $$
  select case when cardinality(o.own) > 0 then o.own when said ~ '[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]{2}' then array['latin'] else '{}' end
    from (select array(select l.script from coach_private.spelling_letters() l where l.script <> 'latin' and said ~ ('[' || l.letters || ']{2}')) own) o
$$;

-- Every child of the academy, and how the coach writes them; a child who has left with chr(2) in front. 202612231997 with the spellings.
create or replace function coach_private.child_names(target_academy uuid, except_for uuid[] default '{}') returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(case when s.archived_at is null then n.name else E'\x02' || n.name end), '{}') from public.students s
    cross join lateral (select s.name union all select w.written from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)) n(name)
   where s.academy_id = target_academy and not (s.id = any(coalesce(except_for, '{}')));
$$;
-- The child a text is about: every way their name is written is theirs. Same as ownNameOf().
create or replace function coach_private.child_own_name(child uuid) returns text language sql stable security definer set search_path = '' as $$
  select s.name || coalesce((select ' ' || string_agg(w.written, ' ' order by w.script) from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)), '')
    from public.students s where s.id = child
$$;
-- 202612251000, with child_own_name for the child's own name.
create or replace function coach_private.assert_note_names_no_other_child(target_academy uuid, audience_kind text, recipients uuid[], note_text text)
returns void language plpgsql stable security definer set search_path = '' as $$
declare others text[]; own text;
begin
  others := coach_private.child_names(target_academy, case when audience_kind = 'batch' then '{}' else recipients end);
  if audience_kind <> 'batch' and cardinality(recipients) = 1 then select coach_private.child_own_name(s.id) into own from public.students s where s.id = recipients[1] and s.academy_id = target_academy; end if;
  perform coach_private.assert_names(note_text, others, array_remove(array[own], null), note_text, case when audience_kind = 'batch' then target_academy else recipients[1] end,
    case when audience_kind = 'batch' then 'A message to a class cannot name a child. Take the name out.' else 'This note names another child. Take that name out. Nicknames are not detected, so please check.' end,
    'A word may be a child''s name. Say whether it is, or use another word.');
end $$;
create or replace function coach_private.message_children(target_link uuid, out others text[], out owns text[]) returns record language plpgsql stable security definer set search_path = '' as $$
declare link public.parent_coach_links; theirs uuid[];
begin
  select * into link from public.parent_coach_links where id = target_link;
  theirs := array(select l.student_id from public.parent_coach_links l where l.academy_id = link.academy_id and l.parent_user_id = link.parent_user_id and l.active) || link.student_id;
  others := coach_private.child_names(link.academy_id, theirs);
  owns := array(select coach_private.child_own_name(s.id) from public.students s where s.id = any(theirs) order by s.id);
end $$;
create or replace function public.v6_words_to_ask(target_batch uuid, target_student uuid, said text) returns text[] language plpgsql volatile security definer set search_path = '' as $$
declare home uuid; own text; found record; guest boolean;
begin
  select b.academy_id into home from public.batches b where b.id = target_batch and (coach_private.owns_academy(b.academy_id) or coach_private.staff_can_write_feedback(b.academy_id, b.id));
  if auth.uid() is null or home is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(coalesce(said, '')) > 10000 then raise exception 'Check the words' using errcode = '22023'; end if;
  guest := not coach_private.owns_academy(home);
  if guest then
    if char_length(coalesce(said, '')) > 1000 then raise exception 'Too many words to check. Shorten the text.' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtextextended('name_questions' || auth.uid()::text, 0));
    delete from coach_private.name_questions q where q.asked_at < now() - interval '10 minutes';
    if (select count(*) from coach_private.name_questions q where q.user_id = auth.uid()) >= 30 then raise exception 'Too many questions. Try again in ten minutes.' using errcode = '22023'; end if;
    insert into coach_private.name_questions(user_id) values (auth.uid());
  end if;
  if target_student is not null then
    select coach_private.child_own_name(s.id) into own from public.students s where s.id = target_student and s.academy_id = home and exists (select 1 from public.enrolments e where e.student_id = s.id and e.batch_id = target_batch);
    if own is null then raise exception 'Not available' using errcode = '42501'; end if;
  end if;
  select * into found from coach_private.name_check(said, coach_private.child_names(home, array_remove(array[target_student], null)), array_remove(array[own], null));
  if guest and cardinality(found.ask) > 5 then return null; end if; -- no error: an error would take back the count of this call
  return found.ask;
end $$;

create or replace function public.v6_save_child_spelling(target_student uuid, was text, script_in text, written_in text) returns void language plpgsql security definer set search_path = '' as $$
declare s public.students; clean text := btrim(regexp_replace(normalize(written_in, NFC), '\s+', ' ', 'g')); allowed text;
begin
  select * into s from public.students where id = target_student and archived_at is null for update;
  if auth.uid() is null or s.id is null or not (coach_private.owns_academy(s.academy_id) or exists(
      select 1 from public.enrolments e join public.academies a on a.id = e.academy_id
       where e.academy_id = s.academy_id and e.student_id = s.id and e.starts_on <= (now() at time zone a.timezone)::date and (e.ends_on is null or e.ends_on >= (now() at time zone a.timezone)::date)
         and coach_private.staff_coach_can_act(e.academy_id, e.batch_id))) then raise exception 'Student unavailable' using errcode = '42501'; end if;
  select l.letters into allowed from coach_private.spelling_letters() l where l.script = script_in;
  if allowed is null or (clean is not null and (char_length(clean) not between 2 and 60 or clean !~ ('^[' || allowed || '][' || allowed || '\u0300-\u036F\u200C\u200D .''’-]*$') or clean !~ ('[' || allowed || ']{2}')))
    then raise exception 'Write the name in letters of that script, 2 to 60' using errcode = '22023'; end if;
  if s.name is distinct from was then raise exception 'The name was changed meanwhile' using errcode = 'P0409'; end if;
  insert into coach_private.child_spellings(student_id, script, written, name_hash, written_by) values (s.id, script_in, clean, coach_private.spelling_name_hash(s.name), auth.uid())
    on conflict (student_id, script) do update set written = excluded.written, name_hash = excluded.name_hash, written_by = excluded.written_by, written_at = now();
end $$;
revoke all on function public.v6_save_child_spelling(uuid, text, text, text) from public, anon;
grant execute on function public.v6_save_child_spelling(uuid, text, text, text) to authenticated;

create or replace function public.v6_child_spellings(target_academy uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare mine boolean := coach_private.owns_academy(target_academy);
begin
  if auth.uid() is null or not (mine or cardinality(coach_private.staff_coach_batches(target_academy)) > 0) then raise exception 'Not available' using errcode = '42501'; end if;
  return jsonb_build_object(
    'scripts', (select coalesce(jsonb_agg(distinct x.script), '[]') from (
        (select a.body from public.batch_announcements a where a.academy_id = target_academy and a.created_by = auth.uid() order by a.created_at desc limit 30)
        union all (select o.note from public.observations o where o.academy_id = target_academy and o.author_id = auth.uid() and o.status = 'recorded' order by o.created_at desc limit 30)
        union all (select m.body from public.family_messages m where m.academy_id = target_academy and m.sender = 'coach' and m.sender_user = auth.uid() order by m.created_at desc limit 30)) t(body), unnest(coach_private.text_scripts(t.body)) x(script)),
    'said', (select coalesce(jsonb_agg(jsonb_build_object('student', w.student_id, 'script', w.script, 'written', w.written) order by w.student_id, w.script), '[]')
        from coach_private.child_spellings w join public.students s on s.id = w.student_id
       where s.academy_id = target_academy and w.name_hash = coach_private.spelling_name_hash(s.name) and (mine or (s.archived_at is null and coach_private.staff_coach_sees_student(target_academy, s.id)))));
end $$;
revoke all on function public.v6_child_spellings(uuid) from public, anon;
grant execute on function public.v6_child_spellings(uuid) to authenticated;

revoke all on function coach_private.spelling_name_hash(text), coach_private.spelling_letters(), coach_private.text_scripts(text), coach_private.child_own_name(uuid), coach_private.child_names(uuid, uuid[]),
  coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text), coach_private.message_children(uuid) from public, anon, authenticated;
notify pgrst, 'reload schema';
