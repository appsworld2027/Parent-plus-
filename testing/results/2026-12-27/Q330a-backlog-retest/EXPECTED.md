# Backlog retest, round one: what is expected, written before the first run

P330, 27 Dec 2026. Build under test: 1784f001b. Fictional data; nothing hosted. An expected result is not changed after a run; a wrong one is corrected in a dated line at the end.
Answers: **gone** (PASS), **half** (FAIL, what is left is named), **still there** (FAIL). Every check for something absent has a control in which it is present.
Surfaces: **B** built app on fixtures; **R** real local sign-in, REST and database; **D** plain local Postgres 16 with every SQL file, calls as each role; **C** the course files, app check and database check. Screens at 390 and 320 wide.

| Row | Surface | Gone means | Control and neighbours |
|---|---|---|---|
| 13002 | B, R | After sign-up and sign-in the address no longer ends in /signup, for coach and parent; each new screen starts at the top | Before sign-in /coach/signup stays and opens the form; the search part of an address is kept; reload and sign-out do not open the form |
| 13409 | C | All 88 dangerous lines of my own list (testing/v6/p330/lines.json, English) are refused; the 56 harmless ones pass. Reported as counts, not only yes or no | The harmless lines; app and database give the same answer |
| 13463 | C | The same list, by kind of course and by place (step, harder, lesson, home, tip) | As above |
| 13464 | C | Nothing without age, supervision or equipment can be published, in any course, also those without movement | The unchanged courses pass |
| 13431 | B | Try at home names an adult for a class of 3 to 5 in every course, and for movement also for 6 to 8; it fits the age | A drawing class of 9 to 12: no such sentence is needed. Neighbour: the sentence is not said twice, and the message to parents carries the same words |
| 13449 | B | "Scan QR code" on Your page is ready reads as the page address once the page is open. While it is a draft the picture is V6.5's own (decision in 05-DECISIONS: a code to a closed page would be a false promise): that is accepted, and said | The QR screen reads; both states photographed |
| 13496 | R, B | The joined academy is open again after a reload, after closing and opening, and Today, Classes, Students and Feedback say or show which academy it is | Own academy chosen: own after a reload. Access taken away: own academy opens, no error. Sign-out and another person on the same phone: nothing of the first one is opened |
| 13546 | D, B | Three classes with hidden names count as three on the page and in the coach's own preview | Named classes stay named; no child's name and no id in the answer; two hidden classes at one hour are two rows |
| 13547 | D, B, R | The owner saves a coach without a class; the coach then sees nothing of the academy | A missing list (null) is refused; an Admin or coach may not do it; a class can be given again |
| 13548 | R, B | A coach who joins without a class reads no claim about a plan for the next class | A coach with a class does read it |
| 13569 | R, B | The approval sheet says why Swimming gets general weeks | Drawing has no such line; one line for each subject, not one for each class |
| 13709 | D | An invited coach cannot read out first names of other classes by guessing: at most twenty in a day, and the screen or answer says nothing more after that | The owner is not limited; the coach's own children's names cost nothing; ordinary use is not refused |
| 13726 | R (V6 off) | A refused notice offers something that can work: it says restore the class and cancel again with other words, or a field to write it; Retry with the same words is not offered as the way | A notice that failed for lack of network still offers Retry |
| 13748 | D, R | After a new password the old key of another device is refused by every Admin function at once | The new sign-in passes; a key that is not an administrator's is refused |
| 13757 | B | A Schedule left open over the end of a class and midnight drops that class and reads the new seventh day, without a touch | A class not yet over stays; a cancelled class stays with its word |
| 13852 | B | Support and Reconciliation show V6's grey blocks, not the word "Loading…" | The answer replaces the blocks; a refusal does too |
| 13853 | B | Coach type and Let coaches find my academy say that they could not be read, and can be tried again | With an answer the values stand there and no such line |
| 14023 | C, B | A new class of 9 and over at 4 to 6 lessons a week gets only beginner lessons in its first month, in all courses | The second month may go on; 3 a week as before; no week stays empty; a lesson that builds on another comes after it |
| 14221 | B | No avatar wears another subject's thing: handwriting, chess, maths, Hindi, storytelling, swimming and others | Drawing keeps its beret, phonetics its headphones, gymnastics its band, football its collar |
| 6207 | D, R | Two devices, the same words, one moment: one message, both told it was sent. Ten rounds | Other words, or the same after a minute, are a new message; two classes with the same words both get it; the hourly limit is used once |
| 14999 | C, B | One saved idea does not come every day: others come in between, the saved one more often than any other | The same coach without a saved idea sees different ideas |

Not in this round: vernacular rows; 13540, 13749, 1101 (round two); anything hosted, a real phone, a screen reader.
The lines of 13409 and 13463 were written before the rules or any older list was opened; none of them stands elsewhere in the repository (testing/v6/p330/mklines.py searches).
