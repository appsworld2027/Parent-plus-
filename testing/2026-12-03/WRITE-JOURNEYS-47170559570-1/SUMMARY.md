# Hosted headless QA — WRITE-JOURNEYS-47170559570-1

- Completed: 2026-12-03, 23:48:47 IST
- Deployed URL: https://parent-plus-varcel-mwjglktts-appsworld2027.vercel.app
- Deployed commit: 4aab30abb4ec76e60bd6d010c10c67c676dbf0e6
- Harness commit: a0ae568e0e90d8dbd2af7f3ea74a702a800d47d9
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 13
- Screenshots: 22
- Password sign-in requests: 8
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 8 / 2358
- Certified result with screenshot: 8
- Partial screenshot evidence: 0
- No verified screenshot: 2350
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- PASS: 5
- NOT RUN: 2346
- FAIL: 3
- BLOCKED: 4

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
