-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.0 (P127, lane L5, 14 Dec 2026): published snapshot of the coach page (8.12, 16.09; MODULE-CONTRACTS 5.2).
-- Problem: in V4 (202611290040) save_coach_page updates the row guests read, so an edit is public the moment it is saved.
-- Additive only:
--  1. public.coach_page_snapshots: the ONLY record guests read. One row per shared page; it exists only while the page is shared.
--  2. public.coach_page_removals: fields the roster re-check cut from the public copy, listed for the coach ("Removed from your page").
--  3. coach_private.public_text_error(text, tokens): the one server validator for every public field (contact incl. number words and
--     misspellings, "at … dot" emails, handles and platforms; street address, landmarks, PIN; claims; roster child name tokens incl.
--     lookalike letters). Pattern-based: nicknames not on the roster and text inside images are NOT detected (residual risk in the PR).
--  4. publish_coach_page (replaced): validates every field, all-or-nothing; on failure returns field_errors and changes nothing; on success
--     copies the draft into the snapshot (version + 1), keeps the token of a page that is already shared (CP-12), new token otherwise (CP-06).
--  5. get_shared_coach_page (replaced): reads the snapshot only; a shared row with no snapshot serves nothing (never the draft).
--  6. get_my_coach_page (replaced, superset): adds published (snapshot or null), removed, unpublished_changes.
--  7. Roster re-check: after a learner is added or renamed, published fields naming them are blanked and listed; a failing Activity takes the page down.
--  8. Status off (unpublish, losing Verified) drops the snapshot. save_coach_page and unpublish_coach_page are unchanged: save writes the draft only.
--  9. Backfill: every page shared today gets a snapshot of its current public text, then the roster re-check runs over it.
-- Depends on 202611270022, 202611270023, 202611290040, 202611290060..0063. Validated on PGlite only (tests/v4plus/coach-page-snapshot-db.test.ts).
-- Rollback: re-create get_shared_coach_page, get_my_coach_page and publish_coach_page from 202611290040 FIRST (they read the new tables),
-- then drop the trigger recheck_on_roster_change on public.students, the trigger drop_snapshot_when_off on public.coach_pages, the functions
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

-- Invisible characters out, odd spaces to spaces, lookalike Cyrillic/Greek letters to Latin, NFKC (full-width, circled, maths digits), Indic/Arabic/Thai digits to 0-9.
create function coach_private.fold_text(t text) returns text language sql immutable set search_path = '' as $$
  select translate(normalize(translate(
    regexp_replace(regexp_replace(coalesce(t, ''), U&'[\200B-\200F\202A-\202E\2060-\2064\FEFF\00AD]', '', 'g'), U&'[\00A0\1680\2000-\200A\202F\205F\3000]', ' ', 'g'),
    U&'\0430\0435\043E\0440\0441\0443\0445\0456\0458\043A\043C\043D\0442\0432\0410\0415\041E\0420\0421\0423\0425\0406\041A\041C\041D\0422\0412\03BF\03B1\03B5\03B9\03BA\03BD\03C1\03C4\03C5\0391\0392\0395\0399\039A\039C\039D\039F\03A1\03A4\03A7',
    'aeopcyxijkmhtbAEOPCYXIKMHTBoaeikvptuABEIKMNOPTX'), NFKC),
    U&'\0966\0967\0968\0969\096A\096B\096C\096D\096E\096F\0660\0661\0662\0663\0664\0665\0666\0667\0668\0669\06F0\06F1\06F2\06F3\06F4\06F5\06F6\06F7\06F8\06F9\09E6\09E7\09E8\09E9\09EA\09EB\09EC\09ED\09EE\09EF\0BE6\0BE7\0BE8\0BE9\0BEA\0BEB\0BEC\0BED\0BEE\0BEF\0C66\0C67\0C68\0C69\0C6A\0C6B\0C6C\0C6D\0C6E\0C6F\0CE6\0CE7\0CE8\0CE9\0CEA\0CEB\0CEC\0CED\0CEE\0CEF\0E50\0E51\0E52\0E53\0E54\0E55\0E56\0E57\0E58\0E59',
    '01234567890123456789012345678901234567890123456789012345678901234567890123456789')
$$;

create function coach_private.public_text_error(t text, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  -- English and Hindi number words, plus common misspellings (prototype README "Validator limits").
  words text[] := array['zero','0','oh','0','one','1','two','2','three','3','four','4','five','5','six','6','seven','7','eight','8','nine','9',
    'shunya','0','ek','1','teen','3','char','4','paanch','5','chhe','6','saat','7','aath','8','nau','9',
    'zeero','0','won','1','tu','2','too','2','fore','4','fiv','5','siks','6','sevn','7','sevan','7','ate','8','nein','9','nain','9'];
  f text := coach_private.fold_text(t); low text; n text; w text; m text; g text[]; run int := 0; best int := 0; i int; tok text;
begin
  if btrim(f) = '' then return null; end if;
  low := lower(f);
  -- A run of six or more number words is a spelled-out phone number.
  foreach w in array regexp_split_to_array(low, '[^a-z]+') loop
    run := case when w in ('double','triple') or w = any (words) then run + 1 else 0 end; best := greatest(best, run);
  end loop;
  n := ' ' || low || ' ';
  n := regexp_replace(n, '\s*(\[at\]|\(at\)|\{at\})\s*', '@', 'g');
  n := regexp_replace(n, '\s*(\[dot\]|\(dot\)|\{dot\})\s*', '.', 'g');
  n := regexp_replace(n, '([a-z0-9._-]+)\s+at\s+([a-z0-9-]+)\s+dot\s+([a-z]{2,})', '\1@\2.\3', 'g');
  for i in 1 .. array_length(words, 1) by 2 loop
    n := regexp_replace(n, '\mdouble\s+' || words[i] || '\M', repeat(words[i + 1], 2), 'g');
    n := regexp_replace(n, '\mtriple\s+' || words[i] || '\M', repeat(words[i + 1], 3), 'g');
  end loop;
  n := regexp_replace(n, '\mdouble\s+([0-9])\M', '\1\1', 'g'); n := regexp_replace(n, '\mtriple\s+([0-9])\M', '\1\1\1', 'g');
  for i in 1 .. array_length(words, 1) by 2 loop
    if words[i] <> 'oh' then n := regexp_replace(n, '\m' || words[i] || '\M', words[i + 1], 'g'); end if;
  end loop;

  -- Contact: phone-like digit runs: an Indian mobile, or 10+ digits that are not a list of 3-4 digit prices or years (V4 scenario N3: nine digits in groups
  -- is allowed; seven unbroken digits are refused by page_text_ok below), emails, handles, platforms, links.
  if best >= 6 then return jsonb_build_object('kind', 'contact'); end if;
  for m in select (regexp_matches(n, '([0-9]+(?:[[:space:].()/+,-]+[0-9]+)*)', 'g'))[1] loop
    g := array_remove(regexp_split_to_array(m, '[^0-9]+'), '');
    if array_to_string(g, '') ~ '^(91|0)?[6-9][0-9]{9}$' then return jsonb_build_object('kind', 'contact'); end if;
    if length(array_to_string(g, '')) >= 10 and not (cardinality(g) > 1 and not exists (select 1 from unnest(g) x where length(x) not between 3 and 4)) then return jsonb_build_object('kind', 'contact'); end if;
  end loop;
  if n ~ '@' or n ~ '\m(ig|insta|instagram|fb|facebook|youtube|yt|telegram|whatsapp|whats app|snapchat|gmail|yahoo|outlook|hotmail|rediffmail|zoho|protonmail|the gram)\M'
    or n ~ '\msnap\s+\S*[_.0-9]' or n ~ '\m[a-z]+_[a-z0-9]' or n ~ 'www\.|https?:|\m(wa|t)\.me\M|\.(com|in|org|net|co|io|me)\M'
    or n ~ '\m[a-z]\s+[a-z]\s+[a-z]\s+[a-z]\M' or n ~ '\mdot\s+(com|in|org|net|co|io|me)\M' then return jsonb_build_object('kind', 'contact'); end if;

  -- Claims: ratings, rankings, toppers, counts of students, discounts, offers, free trials, guarantees, "favourite", "first choice", "certified".
  if n ~ ('\y(number|no\.?)\s*1\y|#\s*1\y|\y[0-9]+\s*-?\s*stars?\y|\ystar[- ]rated\y|\y(top|highly|best|well|five|four|5|4|4\.[0-9])[- ]rated\y|\yrated\y|\yratings?\y|[★⭐]|\ytoppers?\y'
    || '|\ymost (popular|loved|trusted|preferred)\y|\yranked\y|\yguarantee[ds]?\y|\ypercent off\y|%\s*off\y|\y[0-9]+\s*%\s*(results?|success|pass)\y|\ydiscounts?\y|\yfree trial\y'
    || '|\y(special|festive|limited|launch|diwali|exclusive|early[- ]bird|best)\s+offers?\y|\yoffers?\s+(valid|ends|till|until)\y|\ylimited\s+(seats|slots|period|time|batch|batches|offer)\y'
    || '|\yenrol+(ment)?\s+now\y|\yjoin now\y|\ybook now\y|\yhurry\y|\yin-demand\y|\yhigh demand\y|\ymarketing\y|\ysales\y|\yfunnel\y|\ystudents love\y|\ytrusted by\y'
    || '|\y[0-9][0-9,]*\s*\+\s*(happy |satisfied )?(students|parents|families|kids|children|learners)\y|\y[0-9][0-9,]*\s+(happy|satisfied|trusted)\s+(students|parents|families|kids|children|learners)\y'
    || '|\y(best|top)\s+(\w+\s+)?(coach|teacher|tutor|academy|trainer|institute)\y|\y(best|top)\s+(class|classes)\y|\yfavou?rites?\y|\y(first|top|number one|no\.? 1)\s+choice\y|\ycertified\y')
    then return jsonb_build_object('kind', 'claim'); end if;

  -- Address: landmarks (near/behind/opposite … + any word), Hindi landmarks, house numbers, crosses and mains, named roads and buildings, PIN codes.
  if n ~ '\m(near|behind|beside|opposite|opp\.?|next to|close to|in front of)\s+\S' or n ~ '\m[a-z]+\s+(ke|ki)\s+(paas|samne|saamne|peeche|pichhe|bagal)\M'
    or n ~ '\m[0-9]+\s*/\s*[0-9]+\M' or n ~ '#\s*[0-9]+' or n ~ '\m[a-z]-[0-9]{1,4}\M'
    or n ~ '\m[0-9]+\s*(st|nd|rd|th)?\s*,?\s*(cross|main|road|street|lane|layout|sector|block|phase|floor|stage)\M'
    or n ~ '\m(sector|block|phase|floor|flat|house|plot|door|apt|apartment|no\.)\s*[#:]?\s*[0-9]+[a-z]?\M'
    or n ~ '\m[0-9]+[a-z]?,?\s+([^[:space:][:digit:],]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\M'
    or f ~ '\m[A-Z][A-Za-z.]*\s+([Rr]oad|[Rr]d|[Cc]ross|[Ss]treet|[Ll]ane|[Ll]ayout|[Aa]partments?|[Tt]owers?|[Ss]ociety|[Hh]eights|[Rr]esidency|[Ee]nclave)\M' -- capitalised name + place word, case-sensitive
    or n ~ '(^|[^0-9])[1-9][0-9]{5}([^0-9]|$)' or n ~ '\m[1-9][0-9]{2}\s[0-9]{3}\M' then return jsonb_build_object('kind', 'address'); end if;

  -- The V4 draft screen (page_text_ok) still applies to every public field; what it catches beyond the checks above is contact text.
  if not coach_private.page_text_ok(f) then return jsonb_build_object('kind', 'contact'); end if;

  -- Roster child names: every token (letters only, 3+), whole-word, any case, possessives and attached digits included.
  foreach tok in array coalesce(tokens, '{}'::text[]) loop
    if low ~ ('(^|[^[:alpha:]])' || lower(tok) || '($|[^[:alpha:]])') then return jsonb_build_object('kind', 'child'); end if;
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
  return coalesce((select array_agg(distinct p) from unnest(names) nm, regexp_split_to_table(coach_private.fold_text(nm), '[^[:alpha:]]+') p where length(p) >= 3), '{}');
end $$;

create function coach_private.page_field_message(kind text) returns text language sql immutable set search_path = '' as $$
  select case kind
    when 'contact' then 'No phone numbers, emails, handles or links. Parents reach you through the page’s “Express interest” button.'
    when 'address' then 'Keep it to your area or city: no house or flat number, street, road, landmark or PIN code.'
    when 'claim' then 'Keep it about your teaching: no ratings, rankings, toppers, counts of students or parents, discounts, special offers, free trials or guarantees.'
    else 'Do not name children on anything parents or the public see.' end
$$;

-- Field errors for one set of page values against one token list: {field: message}. Empty object = publishable.
create function coach_private.page_field_errors(v jsonb, tokens text[]) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, coach_private.page_field_message(e->>'kind')), '{}'::jsonb)
  from unnest(array['activity','about','age_group','area','price_note']) k, coach_private.public_text_error(v->>k, tokens) e where e is not null
$$;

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
  toks := coalesce((select array_agg(distinct p) from regexp_split_to_table(coach_private.fold_text(new.name), '[^[:alpha:]]+') p where length(p) >= 3), '{}');
  if cardinality(toks) = 0 then return null; end if;
  for owner in select a.owner_id from public.academies a where a.id = new.academy_id loop perform coach_private.recheck_published_page(owner, toks); end loop;
  if to_regclass('public.academy_staff') is not null then
    for owner in execute 'select st.user_id from public.academy_staff st where st.academy_id = $1' using new.academy_id loop perform coach_private.recheck_published_page(owner, toks); end loop;
  end if;
  return null;
end $$;
create trigger recheck_on_roster_change after insert or update on public.students for each row execute function coach_private.recheck_on_roster_change();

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

revoke all on function coach_private.fold_text(text), coach_private.public_text_error(text, text[]), coach_private.learner_tokens(uuid), coach_private.page_field_message(text),
  coach_private.page_field_errors(jsonb, text[]), coach_private.recheck_published_page(uuid, text[]), coach_private.recheck_on_roster_change(), coach_private.drop_snapshot_when_off() from public, anon, authenticated;
revoke all on function public.get_my_coach_page(), public.publish_coach_page(), public.get_shared_coach_page(text) from public, anon, authenticated;
grant execute on function public.get_my_coach_page(), public.publish_coach_page() to authenticated;
grant execute on function public.get_shared_coach_page(text) to anon, authenticated;
commit;
