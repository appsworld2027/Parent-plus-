-- CANDIDATE (QA-DEF-2001, P117, 7 Dec 2026). Apply AFTER 202612051400_money_v5.sql. Additive (one new function); validated on a disposable database only. NOT applied.
-- Why: the parent app had no way to list a child's open invoices, so the UPI link and "I have paid" (S-29 parent leg) were unreachable.
--   fee_invoices stays owner-only under RLS; this read-only function returns just what the parent pay card needs.
-- Rules: only invoices of children the caller is ACTIVELY linked to (same test as coach_private.parent_linked_to_invoice);
--   voided and fully paid invoices are left out; no child name, batch name or payment history; signed out is refused.
--   Paying stays with get_fee_payment_target + claim_fee_paid (a claim only; the coach confirms; no money moves in the app).
-- ROLLBACK: drop function if exists public.list_parent_fee_invoices();
create or replace function public.list_parent_fee_invoices()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'invoice_id', b.id, 'student_id', e.student_id, 'academy_id', b.academy_id, 'academy_name', a.name,
      'billing_month', to_char(b.billing_month, 'YYYY-MM-DD'), 'due_on', to_char(b.due_on, 'YYYY-MM-DD'), 'balance_paise', b.balance_paise,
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
notify pgrst, 'reload schema';
