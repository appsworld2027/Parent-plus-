# Review of the last difference of #955 (P428, 29 Dec 2026)

**Verdict: MERGE** at 257b4d56ca323a00caf276672a60a7a50e6e71b0 (`fix/feedback-send-safety`), once `ready-to-merge` of its newest full run on this commit says `success`.
Judged: b80d21523 to this head. The code before it was judged by P414 (MERGE at b80d21523) and is not judged again here. No blocking finding.

## The difference
- The join with `pilot/development` de4efbafc: made again by machine, the files are identical (tree fc13c02cc). No hand edit is hidden in it.
- One commit after it, one file: two lines of the pretend server in `testing/v6/leaving.spec.ts` (test 14950). No expectation, waiting time or app code changed.

## Is the cause proved? Yes
The old stand-in refused the next save once, whatever its number. The app now asks the server before it saves, so that refusal hit the correction, which has a new number.
| Run in the browser | Result |
|---|---|
| This head | 4 of 4 pass |
| This app with the old stand-in | 2 of 2 fail, at the Sent screen, as in the full run |

## Is the test as strict as before? Yes
| Fault put into the app by hand | Result |
|---|---|
| Old fault 14950: changed words go under a new number, nobody asked | 2 of 2 fail: "Your first message has already gone" is missing |
| The correction goes under the number of the first message | 2 of 2 fail: no Sent screen |

The new stand-in refuses the first number every time, not once, so on that number it is stricter. What it no longer does is refuse a new number, which the real server does not do either.
(A first try at the second fault passed 2 of 2. That was the reviewer's mistake: by then the form already holds a new number, so nothing had been broken. With the first number really used, it fails.)

## Can a coach meet this refusal on the real server? Not in this way
`save_observation` (`supabase/migrations/202612051610_observation_other_child_guard.sql:46-65`) says "Observation changed" only when the number exists with another version, or when a number that does not exist is sent with a version above 0. A correction has a number that was never saved and goes with version 0, so it is accepted. The same words sent again under the same number are confirmed, not refused.
Shown with the real SQL on a throwaway database: `v6-changed-words-db`, `v6-one-send`, `v6-feedback-forms`, 68 of 68 pass, among them "the first had gone: the new words do not go by themselves; as a correction they do".
By reading, not tested: two windows with a copy of the same form get the same next number. If both send different corrections, the second is refused. That is the safe side: no family gets a message twice.

## Later
- The pretend server answers with status 400 and code P0409; the version of the function in the repository raises 40001. The app treats both alike (`src/auth/requestBudget.ts:22`).

**NOT RUN:** the other browser tests on this head (GitHub's full run was still going, no failure so far); the hosted database; two windows; phone; coach.
