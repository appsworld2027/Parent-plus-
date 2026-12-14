-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.3 slice 2 (P134, lane L8, 14 Dec 2026): coach FAQ answers (10.08; MODULE-CONTRACTS module 31 and 5.2).
-- ASCII only; ends with a self-check of every function body (src/coachpage/sqlSeal.mjs).
-- The coach may write their own answers for three FAQ topics (fees, seats, what to bring; D-V4P-L8-03). Additive only:
--  1. public.coach_faq: the coach's DRAFT answers (owner reads; writes only through save_coach_faq).
--  2. public.coach_faq_published: the ONLY answers guests read. Written only by publish_coach_faq (validated, all-or-nothing) and cut by the roster re-check.
--  3. public.coach_faq_removals: published answers the roster re-check removed, listed for the coach ("Removed from your page").
--  4. save_coach_faq(jsonb): saves drafts; returns the same field errors publish would (shown early), never publishes.
--  5. publish_coach_faq(): needs a published page (W3.0 snapshot); runs L5's server validator coach_private.public_text_error over every answer
--     against the roster (coach_private.learner_tokens), plus a phone number split across two answers; any failure -> nothing changes.
--  6. get_shared_coach_faq(token) (anon): published answers only, under the same conditions as get_shared_coach_page; null when not shared.
--  7. Roster re-check: a learner added or renamed whose name appears in a published answer removes that answer and lists it.
--  8. Page status off (unpublish, roster take-down, losing Verified) drops the published answers; drafts stay.
-- Depends on 202611270022, 202611290040 and W3.0 202612141825_*..1827 (split files since PR 480) (coach_private.public_text_error, learner_tokens, roster_tokens,
-- page_field_message, fold_text, normalise_public_text, digit_runs, coach_page_snapshots). Validated on PGlite only (tests/v4plus/faq-db.test.ts).
-- Rollback: drop the triggers recheck_faq_on_roster_change on public.students and drop_faq_when_off on public.coach_pages, the functions below and the three tables.
begin;

create table public.coach_faq (
  user_id uuid not null references auth.users(id) on delete cascade, intent text not null check (intent in ('fees','seats','bring')),
  answer text not null default '' check (char_length(answer) <= 300), updated_at timestamptz not null default now(), primary key (user_id, intent));
create table public.coach_faq_published (
  user_id uuid not null references public.coach_pages(user_id) on delete cascade, intent text not null check (intent in ('fees','seats','bring')),
  answer text not null check (char_length(answer) between 1 and 300), published_at timestamptz not null default now(), primary key (user_id, intent));
create table public.coach_faq_removals (
  user_id uuid not null references public.coach_pages(user_id) on delete cascade, intent text not null check (intent in ('fees','seats','bring')),
  reason text not null, removed_at timestamptz not null default now(), primary key (user_id, intent));
alter table public.coach_faq enable row level security;
alter table public.coach_faq_published enable row level security;
alter table public.coach_faq_removals enable row level security;
revoke all on public.coach_faq, public.coach_faq_published, public.coach_faq_removals from public, anon, authenticated;
grant select on public.coach_faq, public.coach_faq_published, public.coach_faq_removals to authenticated;
create policy own_only on public.coach_faq for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());
create policy own_only on public.coach_faq_published for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());
create policy own_only on public.coach_faq_removals for select to authenticated using (coach_private.caller_email_verified() and user_id = auth.uid());

-- Field errors for one set of answers {intent: text} against one token list: {intent: message}. Same validator and messages as the page;
-- also a mobile number cut across two answers (98765 in one, 43210 in another) marks both.
create function coach_private.faq_field_errors(v jsonb, tokens text[]) returns jsonb language plpgsql immutable set search_path = '' as $$
declare errs jsonb; k text; keys text[] := array(select jsonb_object_keys(coalesce(v, '{}'::jsonb)));
begin
  select coalesce(jsonb_object_agg(f, coach_private.page_field_message(e->>'kind')), '{}'::jsonb) into errs
  from unnest(keys) f, coach_private.public_text_error(v->>f, tokens) e where e is not null;
  for k in
    with runs as (select f, array_to_string(g, '') d from unnest(keys) f, coach_private.digit_runs(coach_private.normalise_public_text(lower(coach_private.fold_text(v->>f)))) g)
    select distinct x.f from runs a join runs b on a.f <> b.f and length(a.d) between 3 and 7 and length(b.d) between 3 and 7 and (a.d || b.d) ~ '^(91|0)?[6-9][0-9]{9}$',
      lateral (values (a.f), (b.f)) x(f)
  loop
    if not errs ? k then errs := errs || jsonb_build_object(k, coach_private.page_field_message('contact')); end if;
  end loop;
  return errs;
end $$;

create function public.get_my_coach_faq() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare drafts jsonb; pub jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  select coalesce(jsonb_object_agg(intent, answer), '{}'::jsonb) into drafts from public.coach_faq where user_id = auth.uid() and btrim(answer) <> '';
  select coalesce(jsonb_object_agg(intent, answer), '{}'::jsonb) into pub from public.coach_faq_published where user_id = auth.uid();
  return jsonb_build_object('drafts', drafts, 'published', pub,
    'page_published', exists (select 1 from public.coach_pages c join public.coach_page_snapshots s using (user_id) where c.user_id = auth.uid() and c.status = 'shared'),
    'unpublished_changes', exists (select 1 from public.coach_page_snapshots where user_id = auth.uid()) and drafts is distinct from pub,
    'removed', coalesce((select jsonb_agg(jsonb_build_object('intent', r.intent, 'reason', r.reason, 'removed_at', r.removed_at) order by r.intent) from public.coach_faq_removals r where r.user_id = auth.uid()), '[]'::jsonb));
end $$;

-- Drafts only. Keys must be fees, seats or bring; values strings of at most 300 characters. Returns get_my_coach_faq() plus field_errors.
create function public.save_coach_faq(p_answers jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k text; v jsonb; drafts jsonb;
begin
  if not coach_private.caller_email_verified() then raise exception 'Verify your email first' using errcode = '42501'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'Answers must be an object' using errcode = '22023'; end if;
  for k, v in select * from jsonb_each(p_answers) loop
    if k not in ('fees','seats','bring') then raise exception 'You can edit answers for fees, seats and what to bring' using errcode = '22023'; end if;
    if jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > 300 then raise exception 'Keep each answer to 300 characters' using errcode = '22023'; end if;
  end loop;
  insert into public.coach_faq as f (user_id, intent, answer) select auth.uid(), e.key, e.value #>> '{}' from jsonb_each(p_answers) e
  on conflict (user_id, intent) do update set answer = excluded.answer, updated_at = now();
  select coalesce(jsonb_object_agg(intent, answer), '{}'::jsonb) into drafts from public.coach_faq where user_id = auth.uid() and btrim(answer) <> '';
  return public.get_my_coach_faq() || jsonb_build_object('field_errors', coach_private.faq_field_errors(drafts, coach_private.learner_tokens(auth.uid())));
end $$;

-- The only writer of published answers. All-or-nothing; needs a published page (the W3.0 snapshot).
create function public.publish_coach_faq() returns jsonb language plpgsql security definer set search_path = '' as $$
declare drafts jsonb; errs jsonb;
begin
  if not coach_private.caller_email_verified() or not exists (select 1 from public.provider_profiles where user_id = auth.uid() and status = 'verified') then raise exception 'Get verified first' using errcode = '42501'; end if;
  -- Same row lock as publish_coach_page and the roster re-check, so a learner added during publish is re-checked after it commits.
  perform 1 from public.coach_pages where user_id = auth.uid() and status = 'shared' for update;
  if not found or not exists (select 1 from public.coach_page_snapshots where user_id = auth.uid()) then raise exception 'Publish your page first' using errcode = '22023'; end if;
  select coalesce(jsonb_object_agg(intent, answer), '{}'::jsonb) into drafts from public.coach_faq where user_id = auth.uid() and btrim(answer) <> '';
  errs := coach_private.faq_field_errors(drafts, coach_private.learner_tokens(auth.uid()));
  if errs <> '{}'::jsonb then return public.get_my_coach_faq() || jsonb_build_object('published', false, 'field_errors', errs); end if;
  delete from public.coach_faq_published where user_id = auth.uid();
  insert into public.coach_faq_published (user_id, intent, answer) select auth.uid(), e.key, btrim(e.value #>> '{}') from jsonb_each(drafts) e;
  delete from public.coach_faq_removals where user_id = auth.uid();
  return public.get_my_coach_faq() || jsonb_build_object('published', true, 'field_errors', '{}'::jsonb);
end $$;

-- Guests: published answers only, under the same conditions as get_shared_coach_page. Unknown, unpublished and snapshot-less tokens: null.
create function public.get_shared_coach_faq(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select (select coalesce(jsonb_object_agg(f.intent, f.answer), '{}'::jsonb) from public.coach_faq_published f where f.user_id = c.user_id)
  from public.coach_pages c join public.coach_page_snapshots s using (user_id) join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and p_token is not null and length(p_token) = 64 and c.token = p_token;
$$;

-- Re-run the validator over one coach's published answers; remove and list failing ones.
create function coach_private.recheck_published_faq(owner uuid, tokens text[]) returns integer language plpgsql security definer set search_path = '' as $$
declare r record; e jsonb; n integer := 0;
begin
  perform 1 from public.coach_pages where user_id = owner for update;
  for r in select intent, answer from public.coach_faq_published where user_id = owner for update loop
    e := coach_private.public_text_error(r.answer, tokens);
    if e is not null then
      insert into public.coach_faq_removals (user_id, intent, reason) values (owner, r.intent, coach_private.page_field_message(e->>'kind'))
      on conflict (user_id, intent) do update set reason = excluded.reason, removed_at = now();
      delete from public.coach_faq_published where user_id = owner and intent = r.intent; n := n + 1;
    end if;
  end loop;
  return n;
end $$;

-- A learner added or renamed: re-check every coach who can see this academy (owner, and staff where that table exists) against the new name.
create function coach_private.recheck_faq_on_roster_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare owner uuid; toks text[];
begin
  if tg_op = 'UPDATE' and new.name is not distinct from old.name and new.academy_id is not distinct from old.academy_id then return null; end if;
  toks := coach_private.roster_tokens(array[new.name]);
  if cardinality(toks) = 0 then return null; end if;
  for owner in select a.owner_id from public.academies a where a.id = new.academy_id loop perform coach_private.recheck_published_faq(owner, toks); end loop;
  if to_regclass('public.academy_staff') is not null then
    for owner in execute 'select st.user_id from public.academy_staff st where st.academy_id = $1' using new.academy_id loop perform coach_private.recheck_published_faq(owner, toks); end loop;
  end if;
  return null;
end $$;
create trigger recheck_faq_on_roster_change after insert or update on public.students for each row execute function coach_private.recheck_faq_on_roster_change();

-- A page that is not shared has no published answers.
create function coach_private.drop_faq_when_off() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'off' then delete from public.coach_faq_published where user_id = new.user_id; end if;
  return null;
end $$;
create trigger drop_faq_when_off after update of status on public.coach_pages for each row execute function coach_private.drop_faq_when_off();

revoke all on function coach_private.faq_field_errors(jsonb, text[]), coach_private.recheck_published_faq(uuid, text[]), coach_private.recheck_faq_on_roster_change(), coach_private.drop_faq_when_off() from public, anon, authenticated;
revoke all on function public.get_my_coach_faq(), public.save_coach_faq(jsonb), public.publish_coach_faq(), public.get_shared_coach_faq(text) from public, anon, authenticated;
grant execute on function public.get_my_coach_faq(), public.save_coach_faq(jsonb), public.publish_coach_faq() to authenticated;
grant execute on function public.get_shared_coach_faq(text) to anon, authenticated;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.faq_field_errors(jsonb, text[])'::regprocedure) is distinct from '5a7d6abc99cae6623a6944e5de7018aa' then
    raise exception '202612141840_coach_faq: body of coach_private.faq_field_errors differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_my_coach_faq()'::regprocedure) is distinct from 'bfafa0d71c60a4ba9472e277d693ff9f' then
    raise exception '202612141840_coach_faq: body of public.get_my_coach_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.save_coach_faq(jsonb)'::regprocedure) is distinct from '858d0a3f8d4b3630eab8c334d680adef' then
    raise exception '202612141840_coach_faq: body of public.save_coach_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.publish_coach_faq()'::regprocedure) is distinct from 'a0ff528c7dd893891b298537be3316a6' then
    raise exception '202612141840_coach_faq: body of public.publish_coach_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_shared_coach_faq(text)'::regprocedure) is distinct from 'caf7ce728b2f5cf2df1f95df70a52d6d' then
    raise exception '202612141840_coach_faq: body of public.get_shared_coach_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.recheck_published_faq(uuid, text[])'::regprocedure) is distinct from '470e8d7dbf4b3146b335193ebc54697a' then
    raise exception '202612141840_coach_faq: body of coach_private.recheck_published_faq differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.recheck_faq_on_roster_change()'::regprocedure) is distinct from '77331a220410fd4bac5e13ceafa6ed96' then
    raise exception '202612141840_coach_faq: body of coach_private.recheck_faq_on_roster_change differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.drop_faq_when_off()'::regprocedure) is distinct from '41a6155e5392dd8827b4faac3f212ad9' then
    raise exception '202612141840_coach_faq: body of coach_private.drop_faq_when_off differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
