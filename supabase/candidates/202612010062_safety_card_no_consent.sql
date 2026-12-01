-- CANDIDATE (Track G, DEBT-12 / founder decision K5, 1 Dec 2026). NOT applied to any hosted database; the controller applies it after independent review.
-- Needs: 202612010061_safety_indicator_and_card.sql. Safe to run twice.
-- ORDER: apply 202612010062 BEFORE the new client is deployed or previewed. Roll-forward only: rolling it back after the new client ships breaks saves.
-- Decision: the safety card no longer requires the parent-agreement tick. consent_recorded stays as a column
-- (existing rows keep true) but is no longer required; new rows without an agreement store false (never a fake true).

-- 1. The column no longer demands true (drops the check on consent_recorded only), and gets a default.
do $$
declare k text;
begin
  for k in select c.conname from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
    where c.conrelid = 'public.student_safety_cards'::regclass and c.contype = 'c' and a.attname = 'consent_recorded'
  loop execute format('alter table public.student_safety_cards drop constraint %I', k); end loop;
end $$;
alter table public.student_safety_cards alter column consent_recorded set default false;

-- 2. Same 4-argument signature (old clients keep working); consent is optional and ignored. New clients send 3 arguments.
create or replace function public.save_student_safety_card(target_student uuid, contact_text text, pickup_text text, consent boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
declare a uuid; c text := btrim(coalesce(contact_text, '')); p text := btrim(coalesce(pickup_text, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select academy_id into a from public.students where id = target_student;
  if a is null or not coach_private.owns_academy(a) then raise exception 'Not available' using errcode = '42501'; end if;
  if c = '' or char_length(c) > 200 or char_length(p) > 300 then raise exception 'Invalid safety card' using errcode = '22023'; end if;
  insert into public.student_safety_cards(student_id, academy_id, emergency_contact, pickup, consent_recorded, updated_by)
  values (target_student, a, c, p, false, auth.uid())
  on conflict (student_id) do update set emergency_contact = excluded.emergency_contact, pickup = excluded.pickup, updated_by = auth.uid(), updated_at = now();
end $$;
revoke all on function public.save_student_safety_card(uuid, text, text, boolean) from public, anon;
grant execute on function public.save_student_safety_card(uuid, text, text, boolean) to authenticated;

-- ROLLBACK NOTES (manual, only if the founder reverses K5; do not run on a table holding cards saved without agreement):
--   update public.student_safety_cards set consent_recorded = true where not consent_recorded;  -- only if the founder confirms
--   alter table public.student_safety_cards alter column consent_recorded drop default;
--   alter table public.student_safety_cards add check (consent_recorded);
--   then re-run the save_student_safety_card definition from 202612010061 (consent is not true => refuse).
