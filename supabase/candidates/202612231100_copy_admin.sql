-- Coach Plus V6 copy admin (founder, chat, 23 Dec 2026, 10:26 IST): founders change any app wording at any time from an Admin page.
--   library_copy            every line: its options, which one is live, the last shipped wording; founders' working copy (drafts)
--   library_release.copy    what the app reads: one full snapshot per Publish, so history and undo are exact
-- Who may edit: the app's existing platform admins (coach_private.provider_admins, verified e-mail). No new role is granted here.
-- APPLIED to parentplus-dev 23 Dec 2026 (its stale-save code was corrected to P0409 by 202612231110). Run after 202612231000_content_library.sql, then run 202612231110 and 202612231120. Additive (library_release.choices from that file is unused and stays empty).
-- ROLLBACK: drop function public.library_admin_check(), public.library_copy_list(), public.library_copy_sync(jsonb), public.library_copy_save(text,jsonb,int,timestamptz),
--   public.library_copy_publish(text), public.library_copy_history(), public.library_copy_restore(int); drop function coach_private.library_text_problem(text,text[],int), coach_private.library_copy_snapshot(), coach_private.library_require_admin();
--   drop table public.library_copy; alter table public.library_release drop column copy, drop column published_by;
alter table public.library_release alter column choices set default '{}'::jsonb;
alter table public.library_release add column if not exists copy jsonb not null default '{}'::jsonb check (jsonb_typeof(copy) = 'object' and octet_length(copy::text) <= 262144);
alter table public.library_release add column if not exists published_by uuid references auth.users(id) on delete set null;
-- Coaches and visitors read releases, but not who published them.
revoke select on public.library_release from anon, authenticated;
grant select (version, choices, copy, published_at) on public.library_release to anon, authenticated;

create table if not exists public.library_copy (
  id text primary key check (id ~ '^(app[|][a-z0-9_.-]{1,80}|tone[|][a-z.]{1,40}[|](playful|friendly|professional)|theme[|][a-z.]{1,40}[|][a-z.-]{1,40}[|](playful|friendly|professional))$'),
  place text not null default '' check (char_length(place) <= 80),
  label text not null default '' check (char_length(label) <= 120),
  vars text[] not null default '{}' check (cardinality(vars) <= 12),
  max_len int not null check (max_len between 4 and 400),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 1 and 9 and octet_length(options::text) <= 8192),
  live int not null default 1 check (live >= 1),
  shipped jsonb not null check (jsonb_typeof(shipped) = 'array'),
  sort int not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  constraint library_copy_live_exists check (live <= jsonb_array_length(options))
);
alter table public.library_copy enable row level security;   -- no policy and no grant: reached only through the functions below
revoke all on public.library_copy from public, anon, authenticated;

create or replace function coach_private.library_require_admin() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coach_private.caller_email_verified() or not exists (select 1 from coach_private.provider_admins a where a.user_id = auth.uid()) then
    raise exception 'Only a founder admin can change the app wording' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

-- Null when the line is safe to show, otherwise what is wrong in plain words.
create or replace function coach_private.library_text_problem(t text, allowed text[], max_len int) returns text language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if t is null or btrim(t) = '' then return 'The line is empty'; end if;
  if t <> btrim(t) or t ~ '[[:cntrl:]]' then return 'Remove spaces at the ends and line breaks'; end if;
  if char_length(t) > max_len then return 'Too long for its place: at most ' || max_len || ' characters'; end if;
  for v in select (regexp_matches(t, '\{([^{}]*)\}', 'g'))[1] loop
    if not (v = any(allowed)) then return 'Unknown placeholder {' || v || '}'; end if;
  end loop;
  if regexp_replace(t, '\{[^{}]*\}', '', 'g') ~ '[{}]' then return 'A curly bracket is not closed'; end if;
  return null;
end $$;

create or replace function coach_private.library_copy_snapshot() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(c.id, c.options ->> (c.live - 1)), '{}'::jsonb) from public.library_copy c
$$;

create or replace function public.library_admin_check() returns boolean language plpgsql stable security definer set search_path = '' as $$
begin perform coach_private.library_require_admin(); return true; exception when insufficient_privilege then return false; end $$;

create or replace function public.library_copy_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare last_copy jsonb;
begin
  perform coach_private.library_require_admin();
  select r.copy into last_copy from public.library_release r order by r.version desc limit 1;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'place', c.place, 'label', c.label, 'vars', c.vars, 'max', c.max_len, 'options', c.options, 'live', c.live,
    'inApp', coalesce(last_copy ->> c.id, c.shipped ->> 0), 'at', c.updated_at) order by c.sort, c.id) from public.library_copy c), '[]'::jsonb);
end $$;

-- Adds lines the app gained since last time. Never touches wording a founder already has.
create or replace function public.library_copy_sync(rows jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); r jsonb; o text; added int := 0; bad text; n int;
begin
  if jsonb_typeof(rows) is distinct from 'array' or jsonb_array_length(rows) > 2000 then raise exception 'Not a list of lines' using errcode = '22023'; end if;
  for r in select * from jsonb_array_elements(rows) loop
    for o in select jsonb_array_elements_text(r -> 'options') loop
      bad := coach_private.library_text_problem(o, array(select jsonb_array_elements_text(r -> 'vars')), (r ->> 'max')::int);
      if bad is not null then raise exception '%: %', r ->> 'id', bad using errcode = '22023'; end if;
    end loop;
    insert into public.library_copy as c (id, place, label, vars, max_len, options, shipped, sort, updated_by)
    values (r ->> 'id', coalesce(r ->> 'place', ''), coalesce(r ->> 'label', ''), array(select jsonb_array_elements_text(r -> 'vars')), (r ->> 'max')::int, r -> 'options', r -> 'options', coalesce((r ->> 'sort')::int, 0), me)
    on conflict (id) do nothing;
    get diagnostics n = row_count; added := added + n;
  end loop;
  return added;
end $$;

create or replace function public.library_copy_save(p_id text, p_options jsonb, p_live int, p_seen timestamptz) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); c public.library_copy; o text; bad text;
begin
  select * into c from public.library_copy where id = p_id for update;
  if not found then raise exception 'That line does not exist' using errcode = '22023'; end if;
  if c.updated_at is distinct from p_seen then raise exception 'Someone else changed this line. Reload to see it.' using errcode = 'P0409'; end if;
  if jsonb_typeof(p_options) is distinct from 'array' or jsonb_array_length(p_options) not between 1 and 9 or p_live is null or p_live < 1 or p_live > jsonb_array_length(p_options)
     or exists (select 1 from jsonb_array_elements(p_options) e where jsonb_typeof(e) <> 'string') then raise exception 'Keep between 1 and 9 versions and choose one' using errcode = '22023'; end if;
  for o in select jsonb_array_elements_text(p_options) loop
    bad := coach_private.library_text_problem(o, c.vars, c.max_len);
    if bad is not null then raise exception '%', bad using errcode = '22023'; end if;
  end loop;
  update public.library_copy set options = p_options, live = p_live, updated_at = clock_timestamp(), updated_by = me where id = p_id returning * into c;
  return jsonb_build_object('at', c.updated_at);
end $$;

create or replace function public.library_copy_publish(p_note text default '') returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); snap jsonb; last public.library_release; v int;
begin
  perform pg_advisory_xact_lock(hashtext('library_copy_publish'));
  snap := coach_private.library_copy_snapshot();
  if snap = '{}'::jsonb then raise exception 'There is nothing to publish yet' using errcode = '22023'; end if;
  select * into last from public.library_release order by version desc limit 1;
  if last.copy = snap then raise exception 'The app already has this wording' using errcode = '22023'; end if;
  v := coalesce(last.version, 0) + 1;
  insert into public.library_release(version, copy, note, published_by) values (v, snap, left(coalesce(p_note, ''), 300), me);
  return v;
end $$;

create or replace function public.library_copy_history() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform coach_private.library_require_admin();
  return coalesce((select jsonb_agg(x) from (select r.version, r.note, r.published_at as at,
    (select count(*) from jsonb_each_text(r.copy) e where e.value is distinct from (select p.copy ->> e.key from public.library_release p where p.version < r.version order by p.version desc limit 1)) as changed
    from public.library_release r order by r.version desc limit 30) x), '[]'::jsonb);
end $$;

-- Undo: brings an older release back as the working wording and publishes it as a new version. Nothing is lost.
create or replace function public.library_copy_restore(p_version int) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := coach_private.library_require_admin(); old jsonb; c public.library_copy; t text; at int;
begin
  perform pg_advisory_xact_lock(hashtext('library_copy_publish'));
  select copy into old from public.library_release where version = p_version;
  if old is null or old = '{}'::jsonb then raise exception 'That version does not exist' using errcode = '22023'; end if;
  for c in select * from public.library_copy for update loop
    t := old ->> c.id;
    continue when t is null or t = c.options ->> (c.live - 1);
    select e.n into at from jsonb_array_elements_text(c.options) with ordinality e(txt, n) where e.txt = t limit 1;
    if at is null then
      if jsonb_array_length(c.options) >= 9 then c.options := c.options - (case when c.live = 1 then 1 else 0 end); end if;
      c.options := c.options || to_jsonb(t); at := jsonb_array_length(c.options);
    end if;
    update public.library_copy set options = c.options, live = at, updated_at = clock_timestamp(), updated_by = me where id = c.id;
  end loop;
  return public.library_copy_publish('Went back to version ' || p_version);
end $$;

revoke all on function coach_private.library_require_admin(), coach_private.library_text_problem(text, text[], int), coach_private.library_copy_snapshot() from public, anon, authenticated;
revoke all on function public.library_admin_check(), public.library_copy_list(), public.library_copy_sync(jsonb), public.library_copy_save(text, jsonb, int, timestamptz),
  public.library_copy_publish(text), public.library_copy_history(), public.library_copy_restore(int) from public, anon, authenticated;
grant execute on function public.library_admin_check(), public.library_copy_list(), public.library_copy_sync(jsonb), public.library_copy_save(text, jsonb, int, timestamptz),
  public.library_copy_publish(text), public.library_copy_history(), public.library_copy_restore(int) to authenticated;
