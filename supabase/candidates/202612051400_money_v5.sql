-- CANDIDATE (V5 money lane L5, wave 3, 5 Dec 2026). NOT applied to any hosted database; applied to parentplus-dev only after a checkpoint.
-- Additive and safe to run twice. No card, bank account or gateway data is stored: only the coach's public UPI id (VPA) and display name.
-- Needs: supabase/migrations/202611140006_fees.sql, candidates 202611300073_followups.sql and 202612010071_fee_invoice_disputes.sql.
-- Covers: payment settings (W3-T1), parent "I have paid" claims and one-receipt confirm (W3-T3, S-29), fee plan versions and immutable
-- invoices (W3-T4), credit notes with a balance cap (S-31), follow-up cannot close with a balance (S-32), reminder log, reconciliation (W3-T6).
-- Reversal with reason (S-30) and void-only-after-reversal (S-31) already exist in 202611140006_fees.sql and are covered by tests.

-- 1. Payment settings -------------------------------------------------------------------------------------------------
create table if not exists public.academy_payment_settings (
  academy_id uuid primary key references public.academies(id),
  upi_vpa text not null check (upi_vpa ~ '^[A-Za-z0-9._-]{2,50}@[A-Za-z][A-Za-z0-9.-]{1,29}$'),
  payee_name text not null check (length(btrim(payee_name)) between 1 and 60),
  updated_by uuid not null references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.academy_payment_settings enable row level security;
revoke all on public.academy_payment_settings from public, anon, authenticated;
grant select on public.academy_payment_settings to authenticated;
grant all on public.academy_payment_settings to service_role;
drop policy if exists owner_read on public.academy_payment_settings;
create policy owner_read on public.academy_payment_settings for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.set_academy_payment_settings(target_academy uuid, vpa_in text, payee_in text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  if vpa_in is null or vpa_in !~ '^[A-Za-z0-9._-]{2,50}@[A-Za-z][A-Za-z0-9.-]{1,29}$' then raise exception 'Enter a valid UPI id such as name@bank' using errcode = '22023'; end if;
  if payee_in is null or length(btrim(payee_in)) not between 1 and 60 then raise exception 'Enter the name families will see' using errcode = '22023'; end if;
  insert into public.academy_payment_settings(academy_id, upi_vpa, payee_name, updated_by)
    values (target_academy, vpa_in, btrim(payee_in), auth.uid())
  on conflict (academy_id) do update set upi_vpa = excluded.upi_vpa, payee_name = excluded.payee_name, updated_by = excluded.updated_by, updated_at = now();
end $$;

-- 2. Credit notes and balance (balance now = amount - credits - live receipts) --------------------------------------------
create table if not exists public.fee_credit_notes (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  invoice_id uuid not null,
  amount_paise bigint not null check (amount_paise between 1 and 100000000000),
  reason text not null check (length(btrim(reason)) between 1 and 500),
  request_id uuid not null unique,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  foreign key (invoice_id, academy_id) references public.fee_invoices(id, academy_id)
);
create index if not exists fee_credit_notes_invoice_idx on public.fee_credit_notes(invoice_id);
alter table public.fee_credit_notes enable row level security;
revoke all on public.fee_credit_notes from public, anon, authenticated;
grant select on public.fee_credit_notes to authenticated;
grant all on public.fee_credit_notes to service_role;
drop policy if exists owner_read on public.fee_credit_notes;
create policy owner_read on public.fee_credit_notes for select to authenticated using (coach_private.owns_academy(academy_id));

-- Same column order as before, one new column (credit_paise) at the end.
create or replace view public.fee_invoice_balances with (security_invoker = true) as
  select i.*, coalesce(p.paid_paise, 0)::bigint as paid_paise,
    coalesce(p.test_paise, 0)::bigint as test_paise,
    -- A voided invoice owes nothing (prototype bal() returns 0 when voided); credit notes stay on record.
    (case when i.voided_at is not null then 0 else greatest(i.amount_paise - coalesce(c.credit_paise, 0) - coalesce(p.paid_paise, 0), 0) end)::bigint as balance_paise,
    greatest(coalesce(p.paid_paise, 0) - (i.amount_paise - coalesce(c.credit_paise, 0)), 0)::bigint as excess_paise,
    coalesce(c.credit_paise, 0)::bigint as credit_paise
  from public.fee_invoices i
  left join lateral (
    select sum(p.amount_paise) filter (where p.mode = 'live') as paid_paise, sum(p.amount_paise) filter (where p.mode = 'test') as test_paise
    from public.fee_payments p where p.invoice_id = i.id and not exists (select 1 from public.fee_payment_reversals r where r.payment_id = p.id)
  ) p on true
  left join lateral (select sum(n.amount_paise) as credit_paise from public.fee_credit_notes n where n.invoice_id = i.id) c on true;
revoke all on public.fee_invoice_balances from public, anon;
grant select on public.fee_invoice_balances to authenticated, service_role;

-- A manual receipt can never exceed the balance that remains after credit notes.
create or replace function public.record_manual_fee_payment(target_academy uuid, target_invoice uuid,
  payment_request uuid, payment_amount bigint, payment_date date, payment_method text, payment_reference text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare existing public.fee_payments; invoice public.fee_invoices; remaining bigint; local_day date; result uuid;
begin
  if not coach_private.owns_academy(target_academy) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into invoice from public.fee_invoices where id = target_invoice and academy_id = target_academy;
  if invoice.id is null then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select * into existing from public.fee_payments where request_id = payment_request;
  if existing.id is not null then
    if existing.academy_id <> target_academy or existing.invoice_id <> target_invoice or existing.source <> 'manual'
      or existing.amount_paise is distinct from payment_amount or existing.paid_on is distinct from payment_date
      or existing.method is distinct from payment_method or existing.reference is distinct from trim(payment_reference) then
      raise exception 'Request details changed' using errcode = '22023';
    end if;
    return existing.id;
  end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  if payment_request is null or payment_amount is null or payment_amount not between 1 and 100000000000
    or payment_date is null or payment_date < date '2000-01-01' or payment_date > local_day
    or payment_method is null or payment_method not in ('cash', 'bank', 'upi', 'other')
    or payment_reference is null or length(payment_reference) > 120 or invoice.voided_at is not null then
    raise exception 'Check payment details' using errcode = '22023';
  end if;
  select balance_paise into remaining from public.fee_invoice_balances where id = target_invoice;
  if payment_amount > remaining then raise exception 'Balance changed; review invoice' using errcode = '40001'; end if;
  insert into public.fee_payments(academy_id, invoice_id, amount_paise, source, mode, request_id, paid_on, method, reference, recorded_by)
    values (target_academy, target_invoice, payment_amount, 'manual', 'live', payment_request, payment_date, payment_method, trim(payment_reference), auth.uid()) returning id into result;
  return result;
end $$;

create or replace function public.issue_fee_credit_note(target_academy uuid, target_invoice uuid, credit_amount bigint, credit_reason text, credit_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inv public.fee_invoices; existing public.fee_credit_notes; remaining bigint; result uuid;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into inv from public.fee_invoices where id = target_invoice and academy_id = target_academy;
  if inv.id is null then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select * into existing from public.fee_credit_notes where request_id = credit_request;
  if existing.id is not null then
    if existing.invoice_id <> target_invoice or existing.amount_paise is distinct from credit_amount or existing.reason <> btrim(credit_reason) then
      raise exception 'Request details changed' using errcode = '22023';
    end if;
    return existing.id;
  end if;
  if credit_request is null or credit_amount is null or credit_amount not between 1 and 100000000000 or inv.voided_at is not null
    or credit_reason is null or length(btrim(credit_reason)) not between 1 and 500 then
    raise exception 'Check the credit note details; a reason is required' using errcode = '22023';
  end if;
  select balance_paise into remaining from public.fee_invoice_balances where id = target_invoice;
  if credit_amount > remaining then raise exception 'Credit cannot exceed the balance' using errcode = '22023'; end if;
  insert into public.fee_credit_notes(academy_id, invoice_id, amount_paise, reason, request_id, created_by)
    values (target_academy, target_invoice, credit_amount, btrim(credit_reason), credit_request, auth.uid()) returning id into result;
  return result;
end $$;

-- 3. "I have paid" claims and one-receipt confirmation (S-29) -----------------------------------------------------------
create table if not exists public.fee_payment_claims (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  invoice_id uuid not null,
  claimed_by uuid not null references auth.users(id),
  request_id uuid not null unique,
  status text not null default 'said_paid' check (status in ('said_paid', 'confirmed', 'dismissed')),
  claimed_at timestamptz not null default now(),
  payment_id uuid references public.fee_payments(id),
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz,
  note text check (note is null or length(note) <= 500),
  foreign key (invoice_id, academy_id) references public.fee_invoices(id, academy_id),
  check ((status = 'said_paid' and payment_id is null and resolved_at is null) or (status = 'confirmed' and payment_id is not null and resolved_at is not null) or (status = 'dismissed' and resolved_at is not null))
);
-- One open "I have paid" per invoice; a second tap by the family is the same claim.
create unique index if not exists fee_payment_claims_open_idx on public.fee_payment_claims(invoice_id) where status = 'said_paid';
create unique index if not exists fee_payment_claims_payment_idx on public.fee_payment_claims(payment_id) where payment_id is not null;
alter table public.fee_payment_claims enable row level security;
revoke all on public.fee_payment_claims from public, anon, authenticated;
grant select on public.fee_payment_claims to authenticated;
grant all on public.fee_payment_claims to service_role;
drop policy if exists claim_read on public.fee_payment_claims;
create policy claim_read on public.fee_payment_claims for select to authenticated using (coach_private.owns_academy(academy_id) or claimed_by = auth.uid());

create or replace function coach_private.parent_linked_to_invoice(target_invoice uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fee_invoices i join public.enrolments e on e.id = i.enrolment_id
    join public.parent_coach_links l on l.student_id = e.student_id and l.academy_id = i.academy_id and l.active
    where i.id = target_invoice and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id));
$$;
revoke all on function coach_private.parent_linked_to_invoice(uuid) from public, anon;
grant execute on function coach_private.parent_linked_to_invoice(uuid) to authenticated;

-- The link inputs always come from the server: a tampered amount in a URL never changes what the coach confirms.
create or replace function public.get_fee_payment_target(target_invoice uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b record; s record;
begin
  if auth.uid() is null then raise exception 'Not available' using errcode = '42501'; end if;
  select * into b from public.fee_invoice_balances where id = target_invoice;
  if b.id is null or not (coach_private.owns_academy(b.academy_id) or coach_private.parent_linked_to_invoice(target_invoice)) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select upi_vpa, payee_name into s from public.academy_payment_settings where academy_id = b.academy_id;
  return jsonb_build_object('invoice_id', b.id, 'amount_paise', case when b.voided_at is null then b.balance_paise else 0 end,
    'vpa', s.upi_vpa, 'payee', s.payee_name, 'note', btrim(b.batch_name || ' ' || to_char(b.billing_month, 'YYYY-MM')),
    'open_claim', exists (select 1 from public.fee_payment_claims c where c.invoice_id = b.id and c.status = 'said_paid'));
end $$;

create or replace function public.claim_fee_paid(target_invoice uuid, claim_request uuid, claim_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inv public.fee_invoice_balances; existing public.fee_payment_claims; open public.fee_payment_claims; result uuid;
begin
  if auth.uid() is null or claim_request is null then raise exception 'Not available' using errcode = '42501'; end if;
  if not coach_private.parent_linked_to_invoice(target_invoice) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select * into inv from public.fee_invoice_balances where id = target_invoice;
  select * into existing from public.fee_payment_claims where request_id = claim_request;
  if existing.id is not null then
    if existing.invoice_id <> target_invoice or existing.claimed_by <> auth.uid() then raise exception 'Request details changed' using errcode = '22023'; end if;
    return existing.id;
  end if;
  if inv.voided_at is not null or inv.balance_paise <= 0 then raise exception 'Nothing is due on this invoice' using errcode = '22023'; end if;
  if claim_note is not null and length(claim_note) > 500 then raise exception 'Note is too long' using errcode = '22023'; end if;
  select * into open from public.fee_payment_claims where invoice_id = target_invoice and status = 'said_paid';
  if open.id is not null then return open.id; end if;
  insert into public.fee_payment_claims(academy_id, invoice_id, claimed_by, request_id, note)
    values (inv.academy_id, target_invoice, auth.uid(), claim_request, nullif(btrim(claim_note), '')) returning id into result;
  return result;
end $$;

-- Coach confirms once. A second confirm (same or new request id) returns the SAME receipt and creates nothing.
create or replace function public.confirm_upi_claim(target_academy uuid, target_claim uuid, payment_request uuid, received_paise bigint default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.fee_payment_claims; remaining bigint; amount bigint; pay uuid; local_day date;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Claim unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into c from public.fee_payment_claims where id = target_claim and academy_id = target_academy for update;
  if c.id is null then raise exception 'Claim unavailable' using errcode = '42501'; end if;
  if c.status = 'confirmed' then return c.payment_id; end if;
  if c.status = 'dismissed' then raise exception 'This claim was dismissed' using errcode = '22023'; end if;
  select balance_paise into remaining from public.fee_invoice_balances where id = c.invoice_id;
  amount := coalesce(received_paise, remaining);
  if amount < 1 or amount > remaining then raise exception 'Balance changed; review invoice' using errcode = '40001'; end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  pay := public.record_manual_fee_payment(target_academy, c.invoice_id, payment_request, amount, local_day, 'upi', 'UPI confirmed by coach');
  update public.fee_payment_claims set status = 'confirmed', payment_id = pay, resolved_by = auth.uid(), resolved_at = now() where id = c.id;
  return pay;
end $$;

create or replace function public.dismiss_fee_claim(target_academy uuid, target_claim uuid, dismiss_reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.fee_payment_claims;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Claim unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into c from public.fee_payment_claims where id = target_claim and academy_id = target_academy for update;
  if c.id is null then raise exception 'Claim unavailable' using errcode = '42501'; end if;
  if dismiss_reason is null or length(btrim(dismiss_reason)) not between 1 and 500 then raise exception 'A reason is required' using errcode = '22023'; end if;
  if c.status = 'dismissed' then return c.id; end if;
  if c.status = 'confirmed' then raise exception 'Already confirmed; reverse the receipt instead' using errcode = '22023'; end if;
  update public.fee_payment_claims set status = 'dismissed', resolved_by = auth.uid(), resolved_at = now(), note = btrim(dismiss_reason) where id = c.id;
  return c.id;
end $$;

-- 4. Invoices never change after issue (plan changes cannot rewrite them) ----------------------------------------------------
create or replace function coach_private.fee_invoice_immutable() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then raise exception 'Invoices cannot be deleted; void them with a reason' using errcode = '22023'; end if;
  if new.id is distinct from old.id or new.academy_id is distinct from old.academy_id or new.enrolment_id is distinct from old.enrolment_id
    or new.billing_month is distinct from old.billing_month or new.due_on is distinct from old.due_on or new.amount_paise is distinct from old.amount_paise
    or new.student_name is distinct from old.student_name or new.batch_name is distinct from old.batch_name or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at then
    raise exception 'An issued invoice cannot be changed; void it and issue a new one' using errcode = '22023';
  end if;
  if old.voided_at is not null and (new.voided_at is distinct from old.voided_at or new.void_reason is distinct from old.void_reason or new.voided_by is distinct from old.voided_by) then
    raise exception 'A voided invoice cannot be changed' using errcode = '22023';
  end if;
  return new;
end $$;
drop trigger if exists fee_invoice_immutable on public.fee_invoices;
create trigger fee_invoice_immutable before update or delete on public.fee_invoices for each row execute function coach_private.fee_invoice_immutable();

-- 5. Fee plan versions (W3-T4) ------------------------------------------------------------------------------------------------
create table if not exists public.fee_plan_versions (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  batch_id uuid not null,
  version integer not null check (version >= 1),
  monthly_fee_paise bigint not null check (monthly_fee_paise between 0 and 100000000000),
  effective_from date not null,
  request_id uuid unique,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (batch_id, version), unique (batch_id, effective_from),
  foreign key (batch_id, academy_id) references public.batches(id, academy_id)
);
alter table public.fee_plan_versions enable row level security;
revoke all on public.fee_plan_versions from public, anon, authenticated;
grant select on public.fee_plan_versions to authenticated;
grant all on public.fee_plan_versions to service_role;
drop policy if exists owner_read on public.fee_plan_versions;
create policy owner_read on public.fee_plan_versions for select to authenticated using (coach_private.owns_academy(academy_id));

-- The fee in force on a day: the latest version whose date has come. The batch fee is kept in step so existing billing uses it.
create or replace function coach_private.sync_batch_fee(target_academy uuid, target_batch uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare local_day date; amount bigint;
begin
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  select monthly_fee_paise into amount from public.fee_plan_versions where batch_id = target_batch and effective_from <= local_day order by effective_from desc limit 1;
  if amount is not null then update public.batches set monthly_fee_paise = amount where id = target_batch and academy_id = target_academy and monthly_fee_paise <> amount; end if;
end $$;

create or replace function public.set_fee_plan(target_academy uuid, target_batch uuid, new_fee_paise bigint, from_day date, plan_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b public.batches; existing public.fee_plan_versions; next_version integer; local_day date; result uuid;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into b from public.batches where id = target_batch and academy_id = target_academy;
  if b.id is null then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  select * into existing from public.fee_plan_versions where request_id = plan_request;
  if existing.id is not null then
    if existing.batch_id <> target_batch or existing.monthly_fee_paise is distinct from new_fee_paise or existing.effective_from is distinct from from_day then raise exception 'Request details changed' using errcode = '22023'; end if;
    return existing.id;
  end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  if plan_request is null or new_fee_paise is null or new_fee_paise not between 0 and 100000000000 or from_day is null or from_day < date '2000-01-01' or from_day > date '2100-12-31' then
    raise exception 'Check the fee and the start date' using errcode = '22023';
  end if;
  if from_day < local_day then raise exception 'A fee change starts today or later; issued invoices keep their amount' using errcode = '22023'; end if;
  if exists (select 1 from public.fee_plan_versions where batch_id = target_batch and effective_from = from_day) then raise exception 'A fee change already starts on that day' using errcode = '23505'; end if;
  if not exists (select 1 from public.fee_plan_versions where batch_id = target_batch) then
    insert into public.fee_plan_versions(academy_id, batch_id, version, monthly_fee_paise, effective_from, created_by) values (target_academy, target_batch, 1, b.monthly_fee_paise, date '2000-01-01', auth.uid());
  end if;
  select coalesce(max(version), 0) + 1 into next_version from public.fee_plan_versions where batch_id = target_batch;
  insert into public.fee_plan_versions(academy_id, batch_id, version, monthly_fee_paise, effective_from, request_id, created_by)
    values (target_academy, target_batch, next_version, new_fee_paise, from_day, plan_request, auth.uid()) returning id into result;
  perform coach_private.sync_batch_fee(target_academy, target_batch);
  return result;
end $$;

-- Call before billing: scheduled versions whose day has come take effect on their batch.
create or replace function public.apply_due_fee_plans(target_academy uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  for r in select distinct batch_id from public.fee_plan_versions where academy_id = target_academy loop
    perform coach_private.sync_batch_fee(target_academy, r.batch_id); n := n + 1;
  end loop;
  return n;
end $$;

-- 6. Follow-up cannot close "Paid, recorded" while a balance remains (S-32) --------------------------------------------------
alter table public.coach_followups add column if not exists invoice_id uuid references public.fee_invoices(id);
create or replace function public.add_fee_followup(target_academy uuid, target_invoice uuid, due_in date)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inv public.fee_invoices; new_id uuid; stu uuid;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  select * into inv from public.fee_invoices where id = target_invoice and academy_id = target_academy;
  if inv.id is null then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select student_id into stu from public.enrolments where id = inv.enrolment_id;
  new_id := public.add_followup(target_academy, left('Fee follow-up: ' || inv.student_name || ' ' || to_char(inv.billing_month, 'YYYY-MM'), 120), 'fee', stu, due_in);
  update public.coach_followups set invoice_id = target_invoice where id = new_id;
  return new_id;
end $$;

create or replace function public.close_followup(target_followup uuid, outcome_in text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare f record; bal bigint; voided timestamptz;
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select id, status, invoice_id into f from public.coach_followups where id = target_followup and coach_private.owns_academy(academy_id) for update;
  if f.id is null then raise exception 'Not available' using errcode = '42501'; end if;
  if outcome_in is null or outcome_in not in ('Paid, recorded','Parent replied','Done','No longer needed') then raise exception 'Choose an outcome' using errcode = '22023'; end if;
  if f.status <> 'open' then raise exception 'Already closed' using errcode = '22023'; end if;
  if outcome_in = 'Paid, recorded' and f.invoice_id is not null then
    select balance_paise, voided_at into bal, voided from public.fee_invoice_balances where id = f.invoice_id;
    if voided is null and bal > 0 then raise exception 'A balance remains; record the payment first' using errcode = '22023'; end if;
  end if;
  update public.coach_followups set status = 'closed', outcome = outcome_in, closed_at = now() where id = f.id;
  return true;
end $$;

-- 7. Reminders to one family (log only; text is built in the app, no child progress) ---------------------------------------------
create table if not exists public.fee_reminders (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references public.academies(id),
  invoice_id uuid not null,
  level smallint not null check (level between 1 and 3),
  channel text not null check (channel in ('in_app', 'message_link')),
  request_id uuid not null unique,
  sent_by uuid not null references auth.users(id),
  local_day date not null,
  created_at timestamptz not null default now(),
  foreign key (invoice_id, academy_id) references public.fee_invoices(id, academy_id),
  unique (invoice_id, local_day)
);
alter table public.fee_reminders enable row level security;
revoke all on public.fee_reminders from public, anon, authenticated;
grant select on public.fee_reminders to authenticated;
grant all on public.fee_reminders to service_role;
drop policy if exists owner_read on public.fee_reminders;
create policy owner_read on public.fee_reminders for select to authenticated using (coach_private.owns_academy(academy_id));

create or replace function public.record_fee_reminder(target_academy uuid, target_invoice uuid, reminder_level smallint, reminder_channel text, reminder_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare inv public.fee_invoice_balances; existing public.fee_reminders; today_local date; result uuid;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into inv from public.fee_invoice_balances where id = target_invoice and academy_id = target_academy;
  if inv.id is null then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
  select * into existing from public.fee_reminders where request_id = reminder_request;
  if existing.id is not null then return existing.id; end if;
  select (now() at time zone timezone)::date into today_local from public.academies where id = target_academy;
  if reminder_request is null or reminder_level not between 1 and 3 or reminder_channel not in ('in_app', 'message_link')
    or inv.voided_at is not null or inv.balance_paise <= 0 or inv.due_on >= today_local then raise exception 'No reminder is needed for this invoice' using errcode = '22023'; end if;
  if exists (select 1 from public.fee_reminders where invoice_id = target_invoice and local_day = today_local) then raise exception 'A reminder was already recorded today' using errcode = '23505'; end if;
  insert into public.fee_reminders(academy_id, invoice_id, level, channel, request_id, sent_by, local_day)
    values (target_academy, target_invoice, reminder_level, reminder_channel, reminder_request, auth.uid(), today_local) returning id into result;
  return result;
end $$;

-- 8. Reconciliation: expected vs received for a month, with the items that do not match yet --------------------------------------
create or replace function public.fee_reconciliation(target_academy uuid, month_start date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if auth.uid() is null or not coach_private.owns_academy(target_academy) then raise exception 'Not available' using errcode = '42501'; end if;
  if month_start is null or extract(day from month_start) <> 1 then raise exception 'Choose a month' using errcode = '22023'; end if;
  select jsonb_build_object(
    'month', to_char(month_start, 'YYYY-MM'),
    'expected_paise', coalesce(sum(b.amount_paise) filter (where b.voided_at is null), 0),
    'credit_paise', coalesce(sum(b.credit_paise) filter (where b.voided_at is null), 0),
    'received_paise', coalesce(sum(least(b.paid_paise, b.amount_paise - b.credit_paise)) filter (where b.voided_at is null), 0),
    'outstanding_paise', coalesce(sum(b.balance_paise) filter (where b.voided_at is null), 0),
    'excess_paise', coalesce(sum(b.excess_paise) filter (where b.voided_at is null), 0),
    'awaiting_confirmation', coalesce((select jsonb_agg(jsonb_build_object('claim_id', c.id, 'invoice_id', c.invoice_id, 'claimed_at', c.claimed_at) order by c.claimed_at)
      from public.fee_payment_claims c join public.fee_invoices i on i.id = c.invoice_id where c.academy_id = target_academy and c.status = 'said_paid' and i.billing_month = month_start), '[]'::jsonb),
    'reversed', coalesce((select jsonb_agg(jsonb_build_object('payment_id', p.id, 'invoice_id', p.invoice_id, 'amount_paise', p.amount_paise, 'reason', rv.reason) order by rv.reversed_at)
      from public.fee_payment_reversals rv join public.fee_payments p on p.id = rv.payment_id join public.fee_invoices i on i.id = p.invoice_id
      where rv.academy_id = target_academy and i.billing_month = month_start), '[]'::jsonb),
    'open_disputes', coalesce((select jsonb_agg(d.invoice_id) from public.fee_invoice_disputes d join public.fee_invoices i on i.id = d.invoice_id
      where d.academy_id = target_academy and d.state = 'Open' and i.billing_month = month_start), '[]'::jsonb))
  into r from public.fee_invoice_balances b where b.academy_id = target_academy and b.billing_month = month_start;
  return r;
end $$;

-- 9. Grants --------------------------------------------------------------------------------------------------------------------
revoke all on function public.set_academy_payment_settings(uuid, text, text), public.issue_fee_credit_note(uuid, uuid, bigint, text, uuid),
  public.get_fee_payment_target(uuid), public.claim_fee_paid(uuid, uuid, text), public.confirm_upi_claim(uuid, uuid, uuid, bigint),
  public.dismiss_fee_claim(uuid, uuid, text), public.set_fee_plan(uuid, uuid, bigint, date, uuid), public.apply_due_fee_plans(uuid),
  public.add_fee_followup(uuid, uuid, date), public.record_fee_reminder(uuid, uuid, smallint, text, uuid), public.fee_reconciliation(uuid, date),
  public.record_manual_fee_payment(uuid, uuid, uuid, bigint, date, text, text), public.close_followup(uuid, text) from public, anon;
grant execute on function public.set_academy_payment_settings(uuid, text, text), public.issue_fee_credit_note(uuid, uuid, bigint, text, uuid),
  public.get_fee_payment_target(uuid), public.claim_fee_paid(uuid, uuid, text), public.confirm_upi_claim(uuid, uuid, uuid, bigint),
  public.dismiss_fee_claim(uuid, uuid, text), public.set_fee_plan(uuid, uuid, bigint, date, uuid), public.apply_due_fee_plans(uuid),
  public.add_fee_followup(uuid, uuid, date), public.record_fee_reminder(uuid, uuid, smallint, text, uuid), public.fee_reconciliation(uuid, date),
  public.record_manual_fee_payment(uuid, uuid, uuid, bigint, date, text, text), public.close_followup(uuid, text) to authenticated;
revoke all on function coach_private.sync_batch_fee(uuid, uuid), coach_private.fee_invoice_immutable() from public, anon, authenticated;
notify pgrst, 'reload schema';

-- ROLLBACK NOTES (manual; new tables only lose V5 data, never invoices or receipts):
--   drop trigger if exists fee_invoice_immutable on public.fee_invoices; drop function if exists coach_private.fee_invoice_immutable();
--   drop function if exists public.fee_reconciliation(uuid,date), public.record_fee_reminder(uuid,uuid,smallint,text,uuid), public.add_fee_followup(uuid,uuid,date),
--     public.apply_due_fee_plans(uuid), public.set_fee_plan(uuid,uuid,bigint,date,uuid), public.dismiss_fee_claim(uuid,uuid,text), public.confirm_upi_claim(uuid,uuid,uuid,bigint),
--     public.claim_fee_paid(uuid,uuid,text), public.get_fee_payment_target(uuid), public.issue_fee_credit_note(uuid,uuid,bigint,text,uuid), public.set_academy_payment_settings(uuid,text,text);
--   Restore the old view and close_followup/record_manual_fee_payment from 202611140006 and 202611300073 before dropping fee_credit_notes.
