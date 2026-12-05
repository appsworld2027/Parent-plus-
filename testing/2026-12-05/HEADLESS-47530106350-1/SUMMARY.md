# Hosted headless QA — HEADLESS-47530106350-1

- Completed: 2026-12-05, 19:55:36 IST
- Deployed URL: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Deployed commit: caf329270f25c77017a1aaefa5944aa64fba4038
- Harness commit: caf329270f25c77017a1aaefa5944aa64fba4038
- Canonical scenarios: 3090
- Features: 85
- Test-data rows: 3326
- Executed Playwright tests: 16
- Screenshots: 57
- Hosted legacy Playwright: 0 PASS, 0 FAIL, 0 FLAKY, 0 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 0
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 14 / 3090
- Certified result with screenshot: 10
- Partial screenshot evidence: 4
- No verified screenshot: 3076
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 1241
- BLOCKED: 1839
- PASS: 10

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
