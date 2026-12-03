# Hosted headless QA — HEADLESS-47044575540-1

- Completed: 2026-12-03, 11:12:58 IST
- Deployed URL: https://parent-plus-varcel.vercel.app/
- Deployed commit: UNVERIFIED
- Harness commit: 4147a385b0943b5c7381f8852717532261be3795
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 0
- Screenshots: 0
- Auth mutation requests: 0

## Scenario status counts
- BLOCKED: 1821
- NOT RUN: 537

## Limitations
- Automated deployment QA uses headless Chromium, not interactive Chrome.
- This run uses headless Chromium against the real hosted Vercel frontend, not the user’s interactive Chrome tab.
- Only public Coach/Parent entry screens and client-side validation are in scope; authenticated Coach/Parent journeys remain blocked.
- No real Auth mutations were sent and no Supabase rows were changed.

Report: index.html
