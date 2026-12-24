-- CANDIDATE (Coach Plus V6, P295, 24 Dec 2026; QA-DEF-14401, V6-SCR-52 to 54). NOT applied to any hosted database. No data changed; safe to run twice.
-- A visitor's page reads one name for the coach and could not tell which it is: the coach's own answer to "What kids and parents call you" ("Rohan Sir"), or the first name
-- that setup stores when the box is left empty. So the page said "Coach Rohan Sir". v6_page_extra now also answers `called`: true only for the coach's own answer.
-- Nothing else changes: same arguments, same rights, word for word the body of 202612231997 plus that one key. A visitor learns yes or no, not the coach's full name.
-- Apply after 202612231997. The app works with either version. ROLLBACK: v6_page_extra of 202612231997; drop function coach_private.coach_is_called(text, text[]).
-- Test: tests/v6-page-called-db.test.ts.
do $$ begin if to_regprocedure('coach_private.page_class_names(uuid)') is null or to_regprocedure('public.v6_page_extra(text)') is null then raise exception 'Apply 202612231997 first'; end if; end $$;

-- The same rule as src/v6/shell/called.ts: not empty, not a whole name of theirs, not its first name (the first word of two letters or more that is not initials).
create or replace function coach_private.coach_is_called(answer text, names text[]) returns boolean
language sql immutable set search_path = '' as $$
  select btrim(coalesce(answer, '')) <> '' and not exists (
    select 1 from unnest(names) n where btrim(coalesce(n, '')) <> '' and (lower(btrim(answer)) = lower(btrim(n))
      -- Dots and other signs do not count: "A.B.Kumar" is stored as "ABKumar". Initials alone ("S.", "A.B.") are no first name.
      or pg_catalog.regexp_replace(lower(answer), '[[:space:][:punct:]’]', '', 'g') = (
        select pg_catalog.regexp_replace(lower(w.word), '[[:space:][:punct:]’]', '', 'g') from pg_catalog.regexp_split_to_table(btrim(n), '\s+') with ordinality w(word, place)
        where w.word !~ '^([^[:space:].]\.)+$' and char_length(pg_catalog.regexp_replace(w.word, '[[:space:][:punct:]’]', '', 'g')) >= 2 order by w.place limit 1)));
$$;
revoke all on function coach_private.coach_is_called(text, text[]) from public, anon, authenticated;

create or replace function public.v6_page_extra(p_ref text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; toks text[]; clean text[]; cp public.coach_profile; lk public.coach_look; nm text; pn text; whole text;
begin
  if p_ref is null then
    if auth.uid() is null or not coach_private.caller_email_verified() then return null; end if;
    owner := auth.uid();
  else
    select c.user_id into owner from public.coach_pages c where c.status = 'shared' and c.token = coach_private.page_token_for_ref(p_ref);
  end if;
  if owner is null then return null; end if;
  toks := coach_private.learner_tokens(owner);
  if p_ref is null then clean := coach_private.page_class_names(owner); end if;
  -- A profile somebody else prepared is private until the coach confirms it (202612161100).
  select * into cp from public.coach_profile x where x.user_id = owner and (x.set_up_by is null or x.set_up_by = x.user_id or x.confirmed_at is not null);
  if coach_private.public_text_error(btrim(coalesce(cp.call_name, '')), toks) is not null then cp.call_name := null; end if;
  select * into lk from public.coach_look x where x.user_id = owner;
  select btrim(p.name) into pn from public.provider_profiles p where p.user_id = owner;
  select btrim(coalesce(p.display_name, '')), pg_catalog.split_part(btrim(coalesce(p.display_name, '')), ' ', 1) into whole, nm from public.profiles p where p.id = owner;
  return pg_catalog.jsonb_build_object('name', coalesce(nullif(btrim(coalesce(cp.call_name, '')), ''), nullif(pn, ''), nullif(nm, ''), ''),
    'called', coach_private.coach_is_called(cp.call_name, array[whole, pn]),
    'subject', cp.expertise[1], 'gender', cp.gender,
    'look', pg_catalog.jsonb_build_object('theme', lk.theme_id, 'palette', lk.palette_id, 'avatar', lk.avatar_id, 'tone', lk.tone_id, 'font', lk.font_id, 'size', lk.size_id),
    -- Guests: no timetable here. The page itself carries its published timings (public_coach_page_v2), so an already published page shows no more than before.
    'classes', case when p_ref is not null then '[]'::jsonb else coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name', x.label, 'day', x.dow, 'time', x.tm) order by x.dow, x.tm, x.label)
      from (with on_page as materialized (select b.id, b.academy_id, a.timezone, case when b.name = any(clean) then b.name else 'Class group' end as label
              from public.academies a join public.batches b on b.academy_id = a.id where a.owner_id = owner and b.show_on_page and b.archived_at is null)
            select distinct b.label, extract(isodow from s.starts_at at time zone b.timezone)::int as dow, pg_catalog.to_char(s.starts_at at time zone b.timezone, 'HH24:MI') as tm
            from on_page b join public.class_sessions s on s.batch_id = b.id and s.academy_id = b.academy_id
            where s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '14 days'
            limit 60) x), '[]'::jsonb) end);
end $$;
revoke all on function public.v6_page_extra(text) from public;
grant execute on function public.v6_page_extra(text) to anon, authenticated;
