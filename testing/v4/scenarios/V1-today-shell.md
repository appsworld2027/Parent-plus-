# V1-today-shell: Today and shell match prototype v4

Source: `docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html` views `today`, `more`, `noconnect`. Tests: `testing/v4/unit/today/V1-today.test.tsx` (V1-TODAY-01 to 13). Fictional data only.

| ID | Given / When / Then | Status |
|---|---|---|
| V1-TODAY-01 | v4 tokens exist (radii 16/16/20/11, avatar 34, nav label 11, glyph 18, colours) | PASS (unit) |
| V1-TODAY-02 | Nav shows Today, Schedule, Post, Students, Fees with v4 glyphs and sizes; Coach has no Fees | PASS (unit) |
| V1-TODAY-03 | Bell badge uses v4 rose with dark text | PASS (unit) |
| V1-TODAY-04 | Menu sections: New in v3 first, then Menu; role filters as v4 | PASS (unit) |
| V1-TODAY-05 | Menu row avatar is a 34px rounded square (radius 11), list radius 16 | PASS (unit) |
| V1-TODAY-06 | Feedback queue row: count in avatar, "N children need feedback", card radius 16 | PASS (unit) |
| V1-TODAY-07 | Loading or error never reads "All caught up" | PASS (unit) |
| V1-TODAY-08 | Empty queue says "All caught up" (wording locked by e2e/acceptance) | PASS (unit) |
| V1-TODAY-09 | Tiles order Fees collected, Attendance, Children updated; hero "Next class" | PASS (unit) |
| V1-TODAY-10 | Greeting "Good evening, Meera" by academy-zone hour; no name falls back | PASS (unit) |
| V1-TODAY-11 | Reconnect screen: v4 copy, Retry, Sign out, never empty or success wording | PASS (unit) |
| V1-TODAY-12 | Failed retry keeps the screen and shows the reason; retrying disables Retry | PASS (unit) |
| V1-TODAY-13 | Offline note v4 wording; nothing when online | PASS (unit) |
| V1-TODAY-14 | App Today vs v4 Today side by side at 412x915 | NOT RUN: web app cannot start (`expo-audio` plugin missing in node_modules); v4 captures stored in `runs/2026-12-05-V1/screens/` |
