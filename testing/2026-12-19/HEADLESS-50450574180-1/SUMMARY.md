# Hosted headless QA — HEADLESS-50450574180-1

- Completed: 2026-12-19, 11:27:24 IST
- Deployed URL: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Deployed commit: c4d3a95f2255f3272ff2eb23ad47ce1b61d8c0c7
- Harness commit: c4d3a95f2255f3272ff2eb23ad47ce1b61d8c0c7
- Canonical scenarios: 5350
- Features: 226
- Test-data rows: 3625
- Executed Playwright tests: 94
- Screenshots: 84
- Hosted legacy Playwright: 0 PASS, 0 FAIL, 0 FLAKY, 0 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 0
- Signup/recovery/resend requests: 8

## Screenshot coverage
- Canonical with actual linked screenshots: 14 / 5350
- Certified result with screenshot: 13
- Partial screenshot evidence: 1
- No verified screenshot: 5336
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 3230
- BLOCKED: 2107
- PASS: 7
- FAIL: 6

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
