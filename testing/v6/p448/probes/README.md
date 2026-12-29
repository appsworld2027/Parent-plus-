# Probes behind REVIEW-978.md, kept as text for the reviewer of the repair
Copy to `testing/v6/p448/` without `.txt`. In `kit.ts` and `pw.config.ts` replace the scratch folder `S` with your own; it holds production builds `out-head`, `out-base` (1f0d8b5ca) and `out-join`, made with `npx expo export --platform web` and the settings in `testing/v6/productionSite.ts`.
Run `npx playwright test -c testing/v6/p448/pw.config.ts --trace off -g "<name>"`; `BUILD=join` picks another build.
- B1: `S1`, `S2` (they only print: "reopened: A home" must be false), `R2` (time until the sign-in is gone).
- B2: `P10` (fails on 8fe4b7987, must pass), `Q10` (prints "after", must be 0).
- `P2` and `Q2` hold the clock still, so the library never stops trying: use `R2` instead. `R3` has a wrong address: use `T1`.
