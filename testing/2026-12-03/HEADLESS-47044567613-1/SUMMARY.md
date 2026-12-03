# Hosted headless QA — HEADLESS-47044567613-1

- Completed: 2026-12-03, 11:12:53 IST
- Deployed URL: https://parent-plus-varcel.vercel.app/
- Deployed commit: UNVERIFIED
- Harness commit: edf1017119bac01cfeb5636d0f8ca6f9e36c0069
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
