-- CANDIDATE, NOT APPLIED. Coach Plus V6.5 (P318 for P320, 26 Dec 2026; QA-DEF-13546, S4). Which rows of the page's times belong to one class.
-- WHY: a class whose name would name a child is read as 'Class group'. The page can only count names, so thirty such classes were "1 batch", and two of them at one hour were one row.
-- WHAT: the times of public_coach_page_v2 (coach_private.page_timings) and the coach's own list in v6_page_extra get one more key, "group": 1, 2, 3 ... per class. Never an id, never a name; a visitor learns how many classes the page shows.
--   Rows of different classes stay separate, so there are more of them: the limits of 50 and 60 rows, taken by chance, would have dropped classes. Now 1,000, far above a real week, named classes first. Everything else is word for word the body of 202612231997 and of 202612252800; same arguments, rights and order of rows.
-- Additive: two new bodies, no table, row or right. After 202612252800; before or after 202612254100. The app works with either version. One statement: all or nothing. Plain ASCII. Re-runnable. Test: tests/v6-page-class-groups-db.test.ts.
-- ROLLBACK: run the page_timings block of 202612231997 and the v6_page_extra block of 202612252800 (never the whole files).
do $file$
declare r record; now_is text;
begin
  for r in select * from (values ('coach_private.page_timings(uuid)', array['73fbdee81fe2ee4f741fbad4e14ead25', '9b27be594a935ee45d6ca699cc3ab338']), ('public.v6_page_extra(text)', array['15d1837b0c73ce06a937675f8aa92f22', 'bcb59975afc1c8d9f8818a8d9e405812'])) v(f, known) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is null or not (now_is = any(r.known)) then raise exception 'Nothing applied: % is not the version this file was written for (%)', r.f, coalesce(now_is, 'missing'); end if;
  end loop;

create or replace function coach_private.page_timings(owner uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $f$
declare clean text[] := coach_private.page_class_names(owner);
begin
  return coalesce((with on_page as materialized (select b.id, b.academy_id, b.page_seats, a.timezone, case when b.name = any(clean) then b.name else 'Class group' end as label
      from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.show_on_page and b.archived_at is null)
    select jsonb_agg(jsonb_build_object('label', x.label, 'day', x.day, 'time', x.tm, 'minutes', x.mins, 'seats', x.seats, 'group', x.nr) order by x.dow, x.tm, x.label, x.nr)
    from (select distinct b.label, b.label = 'Class group' as hid, pg_catalog.dense_rank() over (order by b.label, b.id)::int as nr,
            to_char(cs.starts_at at time zone b.timezone, 'Dy') as day, extract(isodow from cs.starts_at at time zone b.timezone)::int as dow,
            to_char(cs.starts_at at time zone b.timezone, 'HH24:MI') as tm, (extract(epoch from cs.ends_at - cs.starts_at) / 60)::int as mins, b.page_seats as seats
          from on_page b join public.class_sessions cs on cs.batch_id = b.id and cs.academy_id = b.academy_id
          where cs.status = 'scheduled' and cs.starts_at >= now() and cs.starts_at < now() + interval '14 days'
          order by hid, nr, dow, tm
          limit 1000) x), '[]'::jsonb);
end $f$;

create or replace function public.v6_page_extra(p_ref text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $f$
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
    'classes', case when p_ref is not null then '[]'::jsonb else coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('name', x.label, 'day', x.dow, 'time', x.tm, 'group', x.nr) order by x.dow, x.tm, x.label, x.nr)
      from (with on_page as materialized (select b.id, b.academy_id, a.timezone, case when b.name = any(clean) then b.name else 'Class group' end as label
              from public.academies a join public.batches b on b.academy_id = a.id where a.owner_id = owner and b.show_on_page and b.archived_at is null)
            select distinct b.label, b.label = 'Class group' as hid, pg_catalog.dense_rank() over (order by b.label, b.id)::int as nr, extract(isodow from s.starts_at at time zone b.timezone)::int as dow, pg_catalog.to_char(s.starts_at at time zone b.timezone, 'HH24:MI') as tm
            from on_page b join public.class_sessions s on s.batch_id = b.id and s.academy_id = b.academy_id
            where s.status = 'scheduled' and s.starts_at >= now() and s.starts_at < now() + interval '14 days'
            order by hid, nr, dow, tm
            limit 1000) x), '[]'::jsonb) end);
end $f$;

  revoke all on function coach_private.page_timings(uuid) from public, anon, authenticated;
  revoke all on function public.v6_page_extra(text) from public;
  grant execute on function public.v6_page_extra(text) to anon, authenticated;
  for r in select * from (values ('coach_private.page_timings(uuid)', '9b27be594a935ee45d6ca699cc3ab338'), ('public.v6_page_extra(text)', 'bcb59975afc1c8d9f8818a8d9e405812')) v(f, want) loop
    select md5(p.prosrc) into now_is from pg_proc p where p.oid = to_regprocedure(r.f);
    if now_is is distinct from r.want then raise exception 'Nothing applied: % differs from the tested text (%)', r.f, now_is; end if;
  end loop;
end $file$;
notify pgrst, 'reload schema';
