# Hosted change record: 202612010071 fee invoice disputes (1 Dec 2026)
Written BEFORE applying. Target: parentplus-dev only. Source: supabase/candidates/202612010071_fee_invoice_disputes.sql (PR #108 merged 559b48e; independent review: SQL fine, 2 of 5 mutations targeted it and were killed).
Pre-checks (read-only, hosted): fee_invoices exists with voided_at and academy_id (2 invoices, fictional); fee_invoice_disputes and set_fee_invoice_dispute do not exist.
Change: new table public.fee_invoice_disputes (RLS, owner-read policy, no client writes), index, function set_fee_invoice_dispute (SECURITY DEFINER, empty search_path, owner only, voided invoices refused, never changes invoices or balances), grants (revoke public/anon, grant authenticated), `notify pgrst, 'reload schema'`. Additive; no existing object altered.
Rollback: drop function public.set_fee_invoice_dispute(uuid,uuid,text,text); drop table public.fee_invoice_disputes (loses dispute notes only; the client treats a missing table as 'not available yet').
Results: see the section below (filled after apply).
