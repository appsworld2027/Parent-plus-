# Same-commit authenticated browser proof (separate workflow)

- [GitHub Actions run 47075597340, attempt 1](https://github.com/appsworld2027/Parent-plus-/actions/runs/47075597340/attempts/1)
- Exact deployed SHA: `a78d5c3089332533650871dab443ad824b3bd22c`
- DEV-only preview: https://parent-plus-varcel-git-mm-development-appsworld2027.vercel.app
- Original artifact 15702614429; ZIP SHA-256 verified: `f675687cb6429c0a7892487d84ddb4a12d9359646531ede05280c35acbffe837`

| Role | Result | Fixture cleanup | Real screenshot |
|---|---|---|---|
| Coach | PASS | PASS | [Coach onboarding](auth-screens/coach-onboarding.png) |
| Parent | PASS | PASS | [Parent onboarding](auth-screens/parent-onboarding.png) |

The Coach sign-in supports the overlapping successful sign-in destination checks `login-signin-verification-X-001` and `login-signin-verification-X-014`; it is not two independent canonical tests. Parent onboarding remains supplemental. No canonical scenario status is promoted; the public-entry report and authenticated smoke proof remain separate. [Raw results](AUTH-PROOF.json).
