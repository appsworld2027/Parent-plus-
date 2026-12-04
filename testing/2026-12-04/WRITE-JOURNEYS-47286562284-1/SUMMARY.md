# Hosted headless QA — WRITE-JOURNEYS-47286562284-1

- Completed: 2026-12-04, 12:46:34 IST
- Deployed URL: https://parent-plus-varcel-kc6rb01jo-appsworld2027.vercel.app
- Deployed commit: 05027c36d051d1cb703365cd2f536fca3b79e1f9
- Harness commit: 707ab5dae83d72c04ae79f4fe53a277d0ede919d
- Canonical scenarios: 2974
- Features: 80
- Test-data rows: 3210
- Executed Playwright tests: 14
- Screenshots: 33
- Password sign-in requests: 12
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 11 / 2974
- Certified result with screenshot: 11
- Partial screenshot evidence: 0
- No verified screenshot: 2963
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 2961
- PASS: 9
- FAIL: 2
- BLOCKED: 2

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
