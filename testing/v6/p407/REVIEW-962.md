# Review of #962 (faster first opening), the change after 54cbd3a21, by P407

**Verdict: MERGE, for exactly c528e9ef4ef808b697c6213ac5bb07fea39cd729**, once GitHub's own checks are green (they were still running). The earlier part was judged by P394 (`testing/v6/p394/REVIEW-962.md` on `review/p394`). No blocking finding.

| Finding of P394 | Now | How |
|---|---|---|
| F1 a running class saves its lesson from remembered facts | repaired on Home and on the Classes screens | read; browser tests: another day, the same day, class over, no connection, Classes |
| F2 slow is called failed | repaired; a real failure still says so, with Try again | browser test |
| F3 a late answer drops a newer read | repaired (`seen.fill`) | unit test |
| F4 set-up asked once too little | repaired | screen test |

## Findings, none blocking
- **K1, low, READ ONLY, not shown.** `src/v6/students/usePeople.ts` shows its last list without the "remembered" mark, and `FeedbackScreen.tsx` ("To parents") calls `useLesson` with it. A running class opened there on a slow line could still save the lesson for old ages. This file is not changed by the PR, so the base has it too. The probe here opened the "After class" part and saved nothing either way, so it proves nothing. Next step: the same probe on "To parents"; if it is so, use `asRemembered` there.
- Known and named in the PR: defect 15088 (a Home left open; the coach's own Save uses the lesson on the screen).

## Tests
Not weakened. The one changed expectation (`v6-teach-facts.test.ts`) now also asks for the mark `remembered`.

## Conflict
At 54cbd3a21 none with the other open pull requests. NOT RUN again for c528e9ef4.

## What ran
- **Robot-tested, on this SHA:** type check; 56 unit tests in 3 files; 171 screen tests in 19 files; browser: `slow-answer` 7, `today` and `opening` 94, all passed.
- **Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.
- **NOT RUN:** the whole suite and the other browser files here; the new tests on the old code (the builder reports that they fail there); speed; Safari.
