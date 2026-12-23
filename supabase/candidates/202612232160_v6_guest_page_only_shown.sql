-- P280 retest, V6-R-44: a guest who asks the database gets only what the V6 parent page shows. The page stopped showing a coach's old free text (about,
-- philosophy, programme text), but the two functions behind the link still sent it, with the photo path, contact ticks, the earlier theme and the academy name.
--   public_coach_page_v2(ref), get_shared_coach_page(token): same names, arguments, keys, grants and refusals. The unshown keys stay, empty, so no open page breaks.
-- Still sent because the page shows it: name, activity, age group, area, price note, timings, and the experience, qualifications and teaching modes that
-- "Ask & learn" answers with. The slug is the page's own address; pack chooses its look when no subject is known.
-- No row changes: the coach still reads all their own text (get_my_coach_page). Safe to run twice.
-- With V6 off the earlier parent page loses these parts too.
-- ROLLBACK: run both functions of 202612161050_fb16_page_venue.sql again.
create or replace function public.get_shared_coach_page(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('coach_name', pp.name, 'activity', s.activity, 'about', '', 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note, 'academy', null)
  from public.coach_pages c join public.coach_page_snapshots s using (user_id) left join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;
create or replace function public.public_coach_page_v2(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid; s public.coach_page_snapshots; nm text;
begin
  if p_ref is null or char_length(p_ref) not between 3 and 64 then return null; end if;
  if p_ref ~ '^[A-Za-z0-9]{64}$' then
    select c.user_id into owner from public.coach_pages c join public.coach_page_snapshots x using (user_id)
    where c.status = 'shared' and c.token = p_ref;
  else
    select x.user_id into owner from public.coach_page_snapshots x join public.coach_pages c using (user_id)
    where c.status = 'shared' and x.slug = lower(p_ref);
  end if;
  if owner is null then return null; end if;
  select * into s from public.coach_page_snapshots where user_id = owner;
  select name into nm from public.provider_profiles where user_id = owner;
  return jsonb_build_object('coach_name', nm, 'activity', s.activity, 'about', '', 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note,
    'experience', s.experience, 'qualifications', s.qualifications, 'philosophy', '', 'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', '[]'::jsonb,
    'contact_channels', '[]'::jsonb, 'photo_path', null, 'theme_key', null, 'pack', s.pack, 'slug', s.slug,
    'timings', coach_private.page_timings(owner),
    'academy', null);
end $$;
