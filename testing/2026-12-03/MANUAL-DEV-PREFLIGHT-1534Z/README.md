# DEV browser preflight and trace diagnosis — 3 December 2026 (IST)

## Latest live check
- Browser: Chrome, actual hosted page, no mocked response used in this manual check.
- Branch: MM/development; immutable preview: https://parent-plus-varcel-j0uxj1vma-appsworld2027.vercel.app/
- Deployment: dpl_6ZeF6xLfnHeqaaF8PUfBqsGzPsGY; commit: 038033d3ce7c9f6ac35d3e2f9dec31b69b3ae7f8.
- Verified by Vercel: READY, non-production. Production alias parent-plus-varcel.vercel.app was explicitly excluded.
- Coach sign-in: page displayed Welcome back, email/password inputs and navigation. Screenshot captured in chat browser session.
- Coach signup: form displayed email, password, confirmation, and email verification guidance. Screenshot captured in chat browser session.
- Parent signup: independent Parent Plus family workspace signup form displayed. Screenshot captured in chat browser session.
- No account submission, real email or payment. No DB writes. Signed-out smoke observations only; no authentication or canonical scenario certification. The live browser screenshots are visible in the chat tool session, not archived as local files by this manual checkpoint.

## Actual signed-out functional validation
- Canonical ID: `login-signin-verification-X-005` (SI-05, P0).
- Entered fictional email `qa-negative-test@example.test`, left password empty, and clicked Sign in.
- Expected M02: Enter your password. Observed both inline and notification message `Enter your password.` The app stayed on the sign-in screen.
- Manual observation: PASS. Current browser screenshot captured in chat, not exported to this dated folder; therefore formal screenshot-linked headless certification remains outstanding. No credentials were provided, no account created, and source validation returns before Auth requests.

- Canonical ID `login-signup-password-rules-X-011` (SU-11): filled both password fields with an unregistered fictional string, verified Show password revealed both fields and Hide password obscured them again. Both states were captured in chat screenshots. Partial evidence only: clipboard paste, autofill, and password-manager integration were not tested. No account creation was submitted.

## Historical supplied trace
Legacy test TILE-03, e2e/coach-v3-topbar-today.spec.ts:83. The attached screenshot is the final real trace frame from the founder-supplied Playwright trace, not a newly executed hosted test. The trace used fictional mocked transport, and the deployed SHA could not be recovered from the trace alone.
- Expected: 0 attended (0 late) · 1 absent · 0 excused · 1 class.
- Observed: 0 attended (0 late) · 1 absent · 0 excused · 2 classes.
- Result: failed assertion in original trace; root cause is consistent with an extra preloaded Today class in fixture. PR #141 adjusts fixture, preserving expectation; rerun required.
- [Original failure frame](TILE-03--historical-failure-1.jpg)

## Recovery
PR #141: https://github.com/appsworld2027/Parent-plus-/pull/141
- Verified actual DEV columns using information_schema, corrected attendance, invoice and fee reversal report IDs.
- Also added independent-role prerequisite failure reporting and screenshots, redacted invitation fields, and prioritized real DEV runs before complementary suites.
- Contract-lock and full validation must succeed before merging. Once merged, confirm a fresh immutable preview and create the one-time run request under the founder-approved scope before authenticated writes.
- Dated automated screenshot/CSV/Excel report follows only after workflow execution. This checkpoint does not claim a complete test pack run.


## Authenticated write run checkpoint (3 December, 21:23 IST)
- PR #141 merged after all five pre-merge engineering checks succeeded. Exact deployed SHA: `73d9547e0c3b6055b98e82578775ed13cc324207`; immutable DEV preview: https://parent-plus-varcel-poto58974-appsworld2027.vercel.app/ (deployment `dpl_2eWG8z1cy6hPb5FgM5HvSuHEBXRg`).
- One-time founder-approved run: https://github.com/appsworld2027/Parent-plus-/actions/runs/47142522956. Gate verified DEV backend and immutable deployment; only run-owned fictional identities were used. No production mutations.
- Direct browser log observation: 13 tests, 2 passed (Coach and Parent sign-in/onboarding), 2 executed failures (Coach academy creation and Parent family/child/reminder), 9 blocked by incomplete fixture prerequisites. One supplemental staff test is included in the 13. Academy was actually created and INR/IST checked; the browser guard failed the case due to an unapproved DEV request, not an unproven product defect. Parent family and child writes were confirmed via read-only aggregate checks; the exact Parent failure awaits archived diagnostics. Screenshots were taken by Playwright, but this checkpoint does not certify unpublished screenshot paths.
- Cleanup step failed before its database cleanup due to a JavaScript variable-shadowing error: Cannot access 'sessions' before initialization. Read-only DEV query confirmed three run-owned fictional Auth users, one academy, one family and one child created for the exact run. Retain failed-run fixtures pending scoped recovery; no second authenticated write run until recovery is verified. No real identity, real email delivery or payment.
- QA harness-only correction landed in MM/development: `7c3c8a47796a346fd80c911e84c554162ff99d4c`, renaming the captured Auth session variable. Runtime correction has not yet been proven. No new one-time authorization trigger was added.
- Next: collect the exact blocked write-path diagnostics and actual screenshots from the dated report; verify any proposed RPC/table allowance against the application and DEV schema, then recover the exact run-owned fixtures using the restricted cleanup process before any rerun. Do not expand the write scope or weaken the gate.

## Final evidence and safe recovery (3 December 2026, IST)
- Archived actual authenticated test run: [WRITE-JOURNEYS-47142522956-1](../WRITE-JOURNEYS-47142522956-1). Canonical counts: 2 PASS, 2 FAIL, 8 BLOCKED, 2,346 NOT RUN. Ten canonical-linked browser screenshots across four executed scenarios. One supplemental staff test was prerequisite-blocked. Separate mocked hosted suite: 446 PASS, 9 FAIL, 3 SKIP out of 458; legacy TILE-03 is not among failures. Browserless checks: 2,155/2,155 PASS.
- Both attempted workspace creation test bodies passed; their afterEach safety checks failed on five request paths recorded in archived diagnostics. Verified all five are STABLE, SELECT-only role-scoped functions in parentplus-dev: get_coach_feedback_reactions, list_message_inbox, get_parent_today_signals, get_parent_announcements, get_parent_teaching_paths. Allowlisted only these exact endpoints in commit `2bb8d28c4c3feb90a6a1722109c535e5daeaca5b`; rerun required to certify the corrected journeys.
- Excel exporter failed on ANSI terminal control characters in error diagnostics. Code correction `3bcfca552cc71e1e5b17cb78d3dfaeaa910248e7` sanitizes display-only control codes while preserving raw evidence. Restored exact archived 2,358 scenario outcomes and 50 screenshot references in [TEST-RESULTS.xlsx](../WRITE-JOURNEYS-47142522956-1/TEST-RESULTS.xlsx), verified row counts and ZIP integrity. Archived workbook SHA matches the generated binary.
- Recovery-only workflow `c38c2e74be1e88c0fa7c16579037942036c5e5d4` used exact prior fictional identities and the existing restricted cleanup script. [Recovery job](https://github.com/appsworld2027/Parent-plus-/actions/runs/47146006659) succeeded. [RECOVERY-SUMMARY.json](../WRITE-JOURNEYS-47142522956-1/RECOVERY-SUMMARY.json): cleanup RPC PASS, residual row checks PASS, global session revocation PASS for all three roles, Auth deletion PASS. Independent read-only DEV query confirmed zero remaining exact run-owned users, sessions, academies, families, children and reminders. Original failed report is retained unchanged. No production mutations, emails or real payments.
- Next: verify engineering checks and immutable Vercel deployment for the corrected harness, then run authenticated journeys against parentplus-dev under the founder-approved isolated fixture scope; certify only exact passed scenario IDs after evidence and cleanup. The nine distinct mocked-backend failures remain separate unresolved findings (fees selector ambiguity, preview-only foundation cases, Parent attendance visibility and Parent connection expectation).

## Corrected deployment handover (3 December 2026, IST)
- Exact corrected MM/development SHA: `c38c2e74be1e88c0fa7c16579037942036c5e5d4`. Vercel immutable non-production preview: https://parent-plus-varcel-5tytlqz2h-appsworld2027.vercel.app/ (deployment `dpl_DNDFPGeidKdyJ9J9K9uxk9xDBUJ8`). Vercel API READY with matching GitHub commit status success.
- Full engineering validation: https://github.com/appsworld2027/Parent-plus-/actions/runs/47146006763 was active at the handover. Corrected hosted authentication proof: https://github.com/appsworld2027/Parent-plus-/actions/runs/47146006598; setup/provisioning proof passed and real browser step was active. Separate signed-out hosted UI run: https://github.com/appsworld2027/Parent-plus-/actions/runs/47146006655.
- No second full authenticated write request was initiated while the latest full validation gate remained pending. Resume from these exact run IDs and only launch new isolated write journeys after validation; do not reuse recovered fixtures. Original real-run PASS/FAIL results remain valid historical evidence and are not upgraded based on harness fixes alone.

- Corrected deployment actual Auth lifecycle and Coach/Parent hosted browser sign-in subsequently completed PASS (both jobs), including exact preview/deployed-SHA/DEV backend gate and uploaded [browser evidence artifact](https://github.com/appsworld2027/Parent-plus-/actions/runs/47146006598/artifacts/15748290194). Full engineering validation and hosted headless UI report were still active at this checkpoint; no second write-enabled journey run had been started.
