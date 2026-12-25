-- CANDIDATE, NOT APPLIED. Coach Plus V6, names of children (QA-DEF-14913, 14963; provisional; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612253500, and only on it.
-- 1. In a note for Sumit, written with a short i, beside a Sumeet, "Sumit" with an everyday ending in Hindi or Marathi was asked about in every new note: the other child's English name sounds the same. Now a word goes as the child's own when it is
-- one of the words written for this child, letter for letter, with a listed ending behind it, and no other child's name explains it but one that explains the bare own word as well (sounds like it). So it stays asked about when it is also
-- another child ("Ravina" for Ravi), when it is the other child's spelling, and when the ending begins with a vowel sign or another mark, which changes the last letter of the name. A refusal stays a refusal.
-- 2. QA-DEF-14963, which outweighs 1: "even" and "only" (-hi, -ch; Gujarati -j, -y) written behind another ending hid a child. "Nisha" with -ne and -hi was taken for the word nishan, and in a note for Ishaan the same of Isha for his own name:
--    silent. Now a word that would be stopped without that particle is asked about with it. And a classmate's own spelling with a listed ending that is not, letter for letter, this child's is asked about in a note for this child.
-- New private functions: name_ended(text, text), name_bases(text[]), names_classmate(text, text[], text[]); five small pieces of name_check, which does all of it in the one pass it makes. Same in src/shared/childNames.ts; tests/names-own-endings-db.test.ts
-- compares them, and with 202612253500.
-- An older app asks as before; the answer is accepted as before. One statement: all or nothing; at the end each function must have the fingerprint of the tested one. Plain ASCII. Re-runnable. No table, no row and no grant of a function that is there is changed.
-- Rollback: name_check as 202612253500 leaves it; then the new function is not used.
do $file$
declare now_is text; r record; wrong text; f text;
begin
  select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure('coach_private.name_twins(text, text[], text[])');
  if now_is is distinct from '77ea15d83bda8775f0b78a6a167a14ab' then raise exception 'not as 202612253500 leaves it: name_twins'; end if;

  -- Is this word that own name with a listed ending? Not an ending that begins with a vowel sign or another mark.
  create or replace function coach_private.name_ended(w text, q text) returns boolean language sql immutable set search_path = '' as $f$
  select w <> q and starts_with(w, q) and substr(w, char_length(q) + 1) !~ '^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0963\u0981-\u0983\u09BC\u09BE-\u09C4\u09C7-\u09C8\u09CB-\u09CD\u09D7\u09E2-\u09E3\u09FE\u0A01-\u0A03\u0A3C\u0A3E-\u0A42\u0A47-\u0A48\u0A4B-\u0A4D\u0A51\u0A70-\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0AC5\u0AC7-\u0AC9\u0ACB-\u0ACD\u0AE2-\u0AE3\u0AFA-\u0AFF\u0B01-\u0B03\u0B3C\u0B3E-\u0B44\u0B47-\u0B48\u0B4B-\u0B4D\u0B55-\u0B57\u0B62-\u0B63\u0B82\u0BBE-\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCD\u0BD7\u0C00-\u0C04\u0C3C\u0C3E-\u0C44\u0C46-\u0C48\u0C4A-\u0C4D\u0C55-\u0C56\u0C62-\u0C63\u0C81-\u0C83\u0CBC\u0CBE-\u0CC4\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5-\u0CD6\u0CE2-\u0CE3\u0CF3\u0D00-\u0D03\u0D3B-\u0D3C\u0D3E-\u0D44\u0D46-\u0D48\u0D4A-\u0D4D\u0D57\u0D62-\u0D63\u0D81-\u0D83\u0DCA\u0DCF-\u0DD4\u0DD6\u0DD8-\u0DDF\u0DF2-\u0DF3\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18-\u0F19\u0F35\u0F37\u0F39\u0F3E-\u0F3F\u0F71-\u0F84\u0F86-\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102B-\u103E\u1056-\u1059\u105E-\u1060\u1062-\u1064\u1067-\u106D\u1071-\u1074\u1082-\u108D\u108F\u109A-\u109D\u17B4-\u17D3\u17DD]' and coach_private.name_canon(substr(w, char_length(q) + 1)) = any(coach_private.name_endings() || coach_private.name_tails())
$f$;
  create or replace function coach_private.name_bases(words text[]) returns text[] language sql immutable set search_path = '' as $f$
  select array(select regexp_replace(w, '(\u0939\u0940|\u0939\u093F|\u091A|\u0A9C|\u0AAF)$', '') from unnest(words) w where w ~ '(\u0939\u0940|\u0939\u093F|\u091A|\u0A9C|\u0AAF)$')
$f$;
  create or replace function coach_private.names_classmate(said text, others text[], owns text[]) returns text[] language plpgsql immutable set search_path = '' as $f$
declare sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; mine text[]; theirs text[]; ends text[];
begin
  mine := array(select distinct lower(normalize(z.w, NFC)) from unnest(owns) o, regexp_split_to_table(coach_private.name_tidy(o), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2);
  if cardinality(mine) = 0 then return '{}'; end if;
  theirs := array(select distinct lower(normalize(z.w, NFC)) from unnest(others) o, regexp_split_to_table(coach_private.name_tidy(replace(coalesce(o, ''), E'\x02', '')), sep) z(w) where z.w ~ indian and char_length(normalize(z.w, NFC)) >= 2 and lower(normalize(z.w, NFC)) <> all(mine));
  if cardinality(theirs) = 0 then return '{}'; end if;
  ends := coach_private.name_endings() || coach_private.name_tails();
  return array(select x.s from (select distinct on (y.w) y.s, y.w, y.i from (select z.s, lower(normalize(z.s, NFC)) w, z.i from regexp_split_to_table(coach_private.name_readable(said), sep) with ordinality z(s, i)) y where y.w ~ indian and char_length(y.w) >= 2 order by y.w, y.i) x
    where x.w <> all(mine) and exists (select 1 from unnest(theirs) p where starts_with(x.w, p) and coach_private.name_canon(substr(x.w, char_length(p) + 1)) = any(ends))
      and not exists (select 1 from unnest(mine) q where starts_with(x.w, q) and coach_private.name_canon(substr(x.w, char_length(q) + 1)) = any(ends)) order by x.i);
end $f$;
  revoke all on function coach_private.name_ended(text, text), coach_private.name_bases(text[]), coach_private.names_classmate(text, text[], text[]) from public, anon, authenticated;

  select md5(p.prosrc), pg_get_functiondef(p.oid) into now_is, f from pg_proc p where p.oid = to_regprocedure('coach_private.name_check(text, text[], text[])');
  if now_is is distinct from '347ee155c7f752447f9e8d2beaffca10' then
    if now_is is distinct from 'd3117fd9da6d84230eb69f9195716f9a' then raise exception 'not as 202612253500 leaves it: name_check'; end if;
    for r in select * from (values
      ($p$name_near(others, word_keys || array($p$, $p$name_near(others, word_keys || coach_private.name_bases(word_keys) || array($p$),
      ($p$    if coach_private.name_script(w) = 'latin' and not exists (select 1 from unnest(mine) q where w = q or w = q || 's') then$p$, $p$    -- Without its last "even" or "only" it may be a name (QA-DEF-14963): heard as that, asked about as it stands. Not when it is, letter for letter, this child's own.
    if w ~ indian and shows[i] <> all(shows[1:i - 1]) then
      hump := (coach_private.name_bases(array[lower(normalize(shows[i], NFC))]))[1];
      if char_length(hump) >= 2 and not exists (select 1 from unnest(owns) z, regexp_split_to_table(coach_private.name_tidy(z), sep) v(x) where lower(normalize(v.x, NFC)) = lower(normalize(shows[i], NFC))) then
        hump := coach_private.name_canon(hump); if not exists (select 1 from unnest(days) d where starts_with(hump, d)) then c_show := c_show || shows[i]; c_key := c_key || hump; c_big := c_big || true; c_whole := c_whole || false; c_raw := c_raw || hump; end if;
      end if;
    end if;
    if coach_private.name_script(w) = 'latin' and not exists (select 1 from unnest(mine) q where w = q or w = q || 's') then$p$),
      ($p$      found as (select distinct on (lower(normalize(l.s, NFC))) l.s, l.y from alike l$p$, $p$      -- This child's own written name, letter for letter, with a listed ending is theirs beside a name that also sounds like the bare own one (QA-DEF-14913). A name that explains only the longer word is another child.
      own_written as materialized (select distinct lower(normalize(v.x, NFC)) q from unnest(owns) z, regexp_split_to_table(coach_private.name_tidy(z), sep) v(x) where v.x ~ indian and char_length(normalize(v.x, NFC)) >= 2),
      explained as materialized (select distinct x.s, x.k, x.p, o.q from (select distinct l.s, l.k, l.p from alike l where not l.whole and l.script = 'indian') x cross join lateral (select lower(normalize(x.s, NFC)) w) v
        join own_written o on coach_private.name_ended(case when coach_private.name_canon(v.w) = x.k then v.w else (coach_private.name_bases(array[v.w]))[1] end, o.q)),
      excused as materialized (select e.s, e.k, e.p from explained e where (select c.certain or cardinality(c.ask) > 0 from coach_private.name_check(e.q, array[coalesce(raw_v[array_position(raw_k, e.p)], e.p)], '{}') c)),
      found as (select distinct on (lower(normalize(l.s, NFC))) l.s, l.y from alike l$p$),
      ($p$        where not exists (select 1 from part q where q.own and case$p$, $p$        where not exists (select 1 from excused e where e.s = l.s and e.k = l.k and e.p = l.p) and not exists (select 1 from part q where q.own and case$p$),
      ($p$  ask := ask || coach_private.name_twins(said, others, owns);$p$, $p$  -- Each word once: two rules may ask about the same one.
  ask := array(select (array_agg(u.v order by u.i))[1] from unnest(ask || coach_private.names_classmate(said, others, owns) || coach_private.name_twins(said, others, owns)) with ordinality u(v, i) group by lower(normalize(u.v, NFC)) order by min(u.i));$p$)) v(was, becomes) loop
      if char_length(f) - char_length(replace(f, r.was, '')) <> char_length(r.was) then raise exception 'the piece is not there once: name_check, %', left(btrim(r.was), 40); end if;
      f := replace(f, r.was, r.becomes);
    end loop;
    execute f;
  end if;

  for r in select * from (values ('coach_private.name_ended(text, text)', 'f670b05a4408369b4a56f2492bfd753a'), ('coach_private.name_bases(text[])', '43d4f0a780410796786d1ccaf7e3941a'), ('coach_private.names_classmate(text, text[], text[])', '23d60a3a1c63cc8ded086515b97347a3'), ('coach_private.name_check(text, text[], text[])', '347ee155c7f752447f9e8d2beaffca10')) v(fn, after) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.fn);
    if now_is is distinct from r.after then wrong := concat_ws(', ', wrong, r.fn || ' ' || now_is); end if;
  end loop;
  if wrong is not null then raise exception 'not as tested: %', wrong; end if;
  notify pgrst, 'reload schema';
end $file$;
