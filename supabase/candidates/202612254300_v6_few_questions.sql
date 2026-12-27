-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-13709; V6-R-24, V6-R-27, AGENTS.md A8). After 202612253600 or 202612253700; needs only public.v6_words_to_ask as 202612252300 leaves it.
-- An invited coach sees the children of their own classes only. When a note is stopped, v6_words_to_ask tells which word sounds like a child of the academy. Thirty questions of 1,000 letters in ten minutes were some 4,000 guesses,
-- so the first names of every other class could be read out. Now such a coach is told at most twenty different words in 24 hours that sound like a child who is NOT in their own classes. After that every question is refused alike, so a refusal tells nothing.
-- The same word again, and words that sound like the coach's own children, cost nothing. An answer held back because it had too many words counts too. The owner and an Admin, who may read every name, are not limited by the day.
-- What stays: a note with a child's name in it is refused, by the rule that protects the children, and a refusal is one answer for one try. Closing that means a softer rule for notes of invited coaches: a product decision.
-- An app that does not know this works as before: it already says "A word in this may be a child's name. Use other words, or a shorter text." when no word comes back.
-- One column more on coach_private.name_questions (hashes, no word); its rows are now kept for 24 hours, not ten minutes. One statement: all or nothing. Re-runnable. Plain ASCII.
-- Rollback: the function of 202612251000 with "coach_private.child_own_name(s.id)" for "s.name" (as 202612252300 leaves it), then alter table coach_private.name_questions drop column words;
do $file$
declare now_is text;
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('public.v6_words_to_ask(uuid, uuid, text)');
  if now_is is null or now_is not in ('d17302549d885de16185a95d1673755a', '113c0820548345495045f25a4fe14cf8') then raise exception 'not as 202612252300 leaves it: v6_words_to_ask'; end if;
  alter table coach_private.name_questions add column if not exists words text[] not null default '{}';
  create or replace function public.v6_words_to_ask(target_batch uuid, target_student uuid, said text) returns text[] language plpgsql volatile security definer set search_path = '' as $f$
declare home uuid; own text; found record; near record; guest boolean; told text[]; far text[] := '{}';
begin
  select b.academy_id into home from public.batches b where b.id = target_batch and (coach_private.owns_academy(b.academy_id) or coach_private.staff_can_write_feedback(b.academy_id, b.id));
  if auth.uid() is null or home is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(coalesce(said, '')) > 10000 then raise exception 'Check the words' using errcode = '22023'; end if;
  guest := not coach_private.owns_academy(home);
  if guest then
    if char_length(coalesce(said, '')) > 1000 then raise exception 'Too many words to check. Shorten the text.' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtextextended('name_questions' || auth.uid()::text, 0));
    delete from coach_private.name_questions q where q.asked_at < now() - interval '24 hours';
    if (select count(*) from coach_private.name_questions q where q.user_id = auth.uid() and q.asked_at >= now() - interval '10 minutes') >= 30 then raise exception 'Too many questions. Try again in ten minutes.' using errcode = '22023'; end if;
    told := array(select distinct w from coach_private.name_questions q, unnest(q.words) w where q.user_id = auth.uid());
    if cardinality(told) >= 20 then raise exception 'Too many questions. Try again tomorrow.' using errcode = '22023'; end if;
  end if;
  if target_student is not null then
    select coach_private.child_own_name(s.id) into own from public.students s where s.id = target_student and s.academy_id = home and exists (select 1 from public.enrolments e where e.student_id = s.id and e.batch_id = target_batch);
    if own is null then raise exception 'Not available' using errcode = '42501'; end if;
  end if;
  select * into found from coach_private.name_check(said, coach_private.child_names(home, array_remove(array[target_student], null)), array_remove(array[own], null));
  if not guest then return found.ask; end if;
  if cardinality(found.ask) > 0 and not coach_private.staff_is_admin(home) then
    -- Which of these words would not be asked about for the children this coach sees?
    select * into near from coach_private.name_check(said, coach_private.child_names(home, array(select s.id from public.students s where s.academy_id = home and (s.id = target_student or not coach_private.staff_coach_sees_student(home, s.id)))), array_remove(array[own], null));
    far := array(select distinct coach_private.name_word_hash(auth.uid()::text, w) from unnest(found.ask) w where w <> all(near.ask));
  end if;
  insert into coach_private.name_questions(user_id, asked_at, words) values (auth.uid(), now(), far);
  -- No error: an error would take back the count of this call.
  if cardinality(found.ask) > 5 or cardinality(array(select unnest(told) union select unnest(far))) > 20 then return null; end if;
  return found.ask;
end $f$;
  revoke all on function public.v6_words_to_ask(uuid, uuid, text) from public, anon;
  grant execute on function public.v6_words_to_ask(uuid, uuid, text) to authenticated;
end $file$;
