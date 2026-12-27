-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 (P280 on #826; ruling of P125, 24 Dec 2026, provisional; V6-R-26, AGENTS.md A8).
-- A family still read "सईसाठी टाळ्या", "सीतेसोबत नाच केला" and "કબીરે સરસ ગાયું": the rule knew a list of endings, and no list is ever complete. Turned round: in Indian scripts a word that STARTS with a child's name is the name,
-- also for a name of two letters and with another vowel at its end (सीता, सीते). Ordinary words that start the same (परीक्षा, धन्यवाद) are listed and stay free; a word missing from that list is refused and the coach rewords it.
-- The name itself, alone or with a known ending, is never an ordinary word. Between two children the closer form wins, so one child's own name does not hide the other's.
-- Also: साईं and साई, ॲ and अॅ, ஶ and ஸ; "sai ram" for Sairam in small letters, unless both are ordinary English words ("a good win", Goodwin). Words side by side in an Indian script stay as strict as in 1997.
-- Same rule as src/shared/childNames.ts; tests/v6-names-2-db.test.ts runs one corpus and random mixes through both. Same arguments, answers and grants. No data changed. Safe to run again.
-- Apply after 202612231997; after this file never run 202612231930 or 202612231997 again on their own. Rollback: run name_heard of 202612231930 and name_canon, name_written and text_names_child of 202612231997 again.
do $$ begin
  if to_regprocedure('coach_private.name_glued(text[])') is null then raise exception '202612231998: apply 202612231997 first; nothing applied'; end if;
end $$;

create or replace function coach_private.name_canon(w text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(translate(regexp_replace(translate(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(w, 'ॲ', 'अॅ'), 'ऍ', 'अॅ'), 'ऑ', 'आॅ'), 'ஶ', 'ஸ'), 'ൺ', 'ണ്'), 'ൻ', 'ന്'), 'ർ', 'ര്'), 'ൽ', 'ല്'), 'ൾ', 'ള്'), 'ൿ', 'ക്'), 'ऩऱऴ', 'नरळ'), '[\u093C\u09BC\u0A3C\u0ABC\u0B3C\u0CBC]', '', 'g'),
    'िुিুਿੁિુିୁ', 'ीूীূੀੂીૂୀୂ'), 'ँ|[ङञणनम]्(?=[क-ह])', 'ं', 'g')
$$;

-- The three lists are made from src/shared/childNames.ts (TAILS, ORDINARY, PLAIN_ENGLISH; WRITE_CLASS_WORDS=1 npx vitest run tests/v6-names-2-db.test.ts); do not edit here.
create or replace function coach_private.name_tails() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($tails$ना साठी सोबत सह शी हून त चं ही तील मध्ये वर कडे कडून पासून ं ंनी ंना ंचा ंची ंचे ंच्या ंत ंसाठी ों ओं यों માટે સાથે એ ઓ ઓને ઓની માં રા গূলী গূলো র ে ਾਂ ਵਾਸਤੇ ਲਈ கள் களை க்கு ுக்கு ை யை ில் உடன் ுடன் లు లో కి కు ని ను ಗಳು ಗೆ ಅನ್ನು ಯನ್ನು ಯಲ್ಲಿ ങ്ങള് ക്ക് ില് യില് യുടെ$tails$, ' ') $$;
create or replace function coach_private.ordinary_words() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($ordinary$नहीं नाही मीठा मीठी मीठे रंगीत रंगीन रंगवणे रंगवले रंगवला रंगवली रंगवा रंगकाम रंगमंच रंगोली रंगबीरंगी रंगीबेरंगी राजा राज्य राजधानी रामायण देवता देवनागरी जयंती नीला नीली नीले हरा हरे रवा तारे तारों तारीख परीक्षा परीवार परीणाम परीचय परीसर परे सोने सोनेरी आशीर्वाद नवीन वर्षा फूले फूलं फूलपाखरू तनाव पलकें वेदना हरेक अनूभव अनूसार अनूस्वार अभीभावक अभीव्यक्ती रेखाएं अनूवाद अनूशासन अनूमती अनूमान मनूष्य कवीता अभीनय अभीनंदन अभीमान अभीप्राय करना करनी करने करणे करंयास करंयाचा करंयासाठी सूर्यनमस्कार सूर्यास्त सूर्योदय कलाकार कलाकृती कलाकारी नवरात्र नवरात्री नवा नवी नवे मनापासून मनोरंजन मनपसंद मनसे धंयवाद धनूष शीवाय शीवण शीवणकाम दीनांक दीनचर्या जाना जाने जानकारी जानवर जानता जानते जानती जानेवारी मानना मानते मानसीक गाना गाने गाणे गाणी सूरू सूरूवात सूरक्षा सूरक्षीत सूरेख प्रेमळ आनंदी शूभेच्छा शूभकामना शूभकामनाएं शूभारंभ वीजयी वीजयादशमी गणपती गणीत गणना बालक बालवाडी रीतीने चीत्रे चीत्रों चीत्रकला चीत्रपट गीते गीतों रेखीव रेखाटन रेखांकन रेखाचीत्र छायाचीत्र वर्षे वर्षों वर्षी नीशाण दीशेने आभार आभारी सारे सारी सारांश माहीती माहीत शानदार नमस्कार नमस्ते आयूष्य आयूर्वेद ईश्वर यशस्वी वीद्यार्थी वीद्यार्थ्यां वीद्यार्थीनी वीद्यार्थीयों वीद्यालय साईकील રંગીન રંગબેરંગી રાજા રાજ્ય રામાયણ જયંતી તારીખ તારો તારી તારે પરીક્ષા પરીવાર પરીણામ ધન્યવાદ નવરાત્રી નવૂં નવી નવા નવો આભાર આભારી સૂર્યનમસ્કાર વીદ્યાર્થી વીદ્યાલય કલાકાર કવીતા અનૂભવ અભીનય અભીનંદન દીવસ મનોરંજન મનપસંદ આનંદી ગણીત ચીત્રકામ ચીત્રો রাজা রাজ্য তারীখ তারপর পরীক্ষা পরীবার পরীষ্কার ধন্যবাদ মনে মনোযোগ অনূষ্ঠান অনূশীলন অভীনয অভীনন্দন অনূভব কবীতা রঙীন গণীত নতূন আনন্দে জযন্তী নববর্ষ দীনটী ਰਾਜਾ ਰਾਜ ਧੰਨਵਾਦ ਮਨਪਸੰਦ ਰੰਗੀਨ ਪਰੀਵਾਰ ਤਾਰੀਖ ਤਾਰੇ ਨਵਾਂ ਨਵੀਂ ਨਵੇਂ ਕਵੀਤਾ ਅਨੂਭਵ ਗਣੀਤ ଧନ୍ୟବାଦ ପରୀକ୍ଷା ପରୀବାର ରଙ୍ଗୀନ ରାଜା ତାରୀଖ କବୀତା ଗଣୀତ மணிநேரம் கவிதை இனிமேல் இனிய இனிப்பு இனிமை அன்புடன் அருமை அருமையாக அருமையான அருகில் ராஜா ధన్యవాదాలు ధన్యవాదములు కవిత కవితలు అనుభవం రంగులు మనస్సు మనసు తారీఖు ಧನ್ಯವಾದ ಪರೀಕ್ಷೆ ಪರಿವಾರ ರಾಜ್ಯ ರಂಗೋಲಿ ಮನೆ ಮನೆಯ ಕವಿತೆ ಅನುಭವ ಅಭಿನಯ ತಾರೀಖು പരീക്ഷ കവിത രാജ്യം മനസ്സ് മണിക്കൂര് അനുഭവം അഭിനയം$ordinary$, ' ') $$;
create or replace function coach_private.plain_english() returns text[] language sql immutable set search_path = '' as $$ select string_to_array($english$all ball bell big bow bright car card child day door face fair fall field fire free game god gold good green hall hand happy hard heart hill home hop ink jump kind king land light long love low man mark men mill moon new nice old one pen pet place play queen rain red ring rock rose run sand sea sing slow small son song star step stone sun sweet tall time ton town tree two wall water way week well win wind wise wood word work worth year young$english$, ' ') $$;

-- Same as joinedOn().
create or replace function coach_private.name_joined_on(rest text) returns boolean language sql immutable set search_path = '' as $$
  select rest = any(coach_private.name_tails()) or rest = any(coach_private.name_endings()) or (left(rest, 1) = 'ा' and (substr(rest, 2) = any(coach_private.name_endings()) or substr(rest, 2) = any(coach_private.name_tails())))
$$;
-- Same as form(): 2, the name alone or with a known ending; 1, a word that starts with it or has another vowel at its end; 0, not.
create or replace function coach_private.name_form(said text, name text) returns int language plpgsql immutable set search_path = '' as $$
declare glued boolean := left(said, 1) = E'\x02'; word text := said; n int := char_length(name); stem text; rest text; turned text; starts boolean := false;
begin
  if glued then word := substr(said, 2); end if;
  if word = name then return 2; end if;
  if left(word, 1) <> left(name, 1) or (n > 2 and left(word, 2) <> left(name, 2)) then return 0; end if;
  if n >= 3 and right(name, 1) ~ '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]' and starts_with(word, left(name, -1)) and substr(word, n, 1) ~ '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]' then turned := substr(word, n + 1); end if;
  foreach stem in array array[name, regexp_replace(name, '[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$', ''),
    regexp_replace(regexp_replace(regexp_replace(name, 'ം$', 'മ'), 'ం$', 'మ'), 'ಂ$', 'ಮ'), case when n >= 4 then regexp_replace(name, '[\u0902\u0A02\u0A82]$', '') else name end] loop
    if char_length(stem) < 2 or not starts_with(word, stem) then continue; end if;
    starts := true; if word = stem then continue; end if;
    rest := substr(word, char_length(stem) + 1);
    if (case when glued then rest = any(coach_private.name_endings()) or (left(rest, 1) = 'ा' and substr(rest, 2) = any(coach_private.name_endings())) else coach_private.name_joined_on(rest) end) then return 2; end if;
  end loop;
  if name ~ '[\u0900-\u097F]ा$' and substr(word, n, 1) = 'े' and turned <> ''
    and (case when glued then turned = any(coach_private.name_endings()) or (left(turned, 1) = 'ा' and substr(turned, 2) = any(coach_private.name_endings())) else coach_private.name_joined_on(turned) end) then return 2; end if;
  if glued or (turned is null and not starts) then return 0; end if;
  if exists (select 1 from unnest(coach_private.name_weekdays()) d where starts_with(word, d))
    or exists (select 1 from unnest(coach_private.ordinary_words()) o where starts_with(word, o) and (word = o or coach_private.name_joined_on(substr(word, char_length(o) + 1)))) then return 0; end if;
  return 1;
end $$;
create or replace function coach_private.name_written(word text, name text) returns boolean language sql immutable set search_path = '' as $$ select coach_private.name_form(word, name) > 0 $$;
-- `theirs`: the parts of the name of the child the words are for. The longer name wins where it is as close; a shorter one only when it is closer, in Devanagari (ईशाने is ईशा, not ईशान; in Gujarati ઈશાને can be both).
create or replace function coach_private.name_heard(p text, words text[], capitals text[], theirs text[]) returns boolean language plpgsql immutable set search_path = '' as $$
declare w text; f int;
begin
  if p = any(coach_private.small_words()) then return p = any(words) and p = any(capitals); end if;
  if p ~ '[\u0900-\u109F\u1780-\u17FF]' then
    foreach w in array coalesce(words, '{}') loop
      if w !~ '[\u0900-\u109F\u1780-\u17FF]' then continue; end if;
      -- name_form answers 0 for these; asked here, a long text takes a quarter of the time.
      if left(case when left(w, 1) = E'\x02' then substr(w, 2) else w end, 1) <> left(p, 1) then continue; end if;
      f := coach_private.name_form(w, p);
      if f > 0 and not exists (select 1 from unnest(theirs) q where (char_length(q) >= char_length(p) and coach_private.name_form(w, q) >= f) or (p ~ '[\u0900-\u097F]' and coach_private.name_form(w, q) > f)) then return true; end if;
    end loop;
    return false;
  end if;
  return p = any(words) or (p || 's' = any(words) and p || 's' <> all(coach_private.small_words()));
end $$;
-- Two words side by side in small letters ("sai ram"), in scripts without vowel signs of their own: not when both are ordinary English words. Same as lowRunsOf().
create or replace function coach_private.name_low_runs(words text[]) returns text[] language plpgsql immutable set search_path = '' as $$
declare plain text[] := coach_private.plain_english(); fits boolean[]; result text[] := '{}'; n int := coalesce(cardinality(words), 0);
begin
  fits := array(select w !~ '[\u0900-\u109F\u1780-\u17FF]' and char_length(w) >= 2 and strpos(w, E'\x01') = 0 and w !~ '^[0-9]+$' and w <> all(coach_private.small_words()) and w <> all(coach_private.name_endings()) from unnest(words) with ordinality u(w, o) order by o);
  for i in 1 .. n - 1 loop
    if fits[i] and fits[i + 1] and not (words[i] = any(plain) and words[i + 1] = any(plain)) then result := result || (words[i] || words[i + 1]); end if;
  end loop;
  return result;
end $$;
revoke all on function coach_private.name_tails(), coach_private.ordinary_words(), coach_private.plain_english(), coach_private.name_joined_on(text), coach_private.name_form(text, text), coach_private.name_low_runs(text[]) from public, anon, authenticated;

create or replace function coach_private.text_names_child(said text, children text[], own text default null)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; t text; words text[]; alone text[]; capitals text[]; stands text[]; running text; glued text[]; low text[];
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
  low := coach_private.name_low_runs(words);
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
    if parts[1] = any(own_parts) and parts[1] <> own_parts[1] and coach_private.name_heard(parts[1], case when gone[i] then big_alone else alone end, capitals, '{}') then return true; end if;
    foreach p in array parts loop
      if p <> all(own_parts) and coach_private.name_heard(p, heard, capitals, own_parts) then return true; end if;
    end loop;
  end loop;
  return false;
end $$;

notify pgrst, 'reload schema';
