-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-13762, 13764; P125's rulings of 24 and 25 Dec 2026, provisional; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612252300, and only on it.
-- 1. v6_save_child_spelling: how the owner wrote a child's name stands. An invited coach adds a spelling only where none is written, or corrects their own; else P0409 "This name has an answer already".
--    v6_child_spellings says so beforehand: "kept": true on an answer that the caller may not change.
-- 2. name_sound: a word that begins with the short e or o of English names sounds like one with the ordinary letter (candra e and e; candra o and o). Such a word is asked about, never refused. Same in src/shared/childNames.ts.
-- One statement: all or nothing. Each piece is found once, and at the end each function must have the fingerprint of the tested one. Plain ASCII. Re-runnable. No table, no grant and no row is changed.
-- 202612252300 cannot run again after this file: it finds the functions changed and stops without changing anything. Rollback: the three functions as 202612252300 leaves them.
do $file$
declare r record; f text; now_is text; wrong text;
begin
  for r in select * from (values
    ('public.v6_save_child_spelling(uuid, text, text, text)', 'e90a9fedff2809cdbea8fc6bb08177cb', '2145145e72c7275aae84f654749e6a6b',
      $q$using errcode = 'P0409'; end if;$q$,
      $q$using errcode = 'P0409'; end if;
  if not coach_private.owns_academy(s.academy_id) and exists (select 1 from coach_private.child_spellings w where w.student_id = s.id and w.script = script_in and w.written is not null
      and w.name_hash = coach_private.spelling_name_hash(s.name) and w.written_by is distinct from auth.uid()) then raise exception 'This name has an answer already' using errcode = 'P0409'; end if;$q$),
    ('public.v6_child_spellings(uuid)', '6710b5098ca02a2faf846a538f8ca965', '49d1207b84e92a693388292c75b5a1b1',
      $q$'written', w.written) order by$q$,
      $q$'written', w.written) || case when not mine and w.written is not null and w.written_by is distinct from auth.uid() then '{"kept": true}'::jsonb else '{}'::jsonb end order by$q$),
    ('coach_private.name_sound(text)', 'a59fb043875b1580cfedc6acfe914fcf', '001f5162aaa0bb5027d515d99c18e71f',
      $q$  w := replace(replace(regexp_replace(regexp_replace(w, '[\u093C$q$,
      $q$  w := regexp_replace(replace(w, U&'\0905\0947', U&'\090F'), '\u0906\u0947|\u0905\u094B', U&'\0913', 'g');
  w := replace(replace(regexp_replace(regexp_replace(w, '[\u093C$q$)) v(fn, before, after, was, now)
  loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    continue when now_is = r.after; -- done already
    if now_is is distinct from r.before then raise exception 'not as 202612252300 leaves it: %', r.fn; end if;
    f := pg_get_functiondef(r.fn::regprocedure);
    if char_length(f) - char_length(replace(f, r.was, '')) <> char_length(r.was) then raise exception 'the piece is not there once: %', r.fn; end if;
    execute replace(f, r.was, r.now);
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.after then wrong := concat_ws(', ', wrong, r.fn || ' ' || now_is); end if;
  end loop;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
  notify pgrst, 'reload schema';
end $file$;
