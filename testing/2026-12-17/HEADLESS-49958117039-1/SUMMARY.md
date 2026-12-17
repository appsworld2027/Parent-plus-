# Hosted headless QA — HEADLESS-49958117039-1

- Completed: 2026-12-17, 07:59:29 IST
- Deployed URL: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Deployed commit: 3f7691140eaf6f47c243ff05f7509a7d4db80a90
- Harness commit: 3f7691140eaf6f47c243ff05f7509a7d4db80a90
- Canonical scenarios: 3695
- Features: 86
- Test-data rows: 3625
- Executed Playwright tests: 94
- Screenshots: 94
- Hosted legacy Playwright: 0 PASS, 0 FAIL, 0 FLAKY, 0 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 0
- Signup/recovery/resend requests: 4

## Screenshot coverage
- Canonical with actual linked screenshots: 14 / 3695
- Certified result with screenshot: 11
- Partial screenshot evidence: 3
- No verified screenshot: 3681
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 1604
- BLOCKED: 2080
- PASS: 8
- FAIL: 3

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
