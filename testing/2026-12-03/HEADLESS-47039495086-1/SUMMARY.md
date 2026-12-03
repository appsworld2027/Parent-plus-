# CORRECTION — 3 Dec 2026

**The deployed URL shown below is invalid and must not be used as evidence of a production test.** The report builder substituted the production alias `https://parent-plus-varcel.vercel.app/` as a default because no verified preview URL was available.

The preview-discovery step failed before Playwright started. This run executed **0 Playwright tests**, captured **0 screenshots**, sent **0 Auth mutation requests**, and recorded `deployed_commit=UNVERIFIED`. The report generator wrote the fallback URL as text; it did not navigate to it or send requests to it. No production test or production data mutation occurred.

Correct environment classification: **UNVERIFIED — approved preview gate blocked; no browser tests executed; no production URL visited.**

The report builder is being corrected in PR #130 to never substitute a production alias or older deployment when preview verification is missing.

---

# Hosted headless QA — HEADLESS-47039495086-1

- Completed: 2026-12-03, 10:41:36 IST
- Deployed URL: https://parent-plus-varcel.vercel.app/
- Deployed commit: UNVERIFIED
- Harness commit: f1b8fb24ed503f05ae046a0d092791b58e72c9b8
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
