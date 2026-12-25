-- CANDIDATE, NOT APPLIED (P304; QA-DEF-14400, S3; V6-R-44, ruled by P125 on 24 Dec 2026). Apply after 202612232160 and 202612160912. Before or after the app.
-- WHY: V6 closed the boxes for a coach's free text, but guests still got what was typed there earlier: experience and qualifications, and the coach's own answers about fees, seats and what to bring. No V6 screen lets a coach
--   read, change or remove them, and an old answer about the fee was told in place of the fee on the page.
-- WHAT: three functions a guest may call get a new body; same arguments, keys, grants and refusals (nothing for a page that is off or unknown).
--   public_coach_page_v2(ref)                            experience and qualifications stay as keys, empty. This replaces the note in 202612232160 that they are still sent.
--   get_shared_coach_faq(token), ..._by_ref(ref)         an empty list of answers. "Ask & learn" then tells the facts of the page, or says that the coach will answer.
-- No table, row, policy or right changes: every word stays stored, and the coach's own reads (get_my_coach_page, get_my_coach_faq) are as before. Re-runnable.
-- With V6 off the earlier parent page loses these parts too, and the earlier editor for answers still saves what no guest reads.
-- ROLLBACK: run public_coach_page_v2 of 202612232160, and get_shared_coach_faq and get_shared_coach_faq_by_ref of 202612160912 again. Never run those files again on their own after this one.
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
    'experience', '', 'qualifications', '', 'philosophy', '', 'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', '[]'::jsonb,
    'contact_channels', '[]'::jsonb, 'photo_path', null, 'theme_key', null, 'pack', s.pack, 'slug', s.slug,
    'timings', coach_private.page_timings(owner),
    'academy', null);
end $$;
create or replace function public.get_shared_coach_faq(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select '{}'::jsonb
  from public.coach_pages c join public.coach_page_snapshots s using (user_id)
  where c.status = 'shared' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;
create or replace function public.get_shared_coach_faq_by_ref(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid;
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
  return '{}'::jsonb;
end $$;
revoke all on function public.public_coach_page_v2(text), public.get_shared_coach_faq(text), public.get_shared_coach_faq_by_ref(text) from public;
grant execute on function public.public_coach_page_v2(text), public.get_shared_coach_faq(text), public.get_shared_coach_faq_by_ref(text) to anon, authenticated;
