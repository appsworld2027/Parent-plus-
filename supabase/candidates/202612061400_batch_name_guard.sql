-- QA-DEF-2401 (P102, 6 Dec 2026): one ACTIVE batch per academy per name (trim, collapsed spaces, case-insensitive).
-- Two tabs running quick start each minted a new batch id with the same name; the client check only saw its own list.
-- Additive. A trigger (not a unique index) so existing fictional duplicates on parentplus-dev stay valid and editable:
-- the check runs only when a row becomes active or its normalised name changes. The academy row is locked so two
-- concurrent saves are serialised. Same message and errcode as restore_batch (23505).
create or replace function coach_private.batch_active_name_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  prev public.batches;
  norm text := pg_catalog.lower(pg_catalog.regexp_replace(pg_catalog.btrim(new.name), '\s+', ' ', 'g'));
begin
  if new.archived_at is not null then return new; end if;
  if tg_op = 'UPDATE' then prev := old;
  else select * into prev from public.batches where id = new.id; -- an upsert of an existing row is an edit, not a new batch
  end if;
  if prev.id is not null and prev.archived_at is null and prev.academy_id = new.academy_id
     and pg_catalog.lower(pg_catalog.regexp_replace(pg_catalog.btrim(prev.name), '\s+', ' ', 'g')) = norm then
    return new; -- unchanged active name: never block an edit of an existing row
  end if;
  perform 1 from public.academies where id = new.academy_id for update;
  if exists (select 1 from public.batches b where b.academy_id = new.academy_id and b.id <> new.id and b.archived_at is null
             and pg_catalog.lower(pg_catalog.regexp_replace(pg_catalog.btrim(b.name), '\s+', ' ', 'g')) = norm) then
    raise exception 'An active batch with this name already exists' using errcode = '23505';
  end if;
  return new;
end $$;
revoke all on function coach_private.batch_active_name_guard() from public, anon, authenticated;

drop trigger if exists batch_active_name_guard on public.batches;
create trigger batch_active_name_guard before insert or update of name, archived_at, academy_id on public.batches
  for each row execute function coach_private.batch_active_name_guard();
