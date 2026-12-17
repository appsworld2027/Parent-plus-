-- CANDIDATE (QA-DEF-6340 / Q70-D05 S4 fail-closed; QA-DEF-6348 + 6349 / Q70-D12 / Q93 FLOW-01 S3; 17 Dec 2026). ADDITIVE. NOT APPLIED to any hosted project: P125 applies on parentplus-dev only (C2/C8), after a checkpoint.
-- ORDER: apply AFTER 202612170110_stale_state_sqlstate and 202612170200_fee_plan_bounds (these definitions raise P0409, the code that candidate introduced, instead of 40001; the app maps P0409 back).
-- (1) Admin fee writes: src/staff/roles.ts gives an Admin fees_edit (D-04 only limits staff management). New coach_private.can_edit_fees(academy) = owner OR active admin. create_fee_invoice,
--     record_manual_fee_payment, reverse_manual_fee_payment, void_fee_invoice, collect_student_fee and set_fee_plan (bounds 1..10000000 paise and same-day correction unchanged) use it instead of owns_academy.
--     Coach, Assistant and strangers are still refused with 42501. Other fee RPCs (credit notes, disputes, reminders) are NOT changed here (residual, see PR).
-- (2) create_fee_invoice: an invoice for the current month is due on max(requested date, today + 7 days); the full month is billed; next month and back-dated months keep the requested date;
--     an exact retry is still the same request when the stored date was raised.
-- Read back: select public.can_edit_fees is not exposed; check pg_get_functiondef('public.create_fee_invoice(uuid,uuid,uuid,date,date,bigint)'::regprocedure) contains 'local_day+7'; anon cannot execute.
-- ROLLBACK: re-run the earlier definitions: create_fee_invoice from 202612020010_enrolment_pause_resume.sql, record_manual_fee_payment from 202612051400_money_v5.sql, reverse/void from migrations/202611140006_fees.sql,
--     collect_student_fee from migrations/202611150007_coach_workflows.sql, set_fee_plan from 202612170200_fee_plan_bounds.sql (then re-run 202612170110 to restore P0409); then drop function coach_private.can_edit_fees(uuid).
begin;
create or replace function coach_private.can_edit_fees(target_academy uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coach_private.owns_academy(target_academy) or coach_private.staff_is_admin(target_academy);
$$;
revoke all on function coach_private.can_edit_fees(uuid) from public, anon;
grant execute on function coach_private.can_edit_fees(uuid) to authenticated;

create or replace function public.create_fee_invoice(target_academy uuid, target_invoice uuid,
  target_enrolment uuid, month_start date, due_date date, expected_fee_paise bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare existing public.fee_invoices; fee bigint; child text; batch text; local_day date; due_eff date;
begin
  if not coach_private.can_edit_fees(target_academy) or target_invoice is null then
    raise exception 'Invoice unavailable' using errcode='42501';
  end if;
  -- All billing mutations lock the same academy first, serializing balance
  -- decisions and exact-request retries on concurrent devices.
  perform 1 from public.academies where id=target_academy for update;
  select * into existing from public.fee_invoices where id=target_invoice;
  if existing.id is not null then
    if existing.academy_id<>target_academy then raise exception 'Invoice unavailable' using errcode='42501'; end if;
    -- A retry may find the due date raised by the 7-day rule below: any stored date on or after the requested one is the same request.
    if existing.enrolment_id is distinct from target_enrolment or existing.billing_month is distinct from month_start
      or existing.due_on < due_date or existing.amount_paise is distinct from expected_fee_paise then
      raise exception 'Request details changed' using errcode='22023';
    end if;
    return existing.id;
  end if;
  if month_start is null or month_start not between date '2000-01-01' and date '2100-12-01'
    or extract(day from month_start)<>1 or due_date is null or due_date not between date '2000-01-01' and date '2100-12-31'
    or expected_fee_paise is null or expected_fee_paise not between 1 and 100000000000 then
    raise exception 'Check billing month, fee and due date' using errcode='22023';
  end if;
  -- QA-DEF-6348/6349 (PROVISIONAL, D-V4P-FEE-DUE): an invoice for the CURRENT month is due on max(requested date, today + 7 days) so it is never born overdue.
  -- The full month is billed. Other months keep the requested date.
  select (now() at time zone timezone)::date into local_day from public.academies where id=target_academy;
  due_eff:=due_date;
  if month_start=date_trunc('month',local_day)::date and due_eff<local_day+7 then due_eff:=local_day+7; end if;
  select b.monthly_fee_paise,s.name,b.name into fee,child,batch from public.enrolments e
    join public.students s on s.id=e.student_id join public.batches b on b.id=e.batch_id
    where e.id=target_enrolment and e.academy_id=target_academy and s.archived_at is null and b.archived_at is null
      and e.starts_on<(month_start+interval '1 month')::date and (e.ends_on is null or e.ends_on>=month_start)
    for share of e,s,b;
  if fee is null then raise exception 'Enrolment unavailable for this month' using errcode='22023'; end if;
  -- Pause/Resume: a month paused for every day is not billed. A partly paused month is billed in full (the coach adjusts by voiding).
  if coach_private.enrolment_paused_all_month(target_enrolment,month_start) then raise exception 'Enrolment is paused for this month' using errcode='22023'; end if;
  if fee<>expected_fee_paise then raise exception 'Fee changed; review current fee' using errcode='P0409'; end if;
  insert into public.fee_invoices(id,academy_id,enrolment_id,billing_month,due_on,amount_paise,student_name,batch_name,created_by)
    values(target_invoice,target_academy,target_enrolment,month_start,due_eff,fee,child,batch,auth.uid());
  return target_invoice;
end $$;

create or replace function public.record_manual_fee_payment(target_academy uuid, target_invoice uuid,
  payment_request uuid, payment_amount bigint, payment_date date, payment_method text, payment_reference text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare existing public.fee_payments; invoice public.fee_invoices; remaining bigint; local_day date; result uuid;
begin
  if not coach_private.can_edit_fees(target_academy) then raise exception 'Invoice unavailable' using errcode = '42501'; end if;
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
  if payment_amount > remaining then raise exception 'Balance changed; review invoice' using errcode = 'P0409'; end if;
  insert into public.fee_payments(academy_id, invoice_id, amount_paise, source, mode, request_id, paid_on, method, reference, recorded_by)
    values (target_academy, target_invoice, payment_amount, 'manual', 'live', payment_request, payment_date, payment_method, trim(payment_reference), auth.uid()) returning id into result;
  return result;
end $$;

create or replace function public.reverse_manual_fee_payment(target_academy uuid, target_payment uuid,
  reversal_request uuid, correction_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare payment public.fee_payments; existing public.fee_payment_reversals;
begin
  if not coach_private.can_edit_fees(target_academy) then raise exception 'Payment unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  select * into payment from public.fee_payments where id=target_payment and academy_id=target_academy;
  if payment.id is null then raise exception 'Payment unavailable' using errcode='42501'; end if;
  if reversal_request is null or correction_reason is null or length(trim(correction_reason)) not between 1 and 500
    or trim(correction_reason) !~ '[^[:space:]]' or payment.source<>'manual' then
    raise exception 'Check manual correction details' using errcode='22023';
  end if;
  select * into existing from public.fee_payment_reversals where payment_id=target_payment or request_id=reversal_request;
  if existing.payment_id is not null then
    if existing.payment_id<>target_payment or existing.request_id<>reversal_request or existing.reason<>trim(correction_reason) then
      raise exception 'Correction already recorded; refresh' using errcode='P0409';
    end if;
    return target_payment;
  end if;
  insert into public.fee_payment_reversals(payment_id,academy_id,request_id,reason,reversed_by)
    values(target_payment,target_academy,reversal_request,trim(correction_reason),auth.uid());
  return target_payment;
end $$;

create or replace function public.void_fee_invoice(target_academy uuid, target_invoice uuid, correction_reason text)
returns uuid language plpgsql security definer set search_path='' as $$
declare invoice public.fee_invoices;
begin
  if not coach_private.can_edit_fees(target_academy) then raise exception 'Invoice unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  select * into invoice from public.fee_invoices where id=target_invoice and academy_id=target_academy;
  if invoice.id is null then raise exception 'Invoice unavailable' using errcode='42501'; end if;
  if correction_reason is null or length(trim(correction_reason)) not between 1 and 500 or trim(correction_reason) !~ '[^[:space:]]' then
    raise exception 'Enter a correction reason' using errcode='22023';
  end if;
  if invoice.voided_at is not null then
    if invoice.void_reason<>trim(correction_reason) then raise exception 'Invoice already voided; refresh' using errcode='P0409'; end if;
    return target_invoice;
  end if;
  if exists(select 1 from public.fee_payments p where p.invoice_id=target_invoice
    and not exists(select 1 from public.fee_payment_reversals r where r.payment_id=p.id)) then
    raise exception 'Correct existing payment records first' using errcode='22023';
  end if;
  update public.fee_invoices set voided_at=now(),voided_by=auth.uid(),void_reason=trim(correction_reason) where id=target_invoice;
  return target_invoice;
end $$;

create or replace function public.collect_student_fee(target_academy uuid,target_enrolment uuid,month_start date,
  expected_invoice uuid,expected_fee bigint,payment_request uuid,payment_amount bigint,payment_date date,payment_method text,payment_reference text)
returns uuid language plpgsql security definer set search_path='' as $$
declare invoice public.fee_invoices; prior public.fee_payments; invoice_id uuid;
begin
  if not coach_private.can_edit_fees(target_academy) then raise exception 'Fee unavailable' using errcode='42501'; end if;
  perform 1 from public.academies where id=target_academy for update;
  select * into prior from public.fee_payments where request_id=payment_request;
  if prior.id is not null then
    select * into invoice from public.fee_invoices where id=prior.invoice_id;
    if prior.academy_id<>target_academy or invoice.enrolment_id is distinct from target_enrolment
      or invoice.billing_month is distinct from month_start or invoice.amount_paise is distinct from expected_fee
      or (expected_invoice is not null and expected_invoice<>invoice.id) then
      raise exception 'Request details changed' using errcode='22023';
    end if;
    perform public.record_manual_fee_payment(target_academy,invoice.id,payment_request,payment_amount,payment_date,payment_method,payment_reference);
    return invoice.id;
  end if;
  select * into invoice from public.fee_invoices where academy_id=target_academy and enrolment_id=target_enrolment
    and billing_month=month_start and voided_at is null;
  if invoice.id is distinct from expected_invoice then raise exception 'Fee changed; refresh' using errcode='P0409'; end if;
  if invoice.id is null then
    invoice_id:=public.create_fee_invoice(target_academy,payment_request,target_enrolment,month_start,
      (month_start+interval '1 month'-interval '1 day')::date,expected_fee);
  else
    if invoice.amount_paise is distinct from expected_fee then raise exception 'Fee changed; refresh' using errcode='P0409'; end if;
    invoice_id:=invoice.id;
  end if;
  perform public.record_manual_fee_payment(target_academy,invoice_id,payment_request,payment_amount,payment_date,payment_method,payment_reference);
  return invoice_id;
end $$;

create or replace function public.set_fee_plan(target_academy uuid, target_batch uuid, new_fee_paise bigint, from_day date, plan_request uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare b public.batches; existing public.fee_plan_versions; next_version integer; local_day date; result uuid;
begin
  if auth.uid() is null or not coach_private.can_edit_fees(target_academy) then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  perform 1 from public.academies where id = target_academy for update;
  select * into b from public.batches where id = target_batch and academy_id = target_academy;
  if b.id is null then raise exception 'Batch unavailable' using errcode = '42501'; end if;
  select * into existing from public.fee_plan_versions where request_id = plan_request or plan_request = any(correction_request_ids);
  if existing.id is not null then
    if existing.batch_id <> target_batch or existing.monthly_fee_paise is distinct from new_fee_paise or existing.effective_from is distinct from from_day then raise exception 'Request details changed' using errcode = '22023'; end if;
    return existing.id;
  end if;
  select (now() at time zone timezone)::date into local_day from public.academies where id = target_academy;
  if plan_request is null or new_fee_paise is null or new_fee_paise not between 1 and 10000000 or from_day is null or from_day < date '2000-01-01' or from_day > date '2100-12-31' then
    raise exception 'Check the fee and the start date' using errcode = '22023';
  end if;
  if from_day < local_day then raise exception 'A fee change starts today or later; issued invoices keep their amount' using errcode = '22023'; end if;
  -- QA-DEF-6314: a second change for the same start day corrects that day's fee (invoices already issued keep their amount). The first request id is kept, so
  -- replaying it later changes nothing; the same fee again is a no-op that returns the existing row.
  select * into existing from public.fee_plan_versions where batch_id = target_batch and effective_from = from_day;
  if existing.id is not null then
    if existing.monthly_fee_paise <> new_fee_paise then
      update public.fee_plan_versions set monthly_fee_paise = new_fee_paise, correction_request_ids = array_append(correction_request_ids, plan_request) where id = existing.id;
      perform coach_private.sync_batch_fee(target_academy, target_batch);
    end if;
    return existing.id;
  end if;
  if not exists (select 1 from public.fee_plan_versions where batch_id = target_batch) then
    insert into public.fee_plan_versions(academy_id, batch_id, version, monthly_fee_paise, effective_from, created_by) values (target_academy, target_batch, 1, b.monthly_fee_paise, date '2000-01-01', auth.uid());
  end if;
  select coalesce(max(version), 0) + 1 into next_version from public.fee_plan_versions where batch_id = target_batch;
  insert into public.fee_plan_versions(academy_id, batch_id, version, monthly_fee_paise, effective_from, request_id, created_by)
    values (target_academy, target_batch, next_version, new_fee_paise, from_day, plan_request, auth.uid()) returning id into result;
  perform coach_private.sync_batch_fee(target_academy, target_batch);
  return result;
end $$;

-- Same signatures: CREATE OR REPLACE keeps owner and grants; restated so a fresh database matches.
revoke all on function public.create_fee_invoice(uuid,uuid,uuid,date,date,bigint), public.record_manual_fee_payment(uuid,uuid,uuid,bigint,date,text,text),
  public.reverse_manual_fee_payment(uuid,uuid,uuid,text), public.void_fee_invoice(uuid,uuid,text),
  public.collect_student_fee(uuid,uuid,date,uuid,bigint,uuid,bigint,date,text,text), public.set_fee_plan(uuid,uuid,bigint,date,uuid) from public, anon;
grant execute on function public.create_fee_invoice(uuid,uuid,uuid,date,date,bigint), public.record_manual_fee_payment(uuid,uuid,uuid,bigint,date,text,text),
  public.reverse_manual_fee_payment(uuid,uuid,uuid,text), public.void_fee_invoice(uuid,uuid,text),
  public.collect_student_fee(uuid,uuid,date,uuid,bigint,uuid,bigint,date,text,text), public.set_fee_plan(uuid,uuid,bigint,date,uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
