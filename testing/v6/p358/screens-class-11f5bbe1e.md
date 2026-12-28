# Class, Plan, Roadmap, Classes: `v6.6/screens-class`, commit 11f5bbe1e: MERGE, two MEDIUM to repair

P358, 28 Dec 2026. App and prototype compared side by side at 6103bea11: Class before, running, over, reviewed; Plan with and without something to remember; Roadmap with and without covered weeks; Classes with a finished class, in drawing, phonetics, gymnastics, football at 390. Drawing at 320 and 430 with a long name: the app alone, nothing cut. The lines below were read again at 11f5bbe1e and stand there unchanged.

## MEDIUM, before V6.6 is done
- **M1** `src/v6/classes/Remember.tsx` `before`: a line kept for next class that names a child who has left this class still stands there: "Give Diya more time on colour mixing", while Diya is not in the class any more. Drop such a line when it names a child of the academy who is not in this class.
- **M2** `ClassScreen.tsx:56`: an Admin, and a coach who took over a class, read "No reviews yet" though a colleague has reviewed it, because the database gives them only their own (6.3; read in the SQL, not run). For everybody but the owner: "None from you yet".

## LOW
- `ClassScreen.tsx:41`: while the memory is late, a reviewed class offers "Review this class"; then the button goes and the page moves by 200 points under the finger. Show it when the answer is there or has failed.

**Held:** the right class and date, with two classes of one name and one class twice a day; at most four ideas and three children, newest note decides, no safety line, nothing of the child's other class; reviews counted, not moments; no button on a cancelled, running or reviewed class; Roadmap counts by the coach's own answer, course, month and week; offline after reading. No percentage, score or "mastered".
**Ran:** at 11f5bbe1e typecheck, `class` and `plan` in the browser 75 PASS (four tests were red at 6103bea11). At 6103bea11 `classes`, `roadmap`, `schedule` without a failure, 82 unit tests PASS. **NOT RUN:** two classes joined into one, a review that waits on the phone, a course that changes, the hosted database, a real phone.
