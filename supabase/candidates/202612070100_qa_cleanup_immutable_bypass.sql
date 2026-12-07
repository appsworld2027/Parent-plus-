-- QA-DEF-301 follow-up (P102, 7 Dec 2026; P28 brief). CANDIDATE, NOT APPLIED. Additive create-or-replace only.
-- Problem: the DEV-ONLY QA cleanup (testing/support/dev-only/qa_cleanup_parent_plus_run.sql) deletes a run's
-- fee_invoices and academy_assistant_log rows, but both tables have triggers that refuse every DELETE, so a run that
-- issued an invoice or added a staff member cannot be cleaned up.
-- Fix: one gate, coach_private.qa_cleanup_active(), true only when BOTH hold:
--   (a) the request runs as the service_role JWT role (auth.role() = 'service_role'), and
--   (b) the transaction-local setting parentplus.qa_cleanup = 'on' (the cleanup sets it with set_config(..., true),
--       so it ends with that transaction).
-- The two triggers let a DELETE through only when the gate is open. UPDATE of an invoice or log row, and TRUNCATE of the
-- log, stay refused in every case. Signed-in users (authenticated JWT) never pass, even if they set the flag.
-- Bodies otherwise unchanged: fee_invoice_immutable from 202612051400_money_v5, assistant_log_immutable from
-- 202611300079_staff_assistant_attendance.
-- Rollback: re-apply those two functions from their source files; drop function coach_private.qa_cleanup_active().
create or replace function coach_private.qa_cleanup_active() returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.role(), '') = 'service_role'
     and coalesce(pg_catalog.current_setting('parentplus.qa_cleanup', true), '') = 'on'
$$;
revoke all on function coach_private.qa_cleanup_active() from public, anon, authenticated;

create or replace function coach_private.fee_invoice_immutable() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if coach_private.qa_cleanup_active() then return old; end if;
    raise exception 'Invoices cannot be deleted; void them with a reason' using errcode = '22023';
  end if;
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

create or replace function coach_private.assistant_log_immutable() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and coach_private.qa_cleanup_active() then return old; end if;
  raise exception 'The assistant log cannot be changed' using errcode = '42501';
end $$;
revoke all on function coach_private.assistant_log_immutable() from public, anon, authenticated;
