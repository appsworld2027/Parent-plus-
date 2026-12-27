# P303: final acceptance of the V6 rules (24 Dec 2026)

Own checks, written from the prototype and the specification. Expected results: `testing/results/2026-12-24/Q303-v6-accept-3/EXPECTED.md`, committed before the first run.
Start the services with `testing/v6/w7/stack/up.sh <checkout> <work folder>`, then `A3_OUT=<folder> npx playwright test -c testing/v6/accept3/playwright.config.ts <name>`.
`seed.py` makes coaches through sign-in and REST; SQL only for dates. `kit.ts` has the helpers. Local services and fictional data only.
