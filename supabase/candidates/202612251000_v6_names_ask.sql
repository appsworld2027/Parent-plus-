-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 and S2 (QA-DEF-13580 to 13583; ruling of P125, 24 Dec 2026, provisional; V6-R-24, V6-R-26, V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 18).
-- No word list is ever complete, so the rule has two levels. CERTAIN, the name itself, alone or with a known ending: refused as before (22023). LOOKS LIKE a child's name (begins with it, one name begins the other,
-- joined or split, spelled a little differently, in any Indian script): the coach is asked, and the text goes only when the coach has said of every such word that it is an ordinary word, for exactly this text. Else P0409, nothing sent.
-- 1. A Latin name with letters of another script written straight onto it is the name ("Rohanने", 13580). A word that is exactly the other child's name is never taken for the child's own, nor the other way round (13581).
-- 2. New public.v6_ordinary_words(recipient, text, words): the coach's answers, called just before sending. Kept in coach_private.name_answers for ten minutes, for this person, this text and whom it goes to only (a child, a conversation, or the classes of one academy), as hashes: no text, no word, no name.
--    An app that does not call it is refused; none is let through. It gives nobody a right to send: every check of the sending functions stays.
-- 3. New public.v6_words_to_ask(class, child, text) and public.v6_message_words_to_ask(link, text): the words of the coach's own text to ask about, for a screen that does not hold every child (an invited coach, the private conversation). Never a name
--    that is not in the text. Only for who may write to that class or in that conversation, and for an invited coach at most 1,000 letters, 5 words and 30 calls in ten minutes; `child` only when in that class.
-- 4. Where nobody can be asked a look-alike counts as a name: class names families read, the month card. The public page, the coach's own name and teaching plans are judged as before (text_names_child).
-- Every door is covered through the triggers that exist: class messages, notices, feedback, month card, private messages, saving a note. No refusal says a name. Same arguments and answers of every function the app calls.
-- Two new private tables, no data changed. Safe to run again. Same rule as src/shared/childNames.ts; tests/names-ask-db.test.ts runs one corpus and random mixes through both.
-- Apply after 202612231998 (and 1999); after this file never run 1930, 1940, 1960, 1991, 1997 or 1998 again on their own. Rollback: run name_canon, ordinary_words, name_heard and text_names_child of 1998, name_tidy of 1997, and assert_note_names_no_other_child,
-- message_names_no_other and class_name_for_families of 1991 again; drop function public.v6_ordinary_words(uuid, text, text[]), public.v6_words_to_ask(uuid, uuid, text), public.v6_message_words_to_ask(uuid, text); drop table coach_private.name_answers, coach_private.name_questions.
do $$ begin
  if to_regprocedure('coach_private.name_form(text,text)') is null or to_regprocedure('coach_private.name_low_runs(text[])') is null or to_regprocedure('coach_private.staff_can_write_feedback(uuid,uuid)') is null then raise exception '202612251000: apply 202612231998 and 202612171200 first; nothing applied'; end if;
end $$;

-- As in 1998, and the last t of Bengali (সুজিৎ, সুজিতের).
create or replace function coach_private.name_canon(w text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(regexp_replace(translate(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(w, 'ৎ', 'ত্'), 'ॲ', 'अॅ'), 'ऍ', 'अॅ'), 'ऑ', 'आॅ'), 'ஶ', 'ஸ'), 'ൺ', 'ണ്'), 'ൻ', 'ന്'), 'ർ', 'ര്'), 'ൽ', 'ല്'), 'ൾ', 'ള്'), 'ൿ', 'ക്'), 'ऩऱऴ', 'नरळ'), '[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]', '', 'g'),
    'िुিুਿੁિુିୁ', 'ीूীূੀੂીૂୀୂ'), 'ँ|[ङञणनम]्(?=[क-ह])', 'ं', 'g')
$$;
-- Made from ORDINARY and EVERYDAY_ENGLISH of src/shared/childNames.ts; a test fails when they differ.
create or replace function coach_private.ordinary_words() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($ordinary$नहीं नाही मीठा मीठी मीठे रंगीत रंगीन रंगवणे रंगवले रंगवला रंगवली रंगवा रंगकाम रंगमंच रंगोली रंगबीरंगी रंगीबेरंगी राजा राज्य राजधानी रामायण देवता देवनागरी जयंती नीला नीली नीले हरा हरे रवा तारे तारों तारीख परीक्षा परीवार परीणाम परीचय परीसर परे सोने सोनेरी आशीर्वाद नवीन वर्षा फूले फूलं फूलपाखरू तनाव पलकें वेदना हरेक अनूभव अनूसार अनूस्वार अभीभावक अभीव्यक्ती रेखाएं अनूवाद अनूशासन अनूमती अनूमान मनूष्य कवीता अभीनय अभीनंदन अभीमान अभीप्राय करना करनी करने करणे करंयास करंयाचा करंयासाठी सूर्यनमस्कार सूर्यास्त सूर्योदय कलाकार कलाकृती कलाकारी नवरात्र नवरात्री नवा नवी नवे मनापासून मनोरंजन मनपसंद मनसे धंयवाद धनूष शीवाय शीवण शीवणकाम दीनांक दीनचर्या जाना जाने जानकारी जानवर जानता जानते जानती जानेवारी मानना मानते मानसीक गाना गाने गाणे गाणी सूरू सूरूवात सूरक्षा सूरक्षीत सूरेख प्रेमळ आनंदी शूभेच्छा शूभकामना शूभकामनाएं शूभारंभ वीजयी वीजयादशमी गणपती गणीत गणना बालक बालवाडी रीतीने चीत्रे चीत्रों चीत्रकला चीत्रपट गीते गीतों रेखीव रेखाटन रेखांकन रेखाचीत्र छायाचीत्र वर्षे वर्षों वर्षी नीशाण दीशेने आभार आभारी सारे सारी सारांश माहीती माहीत शानदार नमस्कार नमस्ते आयूष्य आयूर्वेद ईश्वर यशस्वी वीद्यार्थी वीद्यार्थ्यां वीद्यार्थीनी वीद्यार्थीयों वीद्यालय साईकील રંગીન રંગબેરંગી રાજા રાજ્ય રામાયણ જયંતી તારીખ તારો તારી તારે પરીક્ષા પરીવાર પરીણામ ધન્યવાદ નવરાત્રી નવૂં નવી નવા નવો આભાર આભારી સૂર્યનમસ્કાર વીદ્યાર્થી વીદ્યાલય કલાકાર કવીતા અનૂભવ અભીનય અભીનંદન દીવસ મનોરંજન મનપસંદ આનંદી ગણીત ચીત્રકામ ચીત્રો রাজা রাজ্য তারীখ তারপর পরীক্ষা পরীবার পরীষ্কার ধন্যবাদ মনে মনোযোগ অনূষ্ঠান অনূশীলন অভীনয অভীনন্দন অনূভব কবীতা রঙীন গণীত নতূন আনন্দে জযন্তী নববর্ষ দীনটী ਰਾਜਾ ਰਾਜ ਧੰਨਵਾਦ ਮਨਪਸੰਦ ਰੰਗੀਨ ਪਰੀਵਾਰ ਤਾਰੀਖ ਤਾਰੇ ਨਵਾਂ ਨਵੀਂ ਨਵੇਂ ਕਵੀਤਾ ਅਨੂਭਵ ਗਣੀਤ ଧନ୍ୟବାଦ ପରୀକ୍ଷା ପରୀବାର ରଙ୍ଗୀନ ରାଜା ତାରୀଖ କବୀତା ଗଣୀତ மணிநேரம் கவிதை இனிமேல் இனிய இனிப்பு இனிமை அன்புடன் அருமை அருமையாக அருமையான அருகில் ராஜா ధన్యవాదాలు ధన్యవాదములు కవిత కవితలు అనుభవం రంగులు మనస్సు మనసు తారీఖు भूमीका भूमीके जीतने जीतना महीने महीना महीने महीना दीशाओं दीशा नीशाना नीशाने மணிக்கு மணி മണിക്ക് ಧನ್ಯವಾದ ಪರೀಕ್ಷೆ ಪರಿವಾರ ರಾಜ್ಯ ರಂಗೋಲಿ ಮನೆ ಮನೆಯ ಕವಿತೆ ಅನುಭವ ಅಭಿನಯ ತಾರೀಖು പരീക്ഷ കവിത രാജ്യം മനസ്സ് മണിക്കൂര് അനുഭവം അഭിനയം$ordinary$, ' ') $$;
create or replace function coach_private.everyday_english() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($everyday$said same sample part parts party partner partners balance balanced balances develop develops developed developing development device devices send sent bed monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december$everyday$, ' ') $$;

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
        if coach_private.name_form(case when left(w, 1) = E'\x02' then w else E'\x02' || w end, p) = 2 and not coach_private.name_ordinary(w) and not exists (select 1 from unnest(theirs) q where coach_private.name_form(w, q) = 2) then return true; end if;
        continue;
      end if;
      if f > 0 and not exists (select 1 from unnest(theirs) q where (char_length(q) >= char_length(p) and coach_private.name_form(w, q) >= f) or (p ~ '[\u0900-\u097F]' and coach_private.name_form(w, q) > f)) then return true; end if;
    end loop;
    return false;
  end if;
  return p = any(words) or (p || 's' = any(words) and p || 's' <> all(coach_private.small_words()) and lvl = 1);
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
-- The list in one script, the message in another (Rohan, रोहन): a rough form in Latin letters. Same as scriptOf(), roughOf() and endsInA(); the strings are ROUGH_FROM, ROUGH_TO, FIRST_FROM, FIRST_TO, URDU_FROM and URDU_TO.
create or replace function coach_private.name_script(k text) returns text language sql immutable set search_path = '' as $$
  select case when k ~ '[\u0900-\u109F\u1780-\u17FF]' then 'indian' when k ~ '[\u0600-\u06FF]' then 'urdu' when k ~ '^[a-z]+$' then 'latin' end
$$;
create or replace function coach_private.name_rough(w text, way text) returns text language plpgsql immutable set search_path = '' as $$
declare script text := coach_private.name_script(w); x text := w;
begin
  if script = 'indian' then
    x := regexp_replace(x, '[\u0C02\u0C82\u0D02]$', 'म');
    if x ~ '[\u0980-\u0D7F]' then
      x := (select string_agg(case when c = U&'\09F0' then 'र' when c = U&'\09F1' then 'व' when c = U&'\0A70' then U&'\0902' when ascii(c) between 2432 and 3455 then chr(2304 + ascii(c) % 128) else c end, '' order by o) from regexp_split_to_table(x, '') with ordinality u(c, o));
    end if;
    x := replace(replace(regexp_replace(replace(regexp_replace(replace(x, 'ज्ञ', 'ग्य'), 'ट्चु(?=[क-ह])', 'क्ष्', 'g'), 'ट्च', 'क्ष'), '[\u0901\u0902]$', ''), U&'\0943', U&'\094D' || 'र' || U&'\093F'), 'ऋ', 'र' || U&'\093F');
    x := replace(translate(translate(left(x, 1), $a$अआइईउऊएऍऎओऑऒऐऔ$a$, $b$aaiiuueeeoooEO$b$) || substr(x, 2), $c$ड़ढ़य़कखगघङचछजझञटठडढणतथदधनऩपफबभमयरऱलळऴवशषसहिीुूेॆॅोॊॉैौंँाः़्ऽॱअआइईएऍऎऐउऊओऑऒऔ$c$, $d$ddykkggnccjjnttddnttddnnppbbmyrrlllvssshiiuueeeoooyvnn------yyyyyyyyvvvvvv$d$), '-', '');
    x := replace(replace(x, 'E', 'ay'), 'O', 'av');
  elsif script = 'urdu' then
    x := case when x ~ '^[\u0627\u0622\u0623\u0625\u0639l]' then 'a' else '' end || replace(translate(regexp_replace(x, '[\u06C1\u0647\u0629\u06C3o]$', ''), $a$بپتٹثجچحخدڈذرڑزژسشصضطظعغفقکكگلمنںوؤہهھۃةیيىےئۓءاآأإlo$a$, $b$bpttsjchkddjrrjjsssjtj-gpkkkglmnnbbhh-hhyyyyyy------h$b$), '-', '');
  else
    x := regexp_replace(replace(regexp_replace(x, '^(.{3,})ah$', '\1a'), 'x', 'ks'), 'chh?', 'C', 'g');
    x := regexp_replace(regexp_replace(regexp_replace(replace(replace(x, 'sh', 's'), 'zh', 'l'), 'dny|^gn|jn', 'gy', 'g'), '^hr', 'r'), '([bdgjkpt])h', '\1', 'g');
    x := translate(x, 'cqCfzw', 'kkcpjv');
    x := regexp_replace(regexp_replace(regexp_replace(replace(replace(x, 'ee', 'i'), 'oo', 'u'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), 'ao$|[oa][uv](?![aeiou])', 'av', 'g'), '[ae]i', 'ay', 'g');
    x := regexp_replace(replace(regexp_replace(x, 'i([ao])', 'iy\1', 'g'), 'ua', 'uva'), '([^aeiou])y$', '\1i');
    x := replace(replace(regexp_replace(x, '^a+', 'A'), 'a', ''), 'A', 'a');
    if script = 'latin' and way = 'urdu' then x := translate(regexp_replace(regexp_replace(x, '^[ou]', 'ab'), '^[ie]', 'ay'), 'ouie', 'bbyy');
    elsif script = 'latin' and way = 'bare' then x := replace(translate(regexp_replace(x, '^[aeiou]+', 'A'), 'aeiou', ''), 'A', 'a'); end if;
  end if;
  if way <> 'bare' then x := regexp_replace(x, '([nml])h(?=[b-df-hj-np-tv-z])', '\1', 'g'); end if;
  if way = 'bengali' then x := replace(regexp_replace(x, '^y', 'j'), 'o', ''); end if;
  if way <> 'tamil' then x := replace(replace(x, 'gn', 'gy'), 'v', 'b'); end if;
  if way not in ('urdu', 'bare') then x := regexp_replace(x, '^[eiy]+', 'i'); end if;
  x := regexp_replace(regexp_replace(replace(replace(x, 'yi', 'y'), 'ru', 'ri'), 'm(?=[bp])', 'n', 'g'), '([a-z])\1+', '\1', 'g');
  if way = 'tamil' then x := regexp_replace(regexp_replace(translate(x, 'ghdbjc', 'kktpss'), '([ktps])[iu](?=r)', '\1', 'g'), '([a-z])\1+', '\1', 'g'); end if;
  return x;
end $$;
-- Same as consonants().
create or replace function coach_private.name_consonants(w text) returns int language sql immutable set search_path = '' as $$ select char_length(translate(coach_private.name_rough(w, 'bare'), 'aeiou', '')) $$;
create or replace function coach_private.name_ends_a(w text) returns boolean language sql immutable set search_path = '' as $$
  select case coach_private.name_script(w) when 'latin' then w ~ 'a$|...ah$' when 'urdu' then w ~ '[\u0627\u06C1\u0647\u0629\u06C3lo]$' else case when w ~ '[\u0900-\u0AFF\u0B80-\u0BFF]$' then w ~ '[\u093E\u09BE\u0A3E\u0ABE\u0BBE]$' end end
$$;
-- The forms a word or a part of a name is compared in: 3, itself; 2, without a known ending (only words of an Indian script; तारेने is also तारा). A Latin one is written in every way, the other in its own.
create or replace function coach_private.name_forms(k text, endings boolean) returns table(way text, form text, ends_a boolean, lvl int) language sql immutable set search_path = '' as $$
  with ways as (select w from (select coach_private.name_script(k) s) x, unnest(case x.s when 'latin' then array['indian', 'tamil', 'bengali', 'urdu', 'bare'] when 'urdu' then array['urdu', 'bare'] when 'indian' then array[case when k ~ '[\u0B80-\u0BFF]' then 'tamil' when k ~ '[\u0980-\u09FF]' then 'bengali' else 'indian' end] end) w),
    stems as (select k stem, 3 lvl union all select v.stem, 2 from unnest(case when endings and k ~ '[\u0900-\u109F\u1780-\u17FF]' then coach_private.name_endings() || coach_private.name_tails() end) e,
      lateral (values (left(k, -char_length(e))), (case when left(k, -char_length(e)) ~ '\u0947$' then left(k, -char_length(e) - 1) || U&'\093E' end)) v(stem) where right(k, char_length(e)) = e and char_length(k) - char_length(e) >= 2 and v.stem is not null)
  select ways.w, coach_private.name_rough(stems.stem, ways.w), coach_private.name_ends_a(stems.stem), max(stems.lvl) from ways, stems group by 1, 2, 3
$$;
-- How well a word is a part of a name in the same script: 3, 2 with an ending, 1 it begins with it. Same as rank().
create or replace function coach_private.name_rank(k text, p text) returns int language sql immutable set search_path = '' as $$
  select case when k = p then 3 when p ~ '[\u0900-\u109F\u1780-\u17FF]' then coach_private.name_form(k, p) when k = p || 's' then 2 when starts_with(k, p) then 1 else 0 end
$$;
-- #TeamRohan: its parts that begin with a capital. Same as humpsOf().
create or replace function coach_private.name_humps(w text) returns text[] language sql immutable set search_path = '' as $$
  select case when w ~ '^[A-Za-z]*[a-z][A-Z][A-Za-z]*$' then (string_to_array(regexp_replace(w, '([a-z])(?=[A-Z])', '\1 ', 'g'), ' '))[2:] else '{}' end
$$;
-- Same as looksLike() for one script. `a`, `b`: how the word and the part of a name sound.
create or replace function coach_private.name_looks(k text, a text, big boolean, p text, b text, is_first boolean, whole boolean) returns boolean language plpgsql immutable set search_path = '' as $$
declare indian boolean := p ~ '[\u0900-\u109F\u1780-\u17FF]'; n int := char_length(b); f int; vowel text := '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]';
begin
  if indian <> (k ~ '[\u0900-\u109F\u1780-\u17FF]') then return false; end if;
  if whole then return k = p or (indian and coach_private.name_form(E'\x02' || k, p) = 2) or (a = b and n >= 3); end if;
  if indian then
    f := coach_private.name_form(k, p);
    if coach_private.name_ordinary(k) then return k <> p and f = 2; end if;
    return f = 2 or exists (select 1 from unnest(array[p, regexp_replace(p, '[्্੍્୍்్್്්]$', ''), regexp_replace(regexp_replace(regexp_replace(p, 'ം$', 'മ'), 'ం$', 'మ'), 'ಂ$', 'ಮ'),
        case when char_length(p) >= 4 then regexp_replace(p, '[ंਂં]$', '') else p end]) x where char_length(x) >= 2 and starts_with(k, x))
      or (char_length(p) >= 4 and strpos(k, regexp_replace(p, '्$', '')) > 0) or (char_length(coach_private.name_rough(p, 'bare')) >= 5 and coach_private.name_rough(p, 'bare') = coach_private.name_rough(k, 'bare')) or (n >= 3 and starts_with(a, left(b, -1)) and case when n >= 4 then right(b, 1) ~ vowel and substr(a, n, 1) ~ vowel else (right(b, 1) = 'ा' and substr(a, 3, 1) = 'े') or (char_length(p) = 3 and right(p, 1) ~ vowel and substr(k, 3, 1) ~ vowel and char_length(k) > 3 and coach_private.name_joined_on(substr(k, 4))) end) or (n >= 2 and starts_with(a, case when n >= 4 then regexp_replace(b, 'ं$', '') else b end));
  end if;
  if p ~ '[^\u0001-\u024F]' then return case when p ~ '[\u0E00-\u0EFF\u3040-\u30FF\u3400-\u9FFF]' then strpos(k, p) > 0 else starts_with(k, p) end; end if;
  if (char_length(p) >= 5 and strpos(k, p) > 0) or k = p || 's' then return true; end if;
  return (starts_with(k, p) and (big or char_length(p) >= case when is_first then 3 else 4 end)) or (n >= 4 and starts_with(a, b));
end $$;

-- The classes of first sounds a word can have, read as Tamil and as Bengali: wide enough for every way of name_rough.
create or replace function coach_private.name_first(k text) returns text[] language sql immutable set search_path = '' as $$
  select array[translate(left(coach_private.name_rough(k, 'tamil'), 1), 'eiouyghdbjcv', 'aaaaakktpssp'), translate(left(coach_private.name_rough(k, 'bengali'), 1), 'eiouyghdbjcv', 'aaaaakktpssp')]
$$;
-- The children who could be meant at all: reading all the parts of 500 names is the slow part. A name is found from the first letter of one of its parts, or, from three letters, anywhere inside a word.
-- A text or a name with letters that are neither Latin nor Indian is not narrowed.
create or replace function coach_private.name_near(others text[], word_keys text[]) returns text[] language sql immutable set search_path = '' as $$
  with said as materialized (select coalesce((select array_agg(distinct f) from unnest(word_keys) k, unnest(coach_private.name_first(left(k, 3))) f where k ~ '[^0-9]'), '{}') l, coalesce((select bool_or(coach_private.name_script(k) is null or coach_private.name_script(k) = 'urdu') from unnest(word_keys) k where k ~ '[^0-9]'), false) wide),
    given as materialized (select n, o, lower(normalize(coach_private.name_tidy(n), NFC)) t from unnest(others) with ordinality u(n, o)),
    token as materialized (select g.o, w, left(w, 3) h from given g, regexp_split_to_table(g.t, '[' || coach_private.name_separators() || ']+') w where g.t !~ '[^ -~ऀ-෿]' and w <> ''),
    heads as materialized (select h, coach_private.name_first(coach_private.name_canon(h)) f from (select distinct h from token) x),
    near as (select distinct t.o from token t join heads using (h), said where said.wide or '' = any(heads.f) or heads.f && said.l or (char_length(t.w) >= 3 and strpos(array_to_string(word_keys, ' '), regexp_replace(coach_private.name_canon(t.w), '्$', '')) > 0))
  select coalesce(array_agg(g.n order by g.o), '{}') from given g where g.t ~ '[^ -~ऀ-෿]' or exists (select 1 from near where near.o = g.o)
$$;

-- What stands in a text for families: `certain`, a child is named; `ask`, words of the text, as written, that may be a child's name. `owns`: the names of the family's own children. Same as namesIn().
create or replace function coach_private.name_check(said text, others text[], owns text[] default '{}', out certain boolean, out ask text[]) returns record language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; t text; o text; w text; i int; j int; n int; mine text[] := '{}'; own_words text[]; clean text; small text[] := coach_private.small_words(); plain text[] := coach_private.plain_english(); days text[] := coach_private.name_weekdays();
  names text[]; keys text[]; gone boolean[]; parts text[]; part_p text[] := '{}'; part_gone boolean[] := '{}'; part_first boolean[] := '{}';
  shows text[]; word_keys text[]; bigs boolean[]; fits boolean[]; folded text[]; run_key text; run_show text; run_big boolean; c_show text[] := '{}'; c_key text[] := '{}'; c_big boolean[] := '{}'; c_whole boolean[] := '{}'; c_raw text[] := '{}'; raws text[]; run_raw text; raw_k text[] := '{}'; raw_v text[] := '{}'; everyday text[] := coach_private.everyday_english(); hump text;
begin
  certain := false; ask := '{}'; owns := coalesce(owns, '{}');
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(others), 0) = 0 then return; end if;
  -- The words of the text as written, each with its key. A word that marks where one child ends and another begins has none.
  t := coach_private.name_readable(said); shows := array_remove(regexp_split_to_array(t, sep), ''); n := coalesce(cardinality(shows), 0);
  if n = 0 then return; end if;
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when x ~ indian or strpos(x, E'\x01') > 0 then '' else x end from unnest(shows) with ordinality u(x, y) order by y), E'\n')), E'\n');
  word_keys := array(select case when strpos(x, E'\x01') > 0 then '' when x ~ indian then coach_private.name_canon(lower(normalize(x, NFC))) else regexp_replace(coalesce(keys[y], ''), sep, '', 'g') end from unnest(shows) with ordinality u(x, y) order by y);
  others := coach_private.name_near(others, word_keys || array(select lower(y.part) from unnest(shows) x, unnest(coach_private.name_humps(x)) y(part))); if cardinality(others) = 0 then return; end if;
  -- What the wider rule does not hear is not certain either; that is most texts, and one reading of the names. A family with several children: whichever of them it is read for.
  if coach_private.names_beyond(said, others, owns) then
    if cardinality(owns) < 2 then certain := coach_private.names_at(said, others, owns[1], 2);
    else certain := exists (select 1 from unnest(others) c where not exists (select 1 from unnest(owns) x where not coach_private.names_at(said, array[c], x, 2))); end if;
  end if;
  if certain then return; end if;
  -- An Urdu name's parts as written: their keys fold letters into one.
  select coalesce(array_agg(coach_private.name_key(x.w)), '{}'), coalesce(array_agg(x.w), '{}') into raw_k, raw_v
    from (select distinct lower(normalize(z.w, NFC)) w from unnest(others || owns) nm, regexp_split_to_table(coach_private.name_tidy(nm), sep) z(w) where nm ~ '[\u0600-\u06FF]' and z.w ~ '[\u0600-\u06FF]') x;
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
  raws := array(select case when shows[y] ~ '[؀-ۿ]' then lower(normalize(shows[y], NFC)) else x end from unnest(word_keys) with ordinality u(x, y) order by y);
  folded := string_to_array(coach_private.fold_text(array_to_string(shows, E'\n')), E'\n');
  bigs := array(select x ~ indian or coach_private.name_capital(coalesce(folded[y], '')) or coach_private.name_caseless(coalesce(folded[y], '')) from unnest(word_keys) with ordinality u(x, y) order by y);
  fits := array(select char_length(x) >= 2 and x !~ '^[0-9]+$' and x <> all(small) and x <> all(coach_private.name_endings()) from unnest(word_keys) with ordinality u(x, y) order by y);
  for i in 1 .. n loop
    w := word_keys[i]; continue when w = '';
    if char_length(w) >= 2 and w !~ '^[0-9]+$' and w <> all(small) and not (case when w ~ indian then exists (select 1 from unnest(days) d where starts_with(w, d)) else w = any(plain) or w = any(everyday) end) then
      c_show := c_show || shows[i]; c_key := c_key || w; c_big := c_big || bigs[i]; c_whole := c_whole || false; c_raw := c_raw || raws[i]; end if;
    if coach_private.name_script(w) = 'latin' and not exists (select 1 from unnest(mine) q where w = q or w = q || 's') then
      foreach hump in array coach_private.name_humps(shows[i]) loop
        hump := lower(hump); if char_length(hump) >= 2 and hump <> all(small) and hump <> all(plain) and hump <> all(everyday) then c_show := c_show || shows[i]; c_key := c_key || hump; c_big := c_big || true; c_whole := c_whole || false; c_raw := c_raw || hump; end if;
      end loop;
    end if;
    -- Side by side, two or three words that make one ("यश राज").
    run_key := w; run_show := shows[i]; run_big := bigs[i]; run_raw := raws[i];
    for j in i + 1 .. least(i + 2, n) loop
      exit when not fits[j] or not (case when j = i + 1 then fits[i] else run_key <> all(small) and run_key <> all(coach_private.name_endings()) and run_key !~ '^[0-9]+$' end);
      run_key := run_key || word_keys[j]; run_show := run_show || ' ' || shows[j]; run_big := run_big and bigs[j]; run_raw := run_raw || raws[j];
      if not (j = i + 1 and w = any(plain) and word_keys[j] = any(plain)) then c_show := c_show || run_show; c_key := c_key || run_key; c_big := c_big || run_big; c_whole := c_whole || true; c_raw := c_raw || run_raw; end if;
    end loop;
  end loop;
  ask := array(
    with part as materialized (select x.p, coach_private.name_sound(x.p) b, x.gone, x.is_first, x.own, coach_private.name_script(x.p) script from (select u.p, bool_and(u.g) gone, bool_or(u.f) is_first, bool_or(u.own) own
          from (select v.p, v.g, v.f, false own from unnest(part_p, part_gone, part_first) v(p, g, f) where v.p <> all(mine) and v.p <> all(small) union all select q, false, true, true from unnest(mine) q) u group by u.p) x),
      said_words as materialized (select u.s, u.k, u.big, u.whole, u.y, u.r, coach_private.name_sound(u.k) a, coach_private.name_script(u.k) script from unnest(c_show, c_key, c_big, c_whole, c_raw) with ordinality u(s, k, big, whole, r, y)
        where not exists (select 1 from unnest(mine) q where u.k = q or u.k = q || 's')),
      -- Two scripts: only when both are there.
      mixed as materialized (select exists (select 1 from said_words s, part p where s.script <> p.script and 'latin' in (s.script, p.script)) yes),
      part_forms as materialized (select p.p, p.script, f.* from part p, mixed, coach_private.name_forms(coalesce(raw_v[array_position(raw_k, p.p)], p.p), false) f where mixed.yes and char_length(f.form) >= 2),
      word_forms as materialized (select k.r, k.script, f.* from (select distinct s.r, s.script from said_words s) k, mixed, coach_private.name_forms(k.r, true) f where mixed.yes and f.form <> ''),
      across as materialized (
        select w.r, p.p, max(w.lvl) lvl, bool_or(false) starts, 0 n from word_forms w join part_forms p on p.way = w.way and p.form = w.form where w.script <> p.script and 'latin' in (w.script, p.script)
          and (char_length(p.form) >= 3 or coalesce(w.ends_a, p.ends_a, true) = coalesce(p.ends_a, w.ends_a, true)) group by w.r, p.p
        union all select w.r, p.p, 1, true, max(char_length(p.form)) from word_forms w join part_forms p on p.way = w.way and left(p.form, 3) = left(w.form, 3) where w.lvl = 3 and w.script <> p.script and 'latin' in (w.script, p.script) and char_length(p.form) >= 3 and starts_with(w.form, p.form) group by w.r, p.p),
      cross_level as materialized (select s.y, x.p, max(x.lvl) lvl from said_words s join across x on x.r = s.r where not x.starts or x.n >= case when s.script = 'latin' and not s.big then 4 else 3 end group by s.y, x.p),
      -- Cheap first: a word and a name that begin alike, one inside the other, or the same consonants.
      bare as materialized (select k, coach_private.name_rough(k, 'bare') c from (select s.k from said_words s where s.script in ('latin', 'indian') union select p.p from part p where p.script in ('latin', 'indian')) x),
      alike as materialized (
        select s.*, p.p, p.b, p.is_first, coach_private.name_rank(s.k, p.p) rnk from said_words s join part p on (left(s.k, 2) = left(p.p, 2) or left(s.a, 2) = left(p.b, 2) or strpos(s.k, regexp_replace(p.p, '्$', '')) > 0) where not p.own and s.script is not distinct from p.script and (not p.gone or s.big) and coach_private.name_looks(s.k, s.a, s.big, p.p, p.b, p.is_first, s.whole)
        union select s.*, p.p, p.b, p.is_first, coach_private.name_rank(s.k, p.p) from said_words s join bare sb on sb.k = s.k join bare pb on pb.c = sb.c join part p on p.p = pb.k where not s.whole and not p.own and (not p.gone or s.big) and char_length(sb.c) >= case when p.script = 'indian' then 5 else 4 end and s.script = p.script
        union select s.*, p.p, p.b, p.is_first, c.lvl from cross_level c join said_words s on s.y = c.y join part p on p.p = c.p where not p.own and (not p.gone or s.big)
          and case when s.whole then c.lvl = 3 and char_length(p.p) >= 5 else (p.is_first or char_length(p.p) >= 4 or (c.lvl = 3 and case when s.script = 'indian' then s.k ~ '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]' else s.big end)) and (c.lvl >= 2 or not coach_private.name_ordinary(s.k)) end),
      found as (select distinct on (lower(normalize(l.s, NFC))) l.s, l.y from alike l
        -- The child's own name, in either script, with letters behind it, is theirs, unless it can as well be the other child's.
        where not exists (select 1 from part q where q.own and case when q.script is distinct from l.script then coalesce((select c.lvl from cross_level c where c.y = l.y and c.p = q.p), 0) > l.rnk
                -- Not when it is as well the other child's in a third script, or that longer name with letters behind it (P266).
                and not (starts_with(l.a, l.b) and ((l.rnk = 0 and l.a = l.b) or ((select c.lvl from cross_level c where c.y = l.y and c.p = q.p) < 3 and (l.rnk = 0 or (l.p !~ '[\u0900-\u097F]' and coach_private.name_consonants(coalesce(raw_v[array_position(raw_k, l.p)], l.p)) > coach_private.name_consonants(q.p))))))
            -- And the other name does not explain more of the word ("Ishan" in a note for Isha, beside an Eeshan).
            when starts_with(l.k, q.p) and char_length(q.p) >= 3 and coach_private.name_consonants(coalesce(raw_v[array_position(raw_k, l.p)], l.p)) <= coach_private.name_consonants(q.p)
              and case when coach_private.name_script(l.p) is distinct from q.script then l.rnk < 2 else l.rnk = 0 and not (starts_with(l.a, l.b) and char_length(l.b) > char_length(q.b)) end then true
            when q.script = 'indian' then coach_private.name_script(l.p) = 'indian' and coach_private.name_form(l.k, q.p) = 2 and coach_private.name_form(l.k, l.p) < 2 and substr(l.k, char_length(q.p) + 1, 1) <> 'ं'
              and (l.p ~ '[ऀ-ॿ]' or char_length(l.p) <= char_length(q.p) or not starts_with(l.a, l.b))
            else char_length(q.p) > char_length(l.p) and starts_with(l.k, q.p) and starts_with(q.p, l.p) end)
        order by lower(normalize(l.s, NFC)), l.y)
    select f.s from found f order by f.y);
end $$;

-- The coach's answers, for one text and ten minutes: the app sends them just before the text itself. Only hashes are kept.
create table if not exists coach_private.name_answers (user_id uuid not null references auth.users(id) on delete cascade, text_hash text not null, word_hashes text[] not null, answered_at timestamptz not null default now(), primary key (user_id, text_hash));
alter table coach_private.name_answers enable row level security;
revoke all on coach_private.name_answers from public, anon, authenticated;
-- `recipient`: the child a note is about, the academy for a message to a class, the link of a private conversation.
create or replace function coach_private.name_text_hash(said text, recipient uuid) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(recipient::text || '|' || regexp_replace(coalesce(said, ''), '^\s+|\s+$', '', 'g'), 'UTF8')), 'hex') $$;
create or replace function coach_private.name_word_hash(text_hash text, word text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(text_hash || '|' || lower(normalize(btrim(word), NFC)), 'UTF8')), 'hex') $$;

create or replace function public.v6_ordinary_words(recipient uuid, said text, words text[]) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); h text := coach_private.name_text_hash(said, recipient);
begin
  if me is null or not coach_private.caller_email_verified() then raise exception 'Sign in required' using errcode = '42501'; end if;
  if recipient is null or coalesce(btrim(said), '') = '' or char_length(said) > 20000 or words is null or cardinality(words) not between 1 and 200 or array_position(words, null) is not null or exists (select 1 from unnest(words) w where char_length(w) not between 1 and 200) then raise exception 'Check the words' using errcode = '22023'; end if;
  delete from coach_private.name_answers a where a.answered_at < now() - interval '10 minutes';
  if (select count(*) from coach_private.name_answers a where a.user_id = me) >= 500 then raise exception 'Too many messages' using errcode = '22023'; end if;
  insert into coach_private.name_answers(user_id, text_hash, word_hashes) values (me, h, array(select distinct coach_private.name_word_hash(h, w) from unnest(words) w))
    on conflict (user_id, text_hash) do update set word_hashes = excluded.word_hashes, answered_at = now();
end $$;
revoke all on function public.v6_ordinary_words(uuid, text, text[]) from public, anon;
grant execute on function public.v6_ordinary_words(uuid, text, text[]) to authenticated;

-- Refuses a text that names a child, and one with a word that looks like a name unless this person said just now, of exactly `whole_text` for this `recipient`, that it is an ordinary word.
create or replace function coach_private.assert_names(said text, others text[], owns text[], whole_text text, recipient uuid, named text, unanswered text) returns void language plpgsql stable security definer set search_path = '' as $$
declare found record; h text;
begin
  select * into found from coach_private.name_check(said, others, owns);
  if found.certain then raise exception '%', named using errcode = '22023'; end if;
  if cardinality(found.ask) = 0 then return; end if;
  h := coach_private.name_text_hash(whole_text, recipient);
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
  perform coach_private.assert_names(note_text, others, array_remove(array[own], null), note_text, case when audience_kind = 'batch' then target_academy else recipients[1] end,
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
  perform coach_private.assert_names(coach_private.message_words(new.link_id, new.body), kids.others, kids.owns, new.body, new.link_id, 'This message names another child. Take that name out. Nicknames are not detected, so please check.',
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

-- An invited coach sees only their own classes, and each word answered here tells that somebody in the academy may be called so: short texts, few words, few calls. The owner may read every name.
create table if not exists coach_private.name_questions (user_id uuid not null references auth.users(id) on delete cascade, asked_at timestamptz not null default now());
create index if not exists name_questions_user on coach_private.name_questions(user_id, asked_at);
alter table coach_private.name_questions enable row level security;
revoke all on coach_private.name_questions from public, anon, authenticated;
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
    select s.name into own from public.students s where s.id = target_student and s.academy_id = home and exists (select 1 from public.enrolments e where e.student_id = s.id and e.batch_id = target_batch);
    if own is null then raise exception 'Not available' using errcode = '42501'; end if;
  end if;
  select * into found from coach_private.name_check(said, coach_private.child_names(home, array_remove(array[target_student], null)), array_remove(array[own], null));
  if guest and cardinality(found.ask) > 5 then return null; end if; -- no error: an error would take back the count of this call
  return found.ask;
end $$;
revoke all on function public.v6_words_to_ask(uuid, uuid, text) from public, anon;
grant execute on function public.v6_words_to_ask(uuid, uuid, text) to authenticated;

-- 202612231991: nobody can be asked here, so a word that looks like a name counts as one
create or replace function coach_private.class_name_for_families(target_academy uuid, class_name text) returns text language sql stable security definer set search_path = '' as $$
  select case when n.certain or cardinality(n.ask) > 0 then 'Your class' else class_name end from coach_private.name_check(class_name, coach_private.child_names(target_academy)) n
$$;

revoke all on function coach_private.name_first(text), coach_private.name_near(text[], text[]), coach_private.everyday_english(), coach_private.name_script(text), coach_private.name_rough(text, text), coach_private.name_ends_a(text), coach_private.name_consonants(text), coach_private.name_forms(text, boolean), coach_private.name_rank(text, text), coach_private.name_humps(text), coach_private.name_readable(text), coach_private.name_ordinary(text), coach_private.name_heard(text, text[], text[], text[], int), coach_private.names_at(text, text[], text, int), coach_private.name_sound(text), coach_private.name_looks(text, text, boolean, text, text, boolean, boolean),
  coach_private.name_check(text, text[], text[]), coach_private.name_text_hash(text, uuid), coach_private.name_word_hash(text, text), coach_private.assert_names(text, text[], text[], text, uuid, text, text), coach_private.message_children(uuid), coach_private.message_words(uuid, text) from public, anon, authenticated;
notify pgrst, 'reload schema';
