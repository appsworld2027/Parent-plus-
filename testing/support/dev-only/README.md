# DEV-only QA fixture lifecycle

This folder contains operational helpers used only by the Parent Plus automated QA runner.

## Scope and safety

- Target project: `parentplus-dev` — `zcgcnycnanqkbdlwojln`.
- Never apply these helpers to production.
- The cleanup function is callable only by the Supabase `service_role`.
- Cleanup requires run-owned account IDs whose Auth emails use `qa-coach-*@example.test`, `qa-parent-*@example.test`, or `qa-staff-*@example.test`.
- Academy and family records must be owned by the matching run-owned account and have a `QA-` name prefix.
- The function removes only rows connected to the supplied academy/family IDs, plus the supplied QA profile rows. It does not delete Auth users.
- The CI runner calls cleanup first, verifies cleanup, then deletes the same run-owned Auth users through Supabase Auth Admin.
- No real email, WhatsApp message, payment, or parent notification is sent.

## Installation

Apply `qa_cleanup_parent_plus_run.sql` only to `parentplus-dev` using the Supabase migration/admin channel. Do not move it into `supabase/migrations` or include it in production releases. The GitHub workflow must verify the project URL and preview deployment before using it.

## Function

`public.qa_cleanup_parent_plus_run(p_academy, p_family, p_coach, p_parent, p_staff)`

The function breaks the parent-link/request circular reference, removes private invitation rows and dependent feature data in dependency order, deletes the academy/family and profile rows, and returns the IDs it handled. The Auth users are deleted separately after this function succeeds.
