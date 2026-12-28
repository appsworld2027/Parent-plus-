# Class review sheet, `v6.6/review-ui`, commit 7c6518263: CHANGES NEEDED, one HIGH

P358, 28 Dec 2026. Only what changed since 301c34d6a, in the browser on an exported build with a stand-in server.

## HIGH, new
- **H1** `src/v6/review/work.ts`, the effect that opens the sheet: when the phone's store answers later than two seconds, the late draft is never offered. Showing the empty review runs the effect's own cleanup (`mine = false`), so the late answer is thrown away. As soon as the coach writes something, `drafts.keep` drops the older draft from the phone. Tried: a waiting draft "Quiet today", the store answers after 3 seconds, "Kabir sang." is written: the first draft is gone, untold. Repair: do not tie the late answer to `mine`, and never drop a stored draft the coach has not seen.

## MEDIUM, still there
- `ReviewSheet.tsx`: Save with changed words open under "See or edit" drops them without a word.
- `work.ts`: "Saved on your other phone" is gone after Finish later and Continue.

## Held
- The pieces of a recording under way: Discard, Start again, Save, sign-out and an ended session, each while a piece was being written to a slow store: nothing came back. Page killed at 12 seconds: 10 are there, as one sound that plays. Hidden and back: "Paused", both parts once.
- Ten seconds of steady typing, page killed: every letter back. X, then Prepare: one request for each sound; after a failure it asks anew. "Who is this about?" instead of "You said she".
- The two changed waits in the tests are not weaker where it counts: Back still fails when the app makes no history entry, the picture keeps its 2 points. The support file now puts the app's sentence about the speech service into V6's page, so that wording is no longer compared with V6.

**Ran:** the sheet's browser tests 111 PASS; my cases 23 and 7 ran through, 2 stopped by a fault of my script and passed when run again. First download 443 of 450 KB (coach), 437 of 450 (parent), 578 of 600 (visitor). **NOT RUN:** another coach signing in afterwards, a real phone, Safari, the real server.
