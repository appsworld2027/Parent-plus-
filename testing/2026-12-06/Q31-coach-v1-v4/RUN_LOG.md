# Q31 Coach V1–V4 QA lane

- Session: Codex QA | Q31 | Coach V1-V4. Parent: Q30. Branch: `qa/q30-coach-v1-v4` from `MM/development` at `b92bfa8fbfdbcd7546d090139a5d98556232e2e6`. Date: 2026-12-06 UTC.
- Canonical scope: Q18's lane A rows, excluding accessibility, responsive, visual, performance and device rows assigned to the cross-cutting lane. Include Coach sign-in, onboarding, Today, classes, attendance and voice flows.
- Hosted archive: run `HEADLESS-47607962735-1` used the verified branch alias at the exact commit. Its metadata records a read-only headless test run with zero password sign-in requests and zero Auth mutations. Cloud HTTPS to the preview and Dev is blocked by the sandbox, and Q30 is resolving the immutable preview and write route.
- Local supplement: a pinned-checkout Chromium run may exercise the app against the existing fictional routed fixtures while cloud access is blocked. The run proves browser behavior with fixtures, including the fixture write counters.

## Expectations recorded before the supplemental browser run

| Journey | Expected behavior | Authority |
|---|---|---|
| Coach entry, sign-in, recovery | Coach entry renders email and masked password. An empty password uses the plain M02 message before Auth. Recovery entry offers an email field and an explicit send action. | Login sign-in and recovery acceptance and test data, V4 S-01/S-02 |
| Coach sign-up | Account creation renders email, password and confirmation. Passwords over 72 bytes are rejected without shortening the value. The overlong-paste check uses a value above 200 characters. | Login sign-up acceptance SU-06/SU-07, V4 S-01, DEBT-21 |
| Coach Today | Valid fictional sign-in reaches the Coach workspace with Today selected. An invalid password stays at entry with plain wording. | Coach prototype V4 Today and sign-in contract |
| Schedule and attendance | The scheduled class is visible. No child starts marked. A partial save names missing children and stores nothing. Saving all marks sends a single write and confirms success. | Coach prototype V4 attendance, V4 S-17 |
| Speak | A recording opens for coach review with notes assigned to fictional children. After coach approval, sharing remains in-app. | Coach prototype V4 speak/review, V4 S-20/S-21/S-23 |

## Archived coverage and carry-forward

- [Exact-tip report archive](https://github.com/appsworld2027/Parent-plus-/tree/qa/reports/testing/2026-12-06/HEADLESS-47607962735-1). Ten canonical auth rows were marked PASS in that archive. The screenshots were checked against the scenario IDs and the ten diagnostics reported zero page errors, console errors and Auth mutations. See the row-level result for the one partial hosted result.
- [Q14 authenticated run](https://github.com/appsworld2027/Parent-plus-/tree/qa/run-20261206-coach-v1v4/testing/2026-12-06/Q14-coach-v1v4) at `4ad87d4e` supplies 82 historical scenario entries. The source shows My Week and observation changes between the prior and pinned commits, so authenticated retests must use the current preview.
- Q18 at `605aba0f` recorded [signup and workspace evidence](https://github.com/appsworld2027/Parent-plus-/tree/qa/q18-lane-a/testing/2026-12-06/Q18-A), [class lane liveness](https://github.com/appsworld2027/Parent-plus-/tree/qa/q18-lane-a2/testing/2026-12-06/Q18-A2) and [voice diagnostics](https://github.com/appsworld2027/Parent-plus-/tree/qa/q18-lane-a3/testing/2026-12-06/Q18-A3). These are inputs for retests. None of these folders published a complete canonical results CSV.
- Authenticated Coach journeys still need a real Dev run on the immutable tip preview. The public archive tests did not create accounts or send recovery links. Q31 did not create real Dev data or leave cleanup work.

## Q31 execution and handover

- Archived result audit: 9 PASS, 1 NOT RUN because the overlong password case used a shorter fill than the contract's paste. All nine PASS rows have scenario-linked screenshots. The three public auth screens each have all six review categories in REMARKS.csv.
- Supplemental local fixture attempt: the Coach V1–V4 Playwright spec launched Chromium, but the Expo dev server did not reliably finish loading during concurrent workspace jobs. The first three cases timed out and later case attempts also failed to reach a verified scenario outcome. The separate 201-character clipboard attempt timed out while loading the local signup page. The canonical hosted results were left unchanged by these local harness failures. Authenticated Today, class, attendance and voice journeys remain unverified on the exact preview.
- Validation: npm run check:docs returned 527 files, 766 links, 0 problems. git diff --check returned zero issues. The first full npm run check was killed during typecheck under memory pressure. Q30 will validate the integrated tree.
- Saved locally in `/workspace/qa-q31`. Lane branch push and merge are pending a passing full gate. No new product defect was filed from the local harness failures.
