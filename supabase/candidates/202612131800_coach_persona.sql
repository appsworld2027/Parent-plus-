-- Coach Plus V4+ W0.9 (13 Dec 2026; requirements 1.01, 1.10, 16.01, 16.09): one persona row per coach. Stores what the
-- coach declared or changed (overrides); derived values are recomputed in the app (src/persona). Owner-only RLS; no anon
-- access; no child data, no contact data. Additive only. Lane L9 migration range 1800-1899.
-- W2.6 (14 Dec 2026, lane L3; requirements 16.01, 1.05, 1.10, 2.08, 2.10, 3.13): adds the declared coach-type check and
-- coach_persona_save(patch), the one write path the persona and experience services use. NOT APPLIED to parentplus-dev.
-- ROLLBACK: drop function public.coach_persona_save(jsonb); drop function coach_private.persona_stamp_ok(text); drop table public.coach_persona; drop function public.coach_persona_touch().
create table if not exists public.coach_persona (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  expertise text[] not null default '{}' check (expertise <@ array['drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','general']::text[]),
  specialisations text[] not null default '{}' check (cardinality(specialisations) <= 10 and octet_length(array_to_string(specialisations, '')) <= 400),
  coach_type text check (coach_type in ('independent','academy_owner','academy_employed')),
  avatar jsonb not null default '{}'::jsonb check (jsonb_typeof(avatar) = 'object' and octet_length(avatar::text) <= 512),
  theme_key text check (theme_key in ('peach','lavender','mint','gold','rose','sky')),
  language text not null default 'en' check (language in ('en','hi')),
  prefs jsonb not null default '{}'::jsonb check (jsonb_typeof(prefs) = 'object' and octet_length(prefs::text) <= 4096),
  -- W2.14 (1.05): the five coach types are declared by the coach (prefs.coachType), never inferred.
  constraint coach_persona_declared_type check ((prefs->>'coachType') is null or (prefs->>'coachType') in ('independent','home_tutor','part_time','academy_owner','academy_coach')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.coach_persona enable row level security;
revoke all on public.coach_persona from public, anon, authenticated;
grant select, insert, update, delete on public.coach_persona to authenticated;
drop policy if exists coach_persona_owner on public.coach_persona;
create policy coach_persona_owner on public.coach_persona for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Keep updated_at true on every change (review note on PR #438).
create or replace function public.coach_persona_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists coach_persona_touch on public.coach_persona;
create trigger coach_persona_touch before update on public.coach_persona for each row execute function public.coach_persona_touch();

-- P126 follow-up on #447/#455: a stored time must be a full ISO instant that Postgres can read, with the same ranges as the
-- client (src/persona/declared.ts isStampText): years 1970-2999, hours 00-23, minutes/seconds 00-59, offsets up to 15:59.
create or replace function coach_private.persona_stamp_ok(t text) returns boolean language plpgsql stable set search_path = '' as $$
begin
  if t is null or char_length(t) > 32
     or t !~ '^(19[7-9][0-9]|2[0-9]{3})-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9]([.][0-9]{1,6})?)?(Z|[+-](0[0-9]|1[0-5]):[0-5][0-9])$' then
    return false;
  end if;
  perform t::timestamptz;
  return true;
exception when others then
  return false;
end $$;
revoke all on function coach_private.persona_stamp_ok(text) from public, anon;
grant execute on function coach_private.persona_stamp_ok(text) to authenticated;

-- W2.6: save only what the coach edited. Keys present in the patch are set; a null value resets that field to suggested.
-- SECURITY INVOKER: RLS above still decides; the row is always the caller's own (auth.uid()). Unknown keys fail (22023).
-- prefs keys: primary (subject), coachType (declared, W2.14), dismissed (3.13 card dismissals), originalLook (2.10),
-- celebratedAt and lastSeenAt (lifecycle times for the experience engine, M1).
create or replace function public.coach_persona_save(patch jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  k text;
  sets jsonb := '{}'::jsonb;
  drops text[] := '{}';
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if patch is null or jsonb_typeof(patch) <> 'object' then raise exception 'Nothing to save' using errcode = '22023'; end if;
  for k in select jsonb_object_keys(patch) loop
    if k not in ('displayName','avatar','themeKey','coachType','primary','declaredCoachType','dismissed','originalLook','celebratedAt','lastSeenAt') then
      raise exception 'Unknown persona field' using errcode = '22023';
    end if;
  end loop;
  if patch ? 'avatar' and jsonb_typeof(patch->'avatar') <> 'null' and not (
       jsonb_typeof(patch->'avatar') = 'object' and coalesce(patch->'avatar'->>'style', '') in ('neutral','female','male')
       and jsonb_typeof(patch->'avatar'->'prop') = 'string' and char_length(patch->'avatar'->>'prop') between 1 and 40) then
    raise exception 'Choose an avatar style and prop' using errcode = '22023';
  end if;
  if patch ? 'primary' and jsonb_typeof(patch->'primary') <> 'null' and coalesce(patch->>'primary', '') not in
       ('drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','general') then
    raise exception 'Unknown subject' using errcode = '22023';
  end if;
  if patch ? 'dismissed' and jsonb_typeof(patch->'dismissed') <> 'null' and not (
       jsonb_typeof(patch->'dismissed') = 'array' and jsonb_array_length(patch->'dismissed') <= 20
       and not exists (select 1 from jsonb_array_elements(patch->'dismissed') e
         where jsonb_typeof(e) <> 'object'
            or coalesce(e->>'card', '') not in ('celebration','nextClass','addStudents','tryThis','roadmap','page','insight','identity','possibilities')
            or jsonb_typeof(e->'until') <> 'string' or not coach_private.persona_stamp_ok(e->>'until'))) then
    raise exception 'Unknown card dismissal' using errcode = '22023';
  end if;
  if patch ? 'originalLook' and jsonb_typeof(patch->'originalLook') not in ('null','boolean') then
    raise exception 'Original look is on or off' using errcode = '22023';
  end if;
  -- celebratedAt, lastSeenAt (L1 lifecycle, M1): ISO timestamp strings of at most 32 characters, or null.
  for k in select unnest(array['celebratedAt','lastSeenAt']) loop
    if patch ? k and jsonb_typeof(patch->k) <> 'null' and not (jsonb_typeof(patch->k) = 'string' and coach_private.persona_stamp_ok(patch->>k)) then
      raise exception 'Unknown time' using errcode = '22023';
    end if;
  end loop;
  -- prefs: patch key -> stored key.
  for k in select unnest(array['primary','declaredCoachType','dismissed','originalLook','celebratedAt','lastSeenAt']) loop
    if patch ? k then
      drops := drops || (case k when 'declaredCoachType' then 'coachType' else k end);
      if jsonb_typeof(patch->k) <> 'null' then
        sets := sets || jsonb_build_object(case k when 'declaredCoachType' then 'coachType' else k end, patch->k);
      end if;
    end if;
  end loop;
  insert into public.coach_persona(user_id) values (me) on conflict (user_id) do nothing;
  update public.coach_persona set
    display_name = case when patch ? 'displayName' then coalesce(patch->>'displayName', '') else display_name end,
    avatar = case when patch ? 'avatar' then coalesce(nullif(patch->'avatar', 'null'::jsonb), '{}'::jsonb) else avatar end,
    theme_key = case when patch ? 'themeKey' then patch->>'themeKey' else theme_key end,
    coach_type = case when patch ? 'coachType' then patch->>'coachType' else coach_type end,
    prefs = (prefs - drops) || sets
  where user_id = me;
end $$;
revoke all on function public.coach_persona_save(jsonb) from public, anon;
grant execute on function public.coach_persona_save(jsonb) to authenticated;
