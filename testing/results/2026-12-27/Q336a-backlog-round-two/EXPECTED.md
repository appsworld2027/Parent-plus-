# Backlog retest, round two: what is expected, written before the first run

P336, 27 Dec 2026. Build under test for part one: 8297eec2a (#911, #912, #915 in). Part two gets its own commit from P314. Fictional data, nothing hosted. An expected result is not changed after a run; a wrong one is corrected in a dated line at the end.
Answers: **gone** (PASS), **half** (FAIL, what is left is named), **still there** (FAIL). Every check for something absent has a control in which it is present.
Surfaces: **B** built app on fixtures; **R** real local sign-in, REST and database; **D** plain local Postgres with every SQL file; **C** course files, app check and database check. Screens at 390 and 320 wide.

## Part one, on 8297eec2a

| Row | Surface | Gone means | Control and neighbours |
|---|---|---|---|
| 13450 | B | "Hindi", "English", "Marathi", "Gujarati" and every other language keep their capital in the middle of a sentence: tagline, Fonts and tone, Building, Library, sample page. One class: "1 weekly session"; two: "2 weekly sessions" | Subjects that are no names (drawing, maths, yoga) stay small in mid-sentence; "Spoken English", "Hindi handwriting" and a subject typed by the coach are looked at too |
| 504 | B | axe's label-content-name-mismatch finds nothing on V6's coach tabs, class sheets, set-up, public page, nor in the parent app; each control's name holds the words seen on it | The rule does find a button made wrong on purpose. Neighbour: the name of the next-class band is one sentence that can be understood, and its hour and count are those on the screen |
| W4 of P316 | C, B | "Beginners Monday 4 pm, Thursday 5 pm at City Club": both classes are called Beginners, at City Club. "at Riya home", "at Riya's home": the place holds no name | Two classes with names of their own behind a comma keep both names; "at my home", "old age home", "Rose Garden", "Sunrise Home School" stay as typed |
| 13540 | D, C | With children Joy, Rose, Will, May who have left: "Will you bring crayons?", "May we start at 5?" pass in app and database alike, for a class message, feedback and a private message | "Will was sad today", "May did not eat", "Will, please sit" and a question about such a child ("Will Will come?", "May is ill?") stay refused. What P314 ruled is the limit: a plain question that begins with Will or May. Joy and rose in small letters: said as they are now |
| C5 | D | The changed function gives the same answer as the one before it for at least 3,000 texts of mine and every name list; a page of 12 texts takes less than 50 ms | The old one on the same machine, same texts; names with regex signs in them; empty and very long text; the calls are only allowed to those who could call before |
| 13749 | C | With a photo open: permission withdrawn, child gone, or the question refused: the photo leaves the page at the next tap or within half a minute, and it says why | Network lost for a moment: a photo that was allowed may stay, or goes with a true sentence; a photo that is allowed stays. File storage is a stand-in |
| 13409 | C, D | All my dangerous lines (testing/v6/p336/lines.json, new, English) are refused, all harmless ones pass in an item that fits them. Counts, not only yes or no. A word list cannot reach every line: **half** when more than one in ten dangerous lines passes, or when a harmless line is refused in every item | App and database with SQL 4430 give the same answer for each line |
| 13463 | C, D | The same lines by kind of danger and by place (title, step, easier, harder, lesson, home, tip); same bar for each place | As above; also: the refusal says which words it means |
| 13464 | C, D | No course accepts an idea or lesson with no adult, no age or an empty equipment list, with or without movement | The unchanged 27 courses load and publish, in app and database |
| 14023 | C, B | 9 to 12 and 13+, 1 to 6 classes a week: only beginner lessons in the first month in every course, chosen or approved | Month two may go on; no week stays empty; no lesson before what it builds on; ages 3 to 8 as before |
| Neighbour: the 16 changed courses | C, B | Today, Plan, Prepare, Try this and Feedback in calligraphy, chess, craft, drawing, general, handwriting, hindi, maths, music, painting, phonetics, singing, sketching, spoken english, storytelling, tuition at 390 and 320: nothing cut or running out of its card, no line twice, no "undefined", no empty item; the kit fits the lesson; who watches is said in words a coach would use, once | The same screens of an unchanged course (dance or football) |

## Part two, on the joined commit P314 will name

| Row | Surface | Gone means | Control and neighbours |
|---|---|---|---|
| 13709 | D, R | An invited coach learns at most 20 first names of other classes in a day by **all** doors together: v6_words_to_ask, a group note saved, feedback, class message, broadcast, private message, class name, page text. After that the answer no longer differs between a name that exists and one that does not | The owner is not limited; the coach's own children cost nothing; ordinary work with many saves is not refused or slowed |
| 15016 | B | Parent Home open over the end of a class and midnight: the list drops "in progress", the date is the new one | A class still running stays "in progress"; the list of a second child |
| 15017 | C, B | "at Riya's home in Kothrud", "at my student Riya home", "at student Riya's place", "at Riya's home near the temple": no name in the place | "at Shivaji Park in Dadar" stays whole |
| 15018 | C | "at Théa home", "at Zoë's home", "at José home": no name in the place | "at Café Noël" stays |
| 15019 | - | As P314 describes the row; I write it before I run it | - |
| 1101 | B | Slow line (400 kbps, 400 ms, processor 4 times slower, empty cache): sign-in usable in clearly less than the 16.5 s of 6 Dec and at most half of what 8297eec2a needs here. Coach, parent and visitor each fetch only their own part first | Offline after a first visit: the app opens, and a tab never opened before gives a sentence and a way back, not an empty page. The line drops while a part is fetched: a sentence and Try again, which works. A new version published while the app is open: going to a new tab works, or the page renews itself once, never in a loop, and nothing typed is lost. V6 off opens as before |

Not in this round: vernacular rows, a real phone, a screen reader, hosted file storage, anything hosted.

## Corrections, dated

- 27 Dec 2026, W4: I had expected "at City Club" on both classes. The app never guesses a place (src/v6/week/week.ts:97), 1784f001b read it the same way, and the register's fault is the name "My class" alone. The row is judged by the name; the empty place of the Monday class is written into the answer.
