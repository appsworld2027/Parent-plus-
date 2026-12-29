# Handover of the independent reviewer P407, 29 Dec 2026

**Done:** #955 round three at 0f1dedbe3: CHANGES (`REVIEW-955.md`, H1 blocks). #962 at c528e9ef4: MERGE (`REVIEW-962.md`).
**Pending:** (1) #955 after H1 is repaired: only the change after 0f1dedbe3. Run `probe-955-refused-mark.txt`: at both "END" lines the parents must have ONE message and the page must say "already gone". Then `probe-955-walk.txt` with new seeds; "sent words stay" (H3) and "SAID GONE" (H2) are known and not blocking; TWICE, LOST, WRONG, PRIVACY and "SENT, ..." block. (2) #954 after #964 is merged and P391 has updated it: not started. (3) K1 of #962, only read.
**Traps:** a review copy needs its own `npm ci`, and so does the main folder, or the stop hook fails on the type check. The unit suite in one piece takes about 25 minutes here: use shards. Reading whole diffs of `tests/` and `ReviewScreen.tsx` costs many tokens: use `git diff -U0` and cut lines.
**The stop hook's `npm run check` on this branch:** type check, 14,623 unit tests and the seven document checks pass. The component part was stopped by the time limit: NOT RUN to the end. This branch changes only text files under testing/v6/p407.
**NOT RUN by anyone here:** a real phone, a real coach, a real server.
**Tokens:** started at 140,512; about 325,000 at the end, past the handover point of 290,000.
