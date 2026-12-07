-- QA-DEF-2507 (P102, 6 Dec 2026): the case summary field says "(no phone numbers)", but open_support_case stored
-- "Call 9876543210 about pickup". Additive: new helper coach_private.text_has_phone(text) (immutable, no execute for
-- public/anon/authenticated) and a body replacement of public.open_support_case(uuid,text,text,text) from 202611300076
-- (same signature and grants) that refuses such a summary with 22023 "Remove phone numbers from the summary...".
-- open_support_case_v2 calls it, so the urgent path is covered too. A phone has the shape of an Indian mobile number:
-- optional +91 / 91 (then an optional space or hyphen) or 0, then 10 digits starting 6-9, with at most one space or
-- hyphen between digits, not preceded by a digit or + and not followed by a digit. Before matching: full-width,
-- Devanagari, Bengali, Tamil, Gujarati, Gurmukhi, Kannada, Telugu, Malayalam and Odia digits become 0-9; NBSP and other
-- Unicode spaces become a plain space; brackets, dots and zero-width characters are removed (so "98765.43210" and
-- "(+91) 98765 43210" count). Same rule as the client check in src/support (P104, #360). Dates, times, amounts and lists
-- of amounts do not match (P28 reviews of #353).
-- Existing cases are not changed. Rollback: re-apply open_support_case from 202611300076; drop the helper.
create or replace function coach_private.text_has_phone(t text) returns boolean language sql immutable set search_path = '' as $$
  select n ~ '(^|[^0-9+])((\+91|91)[ -]?|0)?[6-9]([ -]?[0-9]){9}([^0-9]|$)'
  from (select pg_catalog.translate(pg_catalog.translate(coalesce(t, ''),
    '０１２３４５６７８９०१२३४५६७८९০১২৩৪৫৬৭৮৯௦௧௨௩௪௫௬௭௮௯૦૧૨૩૪૫૬૭૮૯੦੧੨੩੪੫੬੭੮੯೦೧೨೩೪೫೬೭೮೯౦౧౨౩౪౫౬౭౮౯൦൧൨൩൪൫൬൭൮൯୦୧୨୩୪୫୬୭୮୯',
    '0123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789'),
    U&'\00A0\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\202F\205F\3000().\200B\FEFF',
    '               ') as n) x
$$;
revoke all on function coach_private.text_has_phone(text) from public, anon, authenticated;

create or replace function public.open_support_case(target_academy uuid, category_in text, urgency_in text, summary_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t text := btrim(coalesce(summary_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 8));
  if t !~ '[^\s  -​  　﻿]' or char_length(t) not between 1 and 300 then raise exception 'Summary must be 1 to 300 characters' using errcode = '22023'; end if;
  if coach_private.text_has_phone(t) then raise exception 'Remove phone numbers from the summary. Contact details stay in the child''s profile.' using errcode = '22023'; end if;
  if category_in is null or category_in not in ('fee','attendance','safety','conduct','other') then raise exception 'Unknown category' using errcode = '22023'; end if;
  if urgency_in is null or urgency_in not in ('normal','urgent') then raise exception 'Unknown urgency' using errcode = '22023'; end if;
  if (select count(*) from public.support_cases where academy_id = target_academy and status = 'open') >= 100 then raise exception 'Too many open cases; close some first' using errcode = '22023'; end if;
  insert into public.support_cases(academy_id, category, urgency, summary, created_by) values (target_academy, category_in, urgency_in, t, auth.uid()) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.open_support_case(uuid,text,text,text) from public, anon;
grant execute on function public.open_support_case(uuid,text,text,text) to authenticated;
