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
