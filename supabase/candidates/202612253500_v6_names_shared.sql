-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-13794, 13796; provisional; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612253300, and only on it.
-- child_own_name: the part of a name that two children share is the own name of both, also where only the other child is written in the coach's language. With "Riya Patel" written in Hindi, the note for Kiran Patel could not say Patel in
-- Hindi, and no answer helped; the same for two children of one whole name, for Mira beside Meera, for a second first name, and for a name written last name first.
-- What is lent, word by word: a first name to a first name and a later word to a later one, typed the same or in two ways of one name (name_typed_alike: only ee and i, oo and u, iya and ia, ay and ai at the end; never Aman, Amaan or Harry, Hari), and heard by the name rule in the written word;
-- matched by place: as many written as typed, in the same order or last name first; with another number only the first. A word that can be another word of their name is not lent. All else of the other child's name stays theirs. A child with a spelling of their own in these letters borrows nothing, as before.
-- New private functions: name_typed_alike(text, text), names_lent(text, text[], text[]). Same in ownNameOf() of src/shared/childNames.ts; tests/names-shared-db.test.ts compares them. name_first_word stays, no longer used here.
-- One statement: all or nothing; at the end each function must have the fingerprint of the tested one. Plain ASCII. Re-runnable. No table, no row and no grant of a function that is there is changed.
-- 202612253300 cannot run again after this file: it finds child_own_name changed and stops without changing anything. Rollback: child_own_name as 202612253300 leaves it; then the two new functions are not used.
do $file$
declare now_is text; r record; wrong text;
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.child_own_name(uuid)');
  if now_is is null or now_is not in ('b7a2f8e66554e2673af149819ae3744c', 'd0fe8bde86fe65eea0d7ad1c2b617045') then raise exception 'not as 202612253300 leaves it: child_own_name'; end if;

  create or replace function coach_private.name_typed_alike(a text, b text) returns boolean language sql immutable set search_path = '' as $f$
  select a = b or (a ~ '^[a-z]+$' and b ~ '^[a-z]+$' and regexp_replace(replace(replace(regexp_replace(a, '([b-df-hj-np-tv-z])ee', '\1i', 'g'), 'oo', 'u'), 'iya', 'ia'), 'ay$', 'ai')
    = regexp_replace(replace(replace(regexp_replace(b, '([b-df-hj-np-tv-z])ee', '\1i', 'g'), 'oo', 'u'), 'iya', 'ia'), 'ay$', 'ai'))
$f$;
  create or replace function coach_private.names_lent(mine text, others text[], written text[]) returns text language plpgsql immutable set search_path = '' as $f$
declare own text[] := regexp_split_to_array(lower(btrim(normalize(mine, NFC), E' \t\n\r')), '\s+'); typed text[]; words text[]; w text; p text; n int; j int; q text; was_first boolean; fits boolean; sure boolean; found boolean;
  firsts text[]; later text[]; lent text[] := '{}'; heard jsonb := '{}'; /* what was asked already: many children share one last name */
begin
  for o in 1..coalesce(cardinality(others), 0) loop
    typed := regexp_split_to_array(lower(btrim(normalize(others[o], NFC), E' \t\n\r')), '\s+'); n := cardinality(typed);
    continue when not exists (select 1 from unnest(own) with ordinality a(w, k), unnest(typed) with ordinality b(w, i) where (a.k = 1 or b.i > 1) and coach_private.name_typed_alike(a.w, b.w));
    words := regexp_split_to_array(lower(btrim(normalize(written[o], NFC), E' \t\n\r')), '\s+'); firsts := '{}'; later := '{}'; found := false;
    for turned in 0..case when cardinality(words) = n then 1 else 0 end loop
      exit when found;
      for i in 1..case when cardinality(words) = n then n else 1 end loop
        w := words[i]; j := case when turned = 1 then n + 1 - i else i end; continue when w ~ '[-.''\u2019]'; fits := false;
        for k in 1..cardinality(own) loop
          continue when not ((k = 1 or j > 1) and coach_private.name_typed_alike(own[k], typed[j]));
          if not heard ? (own[k] || E'\n' || w) then heard := heard || jsonb_build_object(own[k] || E'\n' || w, (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(w, array[own[k]], '{}') c)); end if;
          if (heard ->> (own[k] || E'\n' || w))::boolean then fits := true; q := own[k]; was_first := k = 1; exit; end if;
        end loop;
        continue when not fits; sure := true;
        for m in 1..n loop
          p := typed[m]; continue when turned = 0 and left(p, 1) <> left(q, 1); continue when exists (select 1 from unnest(own) with ordinality a(w, k) where (a.k = 1 or m > 1) and coach_private.name_typed_alike(a.w, p));
          if not heard ? (p || E'\n' || w) then heard := heard || jsonb_build_object(p || E'\n' || w, (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(w, array[p], '{}') c)); end if;
          if (heard ->> (p || E'\n' || w))::boolean then sure := false; exit; end if;
        end loop;
        continue when not sure; found := true;
        if was_first then firsts := firsts || w; else later := later || w; end if;
      end loop;
    end loop;
    if found then lent := lent || array_to_string(case when cardinality(firsts) > 0 then firsts || later else own[1] || later end, ' '); end if;
  end loop;
  return (select string_agg(distinct x, E'\x03') from unnest(lent) x);
end $f$;
  revoke all on function coach_private.name_typed_alike(text, text), coach_private.names_lent(text, text[], text[]) from public, anon, authenticated;
  create or replace function coach_private.child_own_name(child uuid) returns text language sql stable security definer set search_path = '' as $f$
  select s.name || coalesce((select E'\x03' || string_agg(w.written, E'\x03' order by w.script) from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)), '')
      || coalesce((select E'\x03' || coach_private.names_lent(s.name, array_agg(d.name), array_agg(d.written)) from (select distinct o.name, w.written from public.students o join coach_private.child_spellings w on w.student_id = o.id
        where o.academy_id = s.academy_id and o.id <> s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(o.name)
          and not exists (select 1 from coach_private.child_spellings m where m.student_id = s.id and m.script = w.script and m.written is not null and m.name_hash = coach_private.spelling_name_hash(s.name)) offset 0) d), '')
    from public.students s where s.id = child
$f$;

  for r in select * from (values ('coach_private.name_typed_alike(text, text)', 'e55800371a9a614440ccadc4ac34ae7e'), ('coach_private.names_lent(text, text[], text[])', 'aece0f8e71c5d4413cea1893fed9f6c6'), ('coach_private.child_own_name(uuid)', 'd0fe8bde86fe65eea0d7ad1c2b617045')) v(fn, after) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.after then wrong := concat_ws(', ', wrong, r.fn || ' ' || now_is); end if;
  end loop;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
  notify pgrst, 'reload schema';
end $file$;
