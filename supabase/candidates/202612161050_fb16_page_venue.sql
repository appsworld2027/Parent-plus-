-- CANDIDATE (FB16 S4e, B3/B4/B5/B6, D6): (1) the academy name on an Associate Coach's public page, added AT READ TIME by coach_private.page_academy (never stored in the
-- snapshot), only while the link is active, the owner switched show_academy_on_page on and no turn-off is lapsed or accepted; (2) the AC's turn-off request with a 24 hour
-- FAIL-OPEN for the AC (no answer = the AC's details are removed; the page itself stays on); (3) venue society and wing (public) and the flat number in an OWNER-ONLY table
-- that no public, parent or page function reads.
-- Additive only; CREATE OR REPLACE of three page functions (same names, arguments and return types; each gets ONE added key `academy`, bodies copied from 202612160910 and
-- 202612160911, EXECUTE grants unchanged). Apply AFTER 202612160910, 202612160911, 202612161010 and 202612161020. Never applied by the build lane.
-- Time is a parameter (page_academy and turnoff_state take `at`; the page functions pass now()); no clock setting. Withdrawal (flag off, link ended, turn-off lapsed or
-- accepted) takes effect on the next read with no republish. Standing rule: every definer function that reads or writes requires a signed-in, verified, non-anonymous caller
-- (coach_private.fb16_require, 202612161020); the three guest-readable page functions keep their own existing rules.
-- Residual risk: the academy name is owner-authored text and is not screened by the page text validator (it is the owner's business name, not child data).
-- ROLLBACK: re-run the create or replace blocks of get_my_coach_page (202612160910) and get_shared_coach_page, public_coach_page_v2 (202612160911); drop functions
-- public.request_turnoff, decide_turnoff, settle_my_turnoffs, set_show_academy and coach_private.page_academy, turnoff_state; drop tables public.page_turnoff_requests,
-- public.batch_venue_private; alter table public.batches drop column venue_society, drop column venue_wing.

alter table public.batches add column if not exists venue_society text check (venue_society is null or length(venue_society) <= 100), add column if not exists venue_wing text check (venue_wing is null or length(venue_wing) <= 100);

-- The flat number never leaves the owner: a separate table (RLS filters rows, not columns), owner-only policy, read by no function.
create table if not exists public.batch_venue_private (
  batch_id uuid primary key,
  academy_id uuid not null references public.academies(id),
  flat text not null check (length(btrim(flat)) between 1 and 40),
  updated_at timestamptz not null default now(),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
alter table public.batch_venue_private enable row level security;
revoke all on public.batch_venue_private from public, anon, authenticated;
grant select, insert, update, delete on public.batch_venue_private to authenticated;
drop policy if exists batch_venue_private_owner on public.batch_venue_private;
create policy batch_venue_private_owner on public.batch_venue_private for all to authenticated
  using (coach_private.fb16_caller_ok() and coach_private.owns_academy(academy_id)) with check (coach_private.fb16_caller_ok() and coach_private.owns_academy(academy_id));

create table if not exists public.page_turnoff_requests (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.academy_links(id),
  requested_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open','accepted','declined','lapsed')),
  decided_at timestamptz
);
create unique index if not exists page_turnoff_one_open on public.page_turnoff_requests(link_id) where status = 'open';
alter table public.page_turnoff_requests enable row level security;
revoke all on public.page_turnoff_requests from public, anon, authenticated;
grant select on public.page_turnoff_requests to authenticated;
drop policy if exists page_turnoff_read on public.page_turnoff_requests;
create policy page_turnoff_read on public.page_turnoff_requests for select to authenticated using (coach_private.fb16_caller_ok() and exists (
  select 1 from public.academy_links l where l.id = link_id and (l.coach_user_id = auth.uid() or coach_private.owns_academy(l.academy_id))));

-- Pure time rule: an open request counts as lapsed from exactly 24 hours after it was made.
create or replace function coach_private.turnoff_state(s text, requested timestamptz, at timestamptz) returns text language sql immutable set search_path = '' as $$
  select case when s = 'open' and at >= requested + interval '24 hours' then 'lapsed' else s end;
$$;

-- The academy name for an AC's page, or null. Read-time, from the link; the snapshot never holds it.
create or replace function coach_private.page_academy(page_owner uuid, at timestamptz) returns text language sql stable security definer set search_path = '' as $$
  select a.name from public.academy_links l join public.academies a on a.id = l.academy_id
  where l.coach_user_id = page_owner and l.status = 'active' and l.show_academy_on_page
    and not exists (select 1 from public.page_turnoff_requests r where r.link_id = l.id and coach_private.turnoff_state(r.status, r.requested_at, at) in ('lapsed','accepted'))
  order by l.created_at, l.id limit 1;
$$;
revoke all on function coach_private.turnoff_state(text, timestamptz, timestamptz), coach_private.page_academy(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.set_show_academy(target_link uuid, show boolean) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform coach_private.fb16_require();
  if show and exists (select 1 from public.page_turnoff_requests r where r.link_id = target_link and coach_private.turnoff_state(r.status, r.requested_at, now()) in ('lapsed','accepted')) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  update public.academy_links l set show_academy_on_page = show where l.id = target_link and l.status = 'active' and coach_private.owns_academy(l.academy_id);
  if not found then raise exception 'Not available' using errcode = '42501'; end if;
  return show;
end $$;

create or replace function public.request_turnoff(target_link uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid := gen_random_uuid();
begin
  perform coach_private.fb16_require();
  if not exists (select 1 from public.academy_links l where l.id = target_link and l.coach_user_id = auth.uid() and l.status = 'active') then raise exception 'Not available' using errcode = '42501'; end if;
  if exists (select 1 from public.page_turnoff_requests r where r.link_id = target_link and coach_private.turnoff_state(r.status, r.requested_at, now()) in ('lapsed','accepted')) then raise exception 'Already turned off' using errcode = '22023'; end if;
  begin
    insert into public.page_turnoff_requests(id, link_id) values (new_id, target_link);
  exception when unique_violation then raise exception 'Already asked' using errcode = '22023';
  end;
  return new_id;
end $$;

create or replace function public.decide_turnoff(target_request uuid, accept boolean) returns text language plpgsql security definer set search_path = '' as $$
declare r public.page_turnoff_requests; s text;
begin
  perform coach_private.fb16_require();
  select x.* into r from public.page_turnoff_requests x join public.academy_links l on l.id = x.link_id where x.id = target_request and l.status = 'active' and coach_private.owns_academy(l.academy_id) for update of x;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  s := coach_private.turnoff_state(r.status, r.requested_at, now());
  if s <> 'open' then raise exception 'Request is no longer open' using errcode = '22023'; end if;
  update public.page_turnoff_requests set status = case when accept then 'accepted' else 'declined' end, decided_at = now() where id = r.id;
  if accept then update public.academy_links set show_academy_on_page = false where id = r.link_id; end if;
  return case when accept then 'accepted' else 'declined' end;
end $$;

-- Writes the lapsed result into the base (the AC's details go off). Reads do not depend on it: page_academy applies the 24 hour rule by time.
-- VOLATILE POST wrapper; a failure never fails the caller.
create or replace function public.settle_my_turnoffs(target_academy uuid) returns integer language plpgsql volatile security definer set search_path = '' as $$
declare n integer := 0;
begin
  perform coach_private.fb16_require();
  if not (coach_private.owns_academy(target_academy) or exists (select 1 from public.academy_links l where l.academy_id = target_academy and l.coach_user_id = auth.uid())) then raise exception 'Not available' using errcode = '42501'; end if;
  begin
    with due as (update public.page_turnoff_requests r set status = 'lapsed', decided_at = now() from public.academy_links l
      where l.id = r.link_id and l.academy_id = target_academy and r.status = 'open' and coach_private.turnoff_state(r.status, r.requested_at, now()) = 'lapsed' returning r.link_id)
    update public.academy_links l set show_academy_on_page = false from due where l.id = due.link_id;
    get diagnostics n = row_count;
  exception when others then return -1;
  end;
  return n;
end $$;
do $$ declare f text; begin
  foreach f in array array['set_show_academy(uuid,boolean)','request_turnoff(uuid)','decide_turnoff(uuid,boolean)','settle_my_turnoffs(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- The three page functions: bodies copied from 202612160910 / 202612160911 with ONE added key `academy` (read-time, null when not allowed).
create or replace function public.get_my_coach_page() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.coach_pages; s public.coach_page_snapshots; vals jsonb; snap jsonb; d2 jsonb; s2 jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid();
  select * into s from public.coach_page_snapshots where user_id = auth.uid();
  vals := jsonb_build_object('activity', coalesce(p.activity, ''), 'about', coalesce(p.about, ''), 'age_group', coalesce(p.age_group, ''), 'area', coalesce(p.area, ''), 'price_note', coalesce(p.price_note, ''));
  snap := jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note);
  d2 := jsonb_build_object('slug', coalesce(p.slug, ''), 'experience', coalesce(p.experience, ''), 'qualifications', coalesce(p.qualifications, ''), 'philosophy', coalesce(p.philosophy, ''),
    'teaching_modes', to_jsonb(coalesce(p.teaching_modes, '{}')), 'programmes', coalesce(p.programmes, '[]'::jsonb), 'contact_channels', to_jsonb(coalesce(p.contact_channels, '{}')), 'photo_path', p.photo_path);
  s2 := jsonb_build_object('slug', coalesce(s.slug, ''), 'experience', s.experience, 'qualifications', s.qualifications, 'philosophy', s.philosophy,
    'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', s.programmes, 'contact_channels', to_jsonb(s.contact_channels), 'photo_path', s.photo_path);
  return jsonb_build_object('eligible', true,
    'photo_folder', p.photo_key,
    'status', coalesce(p.status, 'off'), 'token', p.token, 'shared_at', p.shared_at, 'values', vals, 'v2', d2,
    'published', case when s.user_id is null then null else snap || s2 || jsonb_build_object('version', s.version, 'published_at', s.published_at, 'theme_key', s.theme_key, 'pack', s.pack) end,
    'unpublished_changes', s.user_id is not null and (vals is distinct from snap or d2 is distinct from s2),
    'removed', coalesce((select jsonb_agg(jsonb_build_object('field', r.field, 'reason', r.reason, 'removed_at', r.removed_at) order by r.field) from public.coach_page_removals r where r.user_id = auth.uid()), '[]'::jsonb),
    'academy', coach_private.page_academy(auth.uid(), now()));
end $$;
create or replace function public.get_shared_coach_page(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('coach_name', pp.name, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note,
    'academy', coach_private.page_academy(c.user_id, now()))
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
  return jsonb_build_object('coach_name', nm, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note,
    'experience', s.experience, 'qualifications', s.qualifications, 'philosophy', s.philosophy, 'teaching_modes', to_jsonb(s.teaching_modes), 'programmes', s.programmes,
    'contact_channels', to_jsonb(s.contact_channels), 'photo_path', s.photo_path, 'theme_key', s.theme_key, 'pack', s.pack, 'slug', s.slug,
    'timings', coach_private.page_timings(owner),
    'academy', coach_private.page_academy(owner, now()));
end $$;
