-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.0 (P127, lane L5). Part c of 202612141826_coach_page_snapshot (apply after parts a and b):
-- owner and guest RPCs that read the published snapshot, the roster and staff re-check triggers, the backfill and the grants.
-- See part a for the full description, dependencies and rollback. ASCII only; ends with a self-check of every function body.
begin;
create or replace function public.get_my_coach_page() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare p public.coach_pages; s public.coach_page_snapshots; vals jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid();
  select * into s from public.coach_page_snapshots where user_id = auth.uid();
  vals := jsonb_build_object('activity', coalesce(p.activity, ''), 'about', coalesce(p.about, ''), 'age_group', coalesce(p.age_group, ''), 'area', coalesce(p.area, ''), 'price_note', coalesce(p.price_note, ''));
  return jsonb_build_object('eligible', exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified'),
    'status', coalesce(p.status, 'off'), 'token', p.token, 'shared_at', p.shared_at, 'values', vals,
    'published', case when s.user_id is null then null else jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note, 'version', s.version, 'published_at', s.published_at) end,
    'unpublished_changes', s.user_id is not null and vals is distinct from jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note),
    'removed', coalesce((select jsonb_agg(jsonb_build_object('field', r.field, 'reason', r.reason, 'removed_at', r.removed_at) order by r.field) from public.coach_page_removals r where r.user_id = auth.uid()), '[]'::jsonb));
end $$;

-- The only writer of a published record. All-or-nothing: any failing field -> nothing changes, field_errors returned.
create or replace function public.publish_coach_page() returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.coach_pages; errs jsonb; ver integer;
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified') then raise exception 'Get verified first' using errcode = '42501'; end if;
  select * into p from public.coach_pages where user_id = auth.uid() for update;
  if not found then raise exception 'Save a page first' using errcode = '22023'; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', p.activity, 'about', p.about, 'age_group', p.age_group, 'area', p.area, 'price_note', p.price_note), coach_private.learner_tokens(auth.uid()));
  if errs <> '{}'::jsonb then return public.get_my_coach_page() || jsonb_build_object('published', false, 'field_errors', errs); end if;
  if p.status = 'off' then
    update public.coach_pages set status = 'shared', token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), shared_at = now() where user_id = auth.uid();
  end if;
  insert into public.coach_page_snapshots as s (user_id, activity, about, age_group, area, price_note) values (auth.uid(), p.activity, p.about, p.age_group, p.area, p.price_note)
  on conflict (user_id) do update set activity = excluded.activity, about = excluded.about, age_group = excluded.age_group, area = excluded.area, price_note = excluded.price_note, version = s.version + 1, published_at = now()
  returning version into ver;
  delete from public.coach_page_removals where user_id = auth.uid();
  return public.get_my_coach_page() || jsonb_build_object('published', true, 'version', ver, 'field_errors', '{}'::jsonb);
end $$;

-- Guests: the snapshot only. Unknown, unpublished, unverified-owner and snapshot-less tokens all return the same null.
create or replace function public.get_shared_coach_page(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('coach_name', pp.name, 'activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note)
  from public.coach_pages c join public.coach_page_snapshots s using (user_id) join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;

-- Re-run the validator over the published copy of one coach; blank failing fields and list them; a failing Activity takes the page down.
create function coach_private.recheck_published_page(owner uuid, tokens text[]) returns integer language plpgsql security definer set search_path = '' as $$
declare s public.coach_page_snapshots; errs jsonb; k text;
begin
  -- Same row lock as publish_coach_page (coach_pages FOR UPDATE): a roster change and a publish for one coach run one after the other,
  -- so a publish that read the roster before a new learner was added is re-checked after it commits (not concurrency-tested on PGlite).
  perform 1 from public.coach_pages where user_id = owner for update;
  select * into s from public.coach_page_snapshots where user_id = owner for update;
  if not found then return 0; end if;
  errs := coach_private.page_field_errors(jsonb_build_object('activity', s.activity, 'about', s.about, 'age_group', s.age_group, 'area', s.area, 'price_note', s.price_note), tokens);
  if errs = '{}'::jsonb then return 0; end if;
  for k in select jsonb_object_keys(errs) loop
    insert into public.coach_page_removals (user_id, field, reason) values (owner, k, errs->>k) on conflict (user_id, field) do update set reason = excluded.reason, removed_at = now();
  end loop;
  update public.coach_page_snapshots set activity = case when errs ? 'activity' then '' else activity end, about = case when errs ? 'about' then '' else about end,
    age_group = case when errs ? 'age_group' then '' else age_group end, area = case when errs ? 'area' then '' else area end, price_note = case when errs ? 'price_note' then '' else price_note end
  where user_id = owner;
  if errs ? 'activity' then update public.coach_pages set status = 'off', token = null, shared_at = null where user_id = owner; end if;
  return (select count(*) from jsonb_object_keys(errs));
end $$;

-- A learner added or renamed: only the new name can newly match, so re-check every published page that can see this academy against its tokens.
create function coach_private.recheck_on_roster_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; toks text[];
begin
  if tg_op = 'UPDATE' and new.name is not distinct from old.name and new.academy_id is not distinct from old.academy_id then return null; end if;
  toks := coach_private.roster_tokens(array[new.name]);
  if cardinality(toks) = 0 then return null; end if;
  for owner in select a.owner_id from public.academies a where a.id = new.academy_id loop perform coach_private.recheck_published_page(owner, toks); end loop;
  if to_regclass('public.academy_staff') is not null then
    for owner in execute 'select st.user_id from public.academy_staff st where st.academy_id = $1' using new.academy_id loop perform coach_private.recheck_published_page(owner, toks); end loop;
  end if;
  return null;
end $$;
create trigger recheck_on_roster_change after insert or update on public.students for each row execute function coach_private.recheck_on_roster_change();

-- A coach who joins (or moves to) another academy's staff now knows that roster too: re-check their published page against it.
-- The trigger exists only where public.academy_staff exists when this candidate is applied (202612051510; applied on parentplus-dev).
create function coach_private.recheck_on_staff_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare names text[];
begin
  if tg_op = 'UPDATE' and new.academy_id is not distinct from old.academy_id and new.user_id is not distinct from old.user_id then return null; end if;
  select coalesce(array_agg(s.name), '{}') into names from public.students s where s.academy_id = new.academy_id;
  perform coach_private.recheck_published_page(new.user_id, coach_private.roster_tokens(names));
  return null;
end $$;
do $$ begin
  if to_regclass('public.academy_staff') is not null then
    execute 'create trigger recheck_on_staff_change after insert or update on public.academy_staff for each row execute function coach_private.recheck_on_staff_change()';
  end if;
end $$;

-- A page that is not shared has no published copy (unpublish, losing Verified, roster take-down).
create function coach_private.drop_snapshot_when_off() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'off' then delete from public.coach_page_snapshots where user_id = new.user_id; end if;
  return null;
end $$;
create trigger drop_snapshot_when_off after update of status on public.coach_pages for each row execute function coach_private.drop_snapshot_when_off();

-- Backfill: what guests see today becomes the snapshot, then the roster re-check runs over it.
insert into public.coach_page_snapshots (user_id, activity, about, age_group, area, price_note, published_at)
select c.user_id, c.activity, c.about, c.age_group, c.area, c.price_note, coalesce(c.shared_at, now()) from public.coach_pages c where c.status = 'shared' on conflict (user_id) do nothing;
select coach_private.recheck_published_page(s.user_id, coach_private.learner_tokens(s.user_id)) from public.coach_page_snapshots s;

revoke all on function coach_private.lookalike_supplement(text), coach_private.strip_marks(text), coach_private.conf_round(text), coach_private.name_key(text), coach_private.fold_text(text), coach_private.normalise_public_text(text), coach_private.digit_runs(text), coach_private.name_separators(), coach_private.roster_tokens(text[]),
  coach_private.public_text_error(text, text[]), coach_private.learner_tokens(uuid), coach_private.page_field_message(text),
  coach_private.page_field_errors(jsonb, text[]), coach_private.recheck_published_page(uuid, text[]), coach_private.recheck_on_roster_change(), coach_private.recheck_on_staff_change(), coach_private.drop_snapshot_when_off() from public, anon, authenticated;
revoke all on function public.get_my_coach_page(), public.publish_coach_page(), public.get_shared_coach_page(text) from public, anon, authenticated;
grant execute on function public.get_my_coach_page(), public.publish_coach_page() to authenticated;
grant execute on function public.get_shared_coach_page(text) to anon, authenticated;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'public.get_my_coach_page()'::regprocedure) is distinct from '9f106a300a980a135881d21237a0681c' then
    raise exception '202612141826_coach_page_snapshot_c: body of public.get_my_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.publish_coach_page()'::regprocedure) is distinct from '17df669bb2ded1698e78c8af4b37a54b' then
    raise exception '202612141826_coach_page_snapshot_c: body of public.publish_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_shared_coach_page(text)'::regprocedure) is distinct from 'ed312dc70372eda4e04b38977592f5cf' then
    raise exception '202612141826_coach_page_snapshot_c: body of public.get_shared_coach_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.recheck_published_page(uuid, text[])'::regprocedure) is distinct from 'f681fceb51c8774435854552d0b6f08b' then
    raise exception '202612141826_coach_page_snapshot_c: body of coach_private.recheck_published_page differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.recheck_on_roster_change()'::regprocedure) is distinct from '2d4f73fb2b6be979b44cbf059ad0e66d' then
    raise exception '202612141826_coach_page_snapshot_c: body of coach_private.recheck_on_roster_change differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.recheck_on_staff_change()'::regprocedure) is distinct from 'c8617a68a26a4dca8eb6414ac3bc157a' then
    raise exception '202612141826_coach_page_snapshot_c: body of coach_private.recheck_on_staff_change differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.drop_snapshot_when_off()'::regprocedure) is distinct from '383fdf8c4f40a167f5538484737d8537' then
    raise exception '202612141826_coach_page_snapshot_c: body of coach_private.drop_snapshot_when_off differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
