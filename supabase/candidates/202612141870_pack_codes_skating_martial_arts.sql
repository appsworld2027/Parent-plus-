-- Candidate 202612141870 (lane L7, BUILD-PLAN W5 packs 2): accept the pack codes 'skating' and 'martial_arts'.
-- Additive and re-runnable: widens the two pack-code checks (coach_persona.expertise, session_plans.pack) and replaces
-- coach_persona_save so its primary-subject list matches the app (src/curriculum/packs/manifests.ts). Unknown codes stay refused.
-- Validated on PGlite (tests/v4plus/pack-codes-db.test.ts). NOT APPLIED: the orchestrator applies it to parentplus-dev after merge.
-- Depends on 202612131800_coach_persona.sql and 202612141820_session_plans.sql.

alter table public.coach_persona drop constraint if exists coach_persona_expertise_check;
alter table public.coach_persona add constraint coach_persona_expertise_check
  check (expertise <@ array['drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts','general']::text[]);

alter table public.session_plans drop constraint if exists session_plans_pack_check;
alter table public.session_plans add constraint session_plans_pack_check
  check (pack in ('drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts','general'));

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
       ('drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts','general') then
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
