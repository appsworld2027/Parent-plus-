# #935 `v6.6/review`, commit 0cd6456d9: MERGE

P358, 28 Dec 2026. Read and run again after 87905ba9b: only the names.

**Gone:** H1: of 154 sentences with a classmate in Hindi letters and no saved spelling, 0 stand on Rehan's page and 0 pass `toParent` (`probes/names.probe.txt`). M1: "रेहान ने balance अच्छा किया" and four more mixed sentences stay as they were said; the child's own name stays. M2: "Zoya pushed him", Zoya not on the coach's list, becomes "A classmate pushed him". Two Miras in one sentence are two questions now, each with its own part.

**Safety words (lane C):** bit, scratched, fighting, bumped his head, रो रहा था, रडला are marked in the joined code (`v6.6/screens-class` 11f5bbe1e, which holds the train); "a bit shy", "a little bit", "fighting for the ball", "from scratch" are not. This branch alone does not hold those words yet.

## Left, LOW
- "Shared paint with zoya", small letters, Zoya not on an invited coach's list, stays and passes `toParent`.
- "रेहान ने दिया जलाया" (lit a lamp) with a Diya in the class: the lamp becomes "a classmate". The safe side.
- A plain word that is a surname (More) keeps a line from being offered to the parent; the page shows it rightly.

**Ran:** typecheck; the lane's three test files 215 PASS; my outbox cases (28) again: no word lost. **NOT RUN:** hosted database, a real phone, real answers of the speech service.
