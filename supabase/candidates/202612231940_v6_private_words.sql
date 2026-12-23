-- 202612231940 Two more doors to a family (V6-R-24, V6-R-26, AGENTS.md A8). NOT APPLIED until P125 applies it.
-- 1. The private conversation with one parent (send_family_message): what the COACH writes may not name another family's child. Children linked to that same parent are theirs to read about.
--    What the PARENT writes is never checked. (P125's decision, 23 Dec 2026; the check sits here so that every screen that sends is covered.)
-- 2. A message the owner gave back cannot be sent from another phone (QA-DEF-13385): the coach was told that no parent has seen it.
-- Additive, no data changed, safe to run again. Apply after 202612231920, 202612231930 and 202612010002_parent_messages_inbox.
-- Refusals: 22023 (a name), P0409 (given back). Rollback: drop trigger child_names on public.family_messages, trigger given_back on public.parent_feedback_handoffs, and the three functions.
do $$ begin
  if to_regprocedure('coach_private.text_names_child(text,text[],text)') is null or to_regclass('public.feedback_for_owner') is null or to_regclass('public.family_messages') is null then
    raise exception '202612231940: apply 202612231920 and 202612231930 first; nothing applied'; end if;
end $$;

-- true: `said` names one of `others`, whichever of the parent's children (`owns`) it is read for. "Mira did well, and Ria can come" is theirs when Mira and Ria are, although another family has a Ria K.
-- Reading 500 names is the slow part, so that is done once: first the few children the words could mean at all, then the full rule for each of those.
create or replace function coach_private.names_beyond(said text, others text[], owns text[]) returns boolean language plpgsql immutable set search_path = '' as $$
declare own text; other text; words text[]; capitals text[]; parts text[]; meant text[] := '{}'; keys text[]; names text[]; i int; theirs boolean;
  sep text := '[' || coach_private.name_separators() || ']+';
begin
  if coalesce(cardinality(others), 0) = 0 then return false; end if;
  if coalesce(cardinality(owns), 0) < 2 then return coach_private.text_names_child(said, others, owns[1]); end if;
  -- Wide on purpose (every word also counts as written with a capital, and no opening or date is taken out): what is not found here, the full rule does not find either.
  words := coach_private.name_words(said) || coach_private.name_words(said, true); words := words || coach_private.name_words(regexp_replace(said, '[''' || U&'\2019' || ']s(?![A-Za-z0-9])', '', 'gi'));
  capitals := words; names := array(select regexp_replace(coalesce(n, ''), '[\n\r]+', ' ', 'g') from unnest(others) n);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when n ~ '[^ -~]' then '' else n end from unnest(names) with ordinality u(n, o) order by o), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end;
    parts := parts || case when names[i] ~ '-' then coach_private.name_closed(names[i]) else '{}' end;
    if parts && words or exists (select 1 from unnest(parts) p where coach_private.name_heard(p, words, capitals, '{}')) then meant := meant || names[i]; end if;
  end loop;
  foreach other in array meant loop
    theirs := false;
    foreach own in array owns loop if not coach_private.text_names_child(said, array[other], own) then theirs := true; exit; end if; end loop;
    if not theirs then return true; end if;
  end loop;
  return false;
end $$;

create or replace function coach_private.message_names_no_other() returns trigger language plpgsql security definer set search_path = '' as $$
declare link public.parent_coach_links; theirs uuid[]; others text[]; owns text[]; body text := new.body; academy text;
begin
  if new.sender <> 'coach' then return new; end if;
  select * into link from public.parent_coach_links where id = new.link_id;
  theirs := array(select l.student_id from public.parent_coach_links l where l.academy_id = link.academy_id and l.parent_user_id = link.parent_user_id and l.active) || link.student_id;
  select coalesce(array_agg(s.name), '{}') into others from public.students s where s.academy_id = link.academy_id and s.archived_at is null and not (s.id = any(theirs));
  select array_agg(s.name) into owns from public.students s where s.id = any(theirs);
  -- A check-in starts with the academy's own name on a line of its own.
  select a.name into academy from public.academies a where a.id = link.academy_id;
  if starts_with(body, academy || E'\n') then body := substr(body, char_length(academy) + 1); end if;
  if coach_private.names_beyond(body, others, owns) then raise exception 'This message names another child. Take that name out. Nicknames are not detected, so please check.' using errcode = '22023'; end if;
  return new;
end $$;
drop trigger if exists child_names on public.family_messages;
create trigger child_names before insert or update of body on public.family_messages for each row execute function coach_private.message_names_no_other();

create or replace function coach_private.given_back_is_not_sent() returns trigger language plpgsql security definer set search_path = '' as $$
declare answered text;
begin
  -- The lock makes the two answers take turns: v6_give_back holds the same row.
  select f.state into answered from public.feedback_for_owner f where f.observation_id = new.observation_id for update;
  if answered in ('returned', 'closed') then raise exception 'This message was already given back' using errcode = 'P0409'; end if;
  return new;
end $$;
drop trigger if exists given_back on public.parent_feedback_handoffs;
create trigger given_back before insert on public.parent_feedback_handoffs for each row execute function coach_private.given_back_is_not_sent();

revoke all on function coach_private.names_beyond(text, text[], text[]), coach_private.message_names_no_other(), coach_private.given_back_is_not_sent() from public, anon, authenticated;
notify pgrst, 'reload schema';
