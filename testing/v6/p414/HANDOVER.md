# Handover of the independent reviewer P414, 29 Dec 2026

**Done:** #955: MERGE for the update b80d21523605e1986839c9922a6f3c2e73e73b5d, once `ready-to-merge` is green (`REVIEW-955.md`). #954 at 2a00a124147ac027d9d94d61c8f9e9bd27dc261c: the same (`REVIEW-954.md`).
**Pending:** nothing. If either branch is updated again: judge only the update. `git merge-tree --write-tree <parent 1> <parent 2>` must give the same files as the merge, except where there was a conflict.
**How to run:** copy a probe into a throwaway worktree (`cp -al node_modules`), see the head of each review. Screen probes take about 5 seconds a case: split them with `-t`. 22,000 walks take about 45 seconds.
**Traps:** a single walk (`ONE=seed`) does not always repeat what the long run found, because the app remembers things from earlier walks; compare the whole run on both states.
**NOT RUN by anyone here:** a real phone, a real coach, a real server, the whole suite, the browser tests.
**Tokens:** started at 139,904; about 285,000 at the end; the line is 290,000.
