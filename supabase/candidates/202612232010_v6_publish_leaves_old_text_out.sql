-- Coach Plus V6, lane identity (V6-SCR-39, V6-R-43, V6-R-44). Publishing must not depend on free text from the earlier editor, which no
-- V6 screen can change (a child who joins later and is named in it would block the page for good). Failing optional parts
-- (experience, qualifications, philosophy, a programme, the page address) are left out of the published snapshot; the draft
-- keeps them. The page's own words, age group, area and fee note are refused as before. A child is still never published.
-- Same signature, grants and definer rights as 202612160910. NOT APPLIED to any hosted project.
-- Also V6-R-37 (details can be skipped): a shared page needs its About words only; age group and area may stay blank.
-- ROLLBACK: re-run the publish_coach_page block of 202612160910_fb16_s2_a and the page_shared_needs_fields block of 202612160800.
-- After a rollback, a live page whose age group or area is blank cannot be saved again until both are filled.
create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.coach_pages; errs jsonb; ver integer; th text; pk text;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid() for update;
  if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', p.activity, 'about', p.about, 'age_group', p.age_group, 'area', p.area, 'price_note', p.price_note)
    || coach_private.flatten_v2(p.experience, p.qualifications, p.philosophy, p.slug, p.programmes), coach_private.learner_tokens(auth.uid()));
  if p.slug is not null and not errs ? 'slug' and coach_private.slug_names_learner(p.slug, coach_private.learner_names(auth.uid())) then
    errs := errs || jsonb_build_object('slug', coach_private.page_field_message('child')); end if;
  -- V6 shows library wording only, and no V6 screen can change the older free text. A failing optional part is therefore
  -- left out of what guests read, and stays stored as the coach typed it. The page's own words are still refused.
  if errs - array(select k from jsonb_object_keys(errs) k where k in ('experience', 'qualifications', 'philosophy', 'slug') or k like 'programmes%') <> '{}'::jsonb then
    return public.get_my_coach_page() || jsonb_build_object('published', false, 'field_errors', errs); end if;
  if errs ? 'experience' then p.experience := ''; end if;
  if errs ? 'qualifications' then p.qualifications := ''; end if;
  if errs ? 'philosophy' then p.philosophy := ''; end if;
  if errs ? 'slug' then p.slug := null; end if;
  select coalesce(jsonb_agg(x.e order by x.n), '[]'::jsonb) into p.programmes from jsonb_array_elements(p.programmes) with ordinality x(e, n)
    where not exists (select 1 from jsonb_object_keys(errs) k where k like 'programmes.' || (x.n - 1) || '.%');
  if errs ? 'programmes' then p.programmes := '[]'::jsonb; end if;
  if to_regclass('public.coach_persona') is not null then
    execute 'select theme_key, expertise[1] from public.coach_persona where user_id = $1' into th, pk using auth.uid();
  end if;
  if p.status = 'off' then
    update public.coach_pages set status = 'shared', token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), shared_at = now() where user_id = auth.uid();
  end if;
  insert into public.coach_page_snapshots as s (user_id, activity, about, age_group, area, price_note, slug, experience, qualifications, philosophy, teaching_modes, programmes, contact_channels, photo_path, theme_key, pack)
  values (auth.uid(), p.activity, p.about, p.age_group, p.area, p.price_note, p.slug, p.experience, p.qualifications, p.philosophy, p.teaching_modes, p.programmes, p.contact_channels, p.photo_path, th, coalesce(pk, 'general'))
  on conflict (user_id) do update set activity = excluded.activity, about = excluded.about, age_group = excluded.age_group, area = excluded.area, price_note = excluded.price_note,
    slug = excluded.slug, experience = excluded.experience, qualifications = excluded.qualifications, philosophy = excluded.philosophy, teaching_modes = excluded.teaching_modes,
    programmes = excluded.programmes, contact_channels = excluded.contact_channels, photo_path = excluded.photo_path, theme_key = excluded.theme_key, pack = excluded.pack,
    version = s.version + 1, published_at = now()
  returning version into ver;
  delete from public.coach_page_removals where user_id = auth.uid();
  return public.get_my_coach_page() || jsonb_build_object('published', true, 'version', ver, 'field_errors', '{}'::jsonb);
end $$;

create or replace function coach_private.page_shared_needs_fields() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'shared' and char_length(new.about) < 20 then
    raise exception 'Fill in about before sharing' using errcode = '23514';
  end if;
  return new;
end $$;
