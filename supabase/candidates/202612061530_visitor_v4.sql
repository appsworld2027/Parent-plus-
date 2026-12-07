-- CANDIDATE QA-DEF-2407 (P106, 6 Dec 2026): visitor v4 flow. Additive only. NOT APPLIED to any hosted project.
-- Depends on 202611300078_visitor_requests (table, v1 submit), 202611290040_coach_page (shared token, page_text_ok),
-- 202611290035 .. 202612051540 trial candidates (trial_requests, trial_seats_free). Independent of 202612061410
-- (v1 dedupe, PR #343): this file never redefines submit_visitor_request(text,text,text,text); v1 keeps whatever body is live.
-- 1. visitor_requests gains batch_id, child_age (2..17), parent_first_name, kind ('trial'|'waitlist') and trial_request_id
--    (set when the coach moves the request into Trial requests). Old rows: batch null, kind 'trial'.
-- 2. get_shared_page_batches(token): anon reads the shared coach's own unarchived batches as {id, name, seats 'open'|'full'}.
--    No counts, fees, rooms or other academies. Unknown, unshared or unverified page: [].
-- 3. submit_visitor_request_v2: per-batch "Ask for a trial" / "Join the waitlist". Same token, text screening and limits as v1
--    (20 unseen per coach, 10 unseen per coach per hour, 3 per phone per day, counted across v1 and v2 rows). The same child
--    for the same batch from the same phone within a day is recognised (true, nothing stored). Every refusal returns false.
-- 4. move_visitor_request_to_trials(request, batch): the owning coach turns a request into a trial_requests row
--    ('requested' for a trial, 'waitlisted' for a waitlist) so it continues into propose / accept / enrol. Once only.
-- Rollback: drop the three functions; the new columns are nullable or defaulted and can stay.
alter table public.visitor_requests add column if not exists batch_id uuid references public.batches(id);
alter table public.visitor_requests add column if not exists child_age smallint check (child_age is null or child_age between 2 and 17);
alter table public.visitor_requests add column if not exists parent_first_name text check (parent_first_name is null or (char_length(btrim(parent_first_name)) between 1 and 40 and coach_private.page_text_ok(parent_first_name)));
alter table public.visitor_requests add column if not exists kind text not null default 'trial' check (kind in ('trial','waitlist'));
alter table public.visitor_requests add column if not exists trial_request_id uuid references public.trial_requests(id);

create or replace function public.get_shared_page_batches(p_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare owner uuid;
begin
  if p_token is null or length(p_token) <> 64 then return '[]'::jsonb; end if;
  select c.user_id into owner from public.coach_pages c join public.provider_profiles pp using (user_id) where c.status = 'shared' and pp.status = 'verified' and c.token = p_token;
  if owner is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'seats', case when coach_private.trial_seats_free(x.id, null) > 0 then 'open' else 'full' end) order by x.name, x.id)
    from (select b.id, b.name from public.batches b join public.academies a on a.id = b.academy_id where a.owner_id = owner and b.archived_at is null order by b.name, b.id limit 50) x), '[]'::jsonb);
end $$;

create or replace function public.submit_visitor_request_v2(p_token text, batch_in uuid, kind_in text, child_in text, age_in integer, parent_in text, phone_in text, note_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; n text := btrim(coalesce(child_in, '')); pa text := btrim(coalesce(parent_in, '')); t text := nullif(btrim(coalesce(note_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); pn text;
begin
  if p_token is null or length(p_token) <> 64 then return false; end if;
  select c.user_id into owner from public.coach_pages c join public.provider_profiles pp using (user_id) where c.status = 'shared' and pp.status = 'verified' and c.token = p_token;
  if owner is null then return false; end if;
  if kind_in is null or kind_in not in ('trial','waitlist') or age_in is null or age_in not between 2 and 17 then return false; end if;
  if batch_in is null or not exists (select 1 from public.batches b join public.academies a on a.id = b.academy_id where b.id = batch_in and a.owner_id = owner and b.archived_at is null) then return false; end if;
  if char_length(n) not between 1 and 80 or char_length(pa) not between 1 and 40 or ph !~ '^\+?[0-9]{10,13}$' or (t is not null and char_length(t) > 200) then return false; end if;
  if n !~ '[^\s  -​  　﻿]' or pa !~ '[^\s  -​  　﻿]' then return false; end if;
  if not coach_private.page_text_ok(n) or not coach_private.page_text_ok(pa) or (t is not null and not coach_private.page_text_ok(t)) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 11)); -- same lock as v1, so limits hold across both
  pn := right(regexp_replace(ph, '[^0-9]', '', 'g'), 10);
  if exists (select 1 from public.visitor_requests v where v.coach_user_id = owner and v.batch_id = batch_in and v.created_at > now() - interval '1 day'
             and right(regexp_replace(v.guardian_phone, '[^0-9]', '', 'g'), 10) = pn
             and lower(regexp_replace(btrim(v.child_name), '\s+', ' ', 'g')) = lower(regexp_replace(n, '\s+', ' ', 'g'))) then
    return true; -- already received: same answer, nothing stored twice
  end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new') >= 20 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new' and created_at > now() - interval '1 hour') >= 10 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and right(regexp_replace(guardian_phone, '[^0-9]', '', 'g'), 10) = pn and created_at > now() - interval '1 day') >= 3 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note, batch_id, child_age, parent_first_name, kind) values (owner, n, ph, t, batch_in, age_in, pa, kind_in);
  return true;
end $$;

create or replace function public.move_visitor_request_to_trials(target_request uuid, target_batch uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r record; b record; new_id uuid; bid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, batch_id, kind, child_name, child_age, parent_first_name, guardian_phone, note, trial_request_id into r
    from public.visitor_requests where id = target_request and coach_user_id = auth.uid() and coach_private.caller_email_verified() for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.trial_request_id is not null then raise exception 'Already moved to Trial requests' using errcode = '22023'; end if;
  bid := coalesce(target_batch, r.batch_id);
  if bid is null then raise exception 'Choose a batch first' using errcode = '22023'; end if;
  select id, academy_id into b from public.batches where id = bid and archived_at is null and coach_private.owns_academy(academy_id);
  if b.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  insert into public.trial_requests(academy_id, batch_id, child_name, guardian_phone, note, created_by, status, waitlisted_at)
    values (b.academy_id, b.id, r.child_name, r.guardian_phone,
            nullif(concat_ws(' · ', 'Age ' || r.child_age, 'Parent ' || r.parent_first_name, r.note), ''), auth.uid(),
            case when r.kind = 'waitlist' then 'waitlisted' else 'requested' end, case when r.kind = 'waitlist' then now() end)
    returning id into new_id;
  update public.visitor_requests set status = 'seen', trial_request_id = new_id where id = r.id;
  return new_id;
end $$;

revoke all on function public.get_shared_page_batches(text), public.submit_visitor_request_v2(text,uuid,text,text,integer,text,text,text), public.move_visitor_request_to_trials(uuid,uuid) from public, anon, authenticated;
grant execute on function public.get_shared_page_batches(text), public.submit_visitor_request_v2(text,uuid,text,text,integer,text,text,text) to anon, authenticated;
grant execute on function public.move_visitor_request_to_trials(uuid,uuid) to authenticated;
