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
