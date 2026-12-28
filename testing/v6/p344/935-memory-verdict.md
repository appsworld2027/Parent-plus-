# P344 on #935, only `src/v6/memory` (rules, names), at f03af527e: MERGE for this part

28 Dec 2026. Own test from section 4.5 of the master and the prototype's code, not from the lane's tests; 22 sequences of notes and the edges below.

| Rule of 4.5 | Result |
|---|---|
| 1 and 2 classes too early; 3 hard in a row; hard then 2 good; never hard; anything else | PASS, words exactly the prototype's, one and many |
| Two notes on one date are one class, the newer counts; capitals do not matter | PASS |
| Dots of the last 5 classes; attention only for 3 hard in a row | PASS |
| Then and now: two different classes, prefers hard to good, Engagement last (it wins only when it alone went from hard to good, as in the prototype) | PASS |
| Keeps coming up from 3, no praise; What works from 2; covered only for yes and partly, by course, month and week; mentions of the last 5 | PASS |
| Class without a review: 7 days, not cancelled, two at most | PASS |
| A classmate's name on a child's page | PASS with #928's newer `names.ts`. With the older copy in this branch "Mira gave kabeer the ball" keeps the name: join #928 first, or run this again after it |

The lane's 99 tests pass, also with the newer `names.ts`. NOT RUN: `parts.tsx`, `useMemory`, `service.ts` on a server, `src/v6/review/sort.ts`, the outbox, ca668b7a5 (newer, changes names.ts).
