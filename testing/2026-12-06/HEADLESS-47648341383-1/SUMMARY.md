# Hosted headless QA — HEADLESS-47648341383-1

- Completed: 2026-12-06, 17:55:28 IST
- Deployed URL: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Deployed commit: 7d3ceca8f8b3612c3b7d4850247d001a00d42496
- Harness commit: 7d3ceca8f8b3612c3b7d4850247d001a00d42496
- Canonical scenarios: 3695
- Features: 86
- Test-data rows: 3625
- Executed Playwright tests: 104
- Screenshots: 101
- Hosted legacy Playwright: 0 PASS, 0 FAIL, 0 FLAKY, 0 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 0
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 14 / 3695
- Certified result with screenshot: 10
- Partial screenshot evidence: 4
- No verified screenshot: 3681
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 1604
- BLOCKED: 2081
- PASS: 10

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
