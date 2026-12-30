# Independent review of #957: Home counts and My teaching (QA-DEF-15059, 15060), 29 Dec 2026

By P371, who wrote none of the code. Judged on 89888f5fe into `pilot/development` (base ad7ceaf80). **Round one: MERGE, nothing blocking,** once `ready-to-merge` is green on this SHA (it was still running at the time of review). A new SHA needs a new look.

| Asked | Result | How |
|---|---|---|
| Home never calls a waiting review saved | PASS | read and ran: offline it says "Not saved yet, 3 notes" |
| Home says saved once it is sent | PASS | ran with a server that returns the review: "Class reviewed, 3 notes saved" |
| A refused review is not shown as waiting or saved | PASS | unit test, read |
| My teaching counts a child named only in a class note | PASS | ran |
| Two children of one first name: nobody is guessed | PASS | ran |
| Another coach's words, ideas and reflections do not count | PASS | ran |
| Reading all notes in one go gives what line by line gives | PASS | random test: 250 rounds, 1,191 mentions, 0 differences |
| Speed of the count | PASS | 100 notes: at most 40 ms with 200 children, 59 ms with 500, on this computer |
| No test weakened | PASS | read. One test helper now gives valid times past 60 notes |

**Robot-tested:** type check; the two unit files 253 of 253 (on the old code 4 of them fail, as they should); related component tests 359 of 359; browser tests of class review, My teaching and Home, all 154 passed over two runs.
**Phone-tested:** NOT RUN. **Coach-tested:** NOT RUN.

**Not blocking**
1. Feedback still says "Class reviewed, N notes saved" while the review waits on the phone (`src/v6/students/AfterClass.tsx`:59). The same false words as 15059, on another screen; the builder reported it. It needs its own number and should be done before a pilot coach works offline.
2. The new browser test is named "and does once it is sent" but only checks that "Not saved yet" is gone. It should also expect "3 notes saved"; its pretend server must then return the review.

**NOT RUN here:** the whole local check and the other browser tests (GitHub runs them); a real phone; the live address; a real database.
