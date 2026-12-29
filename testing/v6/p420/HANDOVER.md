# Handover of P420, independent reviewer, 29 Dec 2026

Measured: start 140,896, now about 328,000 tokens. The limit (start + 150,000) is passed, so a fresh reviewer goes on.

- **Done:** #965 round 1 at `bc030693d29ee1498108a408e0140a8b7adda33c`: CHANGES, one blocking finding. Evidence: `REVIEW-965.md`, probe `pr-965-saved-week.spec.ts.txt`.
- **Pending 1, #965 round 2 (the last one):** only the difference after bc030693d. Run the probe on the new head (both tests must pass), see the builder's own test fail on bc030693d, and check that the time won is still there: does the gate's own `coach_onboarding_set` throw the answer away? Then measure 4G once, base and head.
- **Pending 2, #963 again:** NOT STARTED. Only the difference after 451367e4f, finding B1 of `testing/v6/p415/REVIEW-963.md`. The orchestrator sends the SHA.
- **How the probe is run:** production build with the settings of `testing/v6/productionSite.ts`, served as a small site; copy the probe to `testing/v6/zz-probe.spec.ts`; `PLAYWRIGHT_BASE_URL=<site> SHOTS=<folder> npx playwright test -c playwright.v6.config.ts --trace off zz-probe`. About 25 seconds.
- **Risks:** none open besides the finding. The working copies and builds were outside the repository and are not kept.
