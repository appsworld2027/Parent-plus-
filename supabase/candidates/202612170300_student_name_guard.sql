-- CANDIDATE (QA-DEF-6332 S3, 17 Dec 2026). ADDITIVE. NOT APPLIED to any hosted project: P125 applies on parentplus-dev only (C2/C8).
-- A BEFORE INSERT/UPDATE trigger on public.students (covers save_student, save_student_profile, imports and any direct write):
--  1. removes invisible format characters (soft hyphen, zero-width space, directional marks and overrides, word joiner, BOM); the zero-width joiner and non-joiner are
--     kept only when the name contains an Indic-script letter, where they are part of the spelling;
--  2. folds compatibility forms (fullwidth letters etc.) with NFKC;
--  3. refuses (22023) a name that mixes Latin letters with Cyrillic or Greek letters (the usual look-alike trick); a name wholly in one script is fine.
-- Look-alike duplicate DETECTION across different scripts is not built (needs a confusables table): residual risk, recorded in 05-DECISIONS.
-- ROLLBACK: drop trigger students_name_guard on public.students; drop function coach_private.students_name_guard();
begin;
create or replace function coach_private.students_name_guard() returns trigger language plpgsql set search_path = '' as $$
declare cleaned text;
begin
  cleaned := new.name;
  cleaned := pg_catalog.regexp_replace(cleaned, '[\u00AD\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]', '', 'g');
  if cleaned !~ '[\u0900-\u0DFF]' then cleaned := pg_catalog.regexp_replace(cleaned, '[\u200C\u200D]', '', 'g'); end if;
  cleaned := normalize(cleaned, NFKC);
  if cleaned ~ '[A-Za-z]' and cleaned ~ '[\u0370-\u03FF\u0400-\u04FF]' then raise exception 'Use one alphabet in a name' using errcode = '22023'; end if;
  new.name := cleaned;
  return new;
end $$;
drop trigger if exists students_name_guard on public.students;
create trigger students_name_guard before insert or update of name on public.students for each row execute function coach_private.students_name_guard();
commit;
