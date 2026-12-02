-- CANDIDATE (Track E, audit P-01 + structured safety card). Additive only; safe to run twice. NOT applied to any hosted database.
-- Needs: 202611280031 (student_safety_notes), 202611300079 (academy_assistants, academy_assistant_batches, coach_private.active_assistant).
-- Decision (recommended option, reversible, not separately approved): an assistant sees an INDICATOR only (that a note exists), never note text.
-- Rollback notes are at the end of this file.

-- 1. Structured safety card: emergency contact, who may pick up, recorded parent agreement. Owner-only, like the note.
create table if not exists public.student_safety_cards (
  student_id uuid primary key,
  academy_id uuid not null references public.academies(id),
  emergency_contact text not null check (char_length(btrim(emergency_contact)) between 1 and 200),
  pickup text not null default '' check (char_length(pickup) <= 300),
  consent_recorded boolean not null check (consent_recorded),
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now(),
  foreign key (student_id, academy_id) references public.students(id, academy_id)
);
alter table public.student_safety_cards enable row level security;
revoke all on public.student_safety_cards from public, anon, authenticated;
grant select on public.student_safety_cards to authenticated;
drop policy if exists safety_cards_owner_read on public.student_safety_cards;
create policy safety_cards_owner_read on public.student_safety_cards for select to authenticated using (coach_private.owns_academy(academy_id));

-- Save the card. Owner only. The parent's agreement must be recorded (prototype rule); a blank contact is refused.
create or replace function public.save_student_safety_card(target_student uuid, contact_text text, pickup_text text, consent boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare a uuid; c text := btrim(coalesce(contact_text, '')); p text := btrim(coalesce(pickup_text, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select academy_id into a from public.students where id = target_student;
  if a is null or not coach_private.owns_academy(a) then raise exception 'Not available' using errcode = '42501'; end if;
  if c = '' or char_length(c) > 200 or char_length(p) > 300 or consent is not true then raise exception 'Invalid safety card' using errcode = '22023'; end if;
  insert into public.student_safety_cards(student_id, academy_id, emergency_contact, pickup, consent_recorded, updated_by)
  values (target_student, a, c, p, true, auth.uid())
  on conflict (student_id) do update set emergency_contact = excluded.emergency_contact, pickup = excluded.pickup, updated_by = auth.uid(), updated_at = now();
end $$;
revoke all on function public.save_student_safety_card(uuid, text, text, boolean) from public, anon;
grant execute on function public.save_student_safety_card(uuid, text, text, boolean) to authenticated;

-- Read the card (owner only). Returns null when none is saved, so the form can show "card saved" without asking for the agreement again.
create or replace function public.get_student_safety_card(target_student uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare a uuid; r jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select academy_id into a from public.students where id = target_student;
  if a is null or not coach_private.owns_academy(a) then raise exception 'Not available' using errcode = '42501'; end if;
  select pg_catalog.jsonb_build_object('emergency_contact', c.emergency_contact, 'pickup', c.pickup) into r from public.student_safety_cards c where c.student_id = target_student;
  return r;
end $$;
revoke all on function public.get_student_safety_card(uuid) from public, anon;
grant execute on function public.get_student_safety_card(uuid) to authenticated;

-- 2. List indicator. Returns ONLY student ids that have a safety note (never text).
--    Owner: every student of the academy. Active assistant of that academy: only students currently enrolled in an assigned batch.
create or replace function public.student_safety_flags(target_academy uuid)
returns setof uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if coach_private.owns_academy(target_academy) then
    return query select n.student_id from public.student_safety_notes n where n.academy_id = target_academy;
    return;
  end if;
  if exists (select 1 from coach_private.active_assistant(auth.uid()) x where x.academy_id = target_academy) then
    return query select n.student_id from public.student_safety_notes n
      where n.academy_id = target_academy
        and exists (select 1 from public.enrolments e
          join public.academy_assistant_batches ab on ab.batch_id = e.batch_id and ab.academy_id = e.academy_id
          join coach_private.active_assistant(auth.uid()) x on x.id = ab.assistant_id and x.academy_id = target_academy
          join public.students st on st.id = e.student_id and st.academy_id = e.academy_id and st.archived_at is null
          where e.student_id = n.student_id and e.academy_id = target_academy
            and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date));
    return;
  end if;
  raise exception 'Not available' using errcode = '42501';
end $$;
revoke all on function public.student_safety_flags(uuid) from public, anon;
grant execute on function public.student_safety_flags(uuid) to authenticated;

-- ROLLBACK (manual; only if no card data must be kept):
--   drop function if exists public.student_safety_flags(uuid);
--   drop function if exists public.get_student_safety_card(uuid);
--   drop function if exists public.save_student_safety_card(uuid, text, text, boolean);
--   drop table if exists public.student_safety_cards;
