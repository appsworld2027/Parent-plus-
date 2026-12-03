# Companion authenticated UI proof — run 47063936511, attempt 3

Separate from the standard hosted report. The actual DEV-only hosted browser workflow verified Coach and Parent onboarding after sign-in and reported successful fixture cleanup for both. Exact deployed SHA: `e61b36df059137d8199812c56124ca12a11821c4`.

| Role | Reported result | Cleanup | Real workflow screenshot |
|---|---|---|---|
| Coach | PASS | PASS | [Coach onboarding](auth-screens/coach-onboarding.png) |
| Parent | PASS | PASS | [Parent onboarding](auth-screens/parent-onboarding.png) |

- Coach screen supports overlapping successful sign-in destination expectations for `login-signin-verification-X-001` and `login-signin-verification-X-014`; same observed sign-in, not independently executed scenarios.
- Parent screenshot is supplemental. Original hosted report statuses remain unchanged.
- [Raw results](AUTH-PROOF.json) · [GitHub Actions run](https://github.com/appsworld2027/Parent-plus-/actions/runs/47063936511/attempts/3)
- Artifact 15703221593; downloaded archive SHA-256 verified: `2eaaba997574fee107d7c2df4d64d52db2e19e28810b84d5e47130879f9562f3`.
