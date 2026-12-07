-- QA-DEF-2502 (P102, 6 Dec 2026; S-37, CK-04 PROVISIONAL wording change): a dismissed kind check-in stays hidden for the
-- same child, batch and latest missed class on every device of the academy owner. Before, the dismissal lived in device
-- storage only, so a new browser or a fresh sign-in brought the card back. A newer missed class is a new key, so the
-- card returns for it (unchanged). Additive: one table (owner-read RLS, no client writes) and one SECURITY DEFINER RPC.
-- The row holds ids only (no child content, no message text).
-- ROLLBACK: drop function public.dismiss_checkin(uuid,uuid,uuid,uuid); drop table public.checkin_dismissals.
create table if not exists public.checkin_dismissals (
  academy_id uuid not null references public.academies(id),
  student_id uuid not null,
  batch_id uuid not null,
  last_session_id uuid not null,
  dismissed_by uuid not null references auth.users(id),
  dismissed_at timestamptz not null default now(),
  primary key (academy_id, student_id, batch_id, last_session_id)
);
alter table public.checkin_dismissals enable row level security;
revoke all on public.checkin_dismissals from public, anon, authenticated;
grant select on public.checkin_dismissals to authenticated;
drop policy if exists checkin_dismissals_owner_read on public.checkin_dismissals;
create policy checkin_dismissals_owner_read on public.checkin_dismissals for select to authenticated
  using (coach_private.owns_academy(academy_id));

-- Records one dismissal. Fail closed (42501) unless the caller owns the academy and the child, batch and class all belong to it.
-- Idempotent: a repeat answers true and keeps the first row.
create or replace function public.dismiss_checkin(target_academy uuid, target_student uuid, target_batch uuid, target_session uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or target_academy is null or not coach_private.owns_academy(target_academy) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  if not exists (select 1 from public.students where id = target_student and academy_id = target_academy)
     or not exists (select 1 from public.batches where id = target_batch and academy_id = target_academy)
     or not exists (select 1 from public.class_sessions where id = target_session and academy_id = target_academy and batch_id = target_batch) then
    raise exception 'Not available' using errcode = '42501';
  end if;
  insert into public.checkin_dismissals(academy_id, student_id, batch_id, last_session_id, dismissed_by)
    values (target_academy, target_student, target_batch, target_session, auth.uid())
    on conflict (academy_id, student_id, batch_id, last_session_id) do nothing;
  return true;
end $$;
revoke all on function public.dismiss_checkin(uuid,uuid,uuid,uuid) from public, anon;
grant execute on function public.dismiss_checkin(uuid,uuid,uuid,uuid) to authenticated;
