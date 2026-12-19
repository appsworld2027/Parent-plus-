# Hosted headless QA — HEADLESS-2026-12-03-46960220351

- Completed: 2026-12-03, 01:41:38 IST
- Deployed URL: https://parent-plus-varcel.vercel.app/
- Deployed commit: 301c3989cb9c5ccfa060766de6f3ecf4caf57625
- Harness commit: 063d8e96e5b91a902b5312fb4d6fdcd79db1d933
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 16
- Screenshots: 54
- Auth mutation requests: 0

## Scenario status counts
- BLOCKED: 1814
- NOT RUN: 533
- PASS: 10
- FAIL: 1

## Limitations
- BrowserPair Chrome task could not start because the account monthly task-credit limit was reached.
- This run uses headless Chromium against the real hosted Vercel frontend, not the user’s interactive Chrome tab.
- Only public Coach/Parent entry screens and client-side validation are in scope; authenticated Coach/Parent journeys remain blocked.
- No real Auth mutations were sent and no Supabase rows were changed.

Report: index.html
