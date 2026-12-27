-- Coach Plus V6 course library: the twelve V6 subjects that get a course of their own can be stored wherever a course code is stored (coach_persona.expertise, session_plans.pack, coach_persona_save).
-- Without it a coach's plan for, say, cricket could not be saved. Additive and re-runnable: two checks get wider, no row changes, unknown codes stay refused. coach_persona_save is the body of 202612181000 with the longer list.
-- NOT APPLIED. Apply before the first of these courses reaches coaches. ROLLBACK: run 202612141870, then 202612181000 (only while no row holds a new code).
alter table public.coach_persona drop constraint if exists coach_persona_expertise_check;
alter table public.coach_persona add constraint coach_persona_expertise_check check (expertise <@ array['drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts','general',
    'painting','craft','calligraphy','sketching','spoken_english','hindi','singing','swimming','cricket','badminton','tennis','basketball']::text[]);
alter table public.session_plans drop constraint if exists session_plans_pack_check;
alter table public.session_plans add constraint session_plans_pack_check check (pack in ('drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts','general',
    'painting','craft','calligraphy','sketching','spoken_english','hindi','singing','swimming','cricket','badminton','tennis','basketball'));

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
    if k not in ('displayName','avatar','themeKey','coachType','primary','declaredCoachType','dismissed','originalLook','celebratedAt','lastSeenAt','language','teachStyle','ageGroup','teachingMode','profileSaved','languages') then
      raise exception 'Unknown persona field' using errcode = '22023';
    end if;
  end loop;
  if patch ? 'avatar' and jsonb_typeof(patch->'avatar') <> 'null' and not (
       jsonb_typeof(patch->'avatar') = 'object' and coalesce(patch->'avatar'->>'style', '') in ('neutral','female','male')
       and jsonb_typeof(patch->'avatar'->'prop') = 'string' and char_length(patch->'avatar'->>'prop') between 1 and 40) then
    raise exception 'Choose an avatar style and prop' using errcode = '22023';
  end if;
  if patch ? 'primary' and jsonb_typeof(patch->'primary') <> 'null' and coalesce(patch->>'primary', '') not in
       ('drawing','phonetics','gymnastics','football','dance','music','chess','maths','storytelling','yoga','handwriting','tuition','skating','martial_arts','general',
        'painting','craft','calligraphy','sketching','spoken_english','hindi','singing','swimming','cricket','badminton','tennis','basketball') then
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
  if patch ? 'language' and jsonb_typeof(patch->'language') <> 'null' and not (jsonb_typeof(patch->'language') = 'string' and (patch->>'language') in ('en','hi')) then
    raise exception 'Choose English or Hindi' using errcode = '22023';
  end if;
  if patch ? 'teachStyle' and jsonb_typeof(patch->'teachStyle') <> 'null' and not (jsonb_typeof(patch->'teachStyle') = 'string' and (patch->>'teachStyle') in ('playful','structured','calm','energetic')) then
    raise exception 'Choose one of the teaching styles' using errcode = '22023';
  end if;
  if patch ? 'ageGroup' and jsonb_typeof(patch->'ageGroup') <> 'null' and not (jsonb_typeof(patch->'ageGroup') = 'string' and (patch->>'ageGroup') in ('3_5','5_7','6_8','8_12','13_plus','mixed')) then
    raise exception 'Choose one of the age groups' using errcode = '22023';
  end if;
  if patch ? 'teachingMode' and jsonb_typeof(patch->'teachingMode') <> 'null' and not (jsonb_typeof(patch->'teachingMode') = 'string' and (patch->>'teachingMode') in ('at_home','learner_home','studio','online','hybrid')) then
    raise exception 'Choose one of the teaching modes' using errcode = '22023';
  end if;
  if patch ? 'profileSaved' and jsonb_typeof(patch->'profileSaved') <> 'null' and patch->'profileSaved' <> 'true'::jsonb then
    raise exception 'Unknown profile flag' using errcode = '22023';
  end if;
  if patch ? 'languages' and jsonb_typeof(patch->'languages') <> 'null' and not (
       jsonb_typeof(patch->'languages') = 'array' and jsonb_array_length(patch->'languages') between 1 and 13
       and not exists (select 1 from jsonb_array_elements(patch->'languages') e
         where jsonb_typeof(e) <> 'string' or (e#>>'{}') not in ('en','hi','bn','mr','te','ta','gu','ur','kn','or','ml','pa','as'))) then
    raise exception 'Choose languages from the list' using errcode = '22023';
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
  for k in select unnest(array['primary','declaredCoachType','dismissed','originalLook','celebratedAt','lastSeenAt','teachStyle','ageGroup','teachingMode','profileSaved','languages']) loop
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
    language = case when patch ? 'language' then coalesce(patch->>'language', 'en') else language end,
    prefs = (prefs - drops) || sets
  where user_id = me;
end $$;
revoke all on function public.coach_persona_save(jsonb) from public, anon;
grant execute on function public.coach_persona_save(jsonb) to authenticated;
