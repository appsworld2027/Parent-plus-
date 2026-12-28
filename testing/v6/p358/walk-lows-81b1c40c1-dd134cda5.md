# `v6.6/walk-screens` 81b1c40c1 (P354) and `v6.6/walk-review` dd134cda5 (P356): both MERGE

P358, 28 Dec 2026. One small commit each, for my two LOW.

- **81b1c40c1:** "Approve and send all" says "Please wait…" while it waits and sends, at the same place and height; not while a class is being ended.
- **dd134cda5:** "Write to a parent" is offered only when the server has the review, and comes by itself when it arrives.
- **LOW, an unsteady test, not the app:** `walk-back.spec.ts:71`, "after another coach signs in...", failed once here on a busy machine and passed 10 of 10 alone. After the sign-out had worked, `sure.last().click()` waited for a button that was gone until the 60 seconds were over; the check for the first coach's data was never reached, and the page showed the welcome with nothing of theirs. Repair: `click({ timeout: 2000 })`.

**Ran:** typecheck of both; browser 48 of 48 (class review saved and flow, dd134cda5) and 28 of 29 (walk-back, today-faults, 81b1c40c1), the one above. **NOT RUN:** the full suites, a real phone, Safari.
