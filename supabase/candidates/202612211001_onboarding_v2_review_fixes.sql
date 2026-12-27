-- CANDIDATE (Onboarding v2 independent security review fixes, 21 Dec 2026; C2, C9). NOT APPLIED to any project. Apply AFTER 202612211000_onboarding_v2.sql (which stays untouched). Additive, replay safe.
-- F1 coach_onboarding: "done is final" held only inside coach_onboarding_set; the table grants let the owner insert/update any step directly. Direct writes are revoked; the setter becomes SECURITY DEFINER (it already requires a verified caller and writes only auth.uid()'s row).
-- F2 academy_lookup: the purge of rows older than a day ran on every call as a table scan (no index on at) under the caller's lock. Add an index and purge at most 100 old rows per call (skip locked, so callers never wait on each other's purge).
-- F3 academy_lookup: the 3-character minimum counted inner spaces ("a b" passed); count non-space characters. A query over 60 characters returns nothing and uses no allowance (no name is longer than 100, and 60 is the area cap; keeps the scan cheap).
-- ROLLBACK: drop index academy_lookup_attempts_at; grant insert, update on public.coach_onboarding to authenticated; re-run the original function bodies from 202612211000_onboarding_v2.sql.
create index if not exists academy_lookup_attempts_at on public.academy_lookup_attempts(at);

revoke insert, update on public.coach_onboarding from authenticated;
create or replace function public.coach_onboarding_set(p_step text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare s text;
begin
  perform coach_private.fb16_require();
  if p_step is null or p_step not in ('profile','academy','launchpad','done') then raise exception 'Unknown onboarding step' using errcode = '22023'; end if;
  insert into public.coach_onboarding(user_id, step, updated_at) values (auth.uid(), p_step, now())
    on conflict (user_id) do update set step = excluded.step, updated_at = now() where public.coach_onboarding.step <> 'done'
    returning step into s;
  if s is null then select o.step into s from public.coach_onboarding o where o.user_id = auth.uid(); end if;
  return s;
end $$;

create or replace function public.academy_lookup(p_query text) returns table(name text, area text) language plpgsql volatile security definer set search_path = '' as $$
declare q text := btrim(coalesce(p_query, '')); used integer;
begin
  perform coach_private.fb16_require();
  if char_length(pg_catalog.regexp_replace(q, '\s', '', 'g')) < 3 or char_length(q) > 60 then return; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 211000));
  delete from public.academy_lookup_attempts t where t.id in (select o.id from public.academy_lookup_attempts o where o.at < now() - interval '1 day' limit 100 for update skip locked);
  select count(*) into used from public.academy_lookup_attempts t where t.user_id = auth.uid() and t.at > now() - interval '60 seconds';
  if used >= 10 then raise exception 'Please slow down and try again in a minute' using errcode = 'P0409'; end if;
  insert into public.academy_lookup_attempts(user_id) values (auth.uid());
  return query select a.name, a.area from public.academies a
    where a.discoverable and a.area is not null and a.owner_id <> auth.uid() and pg_catalog.strpos(pg_catalog.lower(a.name), pg_catalog.lower(q)) > 0
    order by a.name limit 10;
end $$;
revoke all on function public.coach_onboarding_set(text), public.academy_lookup(text) from public, anon;
grant execute on function public.coach_onboarding_set(text), public.academy_lookup(text) to authenticated;
