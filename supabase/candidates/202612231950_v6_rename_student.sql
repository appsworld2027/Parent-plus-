-- 202612231950 Correct a child's name (P125, 23 Dec 2026; PROVISIONAL, the founder may veto it). NOT APPLIED until P125 applies it.
-- Why: two children with the same name and no different age can only be told apart by a number, and a coach could write about one to the other's parent (V6-R-25, AGENTS.md A8).
-- What: v6_rename_student changes the name and nothing else. For the academy's owner, and for a coach assigned to a class the child is in now. `was` is the name on the screen: changed meanwhile, it is refused.
--   What a parent already received keeps the name it was sent with (parent_feedback_handoffs.snapshot, child_cards.card_text). The rules for a name stay the table's own (202612170300).
-- Additive. Apply after 202612070600. Refusals: 42501, 22023, P0409. Rollback: drop function public.v6_rename_student(uuid, text, text).
create or replace function public.v6_rename_student(target_student uuid, was text, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.students; clean text := btrim(regexp_replace(coalesce(new_name, ''), '\s+', ' ', 'g'));
begin
  select * into s from public.students where id = target_student and archived_at is null for update;
  if auth.uid() is null or s.id is null or not (coach_private.owns_academy(s.academy_id) or exists(
      select 1 from public.enrolments e join public.academies a on a.id = e.academy_id
       where e.academy_id = s.academy_id and e.student_id = s.id and e.starts_on <= (now() at time zone a.timezone)::date and (e.ends_on is null or e.ends_on >= (now() at time zone a.timezone)::date)
         and coach_private.staff_coach_can_act(e.academy_id, e.batch_id))) then raise exception 'Student unavailable' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 100 then raise exception 'Write a name of 1 to 100 letters' using errcode = '22023'; end if;
  if s.name = clean then return; end if; -- a retry after a lost answer
  if s.name is distinct from was then raise exception 'The name was changed meanwhile' using errcode = 'P0409'; end if;
  update public.students set name = clean where id = s.id;
end $$;
revoke all on function public.v6_rename_student(uuid, text, text) from public, anon;
grant execute on function public.v6_rename_student(uuid, text, text) to authenticated;
notify pgrst, 'reload schema';
