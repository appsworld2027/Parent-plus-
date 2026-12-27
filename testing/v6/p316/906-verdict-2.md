# P316: second verdict on pull request #906, 26 Dec 2026

**MERGE**, for commit `81b3ed15e691248e9a62453f48949a37b0ad45d7` only, when its GitHub checks are green. Read: the difference from a0fb0e28d (4 files' text; no code, no SQL).

| Finding | Now |
|---|---|
| F1, F6, F7 | Answered in 5.1: private table of used addresses, sources and checks of the name, both indexes |
| F2 | Ruling B: today's protection stays, the address closes, the next publish gives another. True to the code (probe 1). Named as the one exception to R-71, also in PRODUCT_MASTER C-10. The existing notice on Your page tells the coach |
| F3 | Ruling: no separate step. Consistent with "at its next publish"; the consequence is written down. "Only test pages are live" is P314's statement, I do not read the hosted database |
| F4, F12 | Answered in 5.2 |
| F5 | GAP-20: stays, opens from the message and by scrolling on below the page |
| F8 to F11, F13 | Answered and true |

Left, none stops the merge
- S4: GAP-20 points to 05-DECISIONS section 23, which is not in this commit. It is on `v6/v65-look`; until that joins, the pointer leads nowhere.
- S4: 5.1 goes from the refused name straight to `coach-` and eight consonants; the database design has `coach-drawing-` and four in between. The design may keep it, but one of the two texts must change with the SQL.
- `docs/engineering/DATABASE_CHANGES.md` on `v6/v65-server` still describes option A and `ensure_page_address`. It must follow the two rulings before the SQL is reviewed. C5 of my design verdict then falls away, and `automatic` (C1) has no use until the founder answers.

`check:docs` on the text: see the GitHub check. NOT RUN by me on this commit: `npm run check`.
