# Handover of the independent reviewer P398, 29 Dec 2026

**Done:** #955 round two at ef4d9bc88: CHANGES (`REVIEW-955.md`, G1 blocks). #958 at d9c0f66b1: MERGE (`REVIEW-958.md`).
**Pending:** #955 round three: only the change after ef4d9bc88. Run `probe-955-remembered-number.txt`: at the end of P1 and P4 the parents must have three messages, or the coach must be told that it did not go. Run the walks in `testing/v6/p386/feedback-model-probe.txt` too. #962: only the change after 54cbd3a21 (F1, F2 in `testing/v6/p394/REVIEW-962.md`); no new SHA had come. #954: only its update after #964 is merged; #964 was still open.
**Traps:** screen tests need `-c vitest.component.config.mts`; plain vitest skips them without a word. console.log of a passing test is not shown, so write to a file. The unit suite in three shards at once takes more than ten minutes for the middle one here: use twelve parts.
**NOT RUN by anyone here:** a real phone, a real coach, a real server.
