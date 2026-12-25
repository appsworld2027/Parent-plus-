# Q303: final acceptance of the V6 rules (session P303, 24 Dec 2026)

**Build:** `v6/integration` @ `ee1d6e378`. **Expected results:** `EXPECTED.md`, commit f1888e78, before the first run. **Checks:** `testing/v6/accept3/`, all new. **Data:** fictional, local Postgres, sign-in and REST; nothing hosted.
**Rows:** 100: 82 PASS, 16 FAIL, 2 NOT RUN. **Rules:** 41 PASS, 8 FAIL. **Stages:** 10 PASS, 2 FAIL. **Kinds of coach:** 12 PASS, 1 FAIL. **New defects:** 18: 0 S1, 1 S2, 10 S3, 7 S4.
A rule fails with an open defect of S1 to S3. V6-R-26 is open on purpose (QA-DEF-13739).

## Rules
| ID | Rule | Verdict | Defects |
|---|---|---|---|
| V6-R-01 | The bottom bar has exactly four tabs: Today, Classes, Students, Feedback | PASS |  |
| V6-R-02 | The top bar on tab screens shows the logo, today's date, the bell (red dot when something waits) and three bars | PASS |  |
| V6-R-03 | One accent colour is shared by the character ring, the next-class band, Add Students, Add a Batch and the three door icons | PASS |  |
| V6-R-04 | Theme, palette, avatar, text size, font and tone come from fixed sets: the same choice always gives the same look | PASS |  |
| V6-R-05 | Theme and palette choices are offered by subject taught, never by gender | PASS |  |
| V6-R-06 | Screens never contain theme values; they read them from one theme service | PASS |  |
| V6-R-07 | Pictures: relevant to the activity; no picture is used for two different activities; no schedule or people-in-class photos | FAIL | QA-DEF-14462 |
| V6-R-08 | Reduced motion stops every slide, flip and celebration; the first picture stays | PASS |  |
| V6-R-09 | Up to 3 subjects; the first one drives theme, copy and course | PASS |  |
| V6-R-10 | An "Other" subject maps by a fixed table to the nearest ready course and theme | PASS |  |
| V6-R-11 | Academy search needs 3 letters, shows name and area only, and never shows an academy that did not choose to be found | PASS |  |
| V6-R-12 | Coaches see classes, not sessions: one row per class name and time | PASS |  |
| V6-R-13 | After Confirm my week the order is: building, parent-page snapshot, Make it yours, Today | PASS |  |
| V6-R-14 | The coach can skip: "I'll add this later" and "Skip to Today" always work | PASS |  |
| V6-R-15 | Today is chosen by lifecycle stage from facts (classes, students, course, live class, updates waiting, time away), never by a setting | FAIL | QA-DEF-14420, QA-DEF-14463 |
| V6-R-16 | At most one card on Today carries the blue "next step" outline | PASS |  |
| V6-R-17 | The next-class timer ticks every second and the whole band opens the plan | PASS |  |
| V6-R-18 | The rhythm card celebrates and never shames a missed week | PASS | QA-DEF-14421 |
| V6-R-19 | A returning coach is told that nothing was lost before anything is asked | PASS |  |
| V6-R-20 | A day with no class offers only + Add a class; no cancel, reschedule or make-up anywhere for that day | PASS |  |
| V6-R-21 | Class actions belong to one selected class and appear only after it is tapped; tapping again or changing day clears it | PASS |  |
| V6-R-22 | Class actions are: Provide feedback, Send broadcast message, Cancel the class, Reschedule to another day or time | PASS |  |
| V6-R-23 | Adding a class from an empty day returns to that day with the class listed and its actions available | PASS |  |
| V6-R-24 | Nothing reaches a parent until the coach approves the exact text | PASS |  |
| V6-R-25 | Students can exist without a class; two children with the same name are both kept and the coach is warned | PASS |  |
| V6-R-26 | A group message never names a child; a child's message goes only to that child's parent | FAIL | QA-DEF-13739 |
| V6-R-27 | The assistant tidies the coach's words and never adds a claim; an unclear name is asked, not guessed | PASS | ; NOT RUN in part: Q303-R27b |
| V6-R-28 | Growth numbers come from the real schedule: sessions a week × 52 ÷ 12, one hour each | PASS |  |
| V6-R-29 | The simulator is labelled hypothetical and uses only the numbers the coach sets | PASS |  |
| V6-R-30 | A coach page is a draft until the coach publishes it, and can be unpublished | PASS |  |
| V6-R-31 | Parent answers use only the coach's own facts; otherwise the question goes to the coach | PASS |  |
| V6-R-32 | A parent can view, ask and enquire without an account | PASS |  |
| V6-R-33 | Every screen has loading, empty, offline and error states in the V6 look | FAIL | QA-DEF-14440, QA-DEF-14441; NOT RUN in part: Q303-R33b |
| V6-R-34 | Identity is a separate service layer: profile, expertise, theme and avatar are decided there and only read by screens | PASS |  |
| V6-R-35 | Specialisation (watercolour, classical dance, Jolly Phonics) is its own list, read by both theme and course, so look and curriculum stay separate | PASS |  |
| V6-R-36 | The coach is never asked for a persona; coach type is worked out from setup and can be corrected in Settings | FAIL | QA-DEF-14422, QA-DEF-14424 |
| V6-R-37 | The app asks for one more detail only when a feature needs it, and it can always be skipped | FAIL | QA-DEF-14460 |
| V6-R-38 | Ideas learn from what the coach saves; an idea dismissed twice is not offered again | PASS | QA-DEF-14423 |
| V6-R-39 | Look choices are saved to the coach, not the phone: the same look on every device | PASS |  |
| V6-R-40 | Avatars are generic illustrations; the app never says or suggests one looks like the coach | PASS |  |
| V6-R-41 | All app wording, looks and pictures come from the content library through one door; screens hold none of their own | PASS |  |
| V6-R-42 | For one theme and one tone there is exactly one live line in each place; founders choose which | PASS |  |
| V6-R-43 | A coach picks from the library and never types app copy, a tone or a colour; the database refuses anything that is not a library id | PASS |  |
| V6-R-44 | The parent page, poster and brochure use library wording plus the coach's facts; free-text description boxes are closed | FAIL | QA-DEF-14400 |
| V6-R-45 | The library works offline; published wording that fails to load never blanks a screen | PASS |  |
| V6-R-46 | The coach character follows the main subject and the gender chosen, on every screen and shared item; with no gender chosen the neutral avatar is shown | PASS |  |
| V6-R-47 | Arrange a make-up is not offered anywhere in Coach Plus; its earlier code is parked, not deleted | PASS |  |
| V6-R-48 | Founders can change any app wording at any time from the Admin page and publish it without an app release; every publish can be undone | FAIL | QA-DEF-14442 |
| V6-R-49 | Welcome alternates coach characters with real app screens (home, attendance, feedback, fees), each with one benefit under it; the screens are photographed from the finished app, never drawn | PASS | QA-DEF-14405 |

## Stages of Today
| ID | Stage | Verdict | Defects |
|---|---|---|---|
| V6-STG-01 | New · discovery | PASS |  |
| V6-STG-02 | Profile & workspace | PASS |  |
| V6-STG-03 | First batch created | PASS |  |
| V6-STG-04 | Students only | PASS |  |
| V6-STG-05 | Students + batches | PASS |  |
| V6-STG-06 | Batch + course only | PASS |  |
| V6-STG-07 | Course confirmed | PASS |  |
| V6-STG-08 | Class in progress | PASS |  |
| V6-STG-09 | Class completed | PASS |  |
| V6-STG-10 | Feedback review | FAIL | QA-DEF-14463 |
| V6-STG-11 | Returning · active | PASS |  |
| V6-STG-12 | Returning · inactive | FAIL | QA-DEF-14420 |

## Kinds of coach
| ID | Kind | Verdict | Defects |
|---|---|---|---|
| V6-PER-01 | Independent coach: Schedule-first Today | PASS |  |
| V6-PER-02 | Invited coach: No setup. Assigned batches | PASS |  |
| V6-PER-03 | Existing timetable: Review then Today | PASS |  |
| V6-PER-04 | New, no students yet: Prepare and promote | PASS |  |
| V6-PER-05 | Multi-batch coach: Next class plus rhythm | PASS |  |
| V6-PER-06 | Home tutor: Few cards, calm tone | FAIL | QA-DEF-14424 |
| V6-PER-07 | Part-time coach: Weekend-focused | PASS |  |
| V6-PER-08 | Full-time coach: Business board first | PASS |  |
| V6-PER-09 | Academy owner: Owner view | PASS |  |
| V6-PER-10 | Academy administrator: Operate-first | PASS |  |
| V6-PER-11 | Employed or assistant: Class-day view | PASS |  |
| V6-PER-12 | Multi-location coach: Grouped by venue | PASS |  |
| V6-PER-13 | Returning, inactive: Gentle re-entry | PASS |  |

## Setup paths
| Row | Verdict | Reason |
|---|---|---|
| Q303-SEThand | PASS |  |
| Q303-SETinv | PASS | S4 only: QA-DEF-14403 |
| Q303-SETsearch | PASS |  |
| Q303-SETtext | FAIL | QA-DEF-14402 (S2), QA-DEF-14404 (S3), QA-DEF-14401 (S3) |
| Q303-SETvoice | FAIL | QA-DEF-14402 (S2). The real voice and photo readers are NOT RUN: not in the local stack |

## Retests: setup on `v6/batch-dec24i` @ `81bfb5cd`, names and Menu on `v6/w7-proof` @ `ae3dd63f` , `d02e3610` and `73397867`
The verdicts above stay those of `ee1d6e378`.
| Row | Result | Seen |
|---|---|---|
| Q303-RT14401 | FAIL | Snapshot, card, poster, WhatsApp kit, brochure, Your page and invitation are right; box empty is "Coach Rohan" everywhere. But a visitor reads "Football coaching with Coach Rohan Sir.", "I agree to share these details with Coach Rohan Sir only." and "Coach Coach Raj": the server gives a guest no full name, so the own answer is not known as one QA-DEF-14401: repaired but for the visitor’s page and enquiry (src/v6/parent/page.ts:29) |
| Q303-RT14401b | PASS | "Rohan Sir", "Meera Ma’am", "Coach Raj", "मीरा मैडम" as typed; box empty "Coach Farida". "Appu" is "Coach Appu" without the new SQL file and "Appu" with it. The shared files say "Rohan Sir" and "Coach Rohan". Two small remainders: 14466 and 14467  |
| Q303-RT14402 | PASS | The three sentences of the defect are right. First set: 19 of 24 right, before 3. No class was lost without a word in any of the 45. "Beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am" is saved as Beginners Mon, Wed 4 PM and Advanced Sat 10 AM  |
| Q303-RT14404 | PASS | Batch A Mon 4 PM and Batch B Tue 4 PM, also in the database  |
| Q303-RT14440 | PASS | The owner’s Menu shows no type; the other two their right one. "Academy owner" is back after opening again  |
| Q303-RT14466 | PASS | "after Coach Rohan reviews them"; "Football coaching with Coach ABKumar."; the other five as before. The rules agree on 191 names; the ten others hold a digit (Ravi2, 1Ravi), no real names  |
| Q303-RTexcept | FAIL | One class on Sunday only, with "Except" as its place; "Monday to Friday 7 am but not Wednesday" keeps Wednesday. No notice. The old build did the same QA-DEF-14464 |
| Q303-RThindi | PASS | Hindi written in Latin letters is read. In Hindi letters nothing is read, and the screen says "We couldn’t read that. Try: Mon Wed 4pm Class name". A Hindi voice note that arrives in Hindi letters would end the same way (the real voice service is NOT RUN)  |

## Second round on `v6/batch-dec24j` @ `0cef22728`, at P125's request
Expected results: `EXPECTED-2.md`, written before the run. The seven rules, two stages and the kind that failed on `ee1d6e378` **all PASS now**: V6-R-07, 15, 33, 36, 37, 44, 48; V6-STG-10, V6-STG-12; V6-PER-06. V6-R-26 was not part of this round.
Database: the branch's own recipe, all SQL files up to `202612252800`, without `202612251400` and `1700`, which are never applied. JIT off.
| Row | Result | Seen |
|---|---|---|
| Q303-2-R07 | PASS | Picture and words are of one course each time: football weeks beside the football path and ball, drawing beside brushes and shapes, chess without a picture. The academy owner of phonetics sees the drawing pictures for the class of the drawing coach  |
| Q303-2-R15 | PASS | All stages and their order hold. Without a class to come: "Tell us when you teach.", a coach reads "Check which classes are yours now"; both lead there. With one: "Pick up with your next class". A saved message stands on the owner’s Today under "Ready for your approval" with its words; each family got it once, word for word; "Rohanbhai" was asked of the owner and nothing went  |
| Q303-2-R18 | PASS | No count in the week whose only class was cancelled; "2 of 3 this week" where classes stand. A missed week shows no card and no blame  |
| Q303-2-R33 | PASS | Every screen shows loading blocks, an error card with Try again, an offline line or its kept content, as in the first round; no blank page, no endless wait. The Menu names no coach type it could not read. Left: Welcome has no offline line (14441, S4). Verify your number is switched off  |
| Q303-2-R36 | PASS | "at my home" and "at Kabir’s home, at Zoya’s home" make a home tutor; a studio stays independent; home and City Hall is multi-location. The coach’s own answer stays. After a lost answer Settings shows what is stored. No persona is asked  |
| Q303-2-R37 | PASS | Older children: Try this and Ideas say "This course has no ideas for these ages yet. You can write your own plan for this class."; the young ones and drawing have no such line. No question blocks  |
| Q303-2-R38 | PASS | "You have put every idea for this class aside." Safety is not named. The idea put aside twice did not return  |
| Q303-2-R44 | PASS | The old words are in none of the nine answers and on no screen. Experience and qualifications: "The coach will answer this one directly." Fee and place come from the page. Card, poster and brochure were not opened again; they passed in the first round and were read on d02e3610  |
| Q303-2-R48 | PASS | History offers "The wording that came with the app"; the app then shows the shipped line, all 2,474 lines are as shipped, the founder’s own words stay as a version. Later undos work. A version that is not there is refused; coach, administrator, invited coach, parent and guest are refused. No request left the machine  |
| Q303-2-14403 | PASS | The button says "Accept"; no number is named; Your role follows  |
| Q303-2-14405 | FAIL | The Feedback picture on Welcome is the same old one QA-DEF-14405 (S4), known open |
| Q303-2-14461 | PASS | "… avatar" comes from the library now; without the mark stand only the coach’s own data and lines of the course library  |

## The spoken week on `v6/batch-dec24k` @ `d7da6230`, at P125's request
Expected results: `EXPECTED-3.md`, written before the run; two more lists of sentences were added after it and are marked in `g-week.check.ts`. 78 sentences: 62 right, 7 said not to be read, 9 wrong without a word, one of them only because my own expectation was not clear ("on Sunday at 10 am" after "every day"). The build before (`0cef22728`): 17, 23, 38.
| Row | Result | Seen |
|---|---|---|
| Q303-3-REALVOICE | NOT RUN | Not done The voice service is not in the local stack; its answer was made up |
| Q303-RT14464 | FAIL | Except, excluding, but, but not, apart from, other than, off, closed, holiday, not on, never on, chhodkar, chhutti: right, and a second class on the day left out stays. Both reported sentences are right. "Without", "leaving" and "skip Sunday" still make a class on Sunday only: "Dance every day leaving, Sun 6 PM" QA-DEF-14464 stays open for three words: without, leaving, skip |
| Q303-RT14465 | PASS | "Class 5", "Class 5 A", "Class 10 maths", "Class B" stay; "a class on Monday" gives no name; "Class 5 pm" is an hour. Saved so  |
| Q303-3-HALF | FAIL | 5 PM, 5 PM and 6 PM, with the names "Music half past", "Music quarter past", "Music at quarter to"; nothing is said. Old and new build alike QA-DEF-14468 (S3) |
| Q303-3-HINDI | PASS | Days, ranges, hours in words and Hindi digits, days left out, full stops and mixed letters are right; "5 baje" alone is said. Half and quarter hours are not read; the screen says so, with a wrong reason (14469). "कक्षा 5" becomes "Class 5" (14470). No wrong day or hour  |

## The last defects on `v6/batch-dec25a` @ `3b8e719f`, at P125's request
Expected results: `EXPECTED-4.md`, written before the run. The 78 sentences of the last retest: 77 right; the other is the expectation that was not clear. 56 new sentences: 45 right, 4 said not to be read, 7 wrong without a word (14471, 14472).
| Row | Result | Seen |
|---|---|---|
| Q303-4-14405 | PASS | Feedback picture: Coordination, Focus, Effort, Ball control, Balance, all words of the football course; same layout as the screen. Attendance and Fees agree too  |
| Q303-4-14441 | PASS | The line stands under the logo at once, on a dark ground, on every slide, and goes when the connection is back. The buttons do not move; with double text size the page grows and scrolls. Create account says it as before  |
| Q303-4-14464 | PASS | "Without", "leaving", "skip", "minus", "barring", "ke alawa" and के अलावा take the day away. "Bar Sunday" is asked about. "Karate every day leaving Tuesday at quarter to 6 pm" is saved on six days, 5:45 PM  |
| Q303-4-14468 | PASS | All minutes right but "quarter to 12 noon", which is not read and is said (14472)  |
| Q303-4-14469 | PASS | All right. साढ़े पाँच without morning or evening makes no class and is said  |
| Q303-4-14470 | PASS | The first three stay as written, also in the database; the last is योग  |
| Q303-4-NAMES | FAIL | "Every Child Can Draw" becomes "Child Can Draw", before and after the hour, and beside "every day"; no notice. "Everybody Dance", "Half Marathon Training", "Skip Rope", "Without Limits Dance", "Quarter Final Prep", "Early Birds Yoga", "Evening Ragas", "Second Steps Dance" stay whole QA-DEF-14471 (S4) |
| Q303-4-PHONEAPP | NOT RUN | Not done Only the browser is here; a browser cannot open the app without a connection |
| Q303-4-UNKNOWN | FAIL | "Alternate", "every second", "fortnightly" and "bar" are asked about. "On the first Sunday" becomes a class on every Sunday; "around", "for 90 minutes", "onwards" become part of the name; no notice QA-DEF-14472 (S4) |

## 14471 and 14472 on `v6/w8-week` @ `44d1236a`, at P125's request
Expected results: `EXPECTED-5.md`, written before the run. 42 new sentences: 25 right, 14 asked about, 3 wrong without a word (14473); on `3b8e719f`: 14, 4, 24.
| Row | Result | Seen |
|---|---|---|
| Q303-5-REST | FAIL | The names stay whole. Left: see 14473. Old and new build alike QA-DEF-14473 (S4) |
| Q303-5-14471 | PASS | "Every Child Can Draw", "Every Little Step", "Every Beat Counts", "Every Voice Choir" stay whole, also beside "every Monday", and in the database. "Every day" and "every Monday" are no name; "every evening" is asked about. "Every weekday" goes into the name (14473)  |
| Q303-5-14472 | PASS | English: every such word is asked about ("We did not understand “first” for Dance on the first. Check the day and time."). The class stays in the list on every Sunday until the coach removes it. "For 45 minutes" and "for 90 minutes" are saved with the right end. When nothing is read: "We couldn’t read that", for 2.3 seconds. In Hindi "the first Sunday of the month" is not asked about (14473)  |
| Q303-5-OLDLISTS | PASS | All that were right are right. None is wrong without a word but the one whose expectation was not clear  |

Still open from this session: 14473 (S4). V6-R-26 was not tested again.

## For P125 to rule on (first round; all answered on 24 Dec)
- **14400:** `202612232160` leaves experience and qualifications in the guest's answer on purpose; 06-CONTENT-LIBRARY section 1 says such text is no longer shown, and no V6 screen lets the coach read or remove it. No ruling in 05-DECISIONS.
- **14424:** the kind "home tutor" can be chosen in Settings, but nothing a V6 coach says leads to it.
- **14440:** seen only while the server refuses. Rated S3 because the label is untrue; as an S4, V6-R-33 would pass.
- **14442:** holds for a database without a release. Whether the hosted project has one was not looked at.

## Limits
- The local database had every SQL file but `202612050041` and `202612231910`, so also `202612251400`, which is **not applied** on `parentplus-dev`. Questions about spellings of names can differ there.
- JIT was on until about 18:25 UTC and off after that, as on `parentplus-dev`. The stopped REST runs were repeated; one first screen run of V6-R-24 may have been measured with it on, and passed.
- NOT RUN: the real voice, photo and transcription services (not in the local stack; answers made up where a row says so); V6-SCR-11 Verify your number (switched off); `/admin/courses.html` and the admin "Forgot password"; a real phone; a real https address for shared files.
- Pictures were compared with the prototype by eye, not measured by machine.
- The admin page has the hosted address in its script. Its 23 requests were sent to the local services; the log shows none left the machine.
- The images of the sign-in and REST services came from Docker Hub, same names and versions as the recipe, because the recipe's registry refused more downloads.

## Own slips, repaired before judging
- Two controls in `d-library` could not fail; my first count of "one line" took the shipped alternatives for faults; the history rows of `d-course` used a wrong word for "put aside"; `d-owner10` first looked for the bell under a wrong name.
- Two runs without `A3_OUT` wrote into stray folders in the checkout; removed.
- For a few minutes a fourth browser ran beside the three allowed; it was stopped and its doors were walked later.
