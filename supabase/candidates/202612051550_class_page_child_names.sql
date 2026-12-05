-- CANDIDATE (V6 growth, lane L6, P69): S-08 fixes from the first independent G6 review (P66, 5 Dec 2026).
--   R-K3 "everywhere": the Class Page refuses a roster child's name in the database too, so a direct API call cannot publish one.
--     Whole words, case-insensitive; the full name and each part of two or more letters; every child in an academy the page owner owns.
--     Checked only when page text is written (insert, or update of a text column): unpublishing is never blocked.
--   Scenario N3: nine digits are not a phone number. A run of 7 to 9 plain digits is no longer refused; 10 or more digits stay refused
--     (with or without separators, any script). A '+' followed by 7 or more digits stays refused.
-- Additive (create or replace, new trigger). Builds on 202611290040 and 202611290060..063. ROLLBACK: re-run 202611290063 (page_text_ok)
-- and drop trigger coach_pages_no_child_names on public.coach_pages; drop function coach_private.coach_page_no_child_names().
-- Validate on a disposable database only; apply to parentplus-dev after a checkpoint.
create or replace function coach_private.page_text_ok(t text) returns boolean language sql immutable set search_path = '' as $$
  select t !~ '@' and n !~ '\+\s?[0-9]{7,}'
    and n !~* '[0-9](([^[:alpha:][:digit:]]|_|x){0,6}[0-9]){9,}'
    and n !~* '\y(flat|house|plot|door)\s*(no\.?|number)?\s*[0-9]' and n !~* '\y[0-9]+[a-z]?,?\s+([^[:space:][:digit:],]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\y'
    and n !~* 'https?:|www\.|\y(wa|t)\.me\y|\y[a-z0-9_-]+\.(com|in|me|net|org|io|co)\y|\[at\]|\(at\)|\y\S+\s+at\s+\S+\s+dot\s+(com|in|net|org|co)\y'
  from (select regexp_replace(regexp_replace(regexp_replace(t, U&'[\00A0\1680\2000-\200A\202F\205F\3000]', ' ', 'g'), U&'[\200B-\200F\202A-\202E\2060-\2064\FEFF\00AD]', '', 'g'),
          U&'[\0E50-\0E59\+01D7CE-\+01D7FF\0966-\096F\0660-\0669\06F0-\06F9\09E6-\09EF\0BE6-\0BEF\0C66-\0C6F\0CE6-\0CEF\FF10-\FF19\24EA-\24FF\2460-\2473\2776-\2793\2070\00B9\00B2\00B3\2074-\2079\2080-\2089]', '0', 'g') as n) x
$$;

create or replace function coach_private.coach_page_no_child_names() returns trigger language plpgsql security definer set search_path = '' as $$
declare t text := lower(' ' || concat_ws(' ', new.activity, new.about, new.age_group, new.area, new.price_note) || ' '); nm text;
begin
  for nm in
    select distinct lower(p) from public.students s join public.academies a on a.id = s.academy_id
      cross join lateral unnest(array_append(regexp_split_to_array(btrim(s.name), '\s+'), btrim(s.name))) as p
     where a.owner_id = new.user_id and char_length(btrim(p)) >= 2
  loop
    if t ~ ('(^|[^[:alnum:]])' || regexp_replace(nm, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '($|[^[:alnum:]])') then
      raise exception 'Do not name children on this page' using errcode = '22023';
    end if;
  end loop;
  return new;
end $$;
revoke all on function coach_private.coach_page_no_child_names() from public, anon, authenticated;
drop trigger if exists coach_pages_no_child_names on public.coach_pages;
create trigger coach_pages_no_child_names before insert or update of activity, about, age_group, area, price_note on public.coach_pages
  for each row execute function coach_private.coach_page_no_child_names();
