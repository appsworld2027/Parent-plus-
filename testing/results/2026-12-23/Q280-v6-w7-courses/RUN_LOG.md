# Q280 round 4: the new courses, read before they are merged (session P280, 23 Dec 2026)

**Judged:** pull request #783 (`v6/lib-sport` @ `b026abd1`, 10 courses) and #781 (`v6/lib-arts-language` @ `a677839f`, 17 courses and the Hindi headlines). No product code or course was changed.
**Expected results** were committed before any course was opened: `testing/v6/w7/content/expected-courses.ts`, commit 051928a5; sport safety in `expected.ts`, commit 605a5c3e.
**How:** five readers read every line of their courses as teachers of the subject and wrote better words for each finding; sums, taals, chess positions, Hindi words and rules were worked out one by one. A sixth tested the library's gate, picker, loader and SQL.
**Check of the readers:** every S2 quote from the five readers was looked up in the course files and found. One contradiction between two readers (bottle lids for small children) was corrected before sending.

| Lane | Covers | Findings |
|---|---|---|
| SPA | swimming, cricket, badminton, tennis, basketball | 82 |
| SPB | football, gymnastics, skating, martial arts, yoga; status of the round 3 wordings | 70 |
| ARA | painting, craft, calligraphy, sketching, drawing, handwriting | 63 |
| ARB | phonetics, spoken English, Hindi, storytelling, Hindi headlines | 66 |
| ARC | music, singing, dance, chess, maths, tuition, general | 77 |
| GAT | library code: gate, picker, loader, SQL, merging both branches | 16 |

One defect in the register stands for one course or one library question; the single findings are in the evidence files.

- Not done: the app was not opened with these courses; the replacement words were not run through the publish check; no qualified human teacher has read anything. Swimming, gymnastics, skating, martial arts, yoga, tabla, Bharatanatyam and Kathak, Devanagari calligraphy, early reading and abacus need one.
- Whether a lesson is good enough is each reader's judgement, with quotes.

## Reread of the repairs, same evening
**Arts, language and school courses, `v6/lib-arts-language` @ `1af91ee6`:** three fresh readers opened every old finding again and read every changed item. Of 206 findings (17 courses and the Hindi headlines): 183 fixed, 3 replaced, 17 partly, 3 not checked (they belong to the sport branch), none ignored. All old S2 are fixed or down to S3. New faults: 57 (1 S2, 29 S3, 27 S4), in `evidence/Q280E-*-new.csv`; each old finding in `evidence/Q280E-*-status.csv`.
- **Chess is no longer DO NOT USE**; it is USE AFTER FIXES. A small move checker confirmed every position.
- New S2: the screen where a coach confirms four weeks takes the first month in the list, whatever the age (`src/v6/classes/lesson.ts`, `fourWeeks`; read in the code, not run). Maths and storytelling now list the month for ages 3 to 5 first, so a tutor of teenagers would be offered it.

**Library code, `v6/lib-backbone` @ `abe3f303`:** `evidence/Q280E-GAT-log.txt`. 22 of 22 tests pass on its 15 courses. Older files, changed content under an old number, months without ages and wrongly shaped items are refused; Publish needs a named reader and the mark of what was read. The word list catches 23 of the 57 dangerous lines that apply to these courses and refuses none of the 30 harmless ones.
- The tests were changed first: the database part must raise the version, or the load refuses every line for its number and not for its words. The lines "3 FAULT gymnastics" in the log come from the test's old rule for an unknown age; serving the youngest is the agreed behaviour.

Not reread: the sport courses. Their author has not named a commit yet. The statuses in the defect register stay open until the repairs are in `v6/integration`.

**Second reread, `v6/lib-arts-language` @ `a0ab3a97`:** the same three readers. 74 rows (the 57 new faults and the 17 partly fixed): 64 fixed, 7 partly, 1 not fixed (accepted), 2 belong to the screens. 8 new faults: 4 S3, 4 S4. No S1 or S2 in the courses. Handwriting and Hindi are USE AFTER FIXES; the other 15 courses (the general course among them) and the Hindi headlines are USE. Files `evidence/Q280F-*`. Library tests on the same commit: 22 of 22 pass with its 22 courses.

**Sport reread, `v6/lib-sport` @ `d3746e756`:** two fresh readers. 184 rows (152 findings of this round, 29 wordings left from round 3, 3 Hindi headlines): 163 fixed, 3 replaced, 12 partly, 6 not fixed (3 are app wording, 3 are headlines). All 26 old S2 are fixed. 47 new faults: 7 S2, 25 S3, 15 S4, no S1. All seven S2 were looked up again in the load files and are there.
- **Swimming: DO NOT USE yet.** The lessons are dry-land only, but the parent answers, a coach tip, the feedback words, the offers and the welcome list still speak of children in the water, and one new activity lets the frightened child take the towel without the rule to let go.
- Martial arts has one S2: the promise in the lessons can be heard as "say stop only in class". Football, gymnastics, skating, cricket, badminton, tennis and basketball: USE AFTER FIXES. Yoga: USE.

**All 27 courses together** (throwaway merge of `a0ab3a97` and `d3746e756`, load files rebuilt): typecheck, `check:library`, `check:v6` and `check:scenarios` pass; 22 of 22 library tests pass; 27 of 27 publish; app and database agree on all 140 test lines. The word list catches 50 of 98 dangerous lines and refuses one harmless one, "Do not hold the breath at any time". With only the age known every course has a lesson for each age it serves, except that badminton and dance repeat one lesson until kit or a dance form is named; gymnastics has nothing for 13+. The project's full test suite was NOT RUN on this copy.
- "3 FAULT" lines in the log come from the test's old rule for an unknown age; serving the youngest is agreed.

**Third check, arts `530e1be8d` and sport `d5983f6fc`:** no S1 or S2 is left in the text of any course. Files `evidence/Q280G-*`.
- Arts, language and school: the last nine rows are fixed (read line by line). All 17 courses are USE.
- Sport: 66 rows: 49 fixed, 7 replaced, 4 partly, 1 not fixed (harmless), 5 belong to the screens. 13 new faults: 7 S3, 6 S4. USE: gymnastics, skating, martial arts, yoga, badminton, basketball. USE AFTER FIXES: swimming, cricket, tennis, football.
- **S2, found by the full suite on the combined copy, and present in the sport branch alone:** swimming, cricket, badminton, tennis and basketball still open the general course in the app. `OWN_COURSE` in `src/onboarding/v6Subjects.ts:19` does not name them. 6 unit tests fail (`tests/v6-subjects.test.ts`, `tests/curriculum/own-subject.test.ts`). Adding the five codes in the throwaway copy cures five; the sixth, `tests/v6-subjects.test.ts:19`, still expects cricket to be "general". The earlier rounds missed this because the readers read files and the library tests load each course by its own code.
- Combined copy: unit 7,638 passed, 6 failed, 2 expected failures; component 2,235 passed; library tests 22 of 22; typecheck and the seven `check:*` pass; 27 of 27 publish.

**Fourth check, sport `e561267c`:** the changed lines only, read by the tester. The 7 S3 and the S4 wordings of the third check are fixed; the five new sports now open their own course. 518 course and subject tests and the typecheck pass; the full suite was NOT RUN on this commit.
- **New S3:** one harmless piece of kit that the coach has not named takes the month plan away: floor tape in skating and swimming, bibs or flat markers in football (`evidence/Q280H-GAT-kit.txt`). With nothing named, football offers 7 of 10 lessons, skating 3 of 10 and swimming 3 of 5, each with the short safe month. Leaving out a helmet or a guard must keep doing this.
- **Swimming is not held yet** on this commit: it opens its own course like the others.
