-- CANDIDATE, NOT APPLIED. Coach Plus V4+ W3.1 (P146, lane L5b, 14 Dec 2026): coaching page v2, part c of 3 (P137 review of #488): the visitor
-- request by ref (slug or token) so the slug page never carries the token; the PRIVATE coach-photos bucket with a published-only read policy
-- and writes only into the coach's opaque folder. Apply AFTER 202612141829_coach_page_v2_b.sql. Rollback: drop the functions below and the
-- policies coach_photos_own_write, coach_photos_own_delete, coach_photos_read on storage.objects. ASCII only, sealed (src/coachpage/sqlSeal.mjs).
begin;
-- P137 LOW: the visitor request works by ref (slug or token) without sending the token to guests. Resolves a published ref to its token.
create or replace function coach_private.page_token_for_ref(p_ref text) returns text language sql stable security definer set search_path = '' as $$
  select c.token from public.coach_pages c join public.coach_page_snapshots x using (user_id) join public.provider_profiles pp using (user_id)
  where c.status = 'shared' and pp.status = 'verified' and p_ref is not null and char_length(p_ref) between 3 and 64
    and (c.token = p_ref or (p_ref !~ '^[A-Za-z0-9]{64}$' and x.slug = lower(p_ref)))
  limit 1
$$;
create or replace function public.get_page_batches_by_ref(p_ref text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare tok text := coach_private.page_token_for_ref(p_ref);
begin
  if tok is null then return '[]'::jsonb; end if;
  return public.get_shared_page_batches(tok);
end $$;
create or replace function public.submit_visitor_request_by_ref(p_ref text, child_in text, phone_in text, note_in text) returns boolean language plpgsql security definer set search_path = '' as $$
declare tok text := coach_private.page_token_for_ref(p_ref);
begin
  if tok is null then return false; end if;
  return public.submit_visitor_request(tok, child_in, phone_in, note_in);
end $$;
create or replace function public.submit_visitor_request_v2_by_ref(p_ref text, batch_in uuid, kind_in text, child_in text, age_in integer, parent_in text, phone_in text, note_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare tok text := coach_private.page_token_for_ref(p_ref);
begin
  if tok is null then return false; end if;
  return public.submit_visitor_request_v2(tok, batch_in, kind_in, child_in, age_in, parent_in, phone_in, note_in);
end $$;

-- P137 M1 storage: a PRIVATE bucket. A coach writes only into their opaque folder; anyone reads an object only while it is the published
-- photo of a shared page (signed URL), and a coach also reads their own folder (preview).
create or replace function public.coach_photo_folder() returns text language sql stable security definer set search_path = '' as $$
  select photo_key::text from public.coach_pages where user_id = auth.uid()
$$;
create or replace function public.coach_photo_published(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.coach_page_snapshots s join public.coach_pages c using (user_id) join public.provider_profiles pp using (user_id)
    where s.photo_path = p_name and c.status = 'shared' and pp.status = 'verified')
$$;
do $$ begin
  if to_regclass('storage.buckets') is not null and to_regclass('storage.objects') is not null then
    execute $q$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('coach-photos', 'coach-photos', false, 2097152, array['image/jpeg','image/png','image/webp'])
      on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types$q$;
    execute 'drop policy if exists coach_photos_own_write on storage.objects';
    execute $q$create policy coach_photos_own_write on storage.objects for insert to authenticated with check (bucket_id = 'coach-photos' and split_part(name, '/', 1) = public.coach_photo_folder())$q$;
    execute 'drop policy if exists coach_photos_own_delete on storage.objects';
    execute $q$create policy coach_photos_own_delete on storage.objects for delete to authenticated using (bucket_id = 'coach-photos' and split_part(name, '/', 1) = public.coach_photo_folder())$q$;
    execute 'drop policy if exists coach_photos_read on storage.objects';
    execute $q$create policy coach_photos_read on storage.objects for select to anon, authenticated using (bucket_id = 'coach-photos' and (public.coach_photo_published(name) or split_part(name, '/', 1) = public.coach_photo_folder()))$q$;
  end if;
end $$;

revoke all on function coach_private.page_token_for_ref(text) from public, anon, authenticated;
revoke all on function public.get_page_batches_by_ref(text), public.submit_visitor_request_by_ref(text, text, text, text),
  public.submit_visitor_request_v2_by_ref(text, uuid, text, text, integer, text, text, text), public.coach_photo_folder(), public.coach_photo_published(text) from public, anon, authenticated;
grant execute on function public.get_page_batches_by_ref(text), public.submit_visitor_request_by_ref(text, text, text, text),
  public.submit_visitor_request_v2_by_ref(text, uuid, text, text, integer, text, text, text), public.coach_photo_folder(), public.coach_photo_published(text) to anon, authenticated;
-- SELF-CHECK (generated by src/coachpage/sqlSeal.mjs; re-run it after any edit of this file)
do $chk$ begin
  if (select md5(prosrc) from pg_proc where oid = 'coach_private.page_token_for_ref(text)'::regprocedure) is distinct from 'ceb5bb75080904aba0f6704db5b926d0' then
    raise exception '202612141829_coach_page_v2_c: body of coach_private.page_token_for_ref differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.get_page_batches_by_ref(text)'::regprocedure) is distinct from '86e678ae57ddfe5cd40f48dcfae29d3a' then
    raise exception '202612141829_coach_page_v2_c: body of public.get_page_batches_by_ref differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.submit_visitor_request_by_ref(text, text, text, text)'::regprocedure) is distinct from '6a32c25d9f4aa9e4e0230c04e3c1fb3d' then
    raise exception '202612141829_coach_page_v2_c: body of public.submit_visitor_request_by_ref differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.submit_visitor_request_v2_by_ref(text, uuid, text, text, integer, text, text, text)'::regprocedure) is distinct from '64756e22162a9630c1f107edbed33fec' then
    raise exception '202612141829_coach_page_v2_c: body of public.submit_visitor_request_v2_by_ref differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.coach_photo_folder()'::regprocedure) is distinct from '2455bfb26ad5e116e23d79451c3a08c5' then
    raise exception '202612141829_coach_page_v2_c: body of public.coach_photo_folder differs from the reviewed file (transcription error); nothing applied';
  end if;
  if (select md5(prosrc) from pg_proc where oid = 'public.coach_photo_published(text)'::regprocedure) is distinct from 'a967cd86a1bc9ad56a4f505f85e02216' then
    raise exception '202612141829_coach_page_v2_c: body of public.coach_photo_published differs from the reviewed file (transcription error); nothing applied';
  end if;
end $chk$;
commit;
