-- CANDIDATE (Coach Plus G9 slice 2: visitor trial form on the shared coach page). Additive only. Depends on 202611290040_coach_page.sql.
-- A visitor holding a shared page token can send ONE small request; the coach reads and marks it seen. Anon can execute only submit_visitor_request.
-- Abuse limits: 20 unseen requests per coach, 10 unseen per coach per hour (marking seen frees the window), 3 per phone number per day (any written form). Every refusal returns the same false.
create table if not exists public.visitor_requests (
  id uuid primary key default gen_random_uuid(),
  coach_user_id uuid not null references public.provider_profiles(user_id) on delete cascade,
  child_name text not null check (char_length(btrim(child_name)) between 1 and 80),
  guardian_phone text not null check (guardian_phone ~ '^\+?[0-9]{10,13}$'),
  note text check (note is null or char_length(note) <= 200),
  status text not null default 'new' check (status in ('new','seen')),
  created_at timestamptz not null default now(),
  check (child_name ~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' and coach_private.page_text_ok(child_name) and (note is null or coach_private.page_text_ok(note)))
);
create index if not exists visitor_requests_coach_idx on public.visitor_requests(coach_user_id, status, created_at);
alter table public.visitor_requests enable row level security;
revoke all on public.visitor_requests from public, anon, authenticated;
grant select on public.visitor_requests to authenticated;
drop policy if exists visitor_requests_read on public.visitor_requests;
create policy visitor_requests_read on public.visitor_requests for select to authenticated using (coach_private.caller_email_verified() and coach_user_id = auth.uid());

create or replace function public.submit_visitor_request(p_token text, child_in text, phone_in text, note_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare owner uuid; n text := btrim(coalesce(child_in, '')); t text := nullif(btrim(coalesce(note_in, '')), ''); ph text := btrim(coalesce(phone_in, '')); pn text;
begin
  if p_token is null or length(p_token) <> 64 then return false; end if;
  select c.user_id into owner from public.coach_pages c join public.provider_profiles pp using (user_id) where c.status = 'shared' and pp.status = 'verified' and c.token = p_token;
  if owner is null then return false; end if;
  if char_length(n) not between 1 and 80 or ph !~ '^\+?[0-9]{10,13}$' or (t is not null and char_length(t) > 200) then return false; end if;
  if n !~ '[^\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]' or not coach_private.page_text_ok(n) or (t is not null and not coach_private.page_text_ok(t)) then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text, 11));
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new') >= 20 then return false; end if;
  if (select count(*) from public.visitor_requests where coach_user_id = owner and status = 'new' and created_at > now() - interval '1 hour') >= 10 then return false; end if;
  pn := right(regexp_replace(ph, '[^0-9]', '', 'g'), 10);
  if (select count(*) from public.visitor_requests where coach_user_id = owner and right(regexp_replace(guardian_phone, '[^0-9]', '', 'g'), 10) = pn and created_at > now() - interval '1 day') >= 3 then return false; end if;
  insert into public.visitor_requests(coach_user_id, child_name, guardian_phone, note) values (owner, n, ph, t);
  return true;
end $$;

create or replace function public.mark_visitor_request_seen(target_request uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status into r from public.visitor_requests where id = target_request and coach_user_id = auth.uid() and coach_private.caller_email_verified() for update;
  if r.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if r.status <> 'new' then raise exception 'Already marked' using errcode = '22023'; end if;
  update public.visitor_requests set status = 'seen' where id = r.id;
  return true;
end $$;
revoke all on function public.submit_visitor_request(text,text,text,text), public.mark_visitor_request_seen(uuid) from public, anon, authenticated;
grant execute on function public.submit_visitor_request(text,text,text,text) to anon, authenticated;
grant execute on function public.mark_visitor_request_seen(uuid) to authenticated;
