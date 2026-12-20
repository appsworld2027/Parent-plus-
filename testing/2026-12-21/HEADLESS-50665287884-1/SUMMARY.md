# Hosted headless QA — HEADLESS-50665287884-1

- Completed: 2026-12-21, 00:29:03 IST
- Deployed URL: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Deployed commit: cd647e2773e46d7afd072194d69dc9061ce6e131
- Harness commit: cd647e2773e46d7afd072194d69dc9061ce6e131
- Canonical scenarios: 5374
- Features: 235
- Test-data rows: 3625
- Executed Playwright tests: 94
- Screenshots: 84
- Hosted legacy Playwright: 0 PASS, 0 FAIL, 0 FLAKY, 0 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 0
- Signup/recovery/resend requests: 8

## Screenshot coverage
- Canonical with actual linked screenshots: 14 / 5374
- Certified result with screenshot: 14
- Partial screenshot evidence: 0
- No verified screenshot: 5360
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 3254
- BLOCKED: 2106
- PASS: 7
- FAIL: 7

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
