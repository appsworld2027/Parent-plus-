-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 before real families (QA-DEF-13722, 13737; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612251000, which is live and stays as it is.
-- Other spellings of one name that went out unasked. They are ASKED, never refused, by the functions that ask already: no table, no right and no public function changes; the four functions below keep their arguments.
-- 1. One script (name_spelt): Riya and Ria, Shreya and Shriya, Zahra and Zara, Dhriti and Dhruti, उज्ज्वल and उज्जवल. Two whole words only: "diary" is not asked about beside a Diya.
-- 2. The list in English, the message in Devanagari, and the other way round (name_rough, the way 'loose'): नम्रता, रम्या, ओंकार, स्वयं (a nasal in front of a consonant or at the end), रौनक and Ronak, हृदय, आयशा, रिया and Rhea.
-- Safe with any app: an app before it that does not know such a word is answered P0409 and asks through v6_words_to_ask. Re-runnable. To take it back: run the same four functions of 202612251000 again.
-- How a word sounds. Same as soundOf().
create or replace function coach_private.name_sound(w text) returns text language plpgsql immutable set search_path = '' as $$
begin
  if w !~ '[\u0900-\u109F\u1780-\u17FF]' then
    w := regexp_replace(replace(replace(replace(regexp_replace(regexp_replace(w, '^rhea', 'riya'), 'aye(?=[^aeiou])', 'ai', 'g'), 'ph', 'f'), 'ck', 'k'), 'x', 'ks'), '([bdgjkst])h', '\1', 'g');
    return regexp_replace(regexp_replace(replace(regexp_replace(replace(w, 'ee', 'i'), 'oo|ou', 'u', 'g'), 'w', 'v'), '([^0-9])\1+', '\1', 'g'), 'y$', 'i');
  end if;
  if w ~ '[\u0980-\u0D7F]' then
    w := (select string_agg(case when c not in (U&'\09F0', U&'\09F1') and ascii(c) between 2432 and 3455 then chr(2304 + ascii(c) % 128) else c end, '' order by o) from regexp_split_to_table(w, '') with ordinality u(c, o));
  end if;
  w := translate(w, $from$ीूईऊॆऎॊऒॅऍॉऑैौऐऔँंशषणऩऱळऴ॰ৰৱ$from$, $to$िुइउेएोओेएोओेोएओंंससननरललंरव$to$);
  w := replace(replace(regexp_replace(regexp_replace(w, '[\u093C\u093D\u0903\u0971]', '', 'g'), 'म्$', 'ं'), 'ृ', '्रि'), 'ऋ', 'रि');
  return regexp_replace(regexp_replace(regexp_replace(w, '[ङञणनऩम]्(?=[क-ह])', 'ं', 'g'), '([क-ह])्\1', '\1', 'g'), '्$', '');
end $$;
-- The usual other spellings of one name, from how it sounds. Same as speltOf() and speltAlike().
create or replace function coach_private.name_spelt(a text) returns text language sql immutable set search_path = '' as $$
  select case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then replace(a, U&'\094D', '')
    else regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(a, '[ei]y(?=a)', 'i', 'g'), 'ay(?=a)', 'ai', 'g'), '([aeiou])h(?=[^aeiou])', '\1', 'g'), '^(.{3,})ah$', '\1a'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), '([a-z])\1+', '\1', 'g') end
$$;
create or replace function coach_private.name_spelt_alike(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select x = coach_private.name_spelt(b) and case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then char_length(x) >= 4 else char_length(x) >= 3 and greatest(char_length(a), char_length(b)) >= 4 end from (select coach_private.name_spelt(a) x) s
$$;
-- A rough form in Latin letters, for two scripts. Same as roughOf().
create or replace function coach_private.name_rough(w text, way text) returns text language plpgsql immutable set search_path = '' as $$
declare script text := coach_private.name_script(w); x text := w; loose boolean := way = 'loose';
begin
  if script = 'indian' then
    x := regexp_replace(x, '[\u0C02\u0C82\u0D02]$', 'म');
    if x ~ '[\u0980-\u0D7F]' then
      x := (select string_agg(case when c = U&'\09F0' then 'र' when c = U&'\09F1' then 'व' when c = U&'\0A70' then U&'\0902' when ascii(c) between 2432 and 3455 then chr(2304 + ascii(c) % 128) else c end, '' order by o) from regexp_split_to_table(x, '') with ordinality u(c, o));
    end if;
    x := regexp_replace(replace(replace(replace(regexp_replace(replace(x, 'ज्ञ', 'ग्य'), 'ट्चु(?=[क-ह])', 'क्ष्', 'g'), 'ट्च', 'क्ष'), U&'\0943', U&'\094D' || 'र' || U&'\093F'), 'ऋ', 'र' || U&'\093F'), '^ह\u094Dर', case when way = 'bare' then 'ह' || U&'\094D' || 'र' else 'र' end);
    x := case when loose then regexp_replace(replace(regexp_replace(regexp_replace(x, '(?:[\u0901\u0902]|म\u094D?)$', 'M'), '[\u0901\u0902]', 'M', 'g'), U&'\094C', U&'\094B'), '^औ', 'ओ') else regexp_replace(x, '[\u0901\u0902]$', '') end;
    x := replace(translate(translate(left(x, 1), $a$अआइईउऊएऍऎओऑऒऐऔ$a$, $b$aaiiuueeeoooEO$b$) || substr(x, 2), $c$ड़ढ़य़कखगघङचछजझञटठडढणतथदधनऩपफबभमयरऱलळऴवशषसहिीुूेॆॅोॊॉैौंँाः़्ऽॱअआइईएऍऎऐउऊओऑऒऔ$c$, $d$ddykkggnccjjnttddnttddnnppbbmyrrlllvssshiiuueeeoooyvnn------yyyyyyyyvvvvvv$d$), '-', '');
    x := replace(replace(x, 'E', 'ay'), 'O', 'av');
  elsif script = 'urdu' then
    x := case when x ~ '^[\u0627\u0622\u0623\u0625\u0639l]' then 'a' else '' end || replace(translate(regexp_replace(x, '[\u06C1\u0647\u0629\u06C3o]$', ''), $a$بپتٹثجچحخدڈذرڑزژسشصضطظعغفقکكگلمنںوؤہهھۃةیيىےئۓءاآأإlo$a$, $b$bpttsjchkddjrrjjsssjtj-gpkkkglmnnbbhh-hhyyyyyy------h$b$), '-', '');
  else
    if loose then x := regexp_replace(x, '[ao]u(?![aeiou])', 'o', 'g'); end if;
    x := regexp_replace(replace(regexp_replace(regexp_replace(x, '^rhea', 'riya'), '^(.{3,})ah$', '\1a'), 'x', 'ks'), 'chh?', 'C', 'g');
    x := regexp_replace(regexp_replace(regexp_replace(replace(replace(x, 'sh', 's'), 'zh', 'l'), 'dny|^gn|jn', 'gy', 'g'), '^hr', 'r'), '([bdgjkpt])h', '\1', 'g');
    x := translate(x, 'cqCfzw', 'kkcpjv');
    x := regexp_replace(regexp_replace(regexp_replace(replace(replace(x, 'ee', 'i'), 'oo', 'u'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), 'ao$|[oa][uv](?![aeiou])', 'av', 'g'), '[ae]i', 'ay', 'g');
    x := regexp_replace(replace(regexp_replace(x, 'i([ao])', 'iy\1', 'g'), 'ua', 'uva'), '([^aeiou])y$', '\1i');
    if loose then x := regexp_replace(regexp_replace(regexp_replace(x, '([mn])\1', '\1', 'g'), '[mn](?=[b-df-hj-np-tv-z])', 'M', 'g'), 'm$', 'M'); end if;
    x := replace(replace(regexp_replace(x, '^a+', 'A'), 'a', ''), 'A', 'a');
    if script = 'latin' and way = 'urdu' then x := translate(regexp_replace(regexp_replace(x, '^[ou]', 'ab'), '^[ie]', 'ay'), 'ouie', 'bbyy');
    elsif script = 'latin' and way = 'bare' then x := replace(translate(regexp_replace(x, '^[aeiou]+', 'A'), 'aeiou', ''), 'A', 'a'); end if;
  end if;
  if way <> 'bare' then x := regexp_replace(x, '([nmlM])h(?=[b-df-hj-np-tv-z])', '\1', 'g'); end if;
  if way = 'bengali' then x := replace(regexp_replace(x, '^y', 'j'), 'o', ''); end if;
  if way <> 'tamil' then x := replace(replace(x, 'gn', 'gy'), 'v', 'b'); end if;
  if way not in ('urdu', 'bare') then x := regexp_replace(x, '^[eiy]+', 'i'); end if;
  if loose then x := regexp_replace(x, 'M([mn])', '\1', 'g'); end if;
  x := regexp_replace(regexp_replace(replace(regexp_replace(replace(x, 'yi', 'y'), 'ye(?=[b-df-hj-np-tv-zM])', 'y', 'g'), 'ru', 'ri'), 'm(?=[bp])', 'n', 'g'), '([a-z])\1+', '\1', 'g');
  if way = 'tamil' then x := regexp_replace(regexp_replace(translate(x, 'ghdbjc', 'kktpss'), '([ktps])[iu](?=r)', '\1', 'g'), '([a-z])\1+', '\1', 'g'); end if;
  return x;
end $$;
-- The forms a word or a part of a name is compared in: with the way 'loose' next to 'indian'.
create or replace function coach_private.name_forms(k text, endings boolean) returns table(way text, form text, ends_a boolean, lvl int) language sql immutable set search_path = '' as $$
  with ways as (select w from (select coach_private.name_script(k) s) x, unnest(case x.s when 'latin' then array['indian', 'loose', 'tamil', 'bengali', 'urdu', 'bare'] when 'urdu' then array['urdu', 'bare'] when 'indian' then case when k ~ '[\u0B80-\u0BFF]' then array['tamil'] when k ~ '[\u0980-\u09FF]' then array['bengali'] else array['indian', 'loose'] end end) w),
    stems as (select k stem, 3 lvl union all select v.stem, 2 from unnest(case when endings and k ~ '[\u0900-\u109F\u1780-\u17FF]' then coach_private.name_endings() || coach_private.name_tails() end) e,
      lateral (values (left(k, -char_length(e))), (case when left(k, -char_length(e)) ~ '\u0947$' then left(k, -char_length(e) - 1) || U&'\093E' end)) v(stem) where right(k, char_length(e)) = e and char_length(k) - char_length(e) >= 2 and v.stem is not null)
  select ways.w, coach_private.name_rough(stems.stem, ways.w), coach_private.name_ends_a(stems.stem), max(stems.lvl) from ways, stems group by 1, 2, 3
$$;
-- Same as looksLike() for one script.
create or replace function coach_private.name_looks(k text, a text, big boolean, p text, b text, is_first boolean, whole boolean) returns boolean language plpgsql immutable set search_path = '' as $$
declare indian boolean := p ~ '[\u0900-\u109F\u1780-\u17FF]'; n int := char_length(b); f int; vowel text := '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]';
begin
  if indian <> (k ~ '[\u0900-\u109F\u1780-\u17FF]') then return false; end if;
  if whole then return k = p or (indian and coach_private.name_form(E'\x02' || k, p) = 2) or (a = b and n >= 3); end if;
  if indian then
    f := coach_private.name_form(k, p);
    if coach_private.name_ordinary(k) then return k <> p and f = 2; end if;
    if coach_private.name_spelt_alike(a, b) then return true; end if;
    return f = 2 or exists (select 1 from unnest(array[p, regexp_replace(p, '[्্੍્୍்్್്්]$', ''), regexp_replace(regexp_replace(regexp_replace(p, 'ം$', 'മ'), 'ం$', 'మ'), 'ಂ$', 'ಮ'),
        case when char_length(p) >= 4 then regexp_replace(p, '[ंਂં]$', '') else p end]) x where char_length(x) >= 2 and starts_with(k, x))
      or (char_length(p) >= 4 and strpos(k, regexp_replace(p, '्$', '')) > 0) or (char_length(coach_private.name_rough(p, 'bare')) >= 5 and coach_private.name_rough(p, 'bare') = coach_private.name_rough(k, 'bare')) or (n >= 3 and starts_with(a, left(b, -1)) and case when n >= 4 then right(b, 1) ~ vowel and substr(a, n, 1) ~ vowel else (right(b, 1) = 'ा' and substr(a, 3, 1) = 'े') or (char_length(p) = 3 and right(p, 1) ~ vowel and substr(k, 3, 1) ~ vowel and char_length(k) > 3 and coach_private.name_joined_on(substr(k, 4))) end) or (n >= 2 and starts_with(a, case when n >= 4 then regexp_replace(b, 'ं$', '') else b end));
  end if;
  if p ~ '[^\u0001-\u024F]' then return case when p ~ '[\u0E00-\u0EFF\u3040-\u30FF\u3400-\u9FFF]' then strpos(k, p) > 0 else starts_with(k, p) end; end if;
  if coach_private.name_spelt_alike(a, b) then return true; end if;
  if (char_length(p) >= 5 and strpos(k, p) > 0) or k = p || 's' then return true; end if;
  return (starts_with(k, p) and (big or char_length(p) >= case when is_first then 3 else 4 end)) or (n >= 4 and starts_with(a, b));
end $$;

revoke all on function coach_private.name_spelt(text), coach_private.name_spelt_alike(text, text), coach_private.name_sound(text), coach_private.name_rough(text, text), coach_private.name_forms(text, boolean), coach_private.name_looks(text, text, boolean, text, text, boolean, boolean) from public, anon, authenticated;
notify pgrst, 'reload schema';
