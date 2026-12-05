-- CANDIDATE (V4 class day, S-35 T8-T10). Apply AFTER 202611300071_makeup_classes.sql and 202612051310_makeup_request_accept.sql. Additive; validated on a disposable database only.
-- ROLLBACK: alter table public.batches drop column capacity; drop function public.propose_makeup(uuid,uuid); restore the old status check on makeup_offers.
-- 1. A class (batch) can carry a seat limit; makeup_slots.capacity stays the limit for a one-off make-up class.
alter table public.batches add column if not exists capacity integer check (capacity is null or capacity between 1 and 100);
-- 2. An offer that nobody answered can end as expired (never accepted after that).
do $$ declare c record; begin
  for c in select con.conname from pg_constraint con join pg_class t on t.oid = con.conrelid join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = 'makeup_offers' and con.contype = 'c' and pg_get_constraintdef(con.oid) like '%status%' loop
    execute format('alter table public.makeup_offers drop constraint %I', c.conname);
  end loop;
  alter table public.makeup_offers add constraint makeup_offers_status_check check (status in ('offered','accepted','declined','completed','expired'));
end $$;
-- 3. The coach proposes a slot to a request: the prototype's name for propose_makeup_slot (same checks: owner only, full class refused, 7 day expiry).
create or replace function public.propose_makeup(target_request uuid, target_slot uuid)
returns timestamptz language sql security definer set search_path = '' as $$ select public.propose_makeup_slot(target_request, target_slot) $$;
revoke all on function public.propose_makeup(uuid,uuid) from public, anon;
grant execute on function public.propose_makeup(uuid,uuid) to authenticated;
