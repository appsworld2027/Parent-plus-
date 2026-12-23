-- Coach Plus V6 copy admin, fixes from the independent review of PR #725 (23 Dec 2026). Needs 202612231100_copy_admin.sql. Additive; safe to run again.
--   S1  a placeholder name is a plain word (letters, digits, underscore), so it can never carry markup to another founder's Admin page
--   S2  a stale save answers P0409: the hosted server retried the old code for about 125 seconds (QA-DEF-6323). Same loop as 202612170110_stale_state_sqlstate.sql;
--       it finds nothing after the corrected 202612231100. CREATE OR REPLACE keeps owner, grants, security mode and search_path.
-- ORDER for a fresh run: 202612231000, 202612231100, 202612231110, 202612231120. After running any of them again, run the later ones again too.
-- APPLIED to parentplus-dev 23 Dec 2026 as v6_copy_admin_fixes (hosted migration 202612231110).
-- ROLLBACK: alter table public.library_copy drop constraint library_copy_vars_plain;  (keep P0409)
begin;
alter table public.library_copy drop constraint if exists library_copy_vars_plain;
alter table public.library_copy add constraint library_copy_vars_plain check (array_to_string(vars, ',', '?') ~ '^([A-Za-z0-9_]{1,30}(,[A-Za-z0-9_]{1,30})*)?$');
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
