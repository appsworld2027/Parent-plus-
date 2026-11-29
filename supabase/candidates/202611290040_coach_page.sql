-- CANDIDATE, NOT AN APPLIED MIGRATION. Coach Plus item 6: coach-shared page (contract docs/product/coach-plus-coach-page/ACCEPTANCE.md, CP-01..CP-12).
-- Additive only: one new table, one trigger on provider_profiles, five functions. Depends on 202611270022 and 202611270023. Does NOT touch provider_listings (C1.3 stays private).
-- Off by default. A shared page is readable by anyone holding its random token and exposes a fixed whitelist only. No function takes a user id.
-- Validated only on a disposable database (tests/coach-page-database.test.ts). Do NOT run on the hosted project without a recorded, authorised, additive run.
begin;
-- Free text must hold no phone number, email or street address. Digits of other scripts count as digits. Spelled-out numbers are NOT detected.
create function coach_private.page_text_ok(t text) returns boolean language sql immutable set search_path = '' as $$
  select t !~ '@' and n !~ '[0-9]{7,}' and n !~ '\+\s?[0-9]{7,}' and n !~ '[0-9]([ \-./()]{0,3}[0-9]){9,}'
    and n !~* '\y(flat|house|plot|door)\s*(no\.?|number)?\s*[0-9]' and n !~* '\y[0-9]+[a-z]?,?\s+([a-z.]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\y'
  from (select regexp_replace(t, '[०-९٠-٩۰-۹০-৯௦-௯౦-౯೦-೯]', '0', 'g') as n) x
$$;
create table public.coach_pages (
  user_id uuid primary key references public.provider_profiles(user_id) on delete cascade,
  activity text not null check (char_length(activity) between 1 and 60), about text not null check (char_length(about) between 20 and 600),
  age_group text not null check (char_length(age_group) between 1 and 60),
  area text not null check (char_length(area) between 2 and 80 and area !~ '[0-9०-९٠-٩۰-۹০-৯௦-௯౦-౯೦-೯]' and area !~* '\y(flats?|houses?|plots?|doors?|streets?|st|roads?|rd|lanes?|apartments?|apt|cross|floors?|blocks?|sector|avenues?|ave|villas?|towers?|colony|society|residency|marg|my home|my house|my place)\y'),
  price_note text not null default '' check (char_length(price_note) <= 120),
  status text not null default 'off' check (status in ('off', 'shared')), token text unique, shared_at timestamptz, updated_at timestamptz not null default now(),
  check ((status = 'shared') = (token is not null)),
  constraint coach_pages_no_contact check (coach_private.page_text_ok(activity) and coach_private.page_text_ok(about) and coach_private.page_text_ok(age_group) and coach_private.page_text_ok(price_note)));
alter table public.coach_pages enable row level security;
revoke all on public.coach_pages from public, anon, authenticated; grant select on public.coach_pages to authenticated;
create policy own_only on public.coach_pages for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());

-- CP-10: leaving Verified switches the page off in the same transaction as the decision.
create function coach_private.unshare_page_on_unverify() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'verified' and new.status <> 'verified' then update public.coach_pages set status = 'off', token = null, shared_at = null where user_id = new.user_id and status = 'shared'; end if;
  return new;
end $$;
create trigger unshare_page_on_unverify after update of status on public.provider_profiles for each row execute function coach_private.unshare_page_on_unverify();

create function public.get_my_coach_page() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.coach_pages; begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid();
  return jsonb_build_object('eligible', exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified'),
    'status', coalesce(p.status, 'off'), 'token', p.token, 'shared_at', p.shared_at,
    'values', jsonb_build_object('activity', coalesce(p.activity, ''), 'about', coalesce(p.about, ''), 'age_group', coalesce(p.age_group, ''), 'area', coalesce(p.area, ''), 'price_note', coalesce(p.price_note, '')));
end $$;
create function public.save_coach_page(p_activity text, p_about text, p_age_group text, p_area text, p_price_note text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid()) then raise exception 'Get verified first' using errcode = '42501'; end if;
  insert into public.coach_pages (user_id, activity, about, age_group, area, price_note) values (auth.uid(), btrim(coalesce(p_activity, '')), btrim(coalesce(p_about, '')), btrim(coalesce(p_age_group, '')), btrim(coalesce(p_area, '')), btrim(coalesce(p_price_note, '')))
  on conflict (user_id) do update set activity = excluded.activity, about = excluded.about, age_group = excluded.age_group, area = excluded.area, price_note = excluded.price_note, updated_at = now();
  return public.get_my_coach_page();
exception when check_violation then raise exception 'Invalid page' using errcode = '22023';
end $$;
-- CP-06/CP-09: a new random token on every publish, so an old link never revives.
create function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified') then raise exception 'Get verified first' using errcode = '42501'; end if;
  update public.coach_pages set status = 'shared', token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), shared_at = now() where user_id = auth.uid() and status = 'off';
  if not found and not exists (select 1 from public.coach_pages where user_id = auth.uid()) then raise exception 'Save a page first' using errcode = '22023'; end if;
  return public.get_my_coach_page();
end $$;
create function public.unpublish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  update public.coach_pages set status = 'off', token = null, shared_at = null where user_id = auth.uid();
  return public.get_my_coach_page();
end $$;
-- CP-07/CP-08: public read. Unknown, unpublished and unverified-owner tokens all return the same null.
create function public.get_shared_coach_page(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('coach_name', pp.name, 'activity', c.activity, 'about', c.about, 'age_group', c.age_group, 'area', c.area, 'price_note', c.price_note)
  from public.coach_pages c join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;
revoke all on function public.get_my_coach_page(), public.save_coach_page(text, text, text, text, text), public.publish_coach_page(), public.unpublish_coach_page(), public.get_shared_coach_page(text) from public, anon, authenticated;
grant execute on function public.get_my_coach_page(), public.save_coach_page(text, text, text, text, text), public.publish_coach_page(), public.unpublish_coach_page() to authenticated;
grant execute on function public.get_shared_coach_page(text) to anon, authenticated;
commit;
