# Hosted QA report correction

- Original run: `HEADLESS-47039495086-1`
- Harness commit: `f1b8fb24ed503f05ae046a0d092791b58e72c9b8`
- Correct status: **UNVERIFIED — preview gate blocked before browser launch**
- Playwright tests: 0
- Screenshots: 0
- Auth mutation requests: 0
- Supabase row writes: 0

The original `SUMMARY.md` displayed `https://parent-plus-varcel.vercel.app/` because the report generator used that production alias as a default when `QA_DEPLOYMENT_URL` was empty. This was a text-only fallback in report generation. The wait-for-preview step failed before the browser test step; the report generator did not navigate to the URL or send requests to it. No production testing occurred.

The deployed commit remains `UNVERIFIED`. Do not use the original URL field as deployment evidence. The correct environment classification is **UNVERIFIED**.

PR #130 removes the production fallback and marks all scenarios BLOCKED when the approved preview URL and exact commit cannot be verified.
