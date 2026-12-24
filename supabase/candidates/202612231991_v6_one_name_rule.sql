-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 (P280 on 804c7b4f6; V6-R-26, AGENTS.md A8): one list of children and one rule for families and guests.
-- 1. A guest read a child's name on a coach's public page in a class called after them, when the name had an Indian ending (kabir-ki, mira-cha) or was written as one word (Annemarie for
--    Anne-Marie Roy): the public checks still used their own older rule. They all go through public_text_error with the list roster_tokens makes. That list now also carries each whole name,
--    marked with a tab, and public_text_error also asks text_names_child (202612231930). Nothing the older rule refused is let through. With it: class names on the page, the page and FAQ
--    checks on publishing, and the re-check of a published page when a child is added or renamed.
-- 2. A child who has left the academy (archived) was named to every family: the checks looked only at children who are still there. New private child_names(academy, except): every child, those
--    who left too. Used by the check on feedback, class messages and month cards, on private messages, on teaching plans, and for the class name families read.
-- 3. get_shared_page_batches (and get_page_batches_by_ref, which calls it) answers a guest only the classes the coach put on the page, as the timings already did. Before, also name, id and seats of the others.
-- A class whose name names a child stays on the page as "Class group"; the page stays.
-- Also re-created: the earlier check when a page draft is saved (coach_page_no_child_names) and the one on a coach's display name (coach_persona_name_check; the coach's own name stays allowed).
-- Same arguments, answers and grants. Apply after 202612231930, 1940, 1960 and 1970 and 202612232120. Safe to run again.
-- CHANGES PUBLISHED TEXT, last two statements: pages and FAQ answers already published are checked once more. A field that names a child is taken off the page and the coach is told on their own page
-- editor (coach_page_removals), as when a child is added; a page whose activity names a child goes off, the rule since W3.0. The coach's own drafts are not touched.
-- Rollback: run the bodies of the files named above each function again.
do $$ begin
  if to_regprocedure('coach_private.text_names_child(text,text[],text)') is null or to_regprocedure('coach_private.names_beyond(text,text[],text[])') is null
    or to_regprocedure('coach_private.class_name_for_families(uuid,text)') is null or to_regprocedure('coach_private.plan_names_nobody()') is null or to_regprocedure('public.v6_page_extra(text)') is null then
    raise exception '202612231991: apply 202612231930, 202612231940, 202612231960, 202612231970 and 202612232120 first; nothing applied'; end if;
end $$;

-- The one list: every child of the academy, those who left too.
create or replace function coach_private.child_names(target_academy uuid, except_for uuid[] default '{}') returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(s.name), '{}') from public.students s where s.academy_id = target_academy and not (s.id = any(coalesce(except_for, '{}')));
$$;
revoke all on function coach_private.child_names(uuid, uuid[]) from public, anon, authenticated;

-- 202612141826_a: the parts of each name, and now each whole name behind a tab.
create or replace function coach_private.roster_tokens(names text[]) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct p), '{}') from (
    select p from unnest(coalesce(names, '{}')) nm, regexp_split_to_table(coach_private.name_key(nm), '[' || coach_private.name_separators() || ']+') p where char_length(p) >= 2
    union all select E'\t' || btrim(nm) from unnest(coalesce(names, '{}')) nm where btrim(coalesce(nm, '')) <> '') x(p)
$$;

-- 202612141828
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
    || '|(?<!\y(to|of|upto|max|maximum|under|below|no more than|not more than|fewer than|less than|at most)\s+)(?<![-' || U&'\2013' || '/]\s*)\y[0-9][0-9,]*\s+(students|parents|families|kids|children|learners)\y(?!\s+(per|each|in each|(in )?(a|one) (batch|class|group|session)))'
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
    continue when left(tok, 1) = E'\t'; -- a whole name, for the shared rule below
    tok := regexp_replace(tok, '([.*+?^${}()|\[\]\\])', '\\\1', 'g');
    if k ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') or c ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') then return jsonb_build_object('kind', 'child'); end if;
  end loop;
  -- The rule for families (202612231930), on the whole names: it also hears a name with an Indian ending and a name written as one word.
  if coach_private.text_names_child(t, array(select substr(x, 2) from unnest(tokens) x where left(x, 1) = E'\t')) then return jsonb_build_object('kind', 'child'); end if;
  return null;
end $$;

-- Reading 500 names is the slow part, so several texts are asked together, and apart only when something is found. '|' stands between two names in the rule and ends every pattern of the older one.
create or replace function coach_private.tokens_needed(texts text[], tokens text[]) returns text[] language sql immutable set search_path = '' as $$
  select case when coach_private.text_names_child(array_to_string(texts, E'\n|\n'), array(select substr(x, 2) from unnest(tokens) x where left(x, 1) = E'\t')) then tokens
    else array(select x from unnest(tokens) x where left(x, 1) <> E'\t') end;
$$;
-- The texts guests may read, of those given: halves until a half is clean or one text is left.
create or replace function coach_private.clean_texts(texts text[], tokens text[]) returns text[] language plpgsql immutable set search_path = '' as $$
declare n int := coalesce(cardinality(texts), 0);
begin
  if n = 0 or coach_private.public_text_error(array_to_string(texts, E'\n|\n'), tokens) is null then return coalesce(texts, '{}'); end if;
  if n = 1 then return '{}'; end if;
  return coach_private.clean_texts(texts[1:n/2], tokens) || coach_private.clean_texts(texts[n/2+1:n], tokens);
end $$;
revoke all on function coach_private.tokens_needed(text[], text[]), coach_private.clean_texts(text[], text[]) from public, anon, authenticated;

-- 202612141829_a
create or replace function coach_private.page_field_errors(v jsonb, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare errs jsonb; k text;
begin
  tokens := coach_private.tokens_needed(array(select x.val from jsonb_each_text(v) x(f, val)), tokens);
  select coalesce(jsonb_object_agg(x.f, coach_private.page_field_message(e->>'kind')), '{}'::jsonb) into errs
  from jsonb_each_text(v) x(f, val), coach_private.public_text_error(x.val, tokens) e where e is not null;
  for k in
    with runs as (select x.f, array_to_string(g, '') d from jsonb_each_text(v) x(f, val),
        coach_private.digit_runs(coach_private.normalise_public_text(lower(coach_private.fold_text(x.val)))) g)
    select distinct y.f from runs a join runs b on a.f <> b.f and length(a.d) between 3 and 7 and length(b.d) between 3 and 7 and (a.d || b.d) ~ '^(91|0)?[6-9][0-9]{9}$',
      lateral (values (a.f), (b.f)) y(f)
  loop
    if not errs ? k then errs := errs || jsonb_build_object(k, coach_private.page_field_message('contact')); end if;
  end loop;
  return errs;
end $$;

-- 202612141840
create or replace function coach_private.faq_field_errors(v jsonb, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare errs jsonb; k text; keys text[] := array(select jsonb_object_keys(coalesce(v, '{}'::jsonb)));
begin
  tokens := coach_private.tokens_needed(array(select v->>f from unnest(keys) f), tokens);
  select coalesce(jsonb_object_agg(f, coach_private.page_field_message(e->>'kind')), '{}'::jsonb) into errs
  from unnest(keys) f, coach_private.public_text_error(v->>f, tokens) e where e is not null;
  for k in
    with runs as (select f, array_to_string(g, '') d from unnest(keys) f, coach_private.digit_runs(coach_private.normalise_public_text(lower(coach_private.fold_text(v->>f)))) g)
    select distinct x.f from runs a join runs b on a.f <> b.f and length(a.d) between 3 and 7 and length(b.d) between 3 and 7 and (a.d || b.d) ~ '^(91|0)?[6-9][0-9]{9}$',
      lateral (values (a.f), (b.f)) x(f)
  loop
    if not errs ? k then errs := errs || jsonb_build_object(k, coach_private.page_field_message('contact')); end if;
  end loop;
  return errs;
end $$;

-- 202612141829_b
create or replace function coach_private.page_timings(owner uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare clean text[] := coach_private.clean_texts(array(select b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null), coach_private.learner_tokens(owner));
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

-- 202612160911
create or replace function public.get_shared_page_batches(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; clean text[];
begin
  if p_token is null or length(p_token) <> 64 then return '[]'::jsonb; end if;
  select c.user_id into owner from public.coach_pages c join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and c.token = p_token;
  if owner is null then return '[]'::jsonb; end if;
  clean := coach_private.clean_texts(array(select b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null), coach_private.learner_tokens(owner));
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', case when x.name = any(clean) then x.name else 'Class group' end,
      'seats', case when coach_private.trial_seats_free(x.id, null) > 0 then 'open' else 'full' end) order by x.name, x.id)
    from (select b.id, b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null order by b.name, b.id limit 50) x), '[]'::jsonb);
end $$;

-- 202612232120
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
  if p_ref is null then clean := coach_private.clean_texts(array(select b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null), toks); end if;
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

-- 202612051550, each field on its own
create or replace function coach_private.coach_page_no_child_names() returns trigger language plpgsql security definer set search_path = '' as $$
declare toks text[] := coach_private.learner_tokens(new.user_id); said text;
begin
  foreach said in array array[new.activity, new.about, new.age_group, new.area, new.price_note] loop
    -- Asked by itself too: public_text_error names a phone number or an address first.
    if coach_private.text_names_child(said, array(select substr(x, 2) from unnest(toks) x where left(x, 1) = E'\t')) or coach_private.public_text_error(said, toks) ->> 'kind' = 'child' then raise exception 'Do not name children on this page' using errcode = '22023'; end if;
  end loop;
  return new;
end $$;

-- 202612141831
create or replace function coach_private.coach_persona_name_check() returns trigger language plpgsql security definer set search_path = '' as $$
declare e jsonb; toks text[]; own text; owns text[];
begin
  -- QA #483 (A8): refuse a write to another coach's row BEFORE reading any roster, so the error never reveals whether a name is one
  -- of that coach's learners (22023 vs 42501). App users carry a JWT subject; server roles (service_role, postgres) have none.
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if new.display_name is null or btrim(new.display_name) = '' then return new; end if;
  if tg_op = 'UPDATE' and new.display_name is not distinct from old.display_name then return new; end if;
  -- QA #477 HIGH (D-V4P-L3-09): the coach's own profile-name tokens are exempt from the child check; nothing else is.
  select pp.name into own from public.provider_profiles pp where pp.user_id = new.user_id;
  owns := array(select t from unnest(coach_private.roster_tokens(array[own])) t where left(t, 1) <> E'\t');
  toks := array(select t from unnest(coach_private.learner_tokens(new.user_id)) t where left(t, 1) <> E'\t' and t <> all (owns));
  e := coach_private.public_text_error(new.display_name, toks);
  -- The shared rule too, without the children whose every name part is the coach's own.
  if e is null and coach_private.text_names_child(new.display_name, array(select n from unnest(coach_private.learner_names(new.user_id)) n
      where exists (select 1 from unnest(coach_private.roster_tokens(array[n])) t where left(t, 1) <> E'\t' and t <> all (owns))), own) then e := jsonb_build_object('kind', 'child'); end if;
  if e is not null then
    raise exception '%', case when e->>'kind' = 'contact' then 'Your display name cannot include phone numbers, emails, handles or links.'
      else coach_private.page_field_message(e->>'kind') end using errcode = '22023';
  end if;
  return new;
end $$;

-- 202612231930
create or replace function coach_private.assert_note_names_no_other_child(target_academy uuid, audience_kind text, recipients uuid[], note_text text)
returns void language plpgsql stable security definer set search_path = '' as $$
declare others text[]; own text;
begin
  others := coach_private.child_names(target_academy, case when audience_kind = 'batch' then '{}' else recipients end);
  if audience_kind <> 'batch' and cardinality(recipients) = 1 then select s.name into own from public.students s where s.id = recipients[1] and s.academy_id = target_academy; end if;
  if coach_private.text_names_child(note_text, others, own) then
    if audience_kind = 'batch' then raise exception 'A message to a class cannot name a child. Take the name out.' using errcode = '22023'; end if;
    raise exception 'This note names another child. Take that name out. Nicknames are not detected, so please check.' using errcode = '22023';
  end if;
end $$;

-- 202612231940
create or replace function coach_private.message_names_no_other() returns trigger language plpgsql security definer set search_path = '' as $$
declare link public.parent_coach_links; theirs uuid[]; others text[]; owns text[]; body text := new.body; academy text;
begin
  if new.sender <> 'coach' then return new; end if;
  select * into link from public.parent_coach_links where id = new.link_id;
  theirs := array(select l.student_id from public.parent_coach_links l where l.academy_id = link.academy_id and l.parent_user_id = link.parent_user_id and l.active) || link.student_id;
  others := coach_private.child_names(link.academy_id, theirs);
  select array_agg(s.name) into owns from public.students s where s.id = any(theirs);
  -- A check-in starts with the academy's own name on a line of its own.
  select a.name into academy from public.academies a where a.id = link.academy_id;
  if starts_with(body, academy || E'\n') then body := substr(body, char_length(academy) + 1); end if;
  if coach_private.names_beyond(body, others, owns) then raise exception 'This message names another child. Take that name out. Nicknames are not detected, so please check.' using errcode = '22023'; end if;
  return new;
end $$;

-- 202612231960
create or replace function coach_private.class_name_for_families(target_academy uuid, class_name text) returns text language sql stable security definer set search_path = '' as $$
  select case when coach_private.text_names_child(class_name, coach_private.child_names(target_academy)) then 'Your class' else class_name end
$$;

-- 202612231970
create or replace function coach_private.plan_names_nobody() returns trigger language plpgsql security definer set search_path = '' as $$
declare said text;
begin
  select string_agg(btrim(v #>> '{}'), E'\n') into said from jsonb_path_query(new.stages, 'strict $.**') v
    where jsonb_typeof(v) = 'string' and not (btrim(v #>> '{}') = any(coach_private.course_lines()));
  if coach_private.text_names_child(said, coach_private.child_names(new.academy_id)) then
    raise exception 'The plan names a child. Every family reads it. Take the name out, then share it again.' using errcode = '22023';
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
select coach_private.recheck_published_page(s.user_id, coach_private.learner_tokens(s.user_id)) from public.coach_page_snapshots s;
select coach_private.recheck_published_faq(f.user_id, coach_private.learner_tokens(f.user_id)) from (select distinct user_id from public.coach_faq_published) f;
