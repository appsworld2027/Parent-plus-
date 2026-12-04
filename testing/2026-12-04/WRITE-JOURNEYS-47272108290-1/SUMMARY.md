# Hosted headless QA — WRITE-JOURNEYS-47272108290-1

- Completed: 2026-12-04, 11:13:49 IST
- Deployed URL: https://parent-plus-varcel-6l2txqkws-appsworld2027.vercel.app
- Deployed commit: 6e278d046c3a491041ae056aed1b1e4fba985dc4
- Harness commit: e1665af58a752ee2dace00599bf69b9e30bff4b4
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 13
- Screenshots: 33
- Password sign-in requests: 12
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 11 / 2358
- Certified result with screenshot: 11
- Partial screenshot evidence: 0
- No verified screenshot: 2347
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- PASS: 9
- NOT RUN: 2346
- FAIL: 2
- BLOCKED: 1

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
