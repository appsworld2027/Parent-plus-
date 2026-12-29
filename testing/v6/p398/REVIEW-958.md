# Review of #958 (a new coach can start a review, and six small repairs) by P398

**Verdict (provisional until unit parts 5, 7 and 8 of 12 end): MERGE, for exactly d9c0f66b122538f6cc794e2b4560134d17ea60e4** (base 212db82679ad62985c6a6eca53c2ad74187a569b), once GitHub's own run is green. No blocking finding.

## Findings, none blocking
**H1, important, an old weakness that this PR widens. A recording can be offered for another coach's class.** `src/v6/classes/model.ts:44` (`begun`), used by `atOnce` in `src/v6/record/check/around.ts:11`.
- Steps (probe): an academy with two coaches. The owner teaches 15:00 to 16:00. The other coach starts their 16:00 class at 15:40. The owner records at 15:45.
- Expected: the owner's class is preselected. Actual: the other coach's class. The base gives the owner's class until 16:00.
- On the base the same happens from the other class's own hour on, because the choice never looks at who teaches. Now it can happen up to 30 minutes earlier, at the end of a class, when a coach often records.
- Why it does not block: the page shows the class by name and the coach can change it before saving; a coach who works alone cannot meet it. Shown on the rule itself, not on the screen.
- Direction: leave out the groups another coach teaches, as `afterClass` does with `team.theirs`.

**H2, small, read only.** "You can start it 30 minutes before the class" is now decided by the phone's clock (`mayStart`). A phone that runs more than the allowance behind refuses a class the server would start.

**For the joiner:** `05-DECISIONS.md` conflicts with #955: both add lines at the same place. Keep both sets.

## What was tried and held
- A class that runs past midnight cannot be made at all (`end` must be after `start`), so the new end-time rule cannot skip one wrongly.
- A cancelled class with an early start has not begun: its families can still be told.
- The weekly top-up uses the same number for a class as set-up does, so today's running class is not made twice.
- With voice off the recording stays and Try again works; the button returns by itself when the pause is over (read).

## Tests
- On the base 5 of the changed unit tests fail; on this SHA they pass.
- Three existing tests were changed on purpose. Each follows a decision in 05-DECISIONS (class of today counts until its end; voice off promises nothing), and none asks for less.

## What ran
- **Robot-tested:** type check, `check:v6`, `check:library`; 9,643 unit tests in two thirds of the unit suite (shards 1 and 3 of 3) and 1,130 in part 6 of 12; parts 5, 7 and 8 of 12 were still running when this page was saved, after hitting my own time limit without a failure shown; the 8 new or changed browser tests.
- **Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
- **NOT RUN:** the screen (component) suite and the other browser tests here; GitHub's run was still queued; a real server.

Probe: `probe-958-other-coach.txt`, run as `tests/zz-p398.test.ts`; it fails on this SHA and passes on the base.
