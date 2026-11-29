-- CANDIDATE, NOT YET APPLIED. Independent review of P4 (29 Nov), findings 1-3. Additive: replaces one function body (page_text_ok) and changes no table, grant or data.
-- The existing check constraint coach_pages_no_contact calls this function, so it picks up the new body. Matches the app rule in src/coachpage/page.ts (looksLikeContact).
-- Validated only on a disposable database (tests/coach-page-text-screening-candidate.test.ts). Spelled-out numbers are still NOT detected.
begin;
create or replace function coach_private.page_text_ok(t text) returns boolean language sql immutable set search_path = '' as $$
  select t !~ '@' and n !~ '[0-9]{7,}' and n !~ '\+\s?[0-9]{7,}'
    and n !~* '[0-9](([^[:alpha:][:digit:]]|_|x){0,3}[0-9]){9,}'
    and n !~* '\y(flat|house|plot|door)\s*(no\.?|number)?\s*[0-9]' and n !~* '\y[0-9]+[a-z]?,?\s+([a-z.]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\y'
    and n !~* 'https?:|www\.|\y(wa|t)\.me\y|\y[a-z0-9_-]+\.(com|in|me|net|org|io|co)\y|\[at\]|\(at\)|\y\S+\s+at\s+\S+\s+dot\s+(com|in|net|org|co)\y'
  from (select regexp_replace(regexp_replace(t, U&'[\200B-\200F\202A-\202E\2060-\2064\FEFF\00AD]', '', 'g'),
          U&'[\0966-\096F\0660-\0669\06F0-\06F9\09E6-\09EF\0BE6-\0BEF\0C66-\0C6F\0CE6-\0CEF\FF10-\FF19\24EA-\24FF\2460-\2473\2776-\2793\2070\00B9\00B2\00B3\2074-\2079\2080-\2089]', '0', 'g') as n) x
$$;
commit;
