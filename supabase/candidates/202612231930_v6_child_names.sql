-- 202612231930 The one check for "does this text name a child?" (V6-R-26, AGENTS.md A8; P280 findings 13, 14, 16, 19). NOT APPLIED until P125 applies it.
-- Purpose: no message to a class names a child, and no message to one family names another child, whichever screen or call sends it. Same rule as
--   src/shared/childNames.ts; tests/child-names-db.test.ts runs one corpus through both and through the real sending functions.
--   Any part of a name of 2 letters or more counts, as a whole word, in any script; accents, look-alike letters and capitals make no difference. No refusal says the name.
-- What changes: a new private function; the note check of 202612051610 uses it (same name, arguments and grants, so save_observation needs no change);
--   three triggers: public.batch_announcements (send_batch_announcement, post_batch_announcement), public.parent_feedback_handoffs (queue_parent_feedback), public.child_cards (approve_child_card).
--   Not covered: public.family_messages, the private conversation with one parent.
-- Additive, no data changed, safe to run again. Apply after 202612141826_a to c (name_key, fold_text, name_separators), 202612051610, 202611270026 and 202612061000.
-- Refusals: 22023. Rollback: drop trigger child_names on the three tables; run 202612051610 again; drop the functions below.
do $$ begin
  if to_regprocedure('coach_private.name_key(text)') is null or to_regprocedure('coach_private.fold_text(text)') is null or to_regprocedure('coach_private.name_separators()') is null
    or to_regclass('public.batch_announcements') is null or to_regclass('public.parent_feedback_handoffs') is null or to_regclass('public.child_cards') is null then raise exception '202612231930: apply 202612141826, 202611270026 and 202612061000 first; nothing applied'; end if;
end $$;

-- Must equal SMALL_WORDS in src/shared/childNames.ts.
create or replace function coach_private.small_words() returns text[] language sql immutable set search_path = '' as $$
  select string_to_array('am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your', ' ')
$$;

-- Must equal ENDINGS in src/shared/childNames.ts: written onto a name in Hindi and Marathi. For a name of two letters only these count.
create or replace function coach_private.name_endings() returns text[] language sql immutable set search_path = '' as $$ select string_to_array('ने को का की के से में पर ला चा ची चे च्या नी जी', ' ') $$;

-- A name as Indian scripts write it in a sentence: with its ending on it. In Devanagari, Gurmukhi and Gujarati a vowel sign after the name makes another name, not an ending. Same as written() in childNames.ts.
create or replace function coach_private.name_written(word text, name text) returns boolean language plpgsql immutable set search_path = '' as $$
declare stem text; rest text; endings text[];
begin
  if word = name then return true; end if;
  if left(word, 2) <> left(name, 2) then return false; end if;
  endings := coach_private.name_endings();
  foreach stem in array array[name, regexp_replace(name, '[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0BCD\u0C4D\u0CCD\u0D4D\u0DCA]$', '')] loop
    if not starts_with(word, stem) or word = stem then continue; end if;
    rest := substr(word, char_length(stem) + 1);
    if rest = any(endings) or (left(rest, 1) = 'ा' and substr(rest, 2) = any(endings)) then return true; end if;
    if char_length(stem) >= 3 and rest !~ '^[\u0900-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962\u0963\u0A01-\u0A03\u0A3C-\u0A51\u0A70\u0A71\u0A75\u0A81-\u0A83\u0ABC\u0ABE-\u0ACD\u0AE2\u0AE3]' then return true; end if;
  end loop;
  return false;
end $$;

-- The words of a text, in order, each in the one form names are compared in (wordsOf in src/shared/childNames.ts). Words in Indian and neighbouring scripts are kept as written:
-- there a vowel sign makes the name, and name_key drops signs. `joined`: also the words that dotted or spaced letters make (A a r a v), as in public_text_error.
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
    if i <= cardinality(found) then result := result || found[i]; end if;
  end loop;
  if joined then return extra; end if;
  return result;
end $$;

-- "Anne-Marie" is also written Annemarie: the parts such a name closes up to.
create or replace function coach_private.name_closed(name text) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(p), '{}') from regexp_split_to_table(coalesce(name, ''), '\s+') w, unnest(coach_private.name_words(replace(w, '-', ''))) p where w ~ '[^-]-[^-]'
$$;

-- The parts of a name that count: 2 letters or more, no numbers, and not the words that say which class ("Riya Class 4") unless the name starts with them. The first of them comes first.
-- Must equal partsOf and LIST_WORDS in src/shared/childNames.ts.
create or replace function coach_private.name_parts(words text[], closed text[] default '{}') returns text[] language sql immutable set search_path = '' as $$
  with p as (select w, n from unnest(words || closed) with ordinality u(w, n) where char_length(w) >= 2 and w !~ '^[0-9]+$'), f as (select w from p order by n limit 1)
  select coalesce(array_agg(w order by n), '{}') from p where w = (select w from f) or w not in ('class', 'batch', 'group', 'new')
$$;

-- The words left when this child's own name, written in full (first name and then more of it), is taken out. Same as withoutOwn() in childNames.ts.
create or replace function coach_private.words_without_own(words text[], own text[]) returns text[] language plpgsql immutable set search_path = '' as $$
declare rest text[] := '{}'; i int := 1; j int; n int := coalesce(cardinality(words), 0);
begin
  while i <= n loop
    j := i;
    if words[i] = own[1] then
      j := i + 1;
      while j <= n and (words[j] = any(own) or (words[j] ~ '[\u0900-\u109F\u1780-\u17FF]' and exists (select 1 from unnest(own) q where char_length(q) >= 2 and coach_private.name_written(words[j], q)))) loop j := j + 1; end loop;
    end if;
    if j - i >= 2 then i := j; else rest := rest || words[i]; i := i + 1; end if;
  end loop;
  return rest;
end $$;

-- true: the name part `p` is one of `words`. `theirs`: parts of the child the text is for; a word that is one of those, or a longer form of it, is not `p`.
create or replace function coach_private.name_heard(p text, words text[], capitals text[], theirs text[]) returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if p = any(coach_private.small_words()) then return p = any(words) and p = any(capitals); end if;
  if p ~ '[\u0900-\u109F\u1780-\u17FF]' then
    return exists (select 1 from unnest(words) w where w ~ '[\u0900-\u109F\u1780-\u17FF]' and coach_private.name_written(w, p) and not exists (select 1 from unnest(theirs) q where char_length(q) >= char_length(p) and coach_private.name_written(w, q)));
  end if;
  return p = any(words) or (p || 's' = any(words) and p || 's' <> all(coach_private.small_words()));
end $$;

-- true: `said` names one of `children`. `own`: the name of the child it is for, when it goes to one family.
create or replace function coach_private.text_names_child(said text, children text[], own text default null)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; t text; words text[]; alone text[]; capitals text[]; running text;
  names text[]; keys text[]; i int; parts text[]; whole text; own_words text[] := '{}'; own_parts text[] := '{}'; own_whole text := ''; p text;
begin
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(children), 0) = 0 then return false; end if;
  -- The app's own opening of a notice, and the date as the app writes it ("Wed 5 May"): a child called May is not named by it.
  t := regexp_replace(said, '^\s*(?:Class update|Holiday|Reminder):', '');
  t := regexp_replace(t, '\y(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),? ([0-9]{1,2}) (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\y', '\1', 'g');
  t := regexp_replace(t, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi');
  -- What stands between two names that are two children ("Aarav, Dev"), not one ("Aarav Dev").
  t := regexp_replace(t, '[,;:!?()&/+|\n\r\u2022\u2013\u2014\u0964\u0965\uFF0C\u3002\u3001]|\s-\s|(?<=[^\s.][^\s.])\.(?=\s|$)', E' \x01\x01 ', 'g');
  words := coach_private.name_words(t); running := ' ' || array_to_string(words, ' ') || ' ';
  capitals := array(select coach_private.name_key(w) from regexp_split_to_table(coach_private.fold_text(t), sep) w where w <> '' and left(w, 1) <> lower(left(w, 1)));
  if coalesce(own, '') <> '' then
    own_words := coach_private.name_words(own); own_whole := ' ' || array_to_string(own_words, ' ') || ' ';
    own_parts := coach_private.name_parts(own_words, coach_private.name_closed(own)); alone := coach_private.words_without_own(words, own_words);
  end if;
  words := words || coach_private.name_words(t, true);
  -- Plain names in one pass, one per line: the key works letter by letter, so this gives the same keys as one call per name, many times faster.
  names := array(select regexp_replace(coalesce(n, ''), '[\n\r]+', ' ', 'g') from unnest(children) n);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when n ~ '[^ -~]' then '' else n end from unnest(names) with ordinality u(n, o) order by o), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end; whole := ' ' || array_to_string(parts, ' ') || ' ';
    -- The whole name of a child who shares a first name with this one: "Mira K" in a note for Mira S.
    if cardinality(parts) > 1 and strpos(running, whole) > 0 and strpos(own_whole, whole) = 0 then return true; end if;
    parts := coach_private.name_parts(parts, case when names[i] ~ '[^[:space:]-]-[^[:space:]-]' then coach_private.name_closed(names[i]) else '{}' end);
    -- Another child's first name that is this child's last name: "Dev helped Aarav" in a note for Aarav Dev.
    if parts[1] = any(own_parts) and parts[1] <> own_parts[1] and coach_private.name_heard(parts[1], alone, capitals, '{}') then return true; end if;
    foreach p in array parts loop
      if p <> all(own_parts) and coach_private.name_heard(p, words, capitals, own_parts) then return true; end if;
    end loop;
  end loop;
  return false;
end $$;

create or replace function coach_private.assert_note_names_no_other_child(target_academy uuid, audience_kind text, recipients uuid[], note_text text)
returns void language plpgsql stable security definer set search_path = '' as $$
declare others text[]; own text;
begin
  select coalesce(array_agg(s.name), '{}') into others from public.students s
    where s.academy_id = target_academy and s.archived_at is null and (audience_kind = 'batch' or recipients is null or not (s.id = any(recipients)));
  if audience_kind <> 'batch' and cardinality(recipients) = 1 then select s.name into own from public.students s where s.id = recipients[1] and s.academy_id = target_academy; end if;
  if coach_private.text_names_child(note_text, others, own) then
    if audience_kind = 'batch' then raise exception 'A message to a class cannot name a child. Take the name out.' using errcode = '22023'; end if;
    raise exception 'This note names another child. Take that name out. Nicknames are not detected, so please check.' using errcode = '22023';
  end if;
end $$;

create or replace function coach_private.announcement_names_nobody() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform coach_private.assert_note_names_no_other_child(new.academy_id, 'batch', '{}', new.body); return new; end $$;

create or replace function coach_private.handoff_names_no_other() returns trigger language plpgsql security definer set search_path = '' as $$
declare kind text;
begin
  select o.audience into kind from public.observations o where o.id = new.observation_id;
  if kind = 'batch' and tg_op = 'INSERT' then
    -- One text for the whole group, one row per child: checked with the first row of the request.
    if exists (select 1 from public.parent_feedback_handoffs h where h.request_id = new.request_id and h.observation_id = new.observation_id and h.snapshot ->> 'note' = new.snapshot ->> 'note') then return new; end if;
  end if;
  perform coach_private.assert_note_names_no_other_child(new.academy_id, coalesce(kind, 'student'), array[new.student_id], new.snapshot ->> 'note'); return new;
end $$;

-- The month card one family reads (approve_child_card). Its first line (academy, month, child) and the dates before each note are written by the app: they are taken out only when they are exactly that.
create or replace function coach_private.card_names_no_other() returns trigger language plpgsql security definer set search_path = '' as $$
declare body text := coalesce(new.card_text, ''); head text;
begin
  if new.status <> 'approved' then return new; end if;
  select a.name || ' ' || U&'\2014' || ' ' || to_char(to_date(new.month || '-15', 'YYYY-MM-DD'), 'FMMonth YYYY') || ' progress for ' || s.name into head
    from public.academies a join public.students s on s.academy_id = a.id where a.id = new.academy_id and s.id = new.student_id;
  if head is not null and starts_with(body || E'\n', head || E'\n') then body := substr(body, char_length(head) + 1); end if;
  body := regexp_replace(body, '(^|\n)' || U&'\2022' || ' [0-9]{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec): ', '\1', 'g');
  perform coach_private.assert_note_names_no_other_child(new.academy_id, 'student', array[new.student_id], body || E'\n' || coalesce(new.idea, '')); return new;
end $$;

drop trigger if exists child_names on public.batch_announcements;
create trigger child_names before insert or update of body on public.batch_announcements for each row execute function coach_private.announcement_names_nobody();
drop trigger if exists child_names on public.parent_feedback_handoffs;
create trigger child_names before insert or update of snapshot on public.parent_feedback_handoffs for each row execute function coach_private.handoff_names_no_other();
drop trigger if exists child_names on public.child_cards;
create trigger child_names before insert or update of card_text, idea on public.child_cards for each row execute function coach_private.card_names_no_other();

revoke all on function coach_private.small_words(), coach_private.name_endings(), coach_private.name_written(text, text), coach_private.name_closed(text), coach_private.name_parts(text[], text[]), coach_private.words_without_own(text[], text[]), coach_private.name_heard(text, text[], text[], text[]), coach_private.name_words(text, boolean), coach_private.text_names_child(text, text[], text), coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text),
  coach_private.announcement_names_nobody(), coach_private.handoff_names_no_other(), coach_private.card_names_no_other() from public, anon, authenticated;
notify pgrst, 'reload schema';
