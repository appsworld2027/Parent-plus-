# Hosted headless QA — WRITE-JOURNEYS-47766887574-1

- Completed: 2026-12-07, 13:36:20 IST
- Deployed URL: https://parent-plus-varcel-1okqneqan-appsworld2027.vercel.app
- Deployed commit: 1a5e63575663a21fe73b543a9265c8b9fe020353
- Harness commit: 4555baf261f8042973184164a0f9902ad27f5259
- Canonical scenarios: 3695
- Features: 86
- Test-data rows: 3625
- Executed Playwright tests: 31
- Screenshots: 80
- Hosted legacy Playwright: 457 PASS, 210 FAIL, 0 FLAKY, 3 SKIP
- Hosted Playwright evidence: HOSTED-PLAYWRIGHT-SUMMARY.md, HOSTED-PLAYWRIGHT-RESULTS.csv, HOSTED-PLAYWRIGHT-FAILURES.csv
- Password sign-in requests: 33
- Signup/recovery/resend requests: 0

## Screenshot coverage
- Canonical with actual linked screenshots: 12 / 3695
- Certified result with screenshot: 12
- Partial screenshot evidence: 0
- No verified screenshot: 3683
- See SCREENSHOT-COVERAGE.csv and SCREENSHOT-AUDIT.md

## Scenario status counts
- NOT RUN: 3682
- PASS: 11
- BLOCKED: 1
- FAIL: 1

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- Write-enabled journeys use the immutable Vercel deployment URL for the exact MM/development commit; the separate read-only workflow may use its verified branch alias.
- Browser sign-in uses run-owned, pre-confirmed fictional Auth users; no signup, recovery or resend email is requested.
- Application writes are restricted to run-scoped synthetic records in parentplus-dev and are cleaned up with residual-row, session-revocation and Auth-deletion checks.
- No real messages or payments are sent; no production data is used.

Report: index.html
