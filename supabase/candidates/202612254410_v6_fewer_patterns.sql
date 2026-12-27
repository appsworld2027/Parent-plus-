-- CANDIDATE, NOT APPLIED. Coach Plus V6 (P328, 27 Dec 2026; backlog C5; V6-R-26, AGENTS.md A8): the check of public texts and the names rule read far fewer patterns. EVERY ANSWER STAYS THE SAME.
-- WHY: PostgreSQL keeps the last 32 patterns a connection has read. One public text used well over 100, so the two longest (claims, addresses) and the marks of all scripts were read again at every text: 22 ms a text, 33 with a child on the list,
--   in publishing, class names on the page, answers and display names.
-- WHAT: 1. A step is passed over when the text has not got the letters it needs (a figure, "dot", a number word, a part of a name): the pattern could not have matched.
--   2. The 9 patterns for contact details are one, the 12 for addresses are one: a group answers only yes or no, and all of a group give the same kind.
--   3. A text of plain letters only (as many bytes as characters) needs no folding, no marks taken off and no other script looked for: strip_marks, fold_text, name_key, name_tidy, name_words. Every other text goes exactly the way it went.
--   4. Several texts of one page: contact, claims and addresses for all first, then the names (page_field_errors, faq_field_errors); each text is normalised once, not twice.
-- Not changed: any list or word, the order contact, claim, address, child, arguments, rights, tables, rows, policies; names and words in Indian and other scripts. New private functions, for nobody from outside: public_text_kind,
--   public_text_child, public_text_kinds, named_text_errors.
-- PROOF: testing/v6/p328/same-answers.mts asks the old and the new version the same questions on PostgreSQL 16; tests/public-text-patterns-db.test.ts takes every single alternative of the grouped patterns out in turn and must notice.
-- Before or after 202612254400, in any order. Afterwards 202612141826, 202612231991 and 202612252300 cannot run again (as today: later files replaced their functions). 202612253700 is not touched by it.
-- One statement: all or nothing. Re-runnable. Test: tests/public-text-patterns-db.test.ts.
-- ROLLBACK: strip_marks, fold_text, normalise_public_text and name_key of 202612141826_a; name_tidy of 202612251000; name_words of 202612231997; public_text_error, page_field_errors and faq_field_errors of 202612231991; then the lines marked with ">".
--   > drop function if exists coach_private.named_text_errors(text[], text[], text[]); drop function if exists coach_private.public_text_kinds(text[], text[]);
--   > drop function if exists coach_private.public_text_child(text, text[]); drop function if exists coach_private.public_text_kind(text, text);
do $file$
declare r record; now_is text;
begin
  for r in select * from (values
    ('coach_private.strip_marks(text)', array['17d551e699a07a325052c80a141bdfb5', '121406d448d1f8737b4e209d2cef04c4']),
    ('coach_private.fold_text(text)', array['f7af5af1f246d1c195237cd308155723', '04718ac48fced0408af2d3b32eea6ce5']),
    ('coach_private.normalise_public_text(text)', array['367dadf3dace7d419c6edf584a36ab21', 'aec906f23386483c8bc93b8780d01a1a']),
    ('coach_private.name_key(text)', array['38737140a2e8287918ca75f5f5f8136a', '501a59c4ef7ee2881b954e6179894da1']),
    ('coach_private.name_tidy(text)', array['846563d24508116123bfbeb025dcff0f', '72a63a9531d93ef77121fabecceff321']),
    ('coach_private.name_words(text,boolean)', array['481b2a453b2eefba6a573d96049b9aed', '08f75c692e7c1d5d40251adffa18a5bd']),
    ('coach_private.public_text_error(text,text[])', array['3f6592e4e11fd47743e4ee48efdfcd5c', '4015ee098c98d508b76a245acd1e4310']),
    ('coach_private.page_field_errors(jsonb,text[])', array['21dfc2414102381f56274fbfb8aa321e', 'c52d9531aa8ad7ba1bcc69a7ac9534ca']),
    ('coach_private.faq_field_errors(jsonb,text[])', array['a2af3a125d5cfec241b2eb337d58aca0', '948d97bb61281474092b3e9fafe743f6']),
    ('coach_private.text_names_child(text,text[],text)', array['795802e625f45e335ad7792468e2cb8b']),
    ('coach_private.tokens_needed(text[],text[])', array['760ae7676799c6c8d9f0a95e3a7907b6']),
    ('coach_private.digit_runs(text)', array['40ec9be8612aa46f23cb8de7113b80f4']),
    ('coach_private.name_separators()', array['5f0b840986dd758db72bbf4d20a7e556'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;
  -- Plain letters, signs and figures are folded and compared as themselves, in small letters: read from the tables of this very database.
  if exists (select 1 from generate_series(1, 127) c where coach_private.fold_text(chr(c)) <> chr(c) or coach_private.strip_marks(chr(c)) <> chr(c) or coach_private.name_key(chr(c)) <> lower(chr(c))) then
    raise exception 'Nothing applied: the tables of letters are not the ones this file was written for'; end if;

  -- Without a single other letter there is no mark to take off, and nothing else to fold: the pattern for marks, the longest of all, is not read then.
  create or replace function coach_private.strip_marks(t text) returns text language sql immutable set search_path = '' as $f$
  select case when octet_length(t) = char_length(t) then t else regexp_replace(normalize(coalesce(t, ''), NFKD), coach_private.unicode_strip_class(), '', 'g') end
$f$;
  create or replace function coach_private.fold_text(t text) returns text language sql immutable set search_path = '' as $f$
  select case when octet_length(t) = char_length(t) then t else translate(coach_private.lookalike_supplement(normalize(coach_private.strip_marks(regexp_replace(coalesce(t, ''), U&'[\00A0\1680\2000-\200A\202F\205F\3000]', ' ', 'g')), NFKC)),
    coach_private.unicode_digits_from(), coach_private.unicode_digits_to()) end
$f$;

  -- As 202612141826_a; a step is passed over when the text has not got the letters it needs. Asked again before each step, because the text changes on the way.
  create or replace function coach_private.normalise_public_text(low text) returns text language plpgsql immutable set search_path = '' as $f$
declare n text := ' ' || coalesce(low, '') || ' '; m text; w text[] := array['zero','oh','one','two','three','four','five','six','seven','eight','nine','shunya','ek','teen','char','paanch','chhe','saat','aath','nau','zeero','won','tu','too','fore','fiv','siks','sevn','sevan','ate','nein','nain']; d text[] := array['0','0','1','2','3','4','5','6','7','8','9','0','1','3','4','5','6','7','8','9','0','1','2','2','4','5','6','7','7','8','9','9']; i int; digits boolean;
begin
  digits := translate(n, '0123456789', '') <> n;
  if digits then
    for m in select distinct x[1] from regexp_matches(n, '(?<![a-z0-9])([0-9osil]*[0-9][0-9osil]*)(?![a-z0-9])', 'g') x loop
      if length(translate(m, 'osil', '')) >= 3 and translate(m, 'osil', '') <> m then n := regexp_replace(n, '(?<![a-z0-9])' || m || '(?![a-z0-9])', translate(m, 'osil', '0511'), 'g'); end if;
    end loop;
  end if;
  if strpos(n, '[at]') > 0 or strpos(n, '(at)') > 0 or strpos(n, '{at}') > 0 then n := regexp_replace(n, '\s*(\[at\]|\(at\)|\{at\})\s*', '@', 'g'); end if;
  if strpos(n, '[dot]') > 0 or strpos(n, '(dot)') > 0 or strpos(n, '{dot}') > 0 then n := regexp_replace(n, '\s*(\[dot\]|\(dot\)|\{dot\})\s*', '.', 'g'); end if;
  if strpos(n, 'dot') > 0 and strpos(n, 'at') > 0 then n := regexp_replace(n, '([a-z0-9._-]+)\s+at\s+([a-z0-9-]+)\s+dot\s+([a-z]{2,})', '\1@\2.\3', 'g'); end if;
  if digits then n := regexp_replace(regexp_replace(n, '([a-z])([0-9])', '\1 \2', 'g'), '([0-9])([a-z])', '\1 \2', 'g'); end if;
  if strpos(n, 'double') > 0 or strpos(n, 'triple') > 0 then
    for i in 1 .. array_length(w, 1) loop
      if strpos(n, w[i]) > 0 then n := regexp_replace(regexp_replace(n, '\mdouble\s+' || w[i] || '\M', repeat(d[i], 2), 'g'), '\mtriple\s+' || w[i] || '\M', repeat(d[i], 3), 'g'); end if;
    end loop;
    n := regexp_replace(regexp_replace(n, '\mdouble\s+([0-9])\M', '\1\1', 'g'), '\mtriple\s+([0-9])\M', '\1\1\1', 'g');
  end if;
  for i in 1 .. array_length(w, 1) loop if w[i] <> 'oh' and strpos(n, w[i]) > 0 then n := regexp_replace(n, '\m' || w[i] || '\M', d[i], 'g'); end if; end loop;
  return n;
end $f$;

  -- Contact details, a claim or an address in a public text; f: folded, n: that in small letters and normalised. The patterns of one kind are one pattern: PostgreSQL keeps only the last 32 it has read.
  create or replace function coach_private.public_text_kind(f text, n text) returns text language plpgsql immutable set search_path = '' as $f$
declare
  low text; w text; g text[]; best int := 0; vals int[] := '{}'; digits boolean;
  words text[] := array['zero','oh','one','two','three','four','five','six','seven','eight','nine','shunya','ek','teen','char','paanch','chhe','saat','aath','nau','zeero','won','tu','too','fore','fiv','siks','sevn','sevan','ate','nein','nain'];
begin
  if btrim(f) = '' then return null; end if;
  low := lower(f); digits := translate(n, '0123456789', '') <> n;

  -- Contact. Phone runs: an Indian mobile, or 10+ digits that are not a list of 3-4 digit prices or years (V4 scenario N3: nine digits in groups is allowed). Emails, handles, platforms, links, spaced letters.
  -- A run of six or more number words is a spelled-out phone number, unless it just counts up (one two three ...).
  foreach w in array regexp_split_to_array(low, '[^a-z]+') || array['']::text[] loop
    if w = any (words) then vals := vals || (array['0','0','1','2','3','4','5','6','7','8','9','0','1','3','4','5','6','7','8','9','0','1','2','2','4','5','6','7','7','8','9','9'])[array_position(words, w)]::int;
    elsif w in ('double','triple') then vals := vals || null::int;
    elsif cardinality(vals) > 0 then
      if exists (select 1 from generate_subscripts(vals, 1) i where i > 1 and (vals[i] is null or vals[i - 1] is null or vals[i] <> vals[i - 1] + 1)) then best := greatest(best, cardinality(vals)); end if;
      vals := '{}';
    end if;
  end loop;
  if best >= 6 then return 'contact'; end if;
  if digits then
    if n ~ '[0-9]{10,}' then return 'contact'; end if;
    for g in select coach_private.digit_runs(n) loop
      if array_to_string(g, '') ~ '^(91|0)?[6-9][0-9]{9}$' or (length(array_to_string(g, '')) >= 10 and not (cardinality(g) > 1 and not exists (select 1 from unnest(g) x where length(x) not between 3 and 4))) then return 'contact'; end if;
    end loop;
  end if;
  if n ~ ('(?:@)'
      || '|(?:\y(ig|insta|instagram|fb|facebook|youtube|yt|telegram|telegrm|whatsapp|whats app|whatsap|watsapp|snapchat|gmail|yahoo|outlook|hotmail|rediff|rediffmail|zoho|proton|protonmail|icloud|the gram)\y)'
      || '|(?:\y(on|via)\s+signal\y|\ysignal\s+(app|me|id)\y)'
      || '|(?:\ydiscord\y(?!-))'
      || '|(?:\ysnap\s+\S*[_.0-9])'
      || '|(?:\y[a-z]+_[a-z0-9])'
      || '|(?:www\.|https?:|\y(wa|t)\.me\y|\.(com|in|org|net|co|io|me)\y)'
      || '|(?:\y[a-z]\s+[a-z]\s+[a-z]\s+[a-z]\y)'
      || '|(?:\ydot\s+(com|in|org|net|co|io|me)\y)') then return 'contact'; end if;

  -- Claims: ratings, rankings, toppers, counts of students, discounts, offers, free trials or demos, guarantees, seats left, "favourite", "certified". As 202612141828, letter for letter.
  if n ~ ('\y(number|no\.?)\s*1\y|#\s*1\y|\y[0-9]+\s*-?\s*stars?\y|\ystar[- ]rated\y|\y(top|highly|best|well|five|four|5|4|4\.[0-9])[- ]rated\y|\yrated\s+([0-9]|number|no\.?)|\yratings?\y|' || U&'[\2605\2B50]' || '|\ytoppers?\y'
    || '|\ymost (popular|loved|trusted|preferred)\y|\yranked\y|\yguarantee[ds]?\y|\ypercent off\y|%\s*off\y|\y[0-9]+\s*%\s*(results?|success|pass)\y|\ydiscounts?\y|\yfree\s+(trial|trials|demo|demos|class|classes|session|sessions|lesson|lessons)\y'
    || '|\y(special|festive|limited|launch|diwali|exclusive|early[- ]bird|best)\s+offers?\y|\yoffers?\s+(valid|ends|till|until)\y|\ylimited\s+(seats|slots|period|time|batch|batches|offer)\y'
    || '|\yenrol+(ment)?\s+now\y|\yjoin now\y|\ybook now\y|\yhurry\y|\yin-demand\y|\yhigh demand\y|\ymarketing\y|\yfunnel\y|\ystudents love\y|\ytrusted by\y'
    || '|\y[0-9][0-9,]*\s*\+\s*(happy |satisfied )?(students|parents|families|kids|children|learners)\y|\y[0-9][0-9,]*\s+(happy|satisfied|trusted)\s+(students|parents|families|kids|children|learners)\y'
    -- L5b: a bare count of learners or parents (client COUNT_CLAIM in src/coachpage/validate.ts; U&'\2013' is the en dash).
    || '|(?<!\y(to|of|upto|max|maximum|under|below|no more than|not more than|fewer than|less than|at most)\s+)(?<![-' || U&'\2013' || '/]\s*)\y[0-9][0-9,]*\s+(students|parents|families|kids|children|learners)\y(?!\s+(per|each|in each|(in )?(a|one) (batch|class|group|session)))'
    -- L5b claim gaps (client PRAISE_CLAIMS): "best in <place>" (not "do your best in class"), awards, "leading"/"renowned" teacher.
    || '|(?<!\y(do|does|did|doing|try|tries|trying|give|gives|giving)\s+(your|their|our|my|his|her|its)\s+)\ybest in\y|\yaward[- ]?winning\y'
    || '|\y(leading|renowned|reputed|famous|premier|acclaimed)\s+(\w+\s+)?(coach|coaches|teacher|teachers|tutor|tutors|academy|trainer|trainers|institute|class|classes|school)\y'
    || '|\y(taught|trained|coached|mentored)\s+(over\s+|more than\s+|about\s+)?[0-9]|\yonly\s+[0-9]+\s+(seats?|slots?|places?|spots?)\y|\y(seats?|slots?|spots?)\s+left\y'
    || '|\y(best|top)\s+(\w+\s+)?(coach|teacher|tutor|academy|trainer|institute)\y|\y(best|top)\s+(class|classes)\y|\yfavou?rites?\y|\y(first|top|number one|no\.? 1)\s+choice\y|\ycertified\y')
    then return 'claim'; end if;

  -- Address: a landmark word after near/behind/opposite/above..., Hindi landmarks, house numbers, sectors, blocks, lanes and galis, crosses and mains, PIN codes; and named roads and buildings, with their capitals.
  if n ~ ('(?:\y(near|behind|beside|besides|opposite|opp\.?|next to|close to|in front of|above|below|across from)\s+((the|a|an)\s+)?(\S+\s+){0,3}(mall|temple|mandir|school|station|metro|market|park|church|masjid|mosque|gurudwara|road|chowk|circle|signal|hospital|clinic|bank|atm|college|lake|gate|tower|complex|bus stop|bus stand|petrol pump|cafe|restaurant|hotel|dhaba|shop|store|stores|sweets|bakery|medical|chemist|pharmacy|showroom|building|apartments?|theatre|cinema|hall|tree|statue|ground|garden|bridge|flyover|junction|post office|water tank|gym|salon|office)\y)'
      || '|(?:\y[a-z]+\s+(ke|ki)\s+(paas|samne|saamne|peeche|pichhe|bagal)\y)'
      || '|(?:\y([0-9]{2,}\s*/\s*[0-9]+|[0-9]+\s*/\s*[0-9]{2,})\y)'
      || '|(?:#\s*[0-9]+)'
      || '|(?:\y[a-z]-[0-9]{1,4}\y)'
      || '|(?:\y[0-9]+\s*(st|nd|rd|th)?\s*,?\s*(cross|main|road|street|lane|layout|sector|block|floor|stage)\y)'
      || '|(?:\y(sector|sec|block|blk|floor|flat|house|plot|door|apt|apartment|gali|street|cross|main|road|wing|no\.)\s*(no\.?\s*)?[#:]?\s*[0-9]+[a-z]?\y)'
      || '|(?:(?<!swim )(?<!swimming )(?<!bowling )\ylane\s*(no\.?\s*)?[0-9]+[a-z]?\y)'
      || '|(?:\y(blk|block|sector|sec|wing)\s+[a-z]\y)'
      || '|(?:\y[0-9]+[a-z]?,?\s+([^[:space:][:digit:],]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\y)'
      || '|(?:(^|[^0-9])[1-9][0-9]{5}([^0-9]|$))'
      || '|(?:\y[1-9][0-9]{2}[[:space:]-]0[0-9]{2}\y)')
    or f ~ '\y(?!(?:Main|The|Our|My|This|That|Every|Each|One|Old|New|Swim|Swimming|Bowling)\s)[A-Z][A-Za-z.]*\s+([Rr]oad|[Rr]d|[Cc]ross|[Ss]treet|[Ll]ane|[Ll]ayout|[Aa]partments?|[Tt]owers?|[Ss]ociety|[Hh]eights|[Rr]esidency|[Ee]nclave)\y'
    then return 'address'; end if;
  return null;
end $f$;
  -- A child of the list in a public text; tokens: what roster_tokens makes. A part of a name that does not stand in the text at all is passed over without a pattern of its own.
  create or replace function coach_private.public_text_child(t text, tokens text[]) returns boolean language plpgsql immutable set search_path = '' as $f$
declare k text; c text; m text; tok text; sep text;
begin
  if coalesce(cardinality(tokens), 0) = 0 then return false; end if;
  -- Learner names: whole word, optional possessive "s"; also with dotted or spaced single letters joined (A.a.r.a.v).
  sep := coach_private.name_separators(); k := coach_private.name_key(t); c := k;
  for m in select x[1] from regexp_matches(k, '((?<![^' || sep || '])[^' || sep || '](?:[-._' || U&'\00B7' || '[:space:]]+[^' || sep || '](?![^' || sep || '])){2,})', 'g') x loop
    c := replace(c, m, regexp_replace(m, '[-._' || U&'\00B7' || '[:space:]]+', '', 'g'));
  end loop;
  foreach tok in array tokens loop
    continue when left(tok, 1) = E'\t'; -- a whole name, for the shared rule below
    continue when strpos(k, tok) = 0 and strpos(c, tok) = 0;
    tok := regexp_replace(tok, '([.*+?^${}()|\[\]\\])', '\\\1', 'g');
    if k ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') or c ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') then return true; end if;
  end loop;
  -- The rule for families (202612231930), on the whole names: it also hears a name with an Indian ending and a name written as one word.
  return coach_private.text_names_child(t, array(select substr(x, 2) from unnest(tokens) x where left(x, 1) = E'\t'));
end $f$;

  -- As before: contact, claim, address, child, in this order; null when nothing is wrong.
  create or replace function coach_private.public_text_error(t text, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $f$
declare f text := coach_private.fold_text(t); kind text;
begin
  if btrim(f) = '' then return null; end if;
  kind := coach_private.public_text_kind(f, coach_private.normalise_public_text(lower(f)));
  if kind is null and coach_private.public_text_child(t, tokens) then kind := 'child'; end if;
  return case when kind is not null then jsonb_build_object('kind', kind) end;
end $f$;

  -- Several texts of one page: contact, claim and address for all of them first, then the names, so that the patterns of the two do not push each other out at every text. One answer for each text, in its place.
  create or replace function coach_private.public_text_kinds(texts text[], tokens text[], out kinds text[], out norms text[]) returns record language plpgsql immutable set search_path = '' as $f$
declare folds text[] := '{}'; f text; n text; i int;
begin
  kinds := '{}'; norms := '{}';
  for i in 1 .. coalesce(cardinality(texts), 0) loop
    f := coach_private.fold_text(texts[i]); n := coach_private.normalise_public_text(lower(f)); folds := folds || f; norms := norms || n; kinds := kinds || coach_private.public_text_kind(f, n);
  end loop;
  for i in 1 .. coalesce(cardinality(texts), 0) loop
    if kinds[i] is null and btrim(folds[i]) <> '' and coach_private.public_text_child(texts[i], tokens) then kinds[i] := 'child'; end if;
  end loop;
end $f$;
  -- What is wrong with each named text; also a mobile number cut across two of them (98765 in one, 43210 in another): both are marked.
  create or replace function coach_private.named_text_errors(keys text[], texts text[], tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $f$
declare errs jsonb; k text; kinds text[]; norms text[];
begin
  select x.kinds, x.norms into kinds, norms from coach_private.public_text_kinds(texts, coach_private.tokens_needed(texts, tokens)) x;
  select coalesce(jsonb_object_agg(u.f, coach_private.page_field_message(u.kind)), '{}'::jsonb) into errs from unnest(keys, kinds) u(f, kind) where u.kind is not null;
  for k in
    with runs as (select u.f, array_to_string(g, '') d from unnest(keys, norms) u(f, n), coach_private.digit_runs(u.n) g where translate(u.n, '0123456789', '') <> u.n)
    select distinct y.f from runs a join runs b on a.f <> b.f and length(a.d) between 3 and 7 and length(b.d) between 3 and 7 and (a.d || b.d) ~ '^(91|0)?[6-9][0-9]{9}$',
      lateral (values (a.f), (b.f)) y(f)
  loop
    if not errs ? k then errs := errs || jsonb_build_object(k, coach_private.page_field_message('contact')); end if;
  end loop;
  return errs;
end $f$;
  create or replace function coach_private.page_field_errors(v jsonb, tokens text[]) returns jsonb language sql immutable set search_path = '' as $f$
  select coach_private.named_text_errors(array_agg(x.f order by x.i), array_agg(x.val order by x.i), tokens) from jsonb_each_text(v) with ordinality x(f, val, i)
$f$;
  create or replace function coach_private.faq_field_errors(v jsonb, tokens text[]) returns jsonb language sql immutable set search_path = '' as $f$
  select coach_private.named_text_errors(array_agg(x.f order by x.i), array_agg(v->>x.f order by x.i), tokens) from jsonb_object_keys(coalesce(v, '{}'::jsonb)) with ordinality x(f, i)
$f$;

  -- The names rule reads the same text again and again. A text of plain letters, signs and figures only (as many bytes as characters) needs none of the steps for other letters: no pattern for them is read. Every other text goes the way it went.
  create or replace function coach_private.name_key(t text) returns text language sql immutable set search_path = '' as $f$
  select case when octet_length(t) = char_length(t) then lower(t) else lower(coach_private.conf_round(lower(coach_private.conf_round(coach_private.fold_text(t))))) end
$f$;
  create or replace function coach_private.name_tidy(t text) returns text language sql immutable set search_path = '' as $f$
  select case when octet_length(t) = char_length(t) and translate(t, E'\x01\x02\x03\x04\x05\x06\x07\x08\x0E\x0F\x10\x11\x12\x13\x14\x15\x16\x17\x18\x19\x1A\x1B\x1C\x1D\x1E\x1F\x7F', '') = t then t
    else regexp_replace(regexp_replace(regexp_replace(t, '[\u0001-\u0008\u000E-\u001F\u007F-\u0084\u0086-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\U000E0000-\U000E0FFF]', '', 'g'), '[\u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]', ' ', 'g'), '[A-Za-z\u00C0-\u024F\u1E00-\u1EFF][\u0300-\u036F]*(?=[\u0590-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF])|[\u0590-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF](?=[A-Za-z\u00C0-\u024F\u1E00-\u1EFF])', '\& ', 'g') end
$f$;
  create or replace function coach_private.name_words(t text, joined boolean default false) returns text[] language plpgsql immutable set search_path = '' as $f$
declare
  s text := coach_private.name_separators(); one text := '[^' || s || ']'; gap text := '[-._' || U&'\00B7' || '[:space:]]+'; written text := '[^' || s || ']*[\u0900-\u109F\u1780-\u17FF][^' || s || ']*';
  plain boolean := coalesce(octet_length(t) = char_length(t), false); raw text := case when plain then lower(t) else lower(normalize(regexp_replace(coalesce(t, ''), '[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]', '', 'g'), NFC)) end; found text[]; chunks text[]; k text; c text; m text; result text[] := '{}'; extra text[] := '{}';
begin
  if plain then found := '{}'; chunks := array[raw]; else found := array(select x[1] from regexp_matches(raw, '(' || written || ')', 'g') x); chunks := regexp_split_to_array(raw, written); end if;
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
end $f$;
  revoke all on function coach_private.public_text_kind(text, text), coach_private.public_text_child(text, text[]), coach_private.public_text_kinds(text[], text[]), coach_private.named_text_errors(text[], text[], text[]) from public, anon, authenticated, service_role;

  -- What was written is what was tested.
  for r in select * from (values
    ('coach_private.strip_marks(text)', '121406d448d1f8737b4e209d2cef04c4'),
    ('coach_private.fold_text(text)', '04718ac48fced0408af2d3b32eea6ce5'),
    ('coach_private.normalise_public_text(text)', 'aec906f23386483c8bc93b8780d01a1a'),
    ('coach_private.name_key(text)', '501a59c4ef7ee2881b954e6179894da1'),
    ('coach_private.name_tidy(text)', '72a63a9531d93ef77121fabecceff321'),
    ('coach_private.name_words(text,boolean)', '08f75c692e7c1d5d40251adffa18a5bd'),
    ('coach_private.public_text_error(text,text[])', '4015ee098c98d508b76a245acd1e4310'),
    ('coach_private.page_field_errors(jsonb,text[])', 'c52d9531aa8ad7ba1bcc69a7ac9534ca'),
    ('coach_private.faq_field_errors(jsonb,text[])', '948d97bb61281474092b3e9fafe743f6'),
    ('coach_private.public_text_kind(text,text)', '95919e4ef97165719e9ac2995f0ab479'),
    ('coach_private.public_text_child(text,text[])', '6d3158d6298f550f84acf828362332bf'),
    ('coach_private.public_text_kinds(text[],text[])', 'a84c11c17f7aa749486768393dec36be'),
    ('coach_private.named_text_errors(text[],text[],text[])', '5391395c4c0def02147e1222e2068153')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % differs from the tested text (%)', r.f, now_is; end if;
  end loop;
end $file$;
