# Handover of the independent reviewer P414, 29 Dec 2026

**Done:** #955 at edb65f62f91e02628a18a9498399b276cbd7e325: MERGE (`REVIEW-955.md`). #954 at 2a00a124147ac027d9d94d61c8f9e9bd27dc261c: MERGE once `ready-to-merge` is green (`REVIEW-954.md`).
**Pending:** (1) #955 has to be updated with pilot/development (589a0ed3f): one conflict, in `05-DECISIONS.md`. Judge only the update: outside that file `git merge-tree --write-tree <parent 1> <parent 2>` must give the same files as the merge; both rows of the table must still be there. Then run `probe-955-order.txt` once, because #962 also changed `src/v6`. (2) #954: if it is updated again, the same check of the update.
**How to run:** copy a probe into a throwaway worktree (`cp -al node_modules`), see the head of each review. Screen probes take about 5 seconds a case: split them with `-t`. 22,000 walks take about 45 seconds.
**Traps:** a single walk (`ONE=seed`) does not always repeat what the long run found, because the app remembers things from earlier walks; compare the whole run on both states.
**NOT RUN by anyone here:** a real phone, a real coach, a real server, the whole suite, the browser tests.
**Tokens:** started at 139,904; about 270,000 now; the line is 290,000.
