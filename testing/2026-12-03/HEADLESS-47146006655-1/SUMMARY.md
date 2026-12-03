# Hosted headless QA — HEADLESS-47146006655-1

- Completed: 2026-12-03, 21:38:41 IST
- Deployed URL: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Deployed commit: c38c2e74be1e88c0fa7c16579037942036c5e5d4
- Harness commit: c38c2e74be1e88c0fa7c16579037942036c5e5d4
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 16
- Screenshots: 57
- Password sign-in requests: 0
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 14 / 2358
- Certified result with screenshot: 10
- Partial screenshot evidence: 4
- No verified screenshot: 2344
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- BLOCKED: 1815
- NOT RUN: 533
- PASS: 10

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
