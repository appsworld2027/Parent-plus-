# Isolated foundation candidates

`workspace_account_eligibility.sql` is the retired standalone prototype, retained as a compatibility check. Apply the isolated F1/F2 candidates first in disposable tests; this file now asserts the canonical F2 helper is present and never creates/replaces it. This prevents branch integration from restoring the older weaker eligibility rule. `tests/workspace-account-eligibility.test.ts` exercises the canonical helper with synthetic Auth rows and verifies replay cannot downgrade it. There is no public API, live ledger entry or production activation. Do not run this file on a live project.

These files are not production migrations or owner dashboard scripts. Do not run them on the live Supabase project.

202611170015_workspace_foundation.sql is the F1 structural candidate. Tests apply the existing001–014 migrations to disposable PostgreSQL, seed fictional data and apply the candidate twice. It adds private RLS-protected tables/mappings, with no public APIs or production015 ledger marker, and retains existing application authorisation and academy owner uniqueness. Existing owners get staged management membership only; no Coach profile or historical teacher is inferred.

202611170016_workspace_authorization.sql adds an isolated F2 permission kernel and owner-only membership/assignment revocation functions. It applies after F1, enables no public API or client execution/table grants, and keeps the production migration ledger unchanged. It is tested in disposable PGlite and independent real PostgreSQL sessions. [Kernel QA](../../docs/archive/records/qa/WORKSPACE_AUTHORIZATION_QA.md) documents account/assignment/history rules, lock protocol and the remaining coverage.

202611170017_workspace_roster.sql adds private workspace-authorized student/contact/enrolment, batch and class transactions, version/receipt conflict handling, a protected management profile read and minimum class-roster projection. [Roster QA](../../docs/archive/records/qa/WORKSPACE_ROSTER_QA.md) documents roles, retry semantics, locks, tests and activation limits. It enables no public API or client/service grants. Legacy writes do not maintain its versions; mixed-client activation is prohibited until the compatibility conversion is complete.

All candidates deliberately live outside supabase/migrations. Complete scoped API/storage conversion, provider integration in real Supabase staging, onboarding/picker, migration compatibility and production activation remain. A tested private transaction layer does not make the live app membership-authorised.

See [implementation contract](../../docs/engineering/architecture/MULTI_WORKSPACE_FOUNDATION.md) and [release gates](../../docs/quality/MULTI_WORKSPACE_VALIDATION.md). The actual owner-installed production schema remains001–014.
