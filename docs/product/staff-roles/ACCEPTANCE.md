# Feature Contract (DRAFT, not built): Coach Plus G7 — staff and roles

AI-drafted 30 Nov 2026 under founder direction; not separately approved. Trace step "Staff and roles" (REQUIREMENTS C2, F04, F27). Status: **NOT BUILT**. This file records why and the recommended path, so the next session does not rediscover it.

## Finding (evidence)
- The staff lifecycle exists only as private candidates `202611170015..020` under `supabase/candidates/` (workspace_memberships, role grants, invites, staff offers). They define NO public function and NO client grant ("No public RPC/grants" in 018), and the README says scoped API/storage conversion and the onboarding/picker remain.
- Every application table today is guarded by `coach_private.owns_academy(academy)` (owner only). Letting an assistant in means replacing that one helper with a role-aware check across ~25 tables and ~40 functions, and re-proving family/academy isolation. That is an access-control rewrite, not a feature slice.

## Options and recommendation (reversible)
| Option | What it gives | Risk |
|---|---|---|
| A. Apply 015-020 to parentplus-dev and wire public RPCs now | Real invites and roles | High: changes isolation for the whole app on the shared dev database the preview uses |
| B. Recommended: keep owner-only access; validate 015-021 on a disposable database first (existing `tests/workspace-*.test.ts`), then ship staff in three steps: (1) read-only "assistant" role limited to attendance marking for assigned batches, (2) invites by link, (3) role editing and revocation | Each step independently testable and reversible | Medium; needs a full isolation regression per step |
| C. Staff list with names and roles but no login | Cosmetic only; does not close the prototype step | Low, but misleading |

## Criteria (for step 1 of option B, to be mapped to tests before building)
ST-R1 an assistant sees and marks attendance only for batches assigned to them; ST-R2 an assistant cannot read fees, parent messages, support cases or other batches; ST-R3 the owner can remove an assistant and access ends on the next request; ST-R4 every grant and revoke is logged and the log cannot be edited; ST-R5 a parent, another academy's coach or anon can never obtain a role; ST-R6 failure and expiry fail closed.
Not run / not built: everything above. Disposable-database validation status is recorded in the G7 checkpoint section of `docs/product/checkpoints/2026-11-30-g8-support-cases.md`.
