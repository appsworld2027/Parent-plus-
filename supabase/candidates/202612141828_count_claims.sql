-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.1 (P146, lane L5b, 14 Dec 2026): the shared public-text validator also refuses a bare count of
-- learners or parents ("25 students", "five kids"; L9 gap), "best in <place>",
-- "award-winning" and "leading/renowned <teacher>" (P137 gaps). Group sizes and age ranges pass ("up to 6 children", "4 to 7 kids", "6 children
-- per batch"). Client mirror: COUNT_CLAIM in src/coachpage/validate.ts; parity: tests/v4plus/coachpage-parity-db.test.ts.
-- Replaces coach_private.public_text_error only (body of 202612141826_coach_page_snapshot_b.sql plus one claim alternative). Applies AFTER
-- 1825 (parts 01-10), 1826 (a-c) and 1827. ASCII only, sealed (src/coachpage/sqlSeal.mjs).
-- Rollback: re-create coach_private.public_text_error from 202612141826_coach_page_snapshot_b.sql.
begin;
create or replace function coach_private.public_text_error(t text, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  f text := coach_private.fold_text(t); low text; n text; c text; w text; m text; g text[]; run int := 0; best int := 0; tok text; sep text; vals int[] := '{}'; k text;
  words text[] := array['zero','oh','one','two','three','four','five','six','seven','eight','nine','shunya','ek','teen','char','paanch','chhe','saat','aath','nau','zeero','won','tu','too','fore','fiv','siks','sevn','sevan','ate','nein','nain'];
begin
  if btrim(f) = '' then return null; end if;
  low := lower(f); n := coach_private.normalise_public_text(low);

  -- Contact. A run of six or more number words is a spelled-out phone number. Phone runs: an Indian mobile, or 10+ digits that are not a list
  -- of 3-4 digit prices or years (V4 scenario N3: nine digits in groups is allowed). Emails, handles, platforms, links, spaced letters.
  -- A run of six or more number words is a spelled-out phone number, unless it just counts up (one two three ...).
  foreach w in array regexp_split_to_array(low, '[^a-z]+') || array['']::text[] loop
    if w = any (words) then vals := vals || (array['0','0','1','2','3','4','5','6','7','8','9','0','1','3','4','5','6','7','8','9','0','1','2','2','4','5','6','7','7','8','9','9'])[array_position(words, w)]::int;
    elsif w in ('double','triple') then vals := vals || null::int;
    else
      if cardinality(vals) > 0 and exists (select 1 from generate_subscripts(vals, 1) i where i > 1 and (vals[i] is null or vals[i - 1] is null or vals[i] <> vals[i - 1] + 1)) then best := greatest(best, cardinality(vals)); end if;
      vals := '{}';
    end if;
  end loop;
  if best >= 6 or n ~ '[0-9]{10,}' then return jsonb_build_object('kind', 'contact'); end if;
  for g in select coach_private.digit_runs(n) loop
    if array_to_string(g, '') ~ '^(91|0)?[6-9][0-9]{9}$' or (length(array_to_string(g, '')) >= 10 and not (cardinality(g) > 1 and not exists (select 1 from unnest(g) x where length(x) not between 3 and 4))) then
      return jsonb_build_object('kind', 'contact'); end if;
  end loop;
  if n ~ '@' or n ~ '\y(ig|insta|instagram|fb|facebook|youtube|yt|telegram|telegrm|whatsapp|whats app|whatsap|watsapp|snapchat|gmail|yahoo|outlook|hotmail|rediff|rediffmail|zoho|proton|protonmail|icloud|the gram)\y'
    or n ~ '\y(on|via)\s+signal\y|\ysignal\s+(app|me|id)\y' or n ~ '\ydiscord\y(?!-)' or n ~ '\ysnap\s+\S*[_.0-9]' or n ~ '\y[a-z]+_[a-z0-9]' or n ~ 'www\.|https?:|\y(wa|t)\.me\y|\.(com|in|org|net|co|io|me)\y'
    or n ~ '\y[a-z]\s+[a-z]\s+[a-z]\s+[a-z]\y' or n ~ '\ydot\s+(com|in|org|net|co|io|me)\y' then return jsonb_build_object('kind', 'contact'); end if;

  -- Claims: ratings, rankings, toppers, counts of students, discounts, offers, free trials or demos, guarantees, seats left, "favourite", "certified".
  if n ~ ('\y(number|no\.?)\s*1\y|#\s*1\y|\y[0-9]+\s*-?\s*stars?\y|\ystar[- ]rated\y|\y(top|highly|best|well|five|four|5|4|4\.[0-9])[- ]rated\y|\yrated\s+([0-9]|number|no\.?)|\yratings?\y|' || U&'[\2605\2B50]' || '|\ytoppers?\y'
    || '|\ymost (popular|loved|trusted|preferred)\y|\yranked\y|\yguarantee[ds]?\y|\ypercent off\y|%\s*off\y|\y[0-9]+\s*%\s*(results?|success|pass)\y|\ydiscounts?\y|\yfree\s+(trial|trials|demo|demos|class|classes|session|sessions|lesson|lessons)\y'
    || '|\y(special|festive|limited|launch|diwali|exclusive|early[- ]bird|best)\s+offers?\y|\yoffers?\s+(valid|ends|till|until)\y|\ylimited\s+(seats|slots|period|time|batch|batches|offer)\y'
    || '|\yenrol+(ment)?\s+now\y|\yjoin now\y|\ybook now\y|\yhurry\y|\yin-demand\y|\yhigh demand\y|\ymarketing\y|\yfunnel\y|\ystudents love\y|\ytrusted by\y'
    || '|\y[0-9][0-9,]*\s*\+\s*(happy |satisfied )?(students|parents|families|kids|children|learners)\y|\y[0-9][0-9,]*\s+(happy|satisfied|trusted)\s+(students|parents|families|kids|children|learners)\y'
    -- L5b: a bare count of learners or parents (client COUNT_CLAIM in src/coachpage/validate.ts; U&'\2013' is the en dash).
    || '|(?<!\y(to|of|upto|max|maximum|under|below|or|and|no more than|not more than|fewer than|less than|at most)\s+)(?<![-' || U&'\2013' || '/]\s*)\y[0-9][0-9,]*\s+(students|parents|families|kids|children|learners)\y(?!\s+(per|each|in each|(in )?(a|one) (batch|class|group|session)))'
    -- L5b claim gaps (client PRAISE_CLAIMS): "best in <place>" (not "do your best in class"), awards, "leading"/"renowned" teacher.
    || '|(?<!\y(do|does|did|doing|try|tries|trying|give|gives|giving)\s+(your|their|our|my|his|her|its)\s+)\ybest in\y|\yaward[- ]?winning\y'
    || '|\y(leading|renowned|reputed|famous|premier|acclaimed)\s+(\w+\s+)?(coach|coaches|teacher|teachers|tutor|tutors|academy|trainer|trainers|institute|class|classes|school)\y'
    || '|\y(taught|trained|coached|mentored)\s+(over\s+|more than\s+|about\s+)?[0-9]|\yonly\s+[0-9]+\s+(seats?|slots?|places?|spots?)\y|\y(seats?|slots?|spots?)\s+left\y'
    || '|\y(best|top)\s+(\w+\s+)?(coach|teacher|tutor|academy|trainer|institute)\y|\y(best|top)\s+(class|classes)\y|\yfavou?rites?\y|\y(first|top|number one|no\.? 1)\s+choice\y|\ycertified\y')
    then return jsonb_build_object('kind', 'claim'); end if;

  -- Address: a landmark word after near/behind/opposite/above..., Hindi landmarks, house numbers, sectors, blocks, lanes and galis,
  -- crosses and mains, named roads and buildings (capitalised, case-sensitive), PIN codes.
  if n ~ '\y(near|behind|beside|besides|opposite|opp\.?|next to|close to|in front of|above|below|across from)\s+((the|a|an)\s+)?(\S+\s+){0,3}(mall|temple|mandir|school|station|metro|market|park|church|masjid|mosque|gurudwara|road|chowk|circle|signal|hospital|clinic|bank|atm|college|lake|gate|tower|complex|bus stop|bus stand|petrol pump|cafe|restaurant|hotel|dhaba|shop|store|stores|sweets|bakery|medical|chemist|pharmacy|showroom|building|apartments?|theatre|cinema|hall|tree|statue|ground|garden|bridge|flyover|junction|post office|water tank|gym|salon|office)\y'
    or n ~ '\y[a-z]+\s+(ke|ki)\s+(paas|samne|saamne|peeche|pichhe|bagal)\y' or n ~ '\y([0-9]{2,}\s*/\s*[0-9]+|[0-9]+\s*/\s*[0-9]{2,})\y' or n ~ '#\s*[0-9]+' or n ~ '\y[a-z]-[0-9]{1,4}\y'
    or n ~ '\y[0-9]+\s*(st|nd|rd|th)?\s*,?\s*(cross|main|road|street|lane|layout|sector|block|floor|stage)\y'
    or n ~ '\y(sector|sec|block|blk|floor|flat|house|plot|door|apt|apartment|gali|street|cross|main|road|wing|no\.)\s*(no\.?\s*)?[#:]?\s*[0-9]+[a-z]?\y'
    or n ~ '(?<!swim )(?<!swimming )(?<!bowling )\ylane\s*(no\.?\s*)?[0-9]+[a-z]?\y'
    or n ~ '\y(blk|block|sector|sec|wing)\s+[a-z]\y' or n ~ '\y[0-9]+[a-z]?,?\s+([^[:space:][:digit:],]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\y'
    or n ~ '(^|[^0-9])[1-9][0-9]{5}([^0-9]|$)' or n ~ '\y[1-9][0-9]{2}[[:space:]-]0[0-9]{2}\y'
    or f ~ '\y(?!(?:Main|The|Our|My|This|That|Every|Each|One|Old|New|Swim|Swimming|Bowling)\s)[A-Z][A-Za-z.]*\s+([Rr]oad|[Rr]d|[Cc]ross|[Ss]treet|[Ll]ane|[Ll]ayout|[Aa]partments?|[Tt]owers?|[Ss]ociety|[Hh]eights|[Rr]esidency|[Ee]nclave)\y'
    then return jsonb_build_object('kind', 'address'); end if;

  -- Learner names: whole word, optional possessive "s"; also with dotted or spaced single letters joined (A.a.r.a.v).
  sep := coach_private.name_separators(); k := coach_private.name_key(t); c := k;
  for m in select x[1] from regexp_matches(k, '((?<![^' || sep || '])[^' || sep || '](?:[-._' || U&'\00B7' || '[:space:]]+[^' || sep || '](?![^' || sep || '])){2,})', 'g') x loop
    c := replace(c, m, regexp_replace(m, '[-._' || U&'\00B7' || '[:space:]]+', '', 'g'));
  end loop;
  foreach tok in array coalesce(tokens, '{}'::text[]) loop
    tok := regexp_replace(tok, '([.*+?^${}()|\[\]\\])', '\\\1', 'g');
    if k ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') or c ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') then return jsonb_build_object('kind', 'child'); end if;
  end loop;
  return null;
end $$;
revoke all on function coach_private.public_text_error(text, text[]) from public, anon, authenticated;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.public_text_error(text, text[])'::regprocedure) is distinct from 'ffeffe79365f62d743e917e4dd84cdc3' then
    raise exception '202612141828_count_claims: body of coach_private.public_text_error differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
