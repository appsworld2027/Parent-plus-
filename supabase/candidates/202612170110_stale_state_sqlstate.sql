-- CANDIDATE (QA-DEF-6323, 17 Dec 2026). ADDITIVE. NOT APPLIED to any hosted project: P125 applies on parentplus-dev only (C2/C8), after a checkpoint.
-- Problem: PostgREST retries SQLSTATE 40001 (serialization_failure), so create_fee_invoice 'Fee changed' and confirm_upi_claim / record_manual_fee_payment
-- 'Balance changed' (and every other stale-state guard) hung about 125 s and ended as HTTP 504 instead of showing their message.
-- Fix: every function in schemas public and coach_private (the workspace candidates' wrappers' callees) whose body raises 40001 is re-created with the same signature, language, SECURITY mode, search_path and body, raising P0409
-- instead (CREATE OR REPLACE keeps owner and grants). PostgREST answers P0409 as an ordinary 400 with its code and message; the app maps P0409 back to 40001
-- (src/auth/requestBudget.ts) so every existing screen message keeps working. Idempotent: a second run finds nothing to change.
-- Safety: the only text changed is the literal 40001 (every 40001 in supabase/ is an errcode raise, checked by grep); owner, ACL, SECURITY mode and search_path are kept by CREATE OR REPLACE
-- (tests/stale-state-sqlstate-database.test.ts compares them before and after for every changed function). ORDER: only functions that exist when this runs are changed; re-run it after applying any later candidate that raises 40001.
-- Read back after apply: select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','coach_private') and p.prosrc like '%40001%';  (expect 0 rows)
-- ROLLBACK: re-run each function's earlier definition from its candidate file (they still say 40001); or run this block with the two literals swapped.
begin;
do $$
declare f record; def text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname in ('public','coach_private') and p.prokind = 'f' and p.prosrc like '%40001%' loop
    def := pg_get_functiondef(f.oid);
    execute replace(def, '40001', 'P0409');
  end loop;
end $$;
commit;
