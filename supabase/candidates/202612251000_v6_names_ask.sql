-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 and S2 (QA-DEF-13580 to 13583; ruling of P125, 24 Dec 2026, provisional; V6-R-24, V6-R-26, V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 18).
-- No word list is ever complete, so the rule has two levels. CERTAIN, the name itself, alone or with a known ending: refused as before (22023). LOOKS LIKE a child's name (begins with it, one name begins the other,
-- joined or split, spelled a little differently, in any Indian script): the coach is asked, and the text goes only when the coach has said of every such word that it is an ordinary word, for exactly this text. Else P0409, nothing sent.
-- 1. A Latin name with letters of another script written straight onto it is the name ("Rohanने", 13580). A word that is exactly the other child's name is never taken for the child's own, nor the other way round (13581).
-- 2. New public.v6_ordinary_words(text, words): the coach's answers, called just before sending. Kept in coach_private.name_answers for ten minutes, for this person and this text only, as hashes: no text, no word, no name.
--    An app that does not call it is refused; none is let through. It gives nobody a right to send: every check of the sending functions stays.
-- 3. New public.v6_words_to_ask(class, child, text) and public.v6_message_words_to_ask(link, text): the words of the coach's own text to ask about, for a screen that does not hold every child (an invited coach, the private conversation). Never a name
--    that is not in the text. Only for who may write to that class or in that conversation; `child` only when in that class.
-- 4. Where nobody can be asked a look-alike counts as a name: class names families read, the month card. The public page, the coach's own name and teaching plans are judged as before (text_names_child).
-- Every door is covered through the triggers that exist: class messages, notices, feedback, month card, private messages, saving a note. No refusal says a name. Same arguments and answers of every function the app calls.
-- One new table, no data changed. Safe to run again. Same rule as src/shared/childNames.ts; tests/names-ask-db.test.ts runs one corpus and random mixes through both.
-- Apply after 202612231998 (and 1999); after this file never run 1930, 1940, 1960, 1991, 1997 or 1998 again on their own. Rollback: run name_heard and text_names_child of 1998, name_tidy of 1997, and assert_note_names_no_other_child,
-- message_names_no_other and class_name_for_families of 1991 again; drop function public.v6_ordinary_words(text, text[]), public.v6_words_to_ask(uuid, uuid, text), public.v6_message_words_to_ask(uuid, text); drop table coach_private.name_answers.
do $$ begin
  if to_regprocedure('coach_private.name_form(text,text)') is null or to_regprocedure('coach_private.name_low_runs(text[])') is null or to_regprocedure('coach_private.staff_can_write_feedback(uuid,uuid)') is null then raise exception '202612251000: apply 202612231998 and 202612171200 first; nothing applied'; end if;
end $$;

-- As in 1997, and a space where a Latin word meets letters of another script. Same as tidy().
create or replace function coach_private.name_tidy(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(t, '[\u0001-\u0008\u000E-\u001F\u007F-\u0084\u0086-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\U000E0000-\U000E0FFF]', '', 'g'), '[\u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]', ' ', 'g'), '[A-Za-z\u00C0-\u024F\u1E00-\u1EFF][\u0300-\u036F]*(?=[\u0590-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF])|[\u0590-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF](?=[A-Za-z\u00C0-\u024F\u1E00-\u1EFF])', '\& ', 'g')
$$;
-- The text as it is read. Same as readable().
create or replace function coach_private.name_readable(said text) returns text language plpgsql immutable set search_path = '' as $$
declare t text;
begin
  -- The app's own opening of a notice, and the date as the app writes it ("Wed 5 May"): a child called May is not named by it.
  t := regexp_replace(coach_private.name_tidy(said), '^\s*(?:Class update|Holiday|Reminder):', '');
  t := regexp_replace(t, '\y(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),? ([0-9]{1,2}) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\y', '\1', 'g');
  t := regexp_replace(t, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi');
  -- What stands between two names that are two children ("Aarav, Dev"), not one ("Aarav Dev").
  t := regexp_replace(t, '[,;:!?()&/+|\n\r\u2022\u2013\u2014\u0964\u0965\uFF0C\u3002\u3001]|\s-\s|(?<=[^\s.][^\s.])\.(?=\s|$)', E' \x01\x01 ', 'g');
  return t;
end $$;
-- An ordinary word, alone or with an ending. Same as isOrdinary().
create or replace function coach_private.name_ordinary(word text) returns boolean language sql immutable set search_path = '' as $$
  select exists (select 1 from unnest(coach_private.ordinary_words()) o where starts_with(word, o) and (word = o or coach_private.name_joined_on(substr(word, char_length(o) + 1))))
$$;

-- `lvl` 1: the rule of 1998. 2: only the name itself, alone or with a known ending, and not when it can as well be the child's own.
create or replace function coach_private.name_heard(p text, words text[], capitals text[], theirs text[], lvl int) returns boolean language plpgsql immutable set search_path = '' as $$
declare w text; f int;
begin
  if p = any(coach_private.small_words()) then return p = any(words) and p = any(capitals); end if;
  if p ~ '[\u0900-\u109F\u1780-\u17FF]' then
    foreach w in array coalesce(words, '{}') loop
      if w !~ '[\u0900-\u109F\u1780-\u17FF]' then continue; end if;
      -- name_form answers 0 for these; asked here, a long text takes a quarter of the time.
      if left(case when left(w, 1) = E'\x02' then substr(w, 2) else w end, 1) <> left(p, 1) then continue; end if;
      if w = p then return true; end if;
      if w = any(theirs) then continue; end if;
      f := coach_private.name_form(w, p);
      if lvl = 2 then
        if f = 2 and not coach_private.name_ordinary(w) and not exists (select 1 from unnest(theirs) q where coach_private.name_form(w, q) = 2) then return true; end if;
        continue;
      end if;
      if f > 0 and not exists (select 1 from unnest(theirs) q where (char_length(q) >= char_length(p) and coach_private.name_form(w, q) >= f) or (p ~ '[\u0900-\u097F]' and coach_private.name_form(w, q) > f)) then return true; end if;
    end loop;
    return false;
  end if;
  return p = any(words) or (p || 's' = any(words) and p || 's' <> all(coach_private.small_words()));
end $$;
create or replace function coach_private.name_heard(p text, words text[], capitals text[], theirs text[]) returns boolean language sql immutable set search_path = '' as $$ select coach_private.name_heard(p, words, capitals, theirs, 1) $$;

-- The body of text_names_child (1998) with its level. Same as namesAt().
create or replace function coach_private.names_at(said text, children text[], own text, lvl int)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; t text; words text[]; alone text[]; capitals text[]; stands text[]; running text; glued text[]; low text[];
  names text[]; keys text[]; gone boolean[]; big text[]; big_words text[]; big_alone text[]; big_running text; heard text[]; dotted text[]; extra text[]; i int; parts text[]; whole text; own_words text[] := '{}'; own_parts text[] := '{}'; own_whole text := ''; p text;
begin
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(children), 0) = 0 then return false; end if;
  t := coach_private.name_readable(said);
  words := coach_private.name_words(t); running := ' ' || array_to_string(words, ' ') || ' ';
  capitals := array(select coach_private.name_key(w) from regexp_split_to_table(coach_private.fold_text(t), sep) w where w <> '' and coach_private.name_capital(w));
  stands := capitals || array(select coach_private.name_key(w) from regexp_split_to_table(coach_private.fold_text(t), sep) w where w <> '' and coach_private.name_caseless(w));
  own := coach_private.name_tidy(own);
  if coalesce(own, '') <> '' then
    own_words := coach_private.name_words(own); own_whole := ' ' || array_to_string(own_words, ' ') || ' ';
    own_parts := coach_private.name_parts(own_words, coach_private.name_shut(own) || coach_private.name_joins(own_words)); alone := coach_private.words_without_own(words, own_words);
  end if;
  dotted := coach_private.name_words(t, true); extra := array(select w from unnest(dotted) w where w <> all(words));
  big := array(select case when w = any(stands) or w ~ '[\u0900-\u109F\u1780-\u17FF]' then w else E'\x01\x01' end from unnest(words) with ordinality u(w, n) order by n);
  -- For children who have left: the words with a capital only, where the script has capitals.
  -- Side by side only in capitals ("Sai Ram", not "a good win"), and in an Indian script only words of three letters or more.
  glued := coach_private.name_glued(coach_private.name_runs(big, 3)); if lvl = 2 then glued := array(select w from unnest(glued) w where left(w, 1) <> E'\x02'); end if;
  big_words := coach_private.without_weekdays(big || extra || glued || coach_private.name_glued(coalesce((select array_agg(shut) from regexp_split_to_table(t, '\s+') w, unnest(coach_private.name_shut(w)) shut where coach_private.name_capital(w) or coach_private.name_caseless(w)), '{}')));
  big_running := ' ' || array_to_string(big, ' ') || ' ';
  big_alone := array(select case when w = any(stands) or w ~ '[\u0900-\u109F\u1780-\u17FF]' then w else E'\x01\x01' end from unnest(alone) w);
  low := case when lvl = 1 then coach_private.name_low_runs(words) else '{}' end;
  words := coach_private.without_weekdays(words || dotted || coach_private.name_glued(coach_private.name_shut(t)) || glued || low); alone := coach_private.without_weekdays(alone); big_alone := coach_private.without_weekdays(big_alone);
  -- Plain names in one pass, one per line: the key works letter by letter, so this gives the same keys as one call per name, many times faster.
  gone := array(select left(coalesce(n, ''), 1) = E'\x02' from unnest(children) with ordinality u(n, o) order by o);
  names := array(select regexp_replace(coach_private.name_tidy(coalesce(n, '')), '[\n\r]+', ' ', 'g') from unnest(children) with ordinality u(n, o) order by o);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when n ~ '[^ -~]' then '' else n end from unnest(names) with ordinality u(n, o) order by o), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end; whole := ' ' || array_to_string(parts, ' ') || ' ';
    -- The whole name of a child who shares a first name with this one: "Mira K" in a note for Mira S.
    if cardinality(parts) > 1 and strpos(case when gone[i] then big_running else running end, whole) > 0 and strpos(own_whole, whole) = 0 then return true; end if;
    if cardinality(parts) > 1 then parts := coach_private.name_parts(parts, case when names[i] ~ '[-''\u2019]' then coach_private.name_shut(names[i]) else '{}' end || coach_private.name_joins(parts)); else parts := coach_private.name_parts(parts); end if;
    heard := case when gone[i] then big_words else words end;
    -- Another child's first name that is this child's last name: "Dev helped Aarav" in a note for Aarav Dev.
    if parts[1] = any(own_parts) and parts[1] <> own_parts[1] and coach_private.name_heard(parts[1], case when gone[i] then big_alone else alone end, capitals, '{}', lvl) then return true; end if;
    foreach p in array parts loop
      if p <> all(own_parts) and coach_private.name_heard(p, heard, capitals, own_parts, lvl) then return true; end if;
    end loop;
  end loop;
  return false;
end $$;
create or replace function coach_private.text_names_child(said text, children text[], own text default null) returns boolean language sql immutable set search_path = '' as $$ select coach_private.names_at(said, children, own, 1) $$;

-- How a word sounds, written one way; all Indian scripts read as one. Same as soundOf(); the two strings are SOUNDS_FROM and SOUNDS_TO.
create or replace function coach_private.name_sound(w text) returns text language plpgsql immutable set search_path = '' as $$
begin
  if w !~ '[\u0900-\u109F\u1780-\u17FF]' then
    w := regexp_replace(replace(replace(replace(w, 'ph', 'f'), 'ck', 'k'), 'x', 'ks'), '([bdgjkst])h', '\1', 'g');
    return regexp_replace(regexp_replace(replace(regexp_replace(replace(w, 'ee', 'i'), 'oo|ou', 'u', 'g'), 'w', 'v'), '([^0-9])\1+', '\1', 'g'), 'y$', 'i');
  end if;
  if w ~ '[\u0980-\u0D7F]' then
    w := (select string_agg(case when c not in (U&'\09F0', U&'\09F1') and ascii(c) between 2432 and 3455 then chr(2304 + ascii(c) % 128) else c end, '' order by o) from regexp_split_to_table(w, '') with ordinality u(c, o));
  end if;
  w := translate(w, $from$ीूईऊॆऎॊऒॅऍॉऑैौऐऔँंशषणऩऱळऴ॰ৰৱ$from$, $to$िुइउेएोओेएोओेोएओंंससननरललंरव$to$);
  w := replace(replace(regexp_replace(regexp_replace(w, '[\u093C\u093D\u0903\u0971]', '', 'g'), 'म्$', 'ं'), 'ृ', '्रि'), 'ऋ', 'रि');
  return regexp_replace(regexp_replace(regexp_replace(w, '[ङञणनऩम]्(?=[क-ह])', 'ं', 'g'), '([क-ह])्\1', '\1', 'g'), '्$', '');
end $$;
-- Same as looksLike(). `a`, `b`: how the word and the part of a name sound.
create or replace function coach_private.name_looks(k text, a text, big boolean, p text, b text, is_first boolean, whole boolean) returns boolean language plpgsql immutable set search_path = '' as $$
declare indian boolean := p ~ '[\u0900-\u109F\u1780-\u17FF]'; n int := char_length(b); f int; vowel text := '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]';
begin
  if indian <> (k ~ '[\u0900-\u109F\u1780-\u17FF]') then return false; end if;
  if whole then return k = p or (indian and coach_private.name_form(E'\x02' || k, p) = 2) or (a = b and n >= 3); end if;
  if indian then
    f := coach_private.name_form(k, p);
    if coach_private.name_ordinary(k) then return k <> p and f = 2; end if;
    return f = 2 or (n >= 3 and starts_with(a, left(b, -1)) and case when n >= 4 then right(b, 1) ~ vowel and substr(a, n, 1) ~ vowel else right(b, 1) = 'ा' and substr(a, 3, 1) = 'े' end) or (n >= 2 and starts_with(a, case when n >= 4 then regexp_replace(b, 'ं$', '') else b end));
  end if;
  if p ~ '[^\u0001-\u024F]' then return case when p ~ '[\u0E00-\u0EFF\u3040-\u30FF\u3400-\u9FFF]' then strpos(k, p) > 0 else starts_with(k, p) end; end if;
  return (starts_with(k, p) and (big or char_length(p) >= case when is_first then 3 else 4 end)) or (n >= 4 and starts_with(a, b));
end $$;

-- The letter a word begins with as it sounds, and the children one of whose names begins like a word of the text. Every way a name is found starts at the first letter of one of its parts, so nobody else can be meant;
-- reading all the parts of 500 names is the slow part. A name with letters of a script that is not Latin or Indian always stays.
create or replace function coach_private.name_first(k text) returns text language sql immutable set search_path = '' as $$
  select case when k ~ '^[ऀ-႟ក-៿]' then left(coach_private.name_sound(left(coach_private.name_canon(left(normalize(k, NFC), 2)), 1)), 1) else translate(left(k, 1), 'wxf', 'vkp') end
$$;
create or replace function coach_private.name_near(others text[], word_keys text[]) returns text[] language sql immutable set search_path = '' as $$
  with said as materialized (select coalesce(array_agg(distinct coach_private.name_first(k)), '{}') l from unnest(word_keys) k where k <> ''),
    given as materialized (select n, o, lower(coach_private.name_tidy(n)) t from unnest(others) with ordinality u(n, o))
  select coalesce(array_agg(g.n order by g.o), '{}') from given g, said where g.t ~ '[^ -~ऀ-෿]' or exists (select 1 from regexp_split_to_table(g.t, '[' || coach_private.name_separators() || ']+') w where w <> '' and coach_private.name_first(w) = any(said.l))
$$;

-- What stands in a text for families: `certain`, a child is named; `ask`, words of the text, as written, that may be a child's name. `owns`: the names of the family's own children. Same as namesIn().
create or replace function coach_private.name_check(said text, others text[], owns text[] default '{}', out certain boolean, out ask text[]) returns record language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; t text; o text; w text; i int; j int; n int; mine text[] := '{}'; own_words text[]; clean text; small text[] := coach_private.small_words(); plain text[] := coach_private.plain_english(); days text[] := coach_private.name_weekdays();
  names text[]; keys text[]; gone boolean[]; parts text[]; part_p text[] := '{}'; part_gone boolean[] := '{}'; part_first boolean[] := '{}';
  shows text[]; word_keys text[]; bigs boolean[]; fits boolean[]; folded text[]; run_key text; run_show text; run_big boolean; c_show text[] := '{}'; c_key text[] := '{}'; c_big boolean[] := '{}'; c_whole boolean[] := '{}';
begin
  certain := false; ask := '{}'; owns := coalesce(owns, '{}');
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(others), 0) = 0 then return; end if;
  -- The words of the text as written, each with its key. A word that marks where one child ends and another begins has none.
  t := coach_private.name_readable(said); shows := array_remove(regexp_split_to_array(t, sep), ''); n := coalesce(cardinality(shows), 0);
  if n = 0 then return; end if;
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when x ~ indian or strpos(x, E'\x01') > 0 then '' else x end from unnest(shows) with ordinality u(x, y) order by y), E'\n')), E'\n');
  word_keys := array(select case when strpos(x, E'\x01') > 0 then '' when x ~ indian then coach_private.name_canon(lower(normalize(x, NFC))) else regexp_replace(coalesce(keys[y], ''), sep, '', 'g') end from unnest(shows) with ordinality u(x, y) order by y);
  others := coach_private.name_near(others, word_keys); if cardinality(others) = 0 then return; end if;
  -- What the wider rule does not hear is not certain either; that is most texts, and one reading of the names. A family with several children: whichever of them it is read for.
  if coach_private.names_beyond(said, others, owns) then
    if cardinality(owns) < 2 then certain := coach_private.names_at(said, others, owns[1], 2);
    else certain := exists (select 1 from unnest(others) c where not exists (select 1 from unnest(owns) x where not coach_private.names_at(said, array[c], x, 2))); end if;
  end if;
  if certain then return; end if;
  foreach o in array owns loop clean := coach_private.name_tidy(o); own_words := coach_private.name_words(clean); mine := mine || coach_private.name_parts(own_words, coach_private.name_shut(clean) || coach_private.name_joins(own_words)); end loop;
  -- The parts of every name, as names_at reads them.
  gone := array(select left(coalesce(x, ''), 1) = E'\x02' from unnest(others) with ordinality u(x, y) order by y);
  names := array(select regexp_replace(coach_private.name_tidy(coalesce(x, '')), '[\n\r]+', ' ', 'g') from unnest(others) with ordinality u(x, y) order by y);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when x ~ '[^ -~]' then '' else x end from unnest(names) with ordinality u(x, y) order by y), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end;
    parts := coach_private.name_parts(parts, case when names[i] ~ '[-''\u2019]' then coach_private.name_shut(names[i]) else '{}' end || case when cardinality(parts) > 1 then coach_private.name_joins(parts) else '{}' end);
    part_p := part_p || parts; part_gone := part_gone || array_fill(gone[i], array[cardinality(parts)]); part_first := part_first || array(select x = parts[1] from unnest(parts) with ordinality u(x, y) order by y);
  end loop;
  folded := string_to_array(coach_private.fold_text(array_to_string(shows, E'\n')), E'\n');
  bigs := array(select x ~ indian or coach_private.name_capital(coalesce(folded[y], '')) or coach_private.name_caseless(coalesce(folded[y], '')) from unnest(word_keys) with ordinality u(x, y) order by y);
  fits := array(select char_length(x) >= 2 and x !~ '^[0-9]+$' and x <> all(small) and x <> all(coach_private.name_endings()) from unnest(word_keys) with ordinality u(x, y) order by y);
  for i in 1 .. n loop
    w := word_keys[i]; continue when w = '';
    if char_length(w) >= 2 and w !~ '^[0-9]+$' and w <> all(small) and not (case when w ~ indian then exists (select 1 from unnest(days) d where starts_with(w, d)) else w = any(plain) end) then
      c_show := c_show || shows[i]; c_key := c_key || w; c_big := c_big || bigs[i]; c_whole := c_whole || false; end if;
    -- Side by side, two or three words that make one ("यश राज").
    run_key := w; run_show := shows[i]; run_big := bigs[i];
    for j in i + 1 .. least(i + 2, n) loop
      exit when not fits[j] or not (case when j = i + 1 then fits[i] else run_key <> all(small) and run_key <> all(coach_private.name_endings()) and run_key !~ '^[0-9]+$' end);
      run_key := run_key || word_keys[j]; run_show := run_show || ' ' || shows[j]; run_big := run_big and bigs[j];
      if not (j = i + 1 and w = any(plain) and word_keys[j] = any(plain)) then c_show := c_show || run_show; c_key := c_key || run_key; c_big := c_big || run_big; c_whole := c_whole || true; end if;
    end loop;
  end loop;
  ask := array(
    with part as materialized (select x.p, coach_private.name_sound(x.p) b, x.gone, x.is_first from (select u.p, bool_and(u.g) gone, bool_or(u.f) is_first from unnest(part_p, part_gone, part_first) u(p, g, f) where u.p <> all(mine) and u.p <> all(small) group by u.p) x),
      said_words as materialized (select u.s, u.k, u.big, u.whole, u.y, coach_private.name_sound(u.k) a from unnest(c_show, c_key, c_big, c_whole) with ordinality u(s, k, big, whole, y)
        where not exists (select 1 from unnest(mine) q where u.k = q or u.k = q || 's')),
      -- Cheap first: a word and a name that begin alike, or a script without spaces.
      alike as materialized (select s.s, s.k, s.a, s.big, s.whole, s.y, part.p, part.b, part.is_first from said_words s join part on left(s.k, 2) = left(part.p, 2) or left(s.a, 2) = left(part.b, 2) or strpos(s.k, part.p) > 0 where (not part.gone or s.big)),
      found as (select distinct on (lower(normalize(l.s, NFC))) l.s, l.y from alike l where coach_private.name_looks(l.k, l.a, l.big, l.p, l.b, l.is_first, l.whole)
          -- The child's own name with a known ending is theirs, unless that is as well the other child's with one.
          and not exists (select 1 from unnest(mine) q where case when q ~ indian then l.p ~ indian and coach_private.name_form(l.k, q) = 2 and coach_private.name_form(l.k, l.p) < 2 and substr(l.k, char_length(q) + 1, 1) <> 'ं'
              and (l.p ~ '[ऀ-ॿ]' or char_length(l.p) <= char_length(q) or not starts_with(l.a, l.b))
            else char_length(q) > char_length(l.p) and starts_with(l.k, q) and starts_with(q, l.p) end)
        order by lower(normalize(l.s, NFC)), l.y)
    select f.s from found f order by f.y);
end $$;

-- The coach's answers, for one text and ten minutes: the app sends them just before the text itself. Only hashes are kept.
create table if not exists coach_private.name_answers (user_id uuid not null references auth.users(id) on delete cascade, text_hash text not null, word_hashes text[] not null, answered_at timestamptz not null default now(), primary key (user_id, text_hash));
alter table coach_private.name_answers enable row level security;
revoke all on coach_private.name_answers from public, anon, authenticated;
create or replace function coach_private.name_text_hash(said text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(regexp_replace(coalesce(said, ''), '^\s+|\s+$', '', 'g'), 'UTF8')), 'hex') $$;
create or replace function coach_private.name_word_hash(text_hash text, word text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(text_hash || '|' || lower(normalize(btrim(word), NFC)), 'UTF8')), 'hex') $$;

create or replace function public.v6_ordinary_words(said text, words text[]) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); h text := coach_private.name_text_hash(said);
begin
  if me is null or not coach_private.caller_email_verified() then raise exception 'Sign in required' using errcode = '42501'; end if;
  if coalesce(btrim(said), '') = '' or char_length(said) > 20000 or words is null or cardinality(words) not between 1 and 200 or array_position(words, null) is not null or exists (select 1 from unnest(words) w where char_length(w) not between 1 and 200) then raise exception 'Check the words' using errcode = '22023'; end if;
  delete from coach_private.name_answers a where a.user_id = me and a.answered_at < now() - interval '10 minutes';
  if (select count(*) from coach_private.name_answers a where a.user_id = me) >= 500 then raise exception 'Too many messages' using errcode = '22023'; end if;
  insert into coach_private.name_answers(user_id, text_hash, word_hashes) values (me, h, array(select distinct coach_private.name_word_hash(h, w) from unnest(words) w))
    on conflict (user_id, text_hash) do update set word_hashes = excluded.word_hashes, answered_at = now();
end $$;
revoke all on function public.v6_ordinary_words(text, text[]) from public, anon;
grant execute on function public.v6_ordinary_words(text, text[]) to authenticated;

-- Refuses a text that names a child, and one with a word that looks like a name unless this person said just now, of exactly `whole_text`, that it is an ordinary word.
create or replace function coach_private.assert_names(said text, others text[], owns text[], whole_text text, named text, unanswered text) returns void language plpgsql stable security definer set search_path = '' as $$
declare found record; h text;
begin
  select * into found from coach_private.name_check(said, others, owns);
  if found.certain then raise exception '%', named using errcode = '22023'; end if;
  if cardinality(found.ask) = 0 then return; end if;
  h := coach_private.name_text_hash(whole_text);
  if not exists (select 1 from coach_private.name_answers a where a.user_id = auth.uid() and a.text_hash = h and a.answered_at > now() - interval '10 minutes'
    and array(select coach_private.name_word_hash(h, w) from unnest(found.ask) w) <@ a.word_hashes) then raise exception '%', unanswered using errcode = 'P0409'; end if;
end $$;

-- 202612231991: a class message, a note, feedback and the month card
create or replace function coach_private.assert_note_names_no_other_child(target_academy uuid, audience_kind text, recipients uuid[], note_text text)
returns void language plpgsql stable security definer set search_path = '' as $$
declare others text[]; own text;
begin
  others := coach_private.child_names(target_academy, case when audience_kind = 'batch' then '{}' else recipients end);
  if audience_kind <> 'batch' and cardinality(recipients) = 1 then select s.name into own from public.students s where s.id = recipients[1] and s.academy_id = target_academy; end if;
  perform coach_private.assert_names(note_text, others, array_remove(array[own], null), note_text,
    case when audience_kind = 'batch' then 'A message to a class cannot name a child. Take the name out.' else 'This note names another child. Take that name out. Nicknames are not detected, so please check.' end,
    'A word may be a child''s name. Say whether it is, or use another word.');
end $$;

-- 202612231991: the private conversation. The children this message may not name, and the ones it may.
create or replace function coach_private.message_children(target_link uuid, out others text[], out owns text[]) returns record language plpgsql stable security definer set search_path = '' as $$
declare link public.parent_coach_links; theirs uuid[];
begin
  select * into link from public.parent_coach_links where id = target_link;
  theirs := array(select l.student_id from public.parent_coach_links l where l.academy_id = link.academy_id and l.parent_user_id = link.parent_user_id and l.active) || link.student_id;
  others := coach_private.child_names(link.academy_id, theirs);
  owns := array(select s.name from public.students s where s.id = any(theirs) order by s.id);
end $$;
-- A check-in starts with the academy's own name on a line of its own.
create or replace function coach_private.message_words(target_link uuid, body text) returns text language sql stable security definer set search_path = '' as $$
  select case when starts_with(body, a.name || E'\n') then substr(body, char_length(a.name) + 1) else body end from public.parent_coach_links l join public.academies a on a.id = l.academy_id where l.id = target_link
$$;
create or replace function coach_private.message_names_no_other() returns trigger language plpgsql security definer set search_path = '' as $$
declare kids record;
begin
  if new.sender <> 'coach' then return new; end if;
  select * into kids from coach_private.message_children(new.link_id);
  -- An earlier app knows this refusal by its first words.
  perform coach_private.assert_names(coach_private.message_words(new.link_id, new.body), kids.others, kids.owns, new.body, 'This message names another child. Take that name out. Nicknames are not detected, so please check.',
    'This message names another child, or a word in it may be a child''s name. Say whether it is, or use another word.');
  return new;
end $$;
create or replace function public.v6_message_words_to_ask(target_link uuid, said text) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare kids record; found record;
begin
  if auth.uid() is null or coach_private.message_side(target_link) is distinct from 'coach' then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(coalesce(said, '')) > 1000 then raise exception 'Message must be 1 to 1000 characters' using errcode = '22023'; end if;
  select * into kids from coach_private.message_children(target_link);
  select * into found from coach_private.name_check(coach_private.message_words(target_link, btrim(said)), kids.others, kids.owns);
  return found.ask;
end $$;
revoke all on function public.v6_message_words_to_ask(uuid, text) from public, anon;
grant execute on function public.v6_message_words_to_ask(uuid, text) to authenticated;

create or replace function public.v6_words_to_ask(target_batch uuid, target_student uuid, said text) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare home uuid; own text; found record;
begin
  select b.academy_id into home from public.batches b where b.id = target_batch and (coach_private.owns_academy(b.academy_id) or coach_private.staff_can_write_feedback(b.academy_id, b.id));
  if auth.uid() is null or home is null then raise exception 'Not available' using errcode = '42501'; end if;
  if char_length(coalesce(said, '')) > 10000 then raise exception 'Check the words' using errcode = '22023'; end if;
  if target_student is not null then
    select s.name into own from public.students s where s.id = target_student and s.academy_id = home and exists (select 1 from public.enrolments e where e.student_id = s.id and e.batch_id = target_batch);
    if own is null then raise exception 'Not available' using errcode = '42501'; end if;
  end if;
  select * into found from coach_private.name_check(said, coach_private.child_names(home, array_remove(array[target_student], null)), array_remove(array[own], null));
  return found.ask;
end $$;
revoke all on function public.v6_words_to_ask(uuid, uuid, text) from public, anon;
grant execute on function public.v6_words_to_ask(uuid, uuid, text) to authenticated;

-- 202612231991: nobody can be asked here, so a word that looks like a name counts as one
create or replace function coach_private.class_name_for_families(target_academy uuid, class_name text) returns text language sql stable security definer set search_path = '' as $$
  select case when n.certain or cardinality(n.ask) > 0 then 'Your class' else class_name end from coach_private.name_check(class_name, coach_private.child_names(target_academy)) n
$$;

revoke all on function coach_private.name_first(text), coach_private.name_near(text[], text[]), coach_private.name_readable(text), coach_private.name_ordinary(text), coach_private.name_heard(text, text[], text[], text[], int), coach_private.names_at(text, text[], text, int), coach_private.name_sound(text), coach_private.name_looks(text, text, boolean, text, text, boolean, boolean),
  coach_private.name_check(text, text[], text[]), coach_private.name_text_hash(text), coach_private.name_word_hash(text, text), coach_private.assert_names(text, text[], text[], text, text, text), coach_private.message_children(uuid), coach_private.message_words(uuid, text) from public, anon, authenticated;
notify pgrst, 'reload schema';
