-- CANDIDATE (QA-DEF-6315 + 6317, S4, 17 Dec 2026). ADDITIVE. NOT APPLIED to any hosted project: P125 applies on parentplus-dev only (C2/C8), after 202612070400_parent_fee_invoices.sql.
-- 6317: the parent's Fees block showed only the balance. list_parent_fee_invoices now also returns the invoice total (amount_paise), what has been paid so far
--       (paid_paise: live, not reversed; test-mode excluded) and any credit note total (credit_paise), so the parent sees total, part payments and balance.
-- 6315: the parent's Receipts tab was a placeholder. New list_parent_fee_receipts(): the live, unreversed payments of children the caller is ACTIVELY linked to
--       (same test as coach_private.parent_linked_to_invoice / list_parent_fee_invoices), newest first, at most 200.
-- Privacy (C9): SECURITY DEFINER with search_path empty; signed out refused (42501); anon cannot execute; only invoices of the caller's actively linked children;
--       voided invoices, reversed payments and test-mode payments are left out; the row has NO payment reference, recorder, reversal reason, child name or batch name.
-- Existing keys of list_parent_fee_invoices are unchanged (the app ignores unknown keys, so an older app keeps working).
-- ROLLBACK: drop function if exists public.list_parent_fee_receipts(); then re-run supabase/candidates/202612070400_parent_fee_invoices.sql (restores the earlier list_parent_fee_invoices).
begin;
create or replace function public.list_parent_fee_invoices()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'invoice_id', b.id, 'student_id', e.student_id, 'academy_id', b.academy_id, 'academy_name', a.name,
      'billing_month', to_char(b.billing_month, 'YYYY-MM-DD'), 'due_on', to_char(b.due_on, 'YYYY-MM-DD'), 'balance_paise', b.balance_paise,
      'amount_paise', b.amount_paise, 'paid_paise', b.paid_paise, 'credit_paise', b.credit_paise,
      'open_claim', exists (select 1 from public.fee_payment_claims c where c.invoice_id = b.id and c.status = 'said_paid'))
      order by b.billing_month, b.id)
    from public.fee_invoice_balances b
    join public.enrolments e on e.id = b.enrolment_id
    join public.academies a on a.id = b.academy_id
    where b.voided_at is null and b.balance_paise > 0
      and exists (select 1 from public.parent_coach_links l where l.student_id = e.student_id and l.academy_id = b.academy_id and l.active
        and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id))), '[]'::jsonb);
end $$;
revoke all on function public.list_parent_fee_invoices() from public, anon;
grant execute on function public.list_parent_fee_invoices() to authenticated;

create or replace function public.list_parent_fee_receipts()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(x.row order by x.recorded_at desc, x.pid desc) from (
    select p.recorded_at, p.id as pid, jsonb_build_object(
      'payment_id', p.id, 'invoice_id', i.id, 'student_id', e.student_id, 'academy_id', i.academy_id, 'academy_name', a.name,
      'billing_month', to_char(i.billing_month, 'YYYY-MM-DD'), 'amount_paise', p.amount_paise, 'method', p.method,
      'paid_on', to_char(p.paid_on, 'YYYY-MM-DD'), 'recorded_at', to_char(p.recorded_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')) as row
    from public.fee_payments p
    join public.fee_invoices i on i.id = p.invoice_id and i.academy_id = p.academy_id
    join public.enrolments e on e.id = i.enrolment_id
    join public.academies a on a.id = i.academy_id
    where p.mode = 'live' and i.voided_at is null
      and not exists (select 1 from public.fee_payment_reversals r where r.payment_id = p.id)
      and exists (select 1 from public.parent_coach_links l where l.student_id = e.student_id and l.academy_id = i.academy_id and l.active
        and l.parent_user_id = auth.uid() and coach_private.owns_family(l.family_id))
    order by p.recorded_at desc, p.id desc limit 200) x), '[]'::jsonb);
end $$;
revoke all on function public.list_parent_fee_receipts() from public, anon;
grant execute on function public.list_parent_fee_receipts() to authenticated;
notify pgrst, 'reload schema';
commit;
