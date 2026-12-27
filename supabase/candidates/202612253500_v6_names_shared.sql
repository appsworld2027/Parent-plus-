-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-13794, 13796; provisional; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612253300, and only on it.
-- 1. child_own_name: the word of a name that two children share, typed exactly the same, is the own name of both, also where only the other child is written in the coach's language. With "Riya Patel" written in Hindi, the note for
--    Kiran Patel could not say Patel in Hindi, and no answer helped; the same for two children of one whole name, for a second first name, and for a name written last name first. A first name is lent to a first name and a later word
--    to a later one, matched by place (in the same order or last name first; with another number of words only the first), and heard by the name rule. Not lent: a name typed in another way (Amit, Ameet: QA-DEF-14908), a word that
--    can be another word of their name, and a word that is or sounds like a third child's first name. A child with a spelling of their own in these letters borrows nothing, as before.
-- 2. name_check: the rule reads long and short vowels as one letter, so in a note for Sumit another child's spelling, Sumeet in Hindi, passed as his own, in silence (QA-DEF-14909). Such a word is now asked about (P0409 until the coach
--    has answered, as for every look-alike), alone or with a known ending; exactly one of this child's own written words is never asked about.
-- New private functions: names_lent(text, text[], text[], text[]), name_twins(text, text[], text[]). Same in src/shared/childNames.ts; tests/names-shared-db.test.ts and names-twins-db.test.ts compare them. name_first_word is used as before.
-- An older app asks too: it reads the words from v6_words_to_ask and v6_message_words_to_ask.
-- One statement: all or nothing; at the end each function must have the fingerprint of the tested one. Plain ASCII. Re-runnable. No table, no row and no grant of a function that is there is changed.
-- 202612253300 cannot run again after this file: it finds child_own_name changed and stops without changing anything. Rollback: child_own_name as 202612253300 and name_check as 202612252300 leave them; then the two new functions are not used.
do $file$
declare now_is text; r record; wrong text; f text; was text := '    select f.s from found f order by f.y);';
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.child_own_name(uuid)');
  if now_is is null or now_is not in ('b7a2f8e66554e2673af149819ae3744c', 'c3bddd53ffbf0e690699f2a6f20a2d47') then raise exception 'not as 202612253300 leaves it: child_own_name'; end if;

  create or replace function coach_private.names_lent(mine text, others text[], written text[], firsts_of_others text[]) returns text language plpgsql immutable set search_path = '' as $f$
declare own text[] := regexp_split_to_array(lower(btrim(normalize(mine, NFC), E' \t\n\r')), '\s+'); typed text[]; words text[]; at int[]; w text; p text; n int; m int; j int; sure boolean; found boolean; x text;
  firsts text[]; later text[]; lent text[] := '{}'; heard jsonb := '{}'; /* what was asked already: many children share one last name */
begin
  for o in 1..coalesce(cardinality(others), 0) loop
    typed := regexp_split_to_array(lower(btrim(normalize(others[o], NFC), E' \t\n\r')), '\s+'); n := cardinality(typed);
    -- For each typed word the place of the same word in this child's name, or 0. A first name only at the first place.
    at := array(select coalesce((select min(b.k) from unnest(own) with ordinality b(q, k) where b.q = a.p and (b.k = 1 or a.i > 1)), 0)::int from unnest(typed) with ordinality a(p, i) order by a.i);
    continue when 0 = all(at);
    words := regexp_split_to_array(lower(btrim(normalize(written[o], NFC), E' \t\n\r')), '\s+'); m := cardinality(words); firsts := '{}'; later := '{}'; found := false;
    for turned in 0..case when m = n then 1 else 0 end loop
      exit when found;
      for i in 1..case when m = n then n else 1 end loop
        w := words[i]; j := case when turned = 1 then n + 1 - i else i end; continue when at[j] = 0 or w ~ '[-.''\u2019]';
        x := typed[j] || E'\n' || w; if not heard ? x then heard := heard || jsonb_build_object(x, (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(w, array[typed[j]], '{}') c)); end if;
        continue when not (heard ->> x)::boolean; sure := true;
        for h in 1..n loop
          p := typed[h]; continue when at[h] > 0 or (turned = 0 and left(p, 1) <> left(typed[j], 1));
          x := p || E'\n' || w; if not heard ? x then heard := heard || jsonb_build_object(x, (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(w, array[p], '{}') c)); end if;
          if (heard ->> x)::boolean then sure := false; exit; end if;
        end loop;
        continue when not sure;
        -- Not a third child's first name; the first word of a namesake is lent as before.
        if not (j = 1 and at[1] = 1 and turned = 0) then
          x := E'\n' || w; if not heard ? x then heard := heard || jsonb_build_object(x, (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(w, coalesce(firsts_of_others, '{}'), '{}') c)); end if;
          continue when (heard ->> x)::boolean;
        end if;
        found := true; if at[j] = 1 then firsts := firsts || w; else later := later || w; end if;
      end loop;
    end loop;
    if found then lent := lent || array_to_string(case when cardinality(firsts) > 0 then firsts || later else own[1] || later end, ' '); end if;
  end loop;
  return (select string_agg(distinct l, E'\x03') from unnest(lent) l);
end $f$;
  create or replace function coach_private.name_twins(said text, others text[], owns text[]) returns text[] language plpgsql immutable set search_path = '' as $f$
declare sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; mine text[]; twins text[]; ends text[];
begin
  mine := array(select distinct lower(normalize(z.w, NFC)) from unnest(owns) o, regexp_split_to_table(coach_private.name_tidy(o), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2);
  if cardinality(mine) = 0 then return '{}'; end if;
  twins := array(select distinct x.w from (select lower(normalize(z.w, NFC)) w from unnest(others) o, regexp_split_to_table(coach_private.name_tidy(replace(o, E'\x02', '')), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2) x
    where x.w <> all(mine) and coach_private.name_canon(x.w) = any(array(select coach_private.name_canon(q) from unnest(mine) q)));
  if cardinality(twins) = 0 then return '{}'; end if;
  ends := coach_private.name_endings() || coach_private.name_tails();
  return array(select t.s from (select distinct on (x.w) x.s, x.w, x.i from (select z.s, lower(normalize(z.s, NFC)) w, z.i from regexp_split_to_table(coach_private.name_readable(said), sep) with ordinality z(s, i)) x
      where x.w ~ indian and x.w <> all(mine) and not exists (select 1 from unnest(mine) q where starts_with(x.w, q) and coach_private.name_canon(substr(x.w, char_length(q) + 1)) = any(ends))
        and exists (select 1 from unnest(twins) p where starts_with(x.w, p) and (x.w = p or (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(x.w, array[p], '{}') c))) order by x.w, x.i) t order by t.i);
end $f$;
  revoke all on function coach_private.names_lent(text, text[], text[], text[]), coach_private.name_twins(text, text[], text[]) from public, anon, authenticated;
  create or replace function coach_private.child_own_name(child uuid) returns text language sql stable security definer set search_path = '' as $f$
  select s.name || coalesce((select E'\x03' || string_agg(w.written, E'\x03' order by w.script) from coach_private.child_spellings w where w.student_id = s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(s.name)), '')
      || coalesce((select E'\x03' || coach_private.names_lent(s.name, array_agg(d.name), array_agg(d.written), (select array_agg(distinct f.w) from public.students t
          cross join lateral (select coach_private.name_first_word(t.name) as w union all select coach_private.name_first_word(z.written) from coach_private.child_spellings z where z.student_id = t.id and z.written is not null and z.name_hash = coach_private.spelling_name_hash(t.name)) f
         where t.academy_id = s.academy_id and t.id <> s.id and coach_private.name_first_word(t.name) <> coach_private.name_first_word(s.name))) from (select distinct o.name, w.written from public.students o join coach_private.child_spellings w on w.student_id = o.id
        where o.academy_id = s.academy_id and o.id <> s.id and w.written is not null and w.name_hash = coach_private.spelling_name_hash(o.name)
          and not exists (select 1 from coach_private.child_spellings m where m.student_id = s.id and m.script = w.script and m.written is not null and m.name_hash = coach_private.spelling_name_hash(s.name)) offset 0) d), '')
    from public.students s where s.id = child
$f$;

  select md5(p.prosrc), pg_get_functiondef(p.oid) into now_is, f from pg_proc p where p.oid = to_regprocedure('coach_private.name_check(text, text[], text[])');
  if now_is is distinct from 'd3117fd9da6d84230eb69f9195716f9a' then
    if now_is is distinct from '46dd1eb3e9c55e18a38f01c98a5a050a' then raise exception 'not as 202612253300 leaves it: name_check'; end if;
    if char_length(f) - char_length(replace(f, was, '')) <> char_length(was) then raise exception 'the piece is not there once: name_check'; end if;
    execute replace(f, was, was || E'\n  ask := ask || coach_private.name_twins(said, others, owns);');
  end if;

  for r in select * from (values ('coach_private.names_lent(text, text[], text[], text[])', 'd01e404cee9e4b4be3924ee05736ff72'), ('coach_private.name_twins(text, text[], text[])', '77ea15d83bda8775f0b78a6a167a14ab'), ('coach_private.child_own_name(uuid)', 'c3bddd53ffbf0e690699f2a6f20a2d47'), ('coach_private.name_check(text, text[], text[])', 'd3117fd9da6d84230eb69f9195716f9a')) v(fn, after) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.after then wrong := concat_ws(', ', wrong, r.fn || ' ' || now_is); end if;
  end loop;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
  notify pgrst, 'reload schema';
end $file$;
