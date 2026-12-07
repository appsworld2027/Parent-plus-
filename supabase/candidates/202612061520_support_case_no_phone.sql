-- QA-DEF-2507 (P102, 6 Dec 2026): the case summary field says "(no phone numbers)", but open_support_case stored
-- "Call 9876543210 about pickup". Additive: new helper coach_private.text_has_phone(text) (immutable, no execute for
-- public/anon/authenticated) and a body replacement of public.open_support_case(uuid,text,text,text) from 202611300076
-- (same signature and grants) that refuses such a summary with 22023 "Remove phone numbers from the summary...".
-- open_support_case_v2 calls it, so the urgent path is covered too. What text_has_phone does:
--   1. translate(): digits of ten scripts (full-width, Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu,
--      Kannada, Malayalam) become 0-9; NBSP, U+2000-U+200A, U+202F, U+205F and U+3000 become a plain space; the
--      zero-width characters U+200B, U+200C, U+200D and U+FEFF (BOM) are removed.
--   2. regex: not preceded by a digit or +; optional prefix "+91" or "91" followed by up to two of space . ( ) -, or "0";
--      then 10 digits starting 6-9 with up to two of space ( ) - between any two digits, or written with dots only as
--      5.5, 3.3.4 or 4.3.3; not followed by a digit.
-- So "98765--43210", "98765  43210", "(98765) 43210", "98765.43210" and a number split by zero-width characters are
-- refused; dates, times ("Times 6.30 7.30 8.30 9.30"), amounts and lists of amounts are allowed. Canonical rule (P28,
-- 7 Dec): the client check in src/support/phoneRule.ts copies this function. Residual: "98765/43210" is allowed (a
-- slash would collide with dates).
-- Existing cases are not changed. Rollback: re-apply open_support_case from 202611300076; drop the helper.
create or replace function coach_private.text_has_phone(t text) returns boolean language sql immutable set search_path = '' as $$
  select n ~ '(^|[^0-9+])((\+91|91)[ .()-]{0,2}|0)?([6-9]([ ()-]{0,2}[0-9]){9}|[6-9][0-9]{4}\.[0-9]{5}|[6-9][0-9]{2}\.[0-9]{3}\.[0-9]{4}|[6-9][0-9]{3}\.[0-9]{3}\.[0-9]{3})([^0-9]|$)'
  from (select pg_catalog.translate(coalesce(t, ''),
    U&'\FF10\FF11\FF12\FF13\FF14\FF15\FF16\FF17\FF18\FF19\0966\0967\0968\0969\096A\096B\096C\096D\096E\096F\09E6\09E7\09E8\09E9\09EA\09EB\09EC\09ED\09EE\09EF\0A66\0A67\0A68\0A69\0A6A\0A6B\0A6C\0A6D\0A6E\0A6F\0AE6\0AE7\0AE8\0AE9\0AEA\0AEB\0AEC\0AED\0AEE\0AEF\0B66\0B67\0B68\0B69\0B6A\0B6B\0B6C\0B6D\0B6E\0B6F\0BE6\0BE7\0BE8\0BE9\0BEA\0BEB\0BEC\0BED\0BEE\0BEF\0C66\0C67\0C68\0C69\0C6A\0C6B\0C6C\0C6D\0C6E\0C6F\0CE6\0CE7\0CE8\0CE9\0CEA\0CEB\0CEC\0CED\0CEE\0CEF\0D66\0D67\0D68\0D69\0D6A\0D6B\0D6C\0D6D\0D6E\0D6F\00A0\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\202F\205F\3000\200B\200C\200D\FEFF',
    '0123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789               ') as n) x
$$;
revoke all on function coach_private.text_has_phone(text) from public, anon, authenticated;

create or replace function public.open_support_case(target_academy uuid, category_in text, urgency_in text, summary_in text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t text := btrim(coalesce(summary_in, '')); new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_academy::text, 8));
  if t !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' or char_length(t) not between 1 and 300 then raise exception 'Summary must be 1 to 300 characters' using errcode = '22023'; end if;
  if coach_private.text_has_phone(t) then raise exception 'Remove phone numbers from the summary. Contact details stay in the child''s profile.' using errcode = '22023'; end if;
  if category_in is null or category_in not in ('fee','attendance','safety','conduct','other') then raise exception 'Unknown category' using errcode = '22023'; end if;
  if urgency_in is null or urgency_in not in ('normal','urgent') then raise exception 'Unknown urgency' using errcode = '22023'; end if;
  if (select count(*) from public.support_cases where academy_id = target_academy and status = 'open') >= 100 then raise exception 'Too many open cases; close some first' using errcode = '22023'; end if;
  insert into public.support_cases(academy_id, category, urgency, summary, created_by) values (target_academy, category_in, urgency_in, t, auth.uid()) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.open_support_case(uuid,text,text,text) from public, anon;
grant execute on function public.open_support_case(uuid,text,text,text) to authenticated;
