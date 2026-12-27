-- Coach Plus V6 "Your profile" (V6-SCR-03). Two fixes to the profile a coach already saves:
--   V6-R-09  the subjects keep the coach's order, because the first one drives theme, words and course (they were sorted A to Z)
--   V6 lets a coach continue without choosing a gender (a neutral avatar is used), so a profile without one is saved too
-- Additive: one column may now be empty; no row changes. Same signature, same grants, still runs as the signed-in coach.
-- ROLLBACK: run the function from 202612161100_fb16_s3_coach_profile.sql; set not null on gender only if no row is empty.
alter table public.coach_profile alter column gender drop not null;
create or replace function public.save_coach_profile(p_gender text, p_expertise text[], p_phone text, p_class_name text, p_lat numeric, p_lng numeric)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if p_gender is not null and p_gender not in ('M','F') then raise exception 'Choose M or F' using errcode = '22023'; end if;
  perform set_config('coach_profile.confirm', 'on', true);
  insert into public.coach_profile(user_id, gender, expertise, phone, class_name, lat, lng, confirmed_at)
  values (auth.uid(), p_gender,
    coalesce((select array_agg(s.x order by s.first_at) from (select u.x, min(u.n) as first_at from unnest(p_expertise) with ordinality u(x, n) where u.x ~ '^[a-z_]{1,40}$' group by u.x) s), '{}'),
    nullif(p_phone, ''), nullif(btrim(p_class_name), ''), round(p_lat, 2), round(p_lng, 2), now())
  on conflict (user_id) do update set gender = excluded.gender, expertise = excluded.expertise, phone = excluded.phone, class_name = excluded.class_name,
    lat = coalesce(excluded.lat, public.coach_profile.lat), lng = coalesce(excluded.lng, public.coach_profile.lng),
    confirmed_at = coalesce(public.coach_profile.confirmed_at, now()), updated_at = now();
  perform set_config('coach_profile.confirm', 'off', true);
end;
$$;
