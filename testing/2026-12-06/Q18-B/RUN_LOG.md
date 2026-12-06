# Q20 lane B run log: Coach V5-V8 (6 Dec 2026)

Session: `Claude QA | Q20 | Coach V5-V8`, helper of Q18. Reports to Q18 only.

## Branch record
- Branch: `qa/q18-lane-b`
- Immediate parent: `ccr-864109a0-wy4gpp` (Q18 integration branch, PRs into `MM/development`)
- Starting SHA: `3b24000a`
- Purpose: lane B hands-on and browserless QA of Coach V5-V8 rows (1,644 rows of LANE_ROWS.csv lane=B)
- Intended destination: merge into `ccr-864109a0-wy4gpp` by Q18

## Target
- Product commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1` (MM/development tip). Branch differs from it only in testing/ files (checked `git diff --stat 605aba0f HEAD`), so local vitest runs exercise the product code of that commit.
- Preview READY `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`: https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app
- Backend: Supabase Dev `parentplus-dev` (config/public-client.json). Production not touched.
- Browser: Playwright headless Chrome `/usr/bin/google-chrome --no-sandbox`, sizes 390x844 and 1280x800. Scripts in `scripts/`.

## Permissions (README 3)
Used: preview read, sign-up of own fictional accounts through the app, app-level writes with those accounts on parentplus-dev. Not available: `SUPABASE_DEV_QA_SECRET_KEY` (GitHub secret, not in sandbox), so cleanup is app-level only. Nothing asked of the founder.

## Accounts (fictional, run id q20r1)
- Coach owner `qa-q20-r1-coach@example.test` (academy `QA-q20r1-Academy`), signed up through the app 03:36 UTC; no email confirmation needed (DEBT-21).

## Timeline
