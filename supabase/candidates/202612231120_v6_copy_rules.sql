-- Coach Plus V6 wording rules, from the independent review of PR #725 (23 Dec 2026). CANDIDATE, NOT APPLIED to any hosted project.
--   M1  a line needs at least one letter or number of its own, so it can never show blank ("{name}" alone, or an invisible character)
--   M2  lines already loaded get the limits the shipped wording is checked against (scripts/build-copy-seed.mjs LIMITS). A line whose saved wording is
--       already longer keeps its old limit: a founder's words are never cut, and applying this never blocks Publish.
--       Going back to an older release can still bring back a longer line; the Admin page then asks for it to be shortened before the next Publish
--   M6  a coach cannot newly choose a look id that is no longer offered; an id the coach already has stays until they change it
-- BEFORE APPLYING, check that the database's locale knows letters outside English (both must be true, or M1 would refuse Hindi wording): select 'नमस्ते' ~ '[[:alnum:]]', 'é' ~ '[[:alnum:]]';
-- Needs 202612231000, 202612231100 and 202612231110, in that order. Additive; safe to run again. After running 202612231100 again, run this again.
-- Lines that kept a longer limit: select id, max_len from public.library_copy where (id like 'theme|page.headline|%' and max_len > 50) or (id like 'theme|page.about|%' and max_len > 120)
--   or (id like 'theme|roadmap.title|%' and max_len > 30) or (id like 'theme|poster.headline|%' and max_len > 44) or (id like 'tone|%' and max_len > 80);
-- ROLLBACK: run the library_text_problem definition in 202612231100 again; drop trigger coach_look_offered on public.coach_look; drop function public.coach_look_offered();
--   update public.library_copy set max_len = case split_part(id,'|',2) when 'page.headline' then 70 when 'page.about' then 180 when 'roadmap.title' then 44 else 60 end where id like 'theme|%'; update public.library_copy set max_len = 100 where id like 'tone|%';
begin;
create or replace function coach_private.library_text_problem(t text, allowed text[], max_len int) returns text language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if t is null or btrim(t) = '' then return 'The line is empty'; end if;
  if t <> btrim(t) or t ~ '[[:cntrl:]]' then return 'Remove spaces at the ends and line breaks'; end if;
  if char_length(t) > max_len then return 'Too long for its place: at most ' || max_len || ' characters'; end if;
  for v in select (regexp_matches(t, '\{([^{}]*)\}', 'g'))[1] loop
    if not (v = any(allowed)) then return 'Unknown placeholder {' || v || '}'; end if;
  end loop;
  if regexp_replace(t, '\{[^{}]*\}', '', 'g') ~ '[{}]' then return 'A curly bracket is not closed'; end if;
  -- The four code points are blank "letters" (Hangul fillers).
  if regexp_replace(t, '\{[^{}]*\}|[\u115f\u1160\u3164\uffa0]', '', 'g') !~ '[[:alnum:]]' then return 'Write at least one word'; end if;
  return null;
end $$;
revoke all on function coach_private.library_text_problem(text, text[], int) from public, anon, authenticated;

-- updated_at stays as it is, so an Admin page that is already open can still save.
update public.library_copy c set max_len = l.fits
  from (values ('theme|page.headline|', 50), ('theme|page.about|', 120), ('theme|roadmap.title|', 30), ('theme|poster.headline|', 44), ('tone|', 80)) l(prefix, fits)
 where starts_with(c.id, l.prefix) and c.max_len > l.fits
   and not exists (select 1 from jsonb_array_elements_text(c.options) o where char_length(o) > l.fits);

-- Compared with the saved row, not OLD: "insert ... on conflict do update" fires the insert trigger too.
create or replace function public.coach_look_offered() returns trigger language plpgsql set search_path = '' as $$
declare had public.coach_look;
begin
  select * into had from public.coach_look where user_id = new.user_id;
  if exists (select 1 from public.library_item i where not i.offered
      and i.id in (new.theme_id, new.palette_id, new.avatar_id, new.tone_id, new.font_id, new.size_id)
      and i.id is distinct from had.theme_id and i.id is distinct from had.palette_id and i.id is distinct from had.avatar_id
      and i.id is distinct from had.tone_id and i.id is distinct from had.font_id and i.id is distinct from had.size_id) then
    raise exception 'That choice is no longer offered' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function public.coach_look_offered() from public, anon, authenticated;
drop trigger if exists coach_look_offered on public.coach_look;
create trigger coach_look_offered before insert or update on public.coach_look for each row execute function public.coach_look_offered();
commit;
