-- 202612231940 Two more doors to a family (V6-R-24, V6-R-26, AGENTS.md A8). NOT APPLIED until P125 applies it.
-- 1. The private conversation with one parent (send_family_message): what the COACH writes may not name another family's child. Children linked to that same parent are theirs to read about.
--    What the PARENT writes is never checked. (P125's decision, 23 Dec 2026; the check sits here so that every screen that sends is covered.)
-- 2. A message the owner gave back cannot be sent from another phone (QA-DEF-13385): the coach was told that no parent has seen it.
-- Additive, no data changed, safe to run again. Apply after 202612231920, 202612231930 and 202612010002_parent_messages_inbox.
-- Refusals: 22023 (a name), P0409 (given back). Rollback: drop trigger child_names on public.family_messages, trigger given_back on public.parent_feedback_handoffs, and the two functions.
do $$ begin
  if to_regprocedure('coach_private.text_names_child(text,text[],text)') is null or to_regclass('public.feedback_for_owner') is null or to_regclass('public.family_messages') is null then
    raise exception '202612231940: apply 202612231920 and 202612231930 first; nothing applied'; end if;
end $$;

create or replace function coach_private.message_names_no_other() returns trigger language plpgsql security definer set search_path = '' as $$
declare link public.parent_coach_links; theirs uuid[]; others text[]; own text; body text := new.body; academy text;
begin
  if new.sender <> 'coach' then return new; end if;
  select * into link from public.parent_coach_links where id = new.link_id;
  theirs := array(select l.student_id from public.parent_coach_links l where l.academy_id = link.academy_id and l.parent_user_id = link.parent_user_id and l.active) || link.student_id;
  select coalesce(array_agg(s.name), '{}') into others from public.students s where s.academy_id = link.academy_id and s.archived_at is null and not (s.id = any(theirs));
  select string_agg(s.name, ' ') into own from public.students s where s.id = any(theirs);
  -- A check-in starts with the academy's own name on a line of its own.
  select a.name into academy from public.academies a where a.id = link.academy_id;
  if starts_with(body, academy || E'\n') then body := substr(body, char_length(academy) + 1); end if;
  if coach_private.text_names_child(body, others, own) then raise exception 'This message names another child. Take that name out. Nicknames are not detected, so please check.' using errcode = '22023'; end if;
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

revoke all on function coach_private.message_names_no_other(), coach_private.given_back_is_not_sent() from public, anon, authenticated;
notify pgrst, 'reload schema';
