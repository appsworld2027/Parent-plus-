-- 202612231930 The one check for "does this text name a child?" (V6-R-26, AGENTS.md A8; P280 findings 13, 14, 16, 19). NOT APPLIED until P125 applies it.
-- Purpose: no message to a class names a child, and no message to one family names another child, whichever screen or call sends it. Same rule as
--   src/shared/childNames.ts; tests/child-names-db.test.ts runs one corpus through both and through the real sending functions.
--   Any part of a name of 2 letters or more counts, as a whole word, in any script; accents, look-alike letters and capitals make no difference. No refusal says the name.
-- What changes: a new private function; the note check of 202612051610 uses it (same name, arguments and grants, so save_observation needs no change);
--   two triggers, so every route is covered: public.batch_announcements (send_batch_announcement, post_batch_announcement) and public.parent_feedback_handoffs (queue_parent_feedback).
-- Additive, no data changed, safe to run again. Apply after 202612141826_a to c (name_key, fold_text, name_separators), 202612051610 and 202611270026.
-- Refusals: 22023. Rollback: drop trigger child_names on both tables; run 202612051610 again; drop the functions below.
do $$ begin
  if to_regprocedure('coach_private.name_key(text)') is null or to_regprocedure('coach_private.fold_text(text)') is null or to_regprocedure('coach_private.name_separators()') is null
    or to_regclass('public.batch_announcements') is null or to_regclass('public.parent_feedback_handoffs') is null then raise exception '202612231930: apply 202612141826 and 202611270026 first; nothing applied'; end if;
end $$;

-- Must equal SMALL_WORDS in src/shared/childNames.ts.
create or replace function coach_private.small_words() returns text[] language sql immutable set search_path = '' as $$
  select string_to_array('am an and are as at be but by can did do for from go had has have he her him his how if in is it its let may me my no not of off oh ok on or our out she so than that the them then they this to too up us was we were what when who why will with yes you your', ' ')
$$;

-- Must equal ENDINGS in src/shared/childNames.ts: written onto a name in Hindi and Marathi.
create or replace function coach_private.name_endings() returns text[] language sql immutable set search_path = '' as $$ select string_to_array('ने को का की के से में पर ला चा ची चे नी जी', ' ') $$;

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

-- true: `said` names one of `children`. `own`: the name of the child it is for, when it goes to one family.
create or replace function coach_private.text_names_child(said text, children text[], own text default null)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; small text[] := coach_private.small_words(); endings text[] := coach_private.name_endings(); t text; words text[]; capitals text[]; running text;
  names text[]; keys text[]; i int; parts text[]; whole text; own_parts text[] := '{}'; own_whole text := ''; p text;
begin
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(children), 0) = 0 then return false; end if;
  t := regexp_replace(said, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi');
  words := coach_private.name_words(t); running := ' ' || array_to_string(words, ' ') || ' '; words := words || coach_private.name_words(t, true);
  capitals := array(select coach_private.name_key(w) from regexp_split_to_table(coach_private.fold_text(t), sep) w where w <> '' and left(w, 1) <> lower(left(w, 1)));
  if coalesce(own, '') <> '' then
    own_parts := coach_private.name_words(own); own_whole := ' ' || array_to_string(own_parts, ' ') || ' ';
  end if;
  -- Plain names in one pass, one per line: the key works letter by letter, so this gives the same keys as one call per name, many times faster.
  names := array(select regexp_replace(coalesce(n, ''), '[\n\r]+', ' ', 'g') from unnest(children) n);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when n ~ '[^ -~]' then '' else n end from unnest(names) with ordinality u(n, o) order by o), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end; whole := ' ' || array_to_string(parts, ' ') || ' ';
    -- The whole name of a child who shares a first name with this one: "Mira K" in a note for Mira S.
    if cardinality(parts) > 1 and strpos(running, whole) > 0 and strpos(own_whole, whole) = 0 then return true; end if;
    foreach p in array parts loop
      if char_length(p) < 2 or p = any(own_parts) then continue; end if;
      if p = any(small) then if p = any(capitals) then return true; end if;
      elsif p = any(words) or (p || 's' = any(words) and p || 's' <> all(small)) or (p ~ '[\u0900-\u097F]' and exists (select 1 from unnest(endings) e where p || e = any(words))) then return true; end if;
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

drop trigger if exists child_names on public.batch_announcements;
create trigger child_names before insert or update of body on public.batch_announcements for each row execute function coach_private.announcement_names_nobody();
drop trigger if exists child_names on public.parent_feedback_handoffs;
create trigger child_names before insert or update of snapshot on public.parent_feedback_handoffs for each row execute function coach_private.handoff_names_no_other();

revoke all on function coach_private.small_words(), coach_private.name_endings(), coach_private.name_words(text, boolean), coach_private.text_names_child(text, text[], text), coach_private.assert_note_names_no_other_child(uuid, text, uuid[], text),
  coach_private.announcement_names_nobody(), coach_private.handoff_names_no_other() from public, anon, authenticated;
notify pgrst, 'reload schema';
