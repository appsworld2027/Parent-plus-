# Hosted headless QA — WRITE-JOURNEYS-47817538354-1

- Completed: 2026-12-07, 18:35:49 IST
- Deployed URL: https://parent-plus-varcel-gnpvagsf3-appsworld2027.vercel.app
- Deployed commit: c29fc28fb8a8669dca193f122b435e29a0d89784
- Harness commit: dc526486bcd885403b962bc1b4bd7d4b623bb58e
- Canonical scenarios: 3695
- Features: 86
- Test-data rows: 3625
- Executed Playwright tests: 31
- Screenshots: 65
- Hosted legacy Playwright: 559 PASS, 110 FAIL, 0 FLAKY, 3 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 28
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 10 / 3695
- Certified result with screenshot: 10
- Partial screenshot evidence: 0
- No verified screenshot: 3685
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 3682
- PASS: 8
- BLOCKED: 3
- FAIL: 2

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
