# Q19 lane A run log (Coach V1-V4), 6 Dec 2026

- Session: Claude QA | Q19 | Coach V1-V4, helper of Q18. Reports to Q18 only.
- Branch: `qa/q18-lane-a`; immediate parent `ccr-864109a0-wy4gpp` @ `3b24000a9ac1746e8b87b5c2f7bba8006eddec95` (starting SHA); destination: PR into the parent (Q18 integration branch), which PRs into MM/development.
- Purpose: execute lane A rows (1,081 rows of testing/test-pack/scenarios.csv per testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv) hands-on, both layers.
- Target product commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`; preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app ; backend parentplus-dev. Production never touched.
- Browser: Playwright headless, /usr/bin/google-chrome --no-sandbox, 390x844 and 1280x800. Scripts: `scripts/` (write journeys, real backend, no fixture transport).

## Timeline
- 03:34 UTC clone + branch. 03:35 vitest unit+component started (JSON in this folder).
- 03:36 preview sign-in loads in 1.1 s; only console item: GoTrue "lock option deprecated" warning.
- 03:38 S-01 validations + real sign-up `qa-q19-a1-coach@example.test` (scripts/q19-signup.mjs). One POST /auth/v1/signup for a double-click.
- 03:41 workspace "Q19 Fictional Studio a1" created (scripts/q19-workspace.mjs), Today loads.
