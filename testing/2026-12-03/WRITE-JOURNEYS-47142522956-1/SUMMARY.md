# Hosted headless QA — WRITE-JOURNEYS-47142522956-1

- Completed: 2026-12-03, 21:26:05 IST
- Deployed URL: https://parent-plus-varcel-poto58974-appsworld2027.vercel.app
- Deployed commit: 73d9547e0c3b6055b98e82578775ed13cc324207
- Harness commit: 862eefe6a26f6bc6588418a93fcc52be48a8ec5a
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 13
- Screenshots: 10
- Password sign-in requests: 4
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 4 / 2358
- Certified result with screenshot: 4
- Partial screenshot evidence: 0
- No verified screenshot: 2354
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- PASS: 2
- FAIL: 2
- NOT RUN: 2346
- BLOCKED: 8

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
