-- Coach Plus V6 course library: library_course_sync is stricter (P266's review of 202612233020; its rules stay as they were).
--   A movement course cannot be sent as anything else, also on its first load. The list equals the movement courses of the app (tests/curriculum/course-sync.test.ts compares them).
--   A course or rules number far ahead is refused: it would shut out every later real course.
--   A safety rule that cannot be searched for, an item twice and a rule twice are refused in plain words.
-- NOT APPLIED. Run after 202612233020. Additive, re-runnable, no data changed. ROLLBACK: run 202612233020 again.
create or replace function public.library_course_sync(p_course jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare moves boolean; cid text; old public.library_course; rule jsonb;
  movement constant text[] := array['course:gymnastics','course:football','course:dance','course:yoga','course:skating','course:martial_arts','course:swimming','course:cricket','course:badminton','course:tennis','course:basketball'];
begin
  perform coach_private.library_require_admin();
  if jsonb_typeof(p_course) is distinct from 'object' or octet_length(p_course::text) > 262144 or jsonb_typeof(p_course -> 'id') is distinct from 'string' or jsonb_typeof(p_course -> 'label') is distinct from 'string'
     or jsonb_typeof(p_course -> 'physical') is distinct from 'boolean' or jsonb_typeof(p_course -> 'version') is distinct from 'number' or jsonb_typeof(p_course -> 'rulesVersion') is distinct from 'number'
     or jsonb_typeof(p_course -> 'body') is distinct from 'object' or jsonb_typeof(p_course -> 'items') is distinct from 'array' or jsonb_typeof(p_course -> 'rules') is distinct from 'array' then
    raise exception 'Not a course file' using errcode = '22023'; end if;
  if exists (select 1 from jsonb_array_elements(p_course -> 'items') x group by x ->> 'list', x #>> '{body,id}' having count(*) > 1) or exists (select 1 from jsonb_array_elements(p_course -> 'rules') x group by x ->> 'specialisation', x ->> 'n' having count(*) > 1) then
    raise exception 'Not a course file' using errcode = '22023'; end if;
  moves := (p_course ->> 'physical')::boolean; cid := p_course ->> 'id'; select * into old from public.library_course c where c.id = cid;
  if not moves and (cid = any(movement) or coalesce(old.physical, false)) then raise exception '%: this is a movement course and must keep its safety rules', cid using errcode = '22023'; end if;
  if exists (select 1 from (values ((p_course ->> 'version')::numeric, coalesce(old.shipped_version, 0)), ((p_course ->> 'rulesVersion')::numeric, coalesce(old.rules_version, 0))) v(sent, loaded) where sent <> trunc(sent) or sent < 1 or sent > loaded + 100) then
    raise exception '%: the number of this course or of its safety rules cannot be right', cid using errcode = '22023'; end if;
  begin
    for rule in select x from jsonb_array_elements(p_course -> 'rules') x loop perform '' ~* coalesce(rule ->> 'pattern', ''), '' ~* coalesce(rule ->> 'unless', ''); end loop;
  exception when invalid_regular_expression then raise exception '%: a safety rule cannot be read', cid using errcode = '22023'; end;
  if moves and (not exists (select 1 from jsonb_array_elements(p_course -> 'rules') r where r ->> 'specialisation' = '') or not exists (select 1 from jsonb_array_elements(p_course -> 'rules') r where r ->> 'specialisation' = '*')) then
    raise exception '%: a movement course cannot be loaded without its safety rules', cid using errcode = '22023'; end if;
  return coach_private.library_course_load(p_course);
exception when invalid_text_representation or numeric_value_out_of_range or not_null_violation or check_violation or unique_violation or cardinality_violation then raise exception 'Not a course file' using errcode = '22023';
end $$;
revoke all on function public.library_course_sync(jsonb) from public, anon, authenticated;
grant execute on function public.library_course_sync(jsonb) to authenticated;
