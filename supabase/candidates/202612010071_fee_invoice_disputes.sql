-- CANDIDATE (Track I, Fees V3 parity, BUILD_LIST item 10 "Open dispute", 1 Dec 2026). NOT applied to any hosted database; the controller applies it after independent review.
-- Needs: supabase/migrations/202611140006_fees.sql (public.fee_invoices, coach_private.owns_academy). Additive and safe to run twice.
-- Adds one note per invoice: is the family disputing this fee (Open) or has it been settled (Resolved), with the coach's reason.
-- It never changes an invoice, a balance or a payment. Reads: owner of the academy only (RLS). Writes: only the function below.

create table if not exists public.fee_invoice_disputes (
  invoice_id uuid primary key references public.fee_invoices(id),
  academy_id uuid not null references public.academies(id),
  state text not null check (state in ('Open', 'Resolved')),
  reason text not null check (length(trim(reason)) between 1 and 500),
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.fee_invoice_disputes enable row level security;
revoke all on public.fee_invoice_disputes from public, anon, authenticated;
grant select on public.fee_invoice_disputes to authenticated;
grant all on public.fee_invoice_disputes to service_role;
drop policy if exists academy_access on public.fee_invoice_disputes;
create policy academy_access on public.fee_invoice_disputes for select to authenticated using (coach_private.owns_academy(academy_id));
create index if not exists fee_invoice_disputes_academy_idx on public.fee_invoice_disputes(academy_id, state);

create or replace function public.set_fee_invoice_dispute(target_academy uuid, target_invoice uuid, new_state text, dispute_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare inv public.fee_invoices;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select * into inv from public.fee_invoices where id = target_invoice and academy_id = target_academy;
  if inv.id is null then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  if new_state is null or new_state not in ('Open', 'Resolved') then raise exception 'Invalid dispute state' using errcode = '22023'; end if;
  if dispute_reason is null or length(trim(dispute_reason)) not between 1 and 500 then raise exception 'Enter a reason' using errcode = '22023'; end if;
  if inv.voided_at is not null then raise exception 'A voided invoice cannot be disputed' using errcode = '22023'; end if;
  insert into public.fee_invoice_disputes(invoice_id, academy_id, state, reason, updated_by)
  values (target_invoice, target_academy, new_state, trim(dispute_reason), auth.uid())
  on conflict (invoice_id) do update set state = excluded.state, reason = excluded.reason, updated_by = excluded.updated_by, updated_at = now();
end $$;
revoke all on function public.set_fee_invoice_dispute(uuid, uuid, text, text) from public, anon;
grant execute on function public.set_fee_invoice_dispute(uuid, uuid, text, text) to authenticated;
notify pgrst, 'reload schema';

-- ROLLBACK NOTES (manual; loses the dispute notes only, never invoices or payments):
--   drop function if exists public.set_fee_invoice_dispute(uuid, uuid, text, text);
--   drop table if exists public.fee_invoice_disputes;
--   The client treats a missing table or function as "Disputes are not available yet", so rolling back is safe at any time.
