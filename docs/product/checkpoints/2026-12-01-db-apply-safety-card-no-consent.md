# Hosted change record: 202612010062 safety card without parent-agreement tick (1 Dec 2026)
Written BEFORE applying. Target: parentplus-dev only. Source: supabase/candidates/202612010062_safety_card_no_consent.sql (PR #103; independent review: APPROVE WITH FIXES, fixes applied at 758565e). Founder decision K5 (1 Dec): drop the parent-agreement tick for now.
Pre-checks (read-only, hosted): student_safety_cards holds 0 rows; check student_safety_cards_consent_recorded_check ('CHECK (consent_recorded)') exists; save_student_safety_card has the 4-argument signature with no default.
Change: drop the check on consent_recorded only (found by column, not by name); set column default false; create or replace save_student_safety_card keeping the same 4-argument signature (consent now optional with default null and ignored; new rows store false; existing rows untouched). Grants re-issued (revoke public/anon, grant authenticated). No row is changed.
Order: apply BEFORE the new client ships (new client sends 3 args; the old hosted function would refuse). Roll-forward only.
Rollback: see the notes at the end of the SQL file (only if K5 is reversed and no no-agreement cards exist).
Results: see the section below (filled after apply).

## Applied and verified (1 Dec 2026)
Migration `safety_card_no_consent_202612010062` returned success. Read-back: the consent_recorded check is gone (0 left), column default is false, the function keeps the 4-argument signature with `consent boolean DEFAULT NULL`, is SECURITY DEFINER with an empty search_path, anon and public cannot execute, authenticated can. 0 cards existed, so no row changed. NOT RUN: a hosted save with a real owner login (disposable PGlite SC-02b/c/e cover 3-argument, named-argument, old 4-argument and old-row cases).
