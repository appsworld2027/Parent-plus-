-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.0 (P127, lane L5, 14 Dec 2026): published snapshot of the coach page (8.12, 16.09; MODULE-CONTRACTS 5.2).
-- Problem: in V4 (202611290040) save_coach_page updates the row guests read, so an edit is public the moment it is saved.
-- Additive only:
--  1. public.coach_page_snapshots: the ONLY record guests read. One row per shared page; it exists only while the page is shared.
--  2. public.coach_page_removals: fields the roster re-check cut from the public copy, listed for the coach ("Removed from your page").
--  3. coach_private.public_text_error(text, tokens): the one server validator for every public field, mirrored step by step by
--     src/coachpage/validate.ts (parity test over the same corpora). Pattern-based: what it does not catch is listed in the PR (residual risk).
--  4. publish_coach_page (replaced): validates every field, all-or-nothing; on failure returns field_errors and changes nothing; on success
--     copies the draft into the snapshot (version + 1), keeps the token of a page that is already shared (CP-12), new token otherwise (CP-06).
--  5. get_shared_coach_page (replaced): reads the snapshot only; a shared row with no snapshot serves nothing (never the draft).
--  6. get_my_coach_page (replaced, superset): adds published (snapshot or null), removed, unpublished_changes.
--  7. Roster re-check: after a learner is added or renamed, published fields naming them are blanked and listed; a failing Activity takes the page down.
--  8. Status off (unpublish, losing Verified) drops the snapshot. save_coach_page and unpublish_coach_page are unchanged: save writes the draft only.
--  9. Backfill: every page shared today gets a snapshot of its current public text, then the roster re-check runs over it.
-- Depends on 202611270022, 202611270023, 202611290040, 202611290060..0063 and 202612141825_unicode_name_data (Unicode tables). Validated on PGlite only (tests/v4plus/coach-page-snapshot-db.test.ts).
-- Rollback: re-create get_shared_coach_page, get_my_coach_page and publish_coach_page from 202611290040 FIRST (they read the new tables),
-- then drop the triggers recheck_on_roster_change on public.students and recheck_on_staff_change on public.academy_staff (if present), the trigger drop_snapshot_when_off on public.coach_pages, the functions
-- below and the two tables. Draft rows in coach_pages are never touched.
begin;

create table public.coach_page_snapshots (
  user_id uuid primary key references public.coach_pages(user_id) on delete cascade,
  activity text not null, about text not null, age_group text not null, area text not null, price_note text not null default '',
  version integer not null default 1 check (version >= 1), published_at timestamptz not null default now());
create table public.coach_page_removals (
  user_id uuid not null references public.coach_pages(user_id) on delete cascade, field text not null check (field in ('activity','about','age_group','area','price_note')),
  reason text not null, removed_at timestamptz not null default now(), primary key (user_id, field));
alter table public.coach_page_snapshots enable row level security;
alter table public.coach_page_removals enable row level security;
revoke all on public.coach_page_snapshots, public.coach_page_removals from public, anon, authenticated;
grant select on public.coach_page_snapshots, public.coach_page_removals to authenticated;
create policy own_only on public.coach_page_snapshots for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());
create policy own_only on public.coach_page_removals for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());

-- One pipeline, the same steps in the same order as the client mirror src/coachpage/validate.ts (parity test: tests/v4plus/coachpage-parity-db.test.ts).
-- 1. Fold (same steps as foldText in src/coachpage/validate.ts): odd spaces → space; NFKD; every Default_Ignorable_Code_Point and every
--    Mark removed (unicode_strip_class, 202612141825); NFKC; a small lookalike supplement (CONFUSABLES_FROM/TO in validate.ts); every
--    non-ASCII decimal digit → 0-9 (unicode_digits_from/to, 202612141825).
create function coach_private.lookalike_supplement(t text) returns text language sql immutable set search_path = '' as $$
  select translate(coalesce(t, ''), U&'\0430\0435\043E\0440\0441\0443\0445\0456\0458\043A\043C\043D\0442\0432\0455\0501\04BB\04CF\051B\051D\0410\0415\041E\0420\0421\0423\0425\0406\041A\041C\041D\0422\0412\0405\03BF\03B1\03B5\03B9\03B9\03BA\03BD\03C1\03C4\03C5\0391\0392\0395\0399\039A\039C\039D\039F\03A1\03A4\03A7\0251\0250\0131\0269\0261\028F\0299\1D04\1D05\1D07\026A\1D0B\029F\1D0D\0274\1D0F\1D18\0280\A731\1D1B\1D1C\1D20\1D21\1D22\1D00\0138', 'aeopcyxijkmhtbsdhlqwAEOPCYXIKMHTBSoaeiikvptuABEIKMNOPTXaaiigybcdeiklmnoprstuvwzak')
$$;
create function coach_private.strip_marks(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(normalize(coalesce(t, ''), NFKD), coach_private.unicode_strip_class(), '', 'g')
$$;
create function coach_private.fold_text(t text) returns text language sql immutable set search_path = '' as $$
  select translate(coach_private.lookalike_supplement(normalize(coach_private.strip_marks(regexp_replace(coalesce(t, ''), U&'[\00A0\1680\2000-\200A\202F\205F\3000]', ' ', 'g')), NFKC)),
    coach_private.unicode_digits_from(), coach_private.unicode_digits_to())
$$;
-- UTS #39 skeleton for name matching (nameKey in validate.ts): confusables, supplement, NFKD, strip; twice, lower-casing between.
create function coach_private.conf_round(t text) returns text language sql immutable set search_path = '' as $$
  select coach_private.strip_marks(coach_private.lookalike_supplement(coach_private.confusable_skeleton(t)))
$$;
create function coach_private.name_key(t text) returns text language sql immutable set search_path = '' as $$
  select lower(coach_private.conf_round(lower(coach_private.conf_round(coach_private.fold_text(t)))))
$$;

-- 2. Normalise (input: lower-case folded text): letters standing in for digits inside a 3+-digit token (o→0, s→5, i/l→1), "[at]", "(dot)",
--    "x at y dot z" → email, letters glued to digits split, "double/triple x", English and Hindi number words (and misspellings) → digits.
create function coach_private.normalise_public_text(low text) returns text language plpgsql immutable set search_path = '' as $$
declare n text := ' ' || coalesce(low, '') || ' '; m text; w text[] := array['zero','oh','one','two','three','four','five','six','seven','eight','nine','shunya','ek','teen','char','paanch','chhe','saat','aath','nau','zeero','won','tu','too','fore','fiv','siks','sevn','sevan','ate','nein','nain']; d text[] := array['0','0','1','2','3','4','5','6','7','8','9','0','1','3','4','5','6','7','8','9','0','1','2','2','4','5','6','7','7','8','9','9']; i int;
begin
  for m in select distinct x[1] from regexp_matches(n, '(?<![a-z0-9])([0-9osil]*[0-9][0-9osil]*)(?![a-z0-9])', 'g') x loop
    if length(regexp_replace(m, '[^0-9]', '', 'g')) >= 3 and m ~ '[osil]' then n := regexp_replace(n, '(?<![a-z0-9])' || m || '(?![a-z0-9])', translate(m, 'osil', '0511'), 'g'); end if;
  end loop;
  n := regexp_replace(n, '\s*(\[at\]|\(at\)|\{at\})\s*', '@', 'g');
  n := regexp_replace(n, '\s*(\[dot\]|\(dot\)|\{dot\})\s*', '.', 'g');
  n := regexp_replace(n, '([a-z0-9._-]+)\s+at\s+([a-z0-9-]+)\s+dot\s+([a-z]{2,})', '\1@\2.\3', 'g');
  n := regexp_replace(regexp_replace(n, '([a-z])([0-9])', '\1 \2', 'g'), '([0-9])([a-z])', '\1 \2', 'g');
  for i in 1 .. array_length(w, 1) loop
    n := regexp_replace(regexp_replace(n, '\mdouble\s+' || w[i] || '\M', repeat(d[i], 2), 'g'), '\mtriple\s+' || w[i] || '\M', repeat(d[i], 3), 'g');
  end loop;
  n := regexp_replace(regexp_replace(n, '\mdouble\s+([0-9])\M', '\1\1', 'g'), '\mtriple\s+([0-9])\M', '\1\1\1', 'g');
  for i in 1 .. array_length(w, 1) loop if w[i] <> 'oh' then n := regexp_replace(n, '\m' || w[i] || '\M', d[i], 'g'); end if; end loop;
  return n;
end $$;

-- Digit runs of normalised text (groups of digits joined by spaces, dots, brackets, slashes, plus, commas or hyphens).
create function coach_private.digit_runs(n text) returns setof text[] language sql immutable set search_path = '' as $$
  select array_remove(regexp_split_to_array(x[1], '[^0-9]+'), '') from regexp_matches(n, '([0-9]+(?:[[:space:].()/+,-]+[0-9]+)*)', 'g') x
$$;

-- 3. Word separators for names: ONE explicit code-point list (SEPARATOR_RANGES in validate.ts), not [[:alpha:]] (Postgres counts the
--    Devanagari virama as punctuation; JavaScript counts it as a mark). Roster name parts: folded, lower case, split on it, 2+ characters (V4 CP-05).
create function coach_private.name_separators() returns text language sql immutable set search_path = '' as $$
  select U&'\0009-\000D\0020-\0040\005B-\0060\007B-\007E\00A0-\00BF\0964-\0965\2000-\206F\20A0-\20CF\2100-\214F\2190-\2BFF\3000-\303F\+01F000-\+01FAFF'::text
$$;
create function coach_private.roster_tokens(names text[]) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(distinct p), '{}') from unnest(coalesce(names, '{}')) nm, regexp_split_to_table(coach_private.name_key(nm), '[' || coach_private.name_separators() || ']+') p where char_length(p) >= 2
$$;

-- 4. The validator: {kind} or null. Checks in order: contact, claim, address, learner names.
create function coach_private.public_text_error(t text, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  f text := coach_private.fold_text(t); low text; n text; c text; w text; m text; g text[]; run int := 0; best int := 0; tok text; sep text; vals int[] := '{}'; k text;
  words text[] := array['zero','oh','one','two','three','four','five','six','seven','eight','nine','shunya','ek','teen','char','paanch','chhe','saat','aath','nau','zeero','won','tu','too','fore','fiv','siks','sevn','sevan','ate','nein','nain'];
begin
  if btrim(f) = '' then return null; end if;
  low := lower(f); n := coach_private.normalise_public_text(low);

  -- Contact. A run of six or more number words is a spelled-out phone number. Phone runs: an Indian mobile, or 10+ digits that are not a list
  -- of 3-4 digit prices or years (V4 scenario N3: nine digits in groups is allowed). Emails, handles, platforms, links, spaced letters.
  -- A run of six or more number words is a spelled-out phone number, unless it just counts up (one two three …).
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
  if n ~ ('\y(number|no\.?)\s*1\y|#\s*1\y|\y[0-9]+\s*-?\s*stars?\y|\ystar[- ]rated\y|\y(top|highly|best|well|five|four|5|4|4\.[0-9])[- ]rated\y|\yrated\s+([0-9]|number|no\.?)|\yratings?\y|[★⭐]|\ytoppers?\y'
    || '|\ymost (popular|loved|trusted|preferred)\y|\yranked\y|\yguarantee[ds]?\y|\ypercent off\y|%\s*off\y|\y[0-9]+\s*%\s*(results?|success|pass)\y|\ydiscounts?\y|\yfree\s+(trial|trials|demo|demos|class|classes|session|sessions|lesson|lessons)\y'
    || '|\y(special|festive|limited|launch|diwali|exclusive|early[- ]bird|best)\s+offers?\y|\yoffers?\s+(valid|ends|till|until)\y|\ylimited\s+(seats|slots|period|time|batch|batches|offer)\y'
    || '|\yenrol+(ment)?\s+now\y|\yjoin now\y|\ybook now\y|\yhurry\y|\yin-demand\y|\yhigh demand\y|\ymarketing\y|\yfunnel\y|\ystudents love\y|\ytrusted by\y'
    || '|\y[0-9][0-9,]*\s*\+\s*(happy |satisfied )?(students|parents|families|kids|children|learners)\y|\y[0-9][0-9,]*\s+(happy|satisfied|trusted)\s+(students|parents|families|kids|children|learners)\y'
    || '|\y(taught|trained|coached|mentored)\s+(over\s+|more than\s+|about\s+)?[0-9]|\yonly\s+[0-9]+\s+(seats?|slots?|places?|spots?)\y|\y(seats?|slots?|spots?)\s+left\y'
    || '|\y(best|top)\s+(\w+\s+)?(coach|teacher|tutor|academy|trainer|institute)\y|\y(best|top)\s+(class|classes)\y|\yfavou?rites?\y|\y(first|top|number one|no\.? 1)\s+choice\y|\ycertified\y')
    then return jsonb_build_object('kind', 'claim'); end if;

  -- Address: a landmark word after near/behind/opposite/above…, Hindi landmarks, house numbers, sectors, blocks, lanes and galis,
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
  for m in select x[1] from regexp_matches(k, '((?<![^' || sep || '])[^' || sep || '](?:[-._·[:space:]]+[^' || sep || '](?![^' || sep || '])){2,})', 'g') x loop
    c := replace(c, m, regexp_replace(m, '[-._·[:space:]]+', '', 'g'));
  end loop;
  foreach tok in array coalesce(tokens, '{}'::text[]) loop
    tok := regexp_replace(tok, '([.*+?^${}()|\[\]\\])', '\\\1', 'g');
    if k ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') or c ~ ('(^|[' || sep || '])' || tok || 's?($|[' || sep || '])') then return jsonb_build_object('kind', 'child'); end if;
  end loop;
  return null;
end $$;

-- Name tokens of every learner the coach can see: academies they own, plus academies where they are active staff (when that table exists).
create function coach_private.learner_tokens(owner uuid) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare names text[];
begin
  select coalesce(array_agg(s.name), '{}') into names from public.students s join public.academies a on a.id = s.academy_id where a.owner_id = owner;
  if to_regclass('public.academy_staff') is not null then
    execute 'select coalesce(array_agg(s.name), ''{}'') from public.students s join public.academy_staff st on st.academy_id = s.academy_id where st.user_id = $1' into strict names using owner;
    select coalesce(array_agg(s.name), '{}') || names into names from public.students s join public.academies a on a.id = s.academy_id where a.owner_id = owner;
  end if;
  return coach_private.roster_tokens(names);
end $$;

create function coach_private.page_field_message(kind text) returns text language sql immutable set search_path = '' as $$
  select case kind
    when 'contact' then 'No phone numbers, emails, handles or links. Parents reach you through the page’s “Express interest” button.'
    when 'address' then 'Keep it to your area or city: no house or flat number, street, road, landmark or PIN code.'
    when 'claim' then 'Keep it about your teaching: no ratings, rankings, toppers, counts of students or parents, discounts, special offers, free trials or guarantees.'
    else 'Do not name children on anything parents or the public see.' end
$$;

-- Field errors for one set of page values against one token list: {field: message}. Empty object = publishable.
-- Whole page too: a mobile number cut across two fields (98765 in one, 43210 in another) marks both fields (client: crossFieldContact).
create function coach_private.page_field_errors(v jsonb, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare errs jsonb; k text;
begin
  select coalesce(jsonb_object_agg(f, coach_private.page_field_message(e->>'kind')), '{}'::jsonb) into errs
  from unnest(array['activity','about','age_group','area','price_note']) f, coach_private.public_text_error(v->>f, tokens) e where e is not null;
  for k in
    with runs as (select f, array_to_string(g, '') d from unnest(array['activity','about','age_group','area','price_note']) f,
        coach_private.digit_runs(coach_private.normalise_public_text(lower(coach_private.fold_text(v->>f)))) g)
    select distinct x.f from runs a join runs b on a.f <> b.f and length(a.d) between 3 and 7 and length(b.d) between 3 and 7 and (a.d || b.d) ~ '^(91|0)?[6-9][0-9]{9}$',
      lateral (values (a.f), (b.f)) x(f)
  loop
    if not errs ? k then errs := errs || jsonb_build_object(k, coach_private.page_field_message('contact')); end if;
  end loop;
  return errs;
end $$;

create or replace function public.get_my_coach_page() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.coach_pages; s public.coach_page_snapshots; vals jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid();
  select * into s from public.coach_page_snapshots where user_id = auth.uid();
  vals := jsonb_build_object('activity', coalesce(p.activity, ''), 'about', coalesce(p.about, ''), 'age_group', coalesce(p.age_group, ''), 'area', coalesce(p.area, ''), 'price_note', coalesce(p.price_note, ''));
  return jsonb_build_object('eligible', exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified'),
    'status', coalesce(p.status, 'off'), 'token', p.token, 'shared_at', p.shared_at, 'values', vals,
    'published', case when s.user_id is null then null else jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note, 'version', s.version, 'published_at', s.published_at) end,
    'unpublished_changes', s.user_id is not null and vals is distinct from jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note),
    'removed', coalesce((select jsonb_agg(jsonb_build_object('field', r.field, 'reason', r.reason, 'removed_at', r.removed_at) order by r.field) from public.coach_page_removals r where r.user_id = auth.uid()), '[]'::jsonb));
end $$;

-- The only writer of a published record. All-or-nothing: any failing field → nothing changes, field_errors returned.
create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.coach_pages; errs jsonb; ver integer;
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified') then raise exception 'Get verified first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid() for update;
  if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', p.activity, 'about', p.about, 'age_group', p.age_group, 'area', p.area, 'price_note', p.price_note), coach_private.learner_tokens(auth.uid()));
  if errs <> '{}'::jsonb then return public.get_my_coach_page() || jsonb_build_object('published', false, 'field_errors', errs); end if;
  if p.status = 'off' then
    update public.coach_pages set status = 'shared', token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), shared_at = now() where user_id = auth.uid();
  end if;
  insert into public.coach_page_snapshots as s (user_id, activity, about, age_group, area, price_note) values (auth.uid(), p.activity, p.about, p.age_group, p.area, p.price_note)
  on conflict (user_id) do update set activity = excluded.activity, about = excluded.about, age_group = excluded.age_group, area = excluded.area, price_note = excluded.price_note, version = s.version + 1, published_at = now()
  returning version into ver;
  delete from public.coach_page_removals where user_id = auth.uid();
  return public.get_my_coach_page() || jsonb_build_object('published', true, 'version', ver, 'field_errors', '{}'::jsonb);
end $$;

-- Guests: the snapshot only. Unknown, unpublished, unverified-owner and snapshot-less tokens all return the same null.
create or replace function public.get_shared_coach_page(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('coach_name', pp.name, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note)
  from public.coach_pages c join public.coach_page_snapshots s using (user_id) join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;

-- Re-run the validator over the published copy of one coach; blank failing fields and list them; a failing Activity takes the page down.
create function coach_private.recheck_published_page(owner uuid, tokens text[]) returns integer language plpgsql security definer set search_path = '' as $$
declare s public.coach_page_snapshots; errs jsonb; k text;
begin
  -- Same row lock as publish_coach_page (coach_pages FOR UPDATE): a roster change and a publish for one coach run one after the other,
  -- so a publish that read the roster before a new learner was added is re-checked after it commits (not concurrency-tested on PGlite).
  perform 1 from public.coach_pages where user_id = owner for update;
  select * into s from public.coach_page_snapshots where user_id = owner for update;
  if not found then return 0; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note), tokens);
  if errs = '{}'::jsonb then return 0; end if;
  for k in select jsonb_object_keys(errs) loop
    insert into public.coach_page_removals (user_id, field, reason) values (owner, k, errs->>k) on conflict (user_id, field) do update set reason = excluded.reason, removed_at = now();
  end loop;
  update public.coach_page_snapshots set activity = case when errs ? 'activity' then '' else activity end, about = case when errs ? 'about' then '' else about end,
    age_group = case when errs ? 'age_group' then '' else age_group end, area = case when errs ? 'area' then '' else area end, price_note = case when errs ? 'price_note' then '' else price_note end
  where user_id = owner;
  if errs ? 'activity' then update public.coach_pages set status = 'off', token = null, shared_at = null where user_id = owner; end if;
  return (select count(*) from jsonb_object_keys(errs));
end $$;

-- A learner added or renamed: only the new name can newly match, so re-check every published page that can see this academy against its tokens.
create function coach_private.recheck_on_roster_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; toks text[];
begin
  if tg_op = 'UPDATE' and new.name is not distinct from old.name and new.academy_id is not distinct from old.academy_id then return null; end if;
  toks := coach_private.roster_tokens(array[new.name]);
  if cardinality(toks) = 0 then return null; end if;
  for owner in select a.owner_id from public.academies a where a.id = new.academy_id loop perform coach_private.recheck_published_page(owner, toks); end loop;
  if to_regclass('public.academy_staff') is not null then
    for owner in execute 'select st.user_id from public.academy_staff st where st.academy_id = $1' using new.academy_id loop perform coach_private.recheck_published_page(owner, toks); end loop;
  end if;
  return null;
end $$;
create trigger recheck_on_roster_change after insert or update on public.students for each row execute function coach_private.recheck_on_roster_change();

-- A coach who joins (or moves to) another academy's staff now knows that roster too: re-check their published page against it.
-- The trigger exists only where public.academy_staff exists when this candidate is applied (202612051510; applied on parentplus-dev).
create function coach_private.recheck_on_staff_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare names text[];
begin
  if tg_op = 'UPDATE' and new.academy_id is not distinct from old.academy_id and new.user_id is not distinct from old.user_id then return null; end if;
  select coalesce(array_agg(s.name), '{}') into names from public.students s where s.academy_id = new.academy_id;
  perform coach_private.recheck_published_page(new.user_id, coach_private.roster_tokens(names));
  return null;
end $$;
do $$ begin
  if to_regclass('public.academy_staff') is not null then
    execute 'create trigger recheck_on_staff_change after insert or update on public.academy_staff for each row execute function coach_private.recheck_on_staff_change()';
  end if;
end $$;

-- A page that is not shared has no published copy (unpublish, losing Verified, roster take-down).
create function coach_private.drop_snapshot_when_off() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'off' then delete from public.coach_page_snapshots where user_id = new.user_id; end if;
  return null;
end $$;
create trigger drop_snapshot_when_off after update of status on public.coach_pages for each row execute function coach_private.drop_snapshot_when_off();

-- Backfill: what guests see today becomes the snapshot, then the roster re-check runs over it.
insert into public.coach_page_snapshots (user_id, activity, about, age_group, area, price_note, published_at)
select c.user_id, c.activity, c.about, c.age_group, c.area, c.price_note, coalesce(c.shared_at, now()) from public.coach_pages c where c.status = 'shared' on conflict (user_id) do nothing;
select coach_private.recheck_published_page(s.user_id, coach_private.learner_tokens(s.user_id)) from public.coach_page_snapshots s;

revoke all on function coach_private.lookalike_supplement(text), coach_private.strip_marks(text), coach_private.conf_round(text), coach_private.name_key(text), coach_private.fold_text(text), coach_private.normalise_public_text(text), coach_private.digit_runs(text), coach_private.name_separators(), coach_private.roster_tokens(text[]),
  coach_private.public_text_error(text, text[]), coach_private.learner_tokens(uuid), coach_private.page_field_message(text),
  coach_private.page_field_errors(jsonb, text[]), coach_private.recheck_published_page(uuid, text[]), coach_private.recheck_on_roster_change(), coach_private.recheck_on_staff_change(), coach_private.drop_snapshot_when_off() from public, anon, authenticated;
revoke all on function public.get_my_coach_page(), public.publish_coach_page(), public.get_shared_coach_page(text) from public, anon, authenticated;
grant execute on function public.get_my_coach_page(), public.publish_coach_page() to authenticated;
grant execute on function public.get_shared_coach_page(text) to anon, authenticated;
commit;
