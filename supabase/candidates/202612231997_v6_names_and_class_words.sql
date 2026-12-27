-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 (P280's second look at QA-DEF-13511; rulings of P125, 24 Dec 2026, provisional; V6-R-26, AGENTS.md A8).
-- 1. Guests: a class on the public page keeps its name only when every word of it is a class word (level, day, time, age, number, subject or course) and none is a word of a child's name, else it reads "Class group";
--    so no spelling can get through, and the whole rule for names no longer runs over the list of children for it. The coach's own screens keep the name; the coach's preview of the page shows what guests read.
-- 2. Families: the normal ways to write one name are one name: a short or long i and u, the dot under a letter, the nasal sign, a Malayalam last letter, and with or without its space, hyphen or apostrophe (side by side only with capitals, or in
--    an Indian script exactly). Marathi सीता, सीतेने; endings of Gujarati, Bengali, Punjabi and Odia; a day of the week is no child; marks nobody sees and odd spaces do not hide a name.
-- 3. A child who has left is named only by a word with a capital, in scripts that have capitals, so that "a joy to teach" can be written. In a script without capitals the word counts as it stands. child_names marks such a name with chr(2) in front; text_names_child and names_beyond read the mark.
-- Same rule as src/shared/childNames.ts and src/shared/classWords.ts; tests/v6-names-2-db.test.ts runs one corpus through both. Same arguments, answers and grants. No data changed. Safe to run again.
-- Apply after 202612231991. Rollback: run name_endings, name_written, name_words and text_names_child of 202612231930, names_beyond of 202612231940 and child_names, page_timings, get_shared_page_batches and v6_page_extra of 202612231991 again.
do $$ begin
  if to_regprocedure('coach_private.child_names(uuid,uuid[])') is null or to_regprocedure('coach_private.clean_texts(text[],text[])') is null then raise exception '202612231997: apply 202612231991 first; nothing applied'; end if;
end $$;

-- One form for the spellings that vary in Indian scripts: a long i or u for a short one, no dot under a letter, one nasal sign, and a Malayalam last letter as it stands before an ending. Must equal canon() in src/shared/childNames.ts.
create or replace function coach_private.name_canon(w text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(regexp_replace(translate(replace(replace(replace(replace(replace(replace(w, 'ൺ', 'ണ്'), 'ൻ', 'ന്'), 'ർ', 'ര്'), 'ൽ', 'ല്'), 'ൾ', 'ള്'), 'ൿ', 'ക്'), 'ऩऱऴ', 'नरळ'), '[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]', '', 'g'),
    'िुিুਿੁિુିୁ', 'ीूীূੀੂીૂୀୂ'), 'ँ|[ङञणनम]्(?=[क-ह])', 'ं', 'g')
$$;

-- Without the marks nobody sees, and with one kind of space. Same as tidy().
create or replace function coach_private.name_tidy(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(t, '[\u0001-\u0008\u000E-\u001F\u007F-\u0084\u0086-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\U000E0000-\U000E0FFF]', '', 'g'), '[\u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]', ' ', 'g')
$$;
-- Both lists are made from src/shared/childNames.ts (ENDINGS, WEEKDAYS); do not edit here.
create or replace function coach_private.name_endings() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($endings$ने को का की के से में पर ला चा ची चे च्या नी जी ને ના ની નો નૂં નાં માં થી પર એ কে ের তে ਨੂੰ ਨੇ ਦਾ ਦੇ ਦੀ ਦੀਆਂ ਤੋਂ ਨਾਲ କୂ ର ଙ୍କ ଙ୍କୂ ଙ୍କର ରେ$endings$, ' ') $$;
create or replace function coach_private.name_weekdays() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($days$सोमवार मंगलवार मंगळवार बूधवार गूरूवार बृहस्पतीवार वीरवार शूक्रवार शनीवार रवीवार इतवार सोमबार मंगलबार बूधबार बीहीबार शूक्रबार शनीबार आइतबार સોમવાર મંગળવાર બૂધવાર ગૂરૂવાર શૂક્રવાર શનીવાર રવીવાર সোমবার মঙ্গলবার বূধবার বৃহস্পতীবার শূক্রবার শনীবার রবীবার সোমবাৰ মঙলবাৰ মঙ্গলবাৰ বূধবাৰ বৃহস্পতীবাৰ শূক্ৰবাৰ শনীবাৰ দেওবাৰ ৰবীবাৰ ਸੋਮਵਾਰ ਮੰਗਲਵਾਰ ਬੂੱਧਵਾਰ ਬੂਧਵਾਰ ਵੀਰਵਾਰ ਸੂੱਕਰਵਾਰ ਸਨੀਵਾਰ ਸਨੀੱਚਰਵਾਰ ਐਤਵਾਰ ସୋମବାର ମଙ୍ଗଳବାର ବୂଧବାର ଗୂରୂବାର ଶୂକ୍ରବାର ଶନୀବାର ରବୀବାର திங்கட்கிழமை திங்கள்கிழமை செவ்வாய்க்கிழமை புதன்கிழமை வியாழக்கிழமை வெள்ளிக்கிழமை சனிக்கிழமை ஞாயிற்றுக்கிழமை సోమవార మంగళవార బుధవార గురువార శుక్రవార శనివార ఆదివార రవివార ಸೋಮವಾರ ಮಂಗಳವಾರ ಬುಧವಾರ ಗುರುವಾರ ಶುಕ್ರವಾರ ಶನಿವಾರ ಭಾನುವಾರ ರವಿವಾರ തിങ്കളാഴ് ചൊവ്വാഴ് ബുധനാഴ് വ്യാഴാഴ് വെള്ളിയാഴ് ശനിയാഴ് ഞായറാഴ്$days$, ' ') $$;
-- A day of the week is no child (रविवार, रवि). Indian scripts only.
create or replace function coach_private.without_weekdays(words text[]) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(w order by o), '{}') from unnest(words) with ordinality u(w, o) where w !~ '[\u0900-\u109F\u1780-\u17FF]' or not exists (select 1 from unnest(coach_private.name_weekdays()) d where starts_with(w, d))
$$;
-- chr(2) in front of a word of an Indian script that only stands side by side in the text (दिन कर): there only the whole name or a listed ending counts.
create or replace function coach_private.name_glued(words text[]) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(case when w ~ '[\u0900-\u109F\u1780-\u17FF]' then E'\x02' || w else w end order by o), '{}') from unnest(words) with ordinality u(w, o)
$$;
-- Letters that have capitals; in any other script a word counts as it stands. Same as CASED, capital() and caseless().
create or replace function coach_private.name_caseless(w text) returns boolean language sql immutable set search_path = '' as $$ select w !~ '[A-Za-z\u00C0-\u02AF\u0370-\u03FF\u0400-\u052F\u0531-\u0587\u10A0-\u10CF\u13A0-\u13FD\u1C80-\u1CBF\u1D00-\u1DBF\u1E00-\u1FFF\u2C00-\u2D2F\uA640-\uA7FF\uAB30-\uABBF\uFB00-\uFB17]' and w ~ '[^0-9]' $$;
create or replace function coach_private.name_capital(w text) returns boolean language sql immutable set search_path = '' as $$
  select left(s, 1) <> lower(left(s, 1)) from (select regexp_replace(w, '^[' || coach_private.name_separators() || ']+', '') s) x
$$;

-- Words side by side that make one ("Sai Ram", Sairam), two or three of them. `shortest`: letters each must have in an Indian script; two in any other. Never across what stands between two children (chr 1), never with a number, a small word or an ending. Same as runsOf().
create or replace function coach_private.name_runs(words text[], shortest int) returns text[] language plpgsql immutable set search_path = '' as $$
declare fits boolean[]; result text[] := '{}'; n int := coalesce(cardinality(words), 0);
begin
  fits := array(select char_length(w) >= case when w ~ '[\u0900-\u109F\u1780-\u17FF]' then shortest else 2 end and strpos(w, E'\x01') = 0 and w !~ '^[0-9]+$' and w <> all(coach_private.small_words()) and w <> all(coach_private.name_endings()) from unnest(words) with ordinality u(w, o) order by o);
  for i in 1 .. n - 1 loop
    if fits[i] and fits[i + 1] then
      result := result || (words[i] || words[i + 1]);
      if i + 2 <= n and fits[i + 2] then result := result || (words[i] || words[i + 1] || words[i + 2]); end if;
    end if;
  end loop;
  return result;
end $$;
-- The parts of a child's own name, joined the same way, without the words that say which class.
create or replace function coach_private.name_joins(words text[]) returns text[] language sql immutable set search_path = '' as $$
  select coach_private.name_runs(array(select w from unnest(words) with ordinality u(w, o) where w not in ('class', 'batch', 'group', 'new') order by o), 2)
$$;
-- "Anne-Marie" and "D'Souza" closed up: Annemarie, DSouza. Same as closedUp().
create or replace function coach_private.name_shut(t text) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(p), '{}') from regexp_split_to_table(coalesce(t, ''), '\s+') w, unnest(coach_private.name_words(regexp_replace(w, '[-''\u2019]', '', 'g'))) p where w ~ '[^-''\u2019][-''\u2019][^-''\u2019]'
$$;
revoke all on function coach_private.name_canon(text), coach_private.name_tidy(text), coach_private.name_endings(), coach_private.name_weekdays(), coach_private.without_weekdays(text[]), coach_private.name_glued(text[]), coach_private.name_caseless(text), coach_private.name_capital(text), coach_private.name_runs(text[], int), coach_private.name_joins(text[]), coach_private.name_shut(text) from public, anon, authenticated;

create or replace function coach_private.name_written(word text, name text) returns boolean language plpgsql immutable set search_path = '' as $$
declare stem text; rest text; endings text[]; glued boolean := left(word, 1) = E'\x02';
begin
  if glued then word := substr(word, 2); end if;
  if word = name then return true; end if;
  if left(word, 1) <> left(name, 1) or (char_length(name) > 2 and left(word, 2) <> left(name, 2) and name !~ '^.ा$') then return false; end if;
  endings := coach_private.name_endings();
  -- Marathi: सीता, सीतेने.
  if name ~ '[\u0900-\u097F]ा$' and starts_with(word, left(name, -1) || 'े') and substr(word, char_length(name) + 1) = any(endings) then return true; end if;
  foreach stem in array array[name, regexp_replace(name, '[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$', ''),
    regexp_replace(regexp_replace(regexp_replace(name, 'ം$', 'മ'), 'ం$', 'మ'), 'ಂ$', 'ಮ')] loop
    if not starts_with(word, stem) or word = stem then continue; end if;
    rest := substr(word, char_length(stem) + 1);
    if rest = any(endings) or (left(rest, 1) = 'ा' and substr(rest, 2) = any(endings)) then return true; end if;
    if not glued and char_length(stem) >= 3 and rest !~ '^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962\u0963\u0A01-\u0A03\u0A3C-\u0A51\u0A70\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0ACD\u0AE2\u0AE3]' then return true; end if;
  end loop;
  return false;
end $$;

create or replace function coach_private.name_words(t text, joined boolean default false) returns text[] language plpgsql immutable set search_path = '' as $$
declare
  s text := coach_private.name_separators(); one text := '[^' || s || ']'; gap text := '[-._' || U&'\00B7' || '[:space:]]+'; written text := '[^' || s || ']*[\u0900-\u109F\u1780-\u17FF][^' || s || ']*';
  raw text := lower(normalize(regexp_replace(coalesce(t, ''), '[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]', '', 'g'), NFC)); found text[]; chunks text[]; k text; c text; m text; result text[] := '{}'; extra text[] := '{}';
begin
  found := array(select x[1] from regexp_matches(raw, '(' || written || ')', 'g') x); chunks := regexp_split_to_array(raw, written);
  for i in 1 .. cardinality(chunks) loop
    if chunks[i] ~ '[^[:space:]]' then
      k := coach_private.name_key(chunks[i]); result := result || array_remove(regexp_split_to_array(k, '[' || s || ']+'), '');
      if joined then
        c := k;
        for m in select x[1] from regexp_matches(k, '((?<!' || one || ')' || one || '(?:' || gap || one || '(?!' || one || ')){2,})', 'g') x loop c := replace(c, m, regexp_replace(m, gap, '', 'g')); end loop;
        if c <> k then extra := extra || array_remove(regexp_split_to_array(c, '[' || s || ']+'), ''); end if;
      end if;
    end if;
    if i <= cardinality(found) then result := result || coach_private.name_canon(found[i]); end if;
  end loop;
  if joined then return extra; end if;
  return result;
end $$;

-- `children`: a name that starts with chr(2) is a child who has left; there only a word with a capital counts, in scripts that have capitals (P125, provisional).
create or replace function coach_private.text_names_child(said text, children text[], own text default null)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; t text; words text[]; alone text[]; capitals text[]; stands text[]; running text; glued text[];
  names text[]; keys text[]; gone boolean[]; big text[]; big_words text[]; big_alone text[]; big_running text; heard text[]; dotted text[]; extra text[]; i int; parts text[]; whole text; own_words text[] := '{}'; own_parts text[] := '{}'; own_whole text := ''; p text;
begin
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(children), 0) = 0 then return false; end if;
  -- The app's own opening of a notice, and the date as the app writes it ("Wed 5 May"): a child called May is not named by it.
  t := regexp_replace(coach_private.name_tidy(said), '^\s*(?:Class update|Holiday|Reminder):', '');
  t := regexp_replace(t, '\y(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),? ([0-9]{1,2}) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\y', '\1', 'g');
  t := regexp_replace(t, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi');
  -- What stands between two names that are two children ("Aarav, Dev"), not one ("Aarav Dev").
  t := regexp_replace(t, '[,;:!?()&/+|\n\r\u2022\u2013\u2014\u0964\u0965\uFF0C\u3002\u3001]|\s-\s|(?<=[^\s.][^\s.])\.(?=\s|$)', E' \x01\x01 ', 'g');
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
  glued := coach_private.name_glued(coach_private.name_runs(big, 3));
  big_words := coach_private.without_weekdays(big || extra || glued || coach_private.name_glued(coalesce((select array_agg(shut) from regexp_split_to_table(t, '\s+') w, unnest(coach_private.name_shut(w)) shut where coach_private.name_capital(w) or coach_private.name_caseless(w)), '{}')));
  big_running := ' ' || array_to_string(big, ' ') || ' ';
  big_alone := array(select case when w = any(stands) or w ~ '[\u0900-\u109F\u1780-\u17FF]' then w else E'\x01\x01' end from unnest(alone) w);
  words := coach_private.without_weekdays(words || dotted || coach_private.name_glued(coach_private.name_shut(t)) || glued); alone := coach_private.without_weekdays(alone); big_alone := coach_private.without_weekdays(big_alone);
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
    if parts[1] = any(own_parts) and parts[1] <> own_parts[1] and coach_private.name_heard(parts[1], case when gone[i] then big_alone else alone end, capitals, '{}') then return true; end if;
    foreach p in array parts loop
      if p <> all(own_parts) and coach_private.name_heard(p, heard, capitals, own_parts) then return true; end if;
    end loop;
  end loop;
  return false;
end $$;

create or replace function coach_private.names_beyond(said text, others text[], owns text[]) returns boolean language plpgsql immutable set search_path = '' as $$
declare own text; other text; words text[]; capitals text[]; parts text[]; meant text[] := '{}'; keys text[]; names text[]; i int; theirs boolean;
  sep text := '[' || coach_private.name_separators() || ']+';
begin
  if coalesce(cardinality(others), 0) = 0 then return false; end if;
  said := coach_private.name_tidy(said);
  if coalesce(cardinality(owns), 0) < 2 then return coach_private.text_names_child(said, others, owns[1]); end if;
  -- Wide on purpose (every word also counts as written with a capital, and no opening or date is taken out): what is not found here, the full rule does not find either.
  words := coach_private.name_words(said) || coach_private.name_words(said, true); words := words || coach_private.name_words(regexp_replace(said, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi'));
  capitals := words; words := words || coach_private.name_glued(coach_private.name_shut(said)) || coach_private.name_glued(coach_private.name_runs(words, 3));
  names := array(select regexp_replace(coach_private.name_tidy(coalesce(n, '')), '[\n\r]+', ' ', 'g') from unnest(others) with ordinality u(n, o) order by o);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when n ~ '[^ -~]' then '' else n end from unnest(names) with ordinality u(n, o) order by o), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end;
    parts := parts || case when names[i] ~ '[-''\u2019]' then coach_private.name_shut(names[i]) else '{}' end || coach_private.name_joins(parts);
    if parts && words or exists (select 1 from unnest(parts) part where coach_private.name_heard(part, words, capitals, '{}')) then meant := meant || others[i]; end if;
  end loop;
  foreach other in array meant loop
    theirs := false;
    foreach own in array owns loop if not coach_private.text_names_child(said, array[other], own) then theirs := true; exit; end if; end loop;
    if not theirs then return true; end if;
  end loop;
  return false;
end $$;

-- Every child of the academy; a child who has left with chr(2) in front.
create or replace function coach_private.child_names(target_academy uuid, except_for uuid[] default '{}') returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(case when s.archived_at is null then s.name else E'\x02' || s.name end), '{}') from public.students s where s.academy_id = target_academy and not (s.id = any(coalesce(except_for, '{}')));
$$;

-- 1. Class words. Made from src/shared/classWords.ts; do not edit here.
create or replace function coach_private.class_words() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($words$class classes batch batches group groups section club team squad camp workshop course lesson lessons session sessions program programme studio academy online home and the for of with to in at on my our your beginner beginners basic basics starter starters foundation intermediate advanced level levels ii iii iv vi vii viii ix xi xii stage grade grades std standard term new regular special trial demo first second third fourth fifth exam exams board cbse icse igcse ib ssc competition practice morning mornings afternoon afternoons evening evenings night noon early late am pm daily weekly weekend weekends weekday weekdays holiday holidays day days hour hours mins minutes one two three four five six seven eight nine ten monday mondays tuesday tuesdays wednesday wednesdays thursday thursdays friday fridays saturday saturdays sunday sundays mon tue tues wed thu thur thurs fri sat sun age ages aged u year years yr yrs old kid kids child children toddler toddlers preschool preschoolers pre school nursery kg lkg ukg kindergarten primary middle high teen teens teenagers adult adults girls boys women men ladies parents family mixed all junior juniors senior seniors under above plus little tiny young big small artists painters dancers singers musicians players footballers gymnasts skaters swimmers readers writers speakers learners students explorers makers creators champs champions stars red blue green yellow orange purple white black art arts craft crafts drawing painting sketching colouring coloring shading pencil cartoon cartoons cartooning mandala modelling modeling pottery portrait portraits perspective outdoor watercolour watercolor acrylic poster colour color water folk warli madhubani paper origami folding best out from waste thread weaving embroidery sewing calligraphy brush lettering broad pen devanagari phonetics phonics sounds sound actions synthetic blending blends blend pronunciation diction sight word words reading writing spoken english speaking public elocution conversation interview preparation hindi matra stories story poems marathi gujarati tamil telugu kannada malayalam bengali punjabi urdu sanskrit french german spanish language languages creative storytelling drama theatre theater puppetry puppets gymnastics gym artistic rhythmic trampoline dance dancing bharatanatyam bharatnatyam kathak hip hop hiphop bollywood ballet freestyle contemporary garba dandiya yoga pranayama breathing mindfulness meditation hatha music carnatic hindustani piano keyboard guitar tabla western vocal vocals singing song songs performance chess tactics puzzles openings endgames endgame maths math abacus mental arithmetic olympiad draw sketch doodle doodling illustration crayon crayons letter letters abc alphabet spelling readiness phonetic tumbling cartwheel cartwheels acrobatics acrobatic gymnastic handstand handstands flexibility balance beam somersault soccer striker choreography zumba musical violin flute ukulele drums checkmate grandmaster tumble general mathematics numeracy ganit telling time storytime asana asanas namaskar penmanship skills hand tuitions tutoring tutor coaching subjects skate skater kickboxing kick boxing mma jiu jitsu jujitsu bjj paint painter varnamala dancer singer swimmer cricketer shuttlecock lawn hoops handwriting cursive joined print script tuition science physics chemistry biology homework help support social studies history geography evs environmental football futsal goalkeeping goalkeeper keeper training grassroots skating roller quad inline skates rollerblading martial karate taekwondo kwon do judo kung fu kungfu self defence defense swimming swim learn confidence safety strokes stroke development cricket batting batsman bowling bowler fielding wicketkeeping wicketkeeper wicket keeping badminton singles doubles tennis table match play basketball handling dribbling shooting sports sport fitness कक्षा वर्ग बैच समूह गट की का के और व सुबह दोपहर सकाळ दुपार सायंकाळ सकाळचा सकाळची दुपारचा दुपारची सोमवार मंगलवार मंगळवार बुधवार गुरुवार गुरूवार शुक्रवार शनिवार रविवार बच्चे बच्चों मुले मुलांचा मुलांची गणित योगासन हिंदी हिन्दी मराठी अंग्रेजी इंग्रजी शतरंज नया नई छोटे बड़े$words$, ' ') $$;
-- Two words that are a course or a camp together, though the first alone is also a name.
create or replace function coach_private.class_pairs() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($pairs$clay modelling,clay modeling,vedic maths,vedic math,jolly phonics,urban sketching,summer camp,summer camps,winter camp,winter camps,tae kwon$pairs$, ',') $$;
-- Same as plainClassName().
create or replace function coach_private.plain_class_name(name text) returns boolean language plpgsql immutable set search_path = '' as $$
declare parts text[]; i int := 1; n int; letters int := 0; words text[] := coach_private.class_words(); pairs text[] := coach_private.class_pairs();
begin
  parts := array(select w from regexp_split_to_table(regexp_replace(lower(normalize(coalesce(name, ''), NFC)), '[''\u2019]s?(?=[\t\n\v\f\r \u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]|$)', '', 'g'), '[\t\n\v\f\r \u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\-\u2013\u2014/&+,.:;()|"!#*\u00B7\u2022]+') with ordinality u(w, o) where w <> '' order by o); n := cardinality(parts);
  if n = 0 then return false; end if;
  while i <= n loop
    if i < n and parts[i] || ' ' || parts[i + 1] = any(pairs) then i := i + 1;
    elsif parts[i] ~ '^[abcd]$' then letters := letters + 1; if letters > 1 then return false; end if;
    elsif parts[i] <> all(words) and parts[i] !~ '^([0-9]{1,2}(am|pm|st|nd|rd|th|yrs?|years?|mins?|[abcd])?|20[0-9]{2}|[ul][0-9]{1,2})$' then return false; end if;
    i := i + 1;
  end loop;
  return true;
end $$;
-- The names on this coach's page that a guest may read. The older check still looks for a phone number or a claim made of allowed words and numbers.
-- A class word that is part of a child's name, there or left ("Tamil's class"), hides the name too: the words of all names are read once, whole words only. Same as classNameForGuests().
create or replace function coach_private.page_class_names(owner uuid) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare names text[]; children text[]; taken text[]; one text;
begin
  names := coach_private.clean_texts(array(select b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null and coach_private.plain_class_name(b.name)), '{}');
  if cardinality(names) = 0 then return names; end if;
  children := array(select coach_private.name_tidy(n) from unnest(coach_private.learner_names(owner)) n where n is not null);
  taken := regexp_split_to_array(coach_private.name_key(array_to_string(array(select n from unnest(children) n where n !~ '[^ -~]'), E'\n')), '[' || coach_private.name_separators() || ']+');
  foreach one in array array(select distinct n from unnest(children) n where n ~ '[^ -~]') loop taken := taken || coach_private.name_words(one); end loop;
  taken := array(select w from unnest(taken) w where char_length(w) >= 2 and w !~ '^[0-9]+$' and w <> all(coach_private.small_words()) and w not in ('class', 'batch', 'group', 'new'));
  return array(select n from unnest(names) n where not coach_private.name_words(coach_private.name_tidy(n)) && taken);
end $$;
revoke all on function coach_private.class_words(), coach_private.class_pairs(), coach_private.plain_class_name(text), coach_private.page_class_names(uuid) from public, anon, authenticated;

create or replace function coach_private.page_timings(owner uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare clean text[] := coach_private.page_class_names(owner);
begin
  return coalesce((with on_page as materialized (select b.id, b.academy_id, b.page_seats, a.timezone, case when b.name = any(clean) then b.name else 'Class group' end as label
      from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null)
    select jsonb_agg(jsonb_build_object('label', x.label, 'day', x.day, 'time', x.tm, 'minutes', x.mins, 'seats', x.seats) order by x.dow, x.tm, x.label)
    from (select distinct b.label,
            to_char(cs.starts_at at time zone b.timezone, 'Dy') as day, extract(isodow from cs.starts_at at time zone b.timezone)::int as dow,
            to_char(cs.starts_at at time zone b.timezone, 'HH24:MI') as tm, (extract(epoch from cs.ends_at - cs.starts_at) / 60)::int as mins, b.page_seats as seats
          from on_page b join public.class_sessions cs on cs.batch_id = b.id and cs.academy_id = b.academy_id
          where cs.status = 'scheduled' and cs.starts_at >= now() and cs.starts_at < now() + interval '14 days'
          limit 50) x), '[]'::jsonb);
end $$;

create or replace function public.get_shared_page_batches(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; clean text[];
begin
  if p_token is null or length(p_token) <> 64 then return '[]'::jsonb; end if;
  select c.user_id into owner from public.coach_pages c join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and c.token = p_token;
  if owner is null then return '[]'::jsonb; end if;
  clean := coach_private.page_class_names(owner);
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', case when x.name = any(clean) then x.name else 'Class group' end,
      'seats', case when coach_private.trial_seats_free(x.id, null) > 0 then 'open' else 'full' end) order by x.name, x.id)
    from (select b.id, b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null order by b.name, b.id limit 50) x), '[]'::jsonb);
end $$;

create or replace function public.v6_page_extra(p_ref text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; toks text[]; clean text[]; cp public.coach_profile; lk public.coach_look; nm text; pn text;
begin
  if p_ref is null then
    if auth.uid() is null or not coach_private.caller_email_verified() then return null; end if;
    owner := auth.uid();
  else
    select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = coach_private.page_token_for_ref(p_ref);
  end if;
  if owner is null then return null; end if;
  toks := coach_private.learner_tokens(owner);
  if p_ref is null then clean := coach_private.page_class_names(owner); end if;
  -- A profile somebody else prepared is private until the coach confirms it (202612161100).
  select * into cp from public.coach_profile x where x.user_id = owner and (x.set_up_by is null or x.set_up_by = x.user_id or x.confirmed_at is not null);
  if coach_private.public_text_error(btrim(coalesce(cp.call_name, '')), toks) is not null then cp.call_name := null; end if;
  select * into lk from public.coach_look x where x.user_id = owner;
  select btrim(p.name) into pn from public.provider_profiles p where p.user_id = owner;
  select pg_catalog.split_part(btrim(coalesce(p.display_name, '')), ' ', 1) into nm from public.profiles p where p.id = owner;
  return pg_catalog.jsonb_build_object('name', coalesce(nullif(btrim(coalesce(cp.call_name, '')), ''), nullif(pn, ''), nullif(nm, ''), ''),
    'subject', cp.expertise[1], 'gender', cp.gender,
    'look', pg_catalog.jsonb_build_object('theme', lk.theme_id, 'palette', lk.palette_id, 'avatar', lk.avatar_id, 'tone', lk.tone_id, 'font', lk.font_id, 'size', lk.size_id),
    -- Guests: no timetable here. The page itself carries its published timings (public_coach_page_v2), so an already published page shows no more than before.
    'classes', case when p_ref is not null then '[]'::jsonb else coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name', x.label, 'day', x.dow, 'time', x.tm) order by x.dow, x.tm, x.label)
      from (with on_page as materialized (select b.id, b.academy_id, a.timezone, case when b.name = any(clean) then b.name else 'Class group' end as label
              from public.academies a join public.batches b on b.academy_id = a.id where a.owner_id = owner and b.show_on_page and b.archived_at is null)
            select distinct b.label, extract(isodow from s.starts_at at time zone b.timezone)::int as dow, pg_catalog.to_char(s.starts_at at time zone b.timezone, 'HH24:MI') as tm
            from on_page b join public.class_sessions s on s.batch_id = b.id and s.academy_id = b.academy_id
            where s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '14 days'
            limit 60) x), '[]'::jsonb) end);
end $$;

notify pgrst, 'reload schema';
