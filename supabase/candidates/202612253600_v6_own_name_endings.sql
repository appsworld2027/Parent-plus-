-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-14913, 14963; provisional; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612253500, and only on it.
-- 1. In a note for Sumit, written with a short i, beside a Sumeet, "Sumit" with an everyday ending in Hindi or Marathi was asked about in every new note: the other child's English name sounds the same. Now a word goes as the child's own when it is
-- one of the words written for this child, letter for letter, with a listed ending behind it, and no other child's name explains it but one that explains the bare own word as well (sounds like it). So it stays asked about when it is also
-- another child ("Ravina" for Ravi), when it is the other child's spelling, and when the ending begins with a vowel sign or another mark, which changes the last letter of the name. A refusal stays a refusal.
-- 2. QA-DEF-14963, which outweighs 1: "even" and "only" (-hi, -ch; Gujarati -j, -y) written behind another ending hid a child. "Nisha" with -ne and -hi was taken for the word nishan, and in a note for Ishaan the same of Isha for his own name:
--    silent. Now a word that would be stopped without that particle is asked about with it. And a classmate's own spelling with a listed ending that is not, letter for letter, this child's is asked about in a note for this child.
-- New private functions: names_own_ended(text[], text[], text[]), names_emphasised(text, text[], text[], text[]), name_bases(text[]); used in two places of name_check. Same in src/shared/childNames.ts; tests/names-own-endings-db.test.ts
-- compares them, and with 202612253500.
-- An older app asks as before; the answer is accepted as before. One statement: all or nothing; at the end each function must have the fingerprint of the tested one. Plain ASCII. Re-runnable. No table, no row and no grant of a function that is there is changed.
-- Rollback: name_check as 202612253500 leaves it; then the new function is not used.
do $file$
declare now_is text; r record; wrong text; f text; was text := '  ask := ask || coach_private.name_twins(said, others, owns);'; near text := 'name_near(others, word_keys || array(';
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.name_twins(text, text[], text[])');
  if now_is is distinct from '77ea15d83bda8775f0b78a6a167a14ab' then raise exception 'not as 202612253500 leaves it: name_twins'; end if;

  create or replace function coach_private.names_own_ended(ask text[], others text[], owns text[]) returns text[] language plpgsql immutable set search_path = '' as $f$
declare sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; marks text := '^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0963\u0981-\u0983\u09BC\u09BE-\u09C4\u09C7-\u09C8\u09CB-\u09CD\u09D7\u09E2-\u09E3\u09FE\u0A01-\u0A03\u0A3C\u0A3E-\u0A42\u0A47-\u0A48\u0A4B-\u0A4D\u0A51\u0A70-\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0AC5\u0AC7-\u0AC9\u0ACB-\u0ACD\u0AE2-\u0AE3\u0AFA-\u0AFF\u0B01-\u0B03\u0B3C\u0B3E-\u0B44\u0B47-\u0B48\u0B4B-\u0B4D\u0B55-\u0B57\u0B62-\u0B63\u0B82\u0BBE-\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCD\u0BD7\u0C00-\u0C04\u0C3C\u0C3E-\u0C44\u0C46-\u0C48\u0C4A-\u0C4D\u0C55-\u0C56\u0C62-\u0C63\u0C81-\u0C83\u0CBC\u0CBE-\u0CC4\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5-\u0CD6\u0CE2-\u0CE3\u0CF3\u0D00-\u0D03\u0D3B-\u0D3C\u0D3E-\u0D44\u0D46-\u0D48\u0D4A-\u0D4D\u0D57\u0D62-\u0D63\u0D81-\u0D83\u0DCA\u0DCF-\u0DD4\u0DD6\u0DD8-\u0DDF\u0DF2-\u0DF3\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18-\u0F19\u0F35\u0F37\u0F39\u0F3E-\u0F3F\u0F71-\u0F84\u0F86-\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102B-\u103E\u1056-\u1059\u105E-\u1060\u1062-\u1064\u1067-\u106D\u1071-\u1074\u1082-\u108D\u108F\u109A-\u109D\u17B4-\u17D3\u17DD]';
  mine text[]; parts text[]; joins text[]; tried text[]; ends text[]; kept text[] := '{}'; w text; x text; q text; p text; free boolean;
begin
  if coalesce(cardinality(ask), 0) = 0 or coalesce(cardinality(owns), 0) = 0 then return ask; end if;
  mine := array(select distinct lower(normalize(z.w, NFC)) from unnest(owns) o, regexp_split_to_table(coach_private.name_tidy(o), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2);
  if cardinality(mine) = 0 then return ask; end if;
  ends := coach_private.name_endings() || coach_private.name_tails();
  foreach w in array ask loop
    x := lower(normalize(w, NFC)); free := false;
    foreach q in array mine loop
      continue when x = q or not starts_with(x, q) or substr(x, char_length(q) + 1) ~ marks or coach_private.name_canon(substr(x, char_length(q) + 1)) <> all(ends);
      if parts is null then
        -- Every word of every other name, and two or three side by side as one ("Ravi Na").
        select array_agg(distinct y.v) filter (where y.one), array_agg(distinct y.v) filter (where not y.one) into parts, joins from (select regexp_split_to_array(btrim(regexp_replace(lower(normalize(coach_private.name_tidy(replace(coalesce(o, ''), E'\x02', '')), NFC)), sep, ' ', 'g')), ' ') t from unnest(others) o) n,
          generate_subscripts(n.t, 1) k, lateral (values (n.t[k], true), (n.t[k] || n.t[k + 1], false), (n.t[k] || n.t[k + 1] || n.t[k + 2], false)) y(v, one) where char_length(y.v) >= 2;
        parts := coalesce(parts, '{}'); joins := coalesce(joins, '{}');
      end if;
      -- The joined ones all at once: there are many, and they seldom explain anything.
      free := true; tried := coach_private.name_near(parts, array[coach_private.name_canon(x)]);
      if (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(x, joins, '{}') c) then tried := tried || coach_private.name_near(joins, array[coach_private.name_canon(x)]); end if;
      foreach p in array tried loop
        if (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(x, array[p], '{}') c) and not (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(q, array[p], '{}') c) then free := false; exit; end if;
      end loop;
      exit when free;
    end loop;
    if not free then kept := kept || w; end if;
  end loop;
  return kept;
end $f$;
create or replace function coach_private.name_bases(words text[]) returns text[] language sql immutable set search_path = '' as $f$
  select array(select regexp_replace(w, '(\u0939\u0940|\u0939\u093F|\u091A|\u0A9C|\u0AAF)$', '') from unnest(words) w where w ~ '(\u0939\u0940|\u0939\u093F|\u091A|\u0A9C|\u0AAF)$')
$f$;
  create or replace function coach_private.names_emphasised(said text, ask text[], others text[], owns text[]) returns text[] language plpgsql immutable set search_path = '' as $f$
declare sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; mine text[]; theirs text[]; ends text[]; found text[] := '{}'; seen text[]; r record; base text; stopped boolean; bases text; sure boolean; heard text[];
begin
  mine := array(select distinct lower(normalize(z.w, NFC)) from unnest(owns) o, regexp_split_to_table(coach_private.name_tidy(o), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2);
  seen := array(select lower(normalize(a, NFC)) from unnest(ask) a);
  -- All at once: with a comma between them no two are read as one name. Which one was refused is only known one by one.
  select string_agg(distinct b.v, ', ') into bases from regexp_split_to_table(coach_private.name_readable(said), sep) z(v), lateral unnest(coach_private.name_bases(array[lower(normalize(z.v, NFC))])) b(v)
    where z.v ~ indian and char_length(b.v) >= 2 and lower(normalize(z.v, NFC)) <> all(mine) and lower(normalize(z.v, NFC)) <> all(seen);
  if bases is not null then select c.certain, array(select lower(normalize(a, NFC)) from unnest(c.ask) a) into sure, heard from coach_private.name_check(bases, others, owns) c; end if;
  for r in select x.s, x.w from (select distinct on (y.w) y.s, y.w, y.i from (select z.s, lower(normalize(z.s, NFC)) w, z.i from regexp_split_to_table(coach_private.name_readable(said), sep) with ordinality z(s, i)) y where y.w ~ indian and char_length(y.w) >= 2 order by y.w, y.i) x where x.w <> all(mine) and x.w <> all(seen) order by x.i loop
    base := (coach_private.name_bases(array[r.w]))[1]; stopped := false;
    if char_length(base) >= 2 then if sure then select c.certain or cardinality(c.ask) > 0 into stopped from coach_private.name_check(base, others, owns) c; else stopped := base = any(heard); end if; end if;
    if not stopped and cardinality(mine) > 0 then
      if ends is null then
        ends := coach_private.name_endings() || coach_private.name_tails();
        theirs := array(select distinct lower(normalize(z.w, NFC)) from unnest(others) o, regexp_split_to_table(coach_private.name_tidy(replace(coalesce(o, ''), E'\x02', '')), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2 and lower(normalize(z.w, NFC)) <> all(mine));
      end if;
      stopped := exists (select 1 from unnest(theirs) p where starts_with(r.w, p) and coach_private.name_canon(substr(r.w, char_length(p) + 1)) = any(ends))
        and not exists (select 1 from unnest(mine) q where starts_with(r.w, q) and coach_private.name_canon(substr(r.w, char_length(q) + 1)) = any(ends));
    end if;
    if stopped then found := found || r.s; end if;
  end loop;
  return found;
end $f$;
  revoke all on function coach_private.names_own_ended(text[], text[], text[]), coach_private.name_bases(text[]), coach_private.names_emphasised(text, text[], text[], text[]) from public, anon, authenticated;

  select md5(p.prosrc), pg_get_functiondef(p.oid) into now_is, f from pg_proc p where p.oid = to_regprocedure('coach_private.name_check(text, text[], text[])');
  if now_is is distinct from '2966d891d53b893950da67025e7795ad' then
    if now_is is distinct from 'd3117fd9da6d84230eb69f9195716f9a' then raise exception 'not as 202612253500 leaves it: name_check'; end if;
    if char_length(f) - char_length(replace(f, was, '')) <> char_length(was) or char_length(f) - char_length(replace(f, near, '')) <> char_length(near) then raise exception 'the piece is not there once: name_check'; end if;
    execute replace(replace(f, near, 'name_near(others, word_keys || coach_private.name_bases(word_keys) || array('), was, '  ask := coach_private.names_own_ended(ask, others, owns) || coach_private.names_emphasised(said, ask, others, owns) || coach_private.name_twins(said, others, owns);');
  end if;

  for r in select * from (values ('coach_private.name_bases(text[])', '43d4f0a780410796786d1ccaf7e3941a'), ('coach_private.names_emphasised(text, text[], text[], text[])', '1c021d15aed2d5b2140ba6af202f354d'), ('coach_private.names_own_ended(text[], text[], text[])', 'e9d2e5f769682700d0f1ad3f9b9bf122'), ('coach_private.name_check(text, text[], text[])', '2966d891d53b893950da67025e7795ad')) v(fn, after) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.after then wrong := concat_ws(', ', wrong, r.fn || ' ' || now_is); end if;
  end loop;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
  notify pgrst, 'reload schema';
end $file$;
