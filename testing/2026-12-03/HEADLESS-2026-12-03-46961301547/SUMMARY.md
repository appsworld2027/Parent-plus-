# Hosted headless QA — HEADLESS-2026-12-03-46961301547

- Completed: 2026-12-03, 01:46:29 IST
- Deployed URL: https://parent-plus-varcel.vercel.app/
- Deployed commit: 301c3989cb9c5ccfa060766de6f3ecf4caf57625
- Harness commit: 5822f3a776130f7af1417cd050885a69c2edf8cd
- Canonical scenarios: 2358
- Features: 55
- Test-data rows: 2750
- Executed Playwright tests: 16
- Screenshots: 57
- Auth mutation requests: 0

## Scenario status counts
- BLOCKED: 1815
- NOT RUN: 533
- PASS: 10

## Limitations
- BrowserPair Chrome task could not start because the account monthly task-credit limit was reached.
- This run uses headless Chromium against the real hosted Vercel frontend, not the user’s interactive Chrome tab.
- Only public Coach/Parent entry screens and client-side validation are in scope; authenticated Coach/Parent journeys remain blocked.
- No real Auth mutations were sent and no Supabase rows were changed.

Report: index.html
