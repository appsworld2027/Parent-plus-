# V7 screens vs v4 prototype (author evidence, 6 Dec 2026, P98; NOT an independent review)
Prototype captures: `v4-*.png` from `coach-plus-prototype-v4.html` (412x915, local Chromium, Menu → Child cards). App captures: `app-*.png` from `e2e/v7-screens.spec.ts`
run with `V7_SCREENS_DIR=testing/v4/runs/2026-12-06-v7/screens` (local Chromium, fixture backend, fictional data). By default the spec now writes to the git-ignored `test-results/v7-screens`, so ordinary e2e runs no longer rewrite tracked evidence. Earlier captures: `../../2026-12-05-v7/screens/`.

| View | v4 | App | Result |
|---|---|---|---|
| cards | `v4-cards.png` | `app-cards.png` | MATCHES on content: title "<Month> child cards", the exact subtitle, one row per child with "N observations" and the pill "Little to show" / "Ready to check" (or "Approved"), ready cards first; tapping opens that child's card with "Back to child cards". Differences: no initials avatar, rows are separate cards not one grouped list, v4's "New · proposed" tag not shown. |
| card | `../../2026-12-05-v7/screens/v4-card.png` | `app-card.png`, `app-card-approved.png` | As on 5 Dec plus: after sending, the panel states the dated-snapshot rule. "What the class worked on" shows "Not recorded" (V4_DELTA D-V7-CARD-TOPICS, PROVISIONAL). |
| talk, paths | as 5 Dec | `app-talk.png`, `app-paths.png` | Re-captured, unchanged. |
Open screen differences pending founder acceptance: V4_DELTA D-V7-CARD-HOME, D-V7-CARD-TOPICS, D-V7-CAMP-PACKS, D-V7-PARENT-CARDS (all PROVISIONAL, accept recommended).
