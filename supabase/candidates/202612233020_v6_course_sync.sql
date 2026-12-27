-- Coach Plus V6 course library: the admin Courses page (/admin/courses.html, "Load the newest courses") loads the drafts itself, one course a call, from public/admin/course-seed.json.
-- Same rules as the load files (coach_private.library_course_load): drafts only, never over an admin's edit, an older course or older safety rules refused, the second time changes nothing. Publishing stays
-- a separate act of a named person who has read the course (library_course_publish).
-- What an admin's page sends could be changed on the way by that admin. So a movement course without its safety rules is refused here, and the phone checks every course with its own rules when it loads.
-- Held courses are not in that public file; the database owner loads them with their own file in supabase/course-seed.
-- NOT APPLIED. Run after 202612233000. Additive, re-runnable, no data changed. ROLLBACK: drop function public.library_course_sync(jsonb);
create or replace function public.library_course_sync(p_course jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare moves boolean;
begin
  perform coach_private.library_require_admin();
  if jsonb_typeof(p_course) is distinct from 'object' or octet_length(p_course::text) > 262144 or jsonb_typeof(p_course -> 'id') is distinct from 'string' or jsonb_typeof(p_course -> 'label') is distinct from 'string'
     or jsonb_typeof(p_course -> 'physical') is distinct from 'boolean' or jsonb_typeof(p_course -> 'version') is distinct from 'number' or jsonb_typeof(p_course -> 'rulesVersion') is distinct from 'number'
     or jsonb_typeof(p_course -> 'body') is distinct from 'object' or jsonb_typeof(p_course -> 'items') is distinct from 'array' or jsonb_typeof(p_course -> 'rules') is distinct from 'array' then
    raise exception 'Not a course file' using errcode = '22023'; end if;
  moves := (p_course ->> 'physical')::boolean;
  if exists (select 1 from public.library_course c where c.id = p_course ->> 'id' and c.physical and not moves) then raise exception '%: this is a movement course and must keep its safety rules', p_course ->> 'id' using errcode = '22023'; end if;
  if moves and (not exists (select 1 from jsonb_array_elements(p_course -> 'rules') r where r ->> 'specialisation' = '') or not exists (select 1 from jsonb_array_elements(p_course -> 'rules') r where r ->> 'specialisation' = '*')) then
    raise exception '%: a movement course cannot be loaded without its safety rules', p_course ->> 'id' using errcode = '22023'; end if;
  return coach_private.library_course_load(p_course);
exception when invalid_text_representation or numeric_value_out_of_range or not_null_violation or check_violation then raise exception 'Not a course file' using errcode = '22023';
end $$;
revoke all on function public.library_course_sync(jsonb) from public, anon, authenticated;
grant execute on function public.library_course_sync(jsonb) to authenticated;
