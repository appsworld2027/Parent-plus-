# Hosted headless QA — WRITE-JOURNEYS-47688115112-1

- Completed: 2026-12-07, 01:14:14 IST
- Deployed URL: https://parent-plus-varcel-nvy0j7qkq-appsworld2027.vercel.app
- Deployed commit: c16fe2a012c405927d7738fc9475f93e98e85eca
- Harness commit: b380c026aaeb26db22f9322fa7c9021ac4742aec
- Canonical scenarios: 2974
- Features: 80
- Test-data rows: 3210
- Executed Playwright tests: 14
- Screenshots: 33
- Hosted legacy Playwright: 298 PASS, 157 FAIL, 0 FLAKY, 3 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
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
