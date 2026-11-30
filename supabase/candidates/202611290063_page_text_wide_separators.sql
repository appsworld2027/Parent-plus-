-- Additive. Independent review round 3 (low): phone numbers with 4 to 6 spaces or line breaks between digit groups passed. Same function, separator allowance 3 -> 6. Fails closed (date lists like '01/12/2026 to 31/03/2027' were already blocked). Validated on a disposable database only.
begin;
create or replace function coach_private.page_text_ok(t text) returns boolean language sql immutable set search_path = '' as $$
  select t !~ '@' and n !~ '[0-9]{7,}' and n !~ '\+\s?[0-9]{7,}'
    and n !~* '[0-9](([^[:alpha:][:digit:]]|_|x){0,6}[0-9]){9,}'
    and n !~* '\y(flat|house|plot|door)\s*(no\.?|number)?\s*[0-9]' and n !~* '\y[0-9]+[a-z]?,?\s+([^[:space:][:digit:],]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\y'
    and n !~* 'https?:|www\.|\y(wa|t)\.me\y|\y[a-z0-9_-]+\.(com|in|me|net|org|io|co)\y|\[at\]|\(at\)|\y\S+\s+at\s+\S+\s+dot\s+(com|in|net|org|co)\y'
  from (select regexp_replace(regexp_replace(regexp_replace(t, U&'[\00A0\1680\2000-\200A\202F\205F\3000]', ' ', 'g'), U&'[\200B-\200F\202A-\202E\2060-\2064\FEFF\00AD]', '', 'g'),
          U&'[\0E50-\0E59\+01D7CE-\+01D7FF\0966-\096F\0660-\0669\06F0-\06F9\09E6-\09EF\0BE6-\0BEF\0C66-\0C6F\0CE6-\0CEF\FF10-\FF19\24EA-\24FF\2460-\2473\2776-\2793\2070\00B9\00B2\00B3\2074-\2079\2080-\2089]', '0', 'g') as n) x
$$;
commit;
