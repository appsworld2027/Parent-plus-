MERGE at c0ce9a1ebd7493f9066861246b71b181ffcc3745

# Release #979 (release/pilot-2 into main), confirmation of the exact head, 30 Dec 2026
**Only once GitHub's full run on this head is green.** It had just started when this was written: nothing had failed, most parts were still to come. Checked with git and GitHub by the reviewer of #982; no code was run again, because the code is the same.

| Asked | Result |
|---|---|
| 1. Same code as reviewed | YES. 415a294b8, the merge 4aa5b9c74 and the join 72ca527d7 have one and the same tree (c2951bfe2). From there to this head six files changed, all papers: SESSION_STATE.md, 08-BACKLOG.md, JOINER.md, REVIEW-980, 981 and 982 |
| 2. `main` loses nothing | YES. 6f96e060c is still the head of `main` and is inside this head; no file of `main` is deleted or renamed |
| 3. Nobody's push overwritten | YES. d9b3c46aa is inside, as the first parent of the join |
| 4. PR text | TRUE where it could be checked, with one sentence missing (below) |

**The papers are true where I could check them.** Full run 52648127842 on 415a294b8 is green with `ready-to-merge`; 52643041130 failed as told; #982 was merged at 01:03 UTC as 4aa5b9c74; #981's `ready-to-merge` succeeded at 20:28 UTC. The new backlog row and the changed one say what REVIEW-982 says. The 23:45 line in SESSION_STATE.md ("the reviewer is at work") is overtaken, and the 01:05 line under it says so.

**The PR text.** Every part has an independent MERGE on record: the parts up to d9b3c46aa in p450/REVIEW-979, the later ones in p427 and p446 (#965), p431 (#969), p446 (#976), p447 (#977), p436 (#972) and p452. #961 has none of its own; it was judged inside #963, as the text says. #974 is not inside. The SQL files 202612253700 and 202612291000 are not in the list of `parentplus-dev`, read again now.

**Better said in the PR text, not blocking:** the release also changes code under `supabase/functions` (the name rules and `review-words`). Merging does not deploy it, and the app works with today's functions (p450/REVIEW-979). One sentence should say that they are not deployed, so that nobody takes the server's new name rules for live.

**Taken from the record, not checked by me:** the founder's word that releases go without `/approve` (SESSION_STATE.md, 29 Dec, about 17:50 UTC); the joiner's own local runs; the note in REVIEW-980 about which folders were used.

**NOT RUN:** the full run on this head (its result decides); the way back; the live address; a real phone, Safari, two real accounts. After the release: the five steps at the end of p450/REVIEW-979.
