# Q303 expected results, written before the first run (P303, 24 Dec 2026)

Build: `v6/integration` @ ee1d6e378. Basis, in this order: the locked prototype, `01-PRODUCT-SPEC.md` sections 3, 4, 6 and 7, `05-DECISIONS.md` sections 4 and 5 (recorded rulings). Taken from no builder's test. All data fictional; local services only.
Control rule: every check must be able to fail. Each one asserts on a changed fact (another subject, age, day, number of children, course) or has a known-bad partner.

| Rule | PASS only if |
|---|---|
| 01 | On Today, Classes, Students, Feedback the bar holds exactly these four in this order; on no screen a fifth; owner, administrator and invited coach alike |
| 02 | Logo, today's date in the academy's zone, bell, three bars on all four tabs. Dot absent with nothing waiting, present after a real enquiry or update, gone when dealt with. Another day gives another date |
| 03 | Computed colour of ring, band, two add buttons, three door icons is one colour; after another palette all of them change to the same other colour |
| 04 | Same six choices for two coaches give the same computed look; every choice is one of a fixed list |
| 05 | Themes and palettes offered are the same for Female, Male and none; they differ between subjects |
| 06 | No colour, font, sentence or picture literal in src/v6 screens (own scan, tried on a planted fault) |
| 07 | Picture file hashes: no file used for two activities; pictures beside an idea belong to it; looked at by eye for schedules or people in class |
| 08 | With reduced motion no slide, flip or celebration moves (two pictures seconds apart equal); without it they do (control) |
| 09 | A fourth subject cannot be chosen; order of choosing drives words, theme and course; another first subject changes all three |
| 10 | "Other" typed twice gives the same look and course; no other subject's lessons shown |
| 11 | 2 letters: no request, no result; 3 letters: name and area only in the raw answer; a hidden academy never, by screen or by REST, also with its exact name |
| 12 | Three days of one class at one time are one row; another time is another row |
| 13 | Confirm my week, then building, page snapshot, Make it yours, Today, in this order |
| 14 | "I'll add this later" and "Skip to Today" reach Today from every place they stand, also offline or with a lost answer |
| 15 | Each of the 12 stages arises from rows alone; the order of precedence of the specification holds when two are true; no setting changes it |
| 16 | Never more than one outlined card in any of the 12 stages |
| 17 | The band's text changes each second, counts down truly to the class, and a tap on its left, middle and right opens that class's plan |
| 18 | No words of blame, zero or loss after a missed week; weeks counted equal weeks really taught |
| 19 | After 7 and after 30 days: the reassuring sentence stands above every question or button |
| 20 | Empty day: only "+ Add a class"; no cancel, reschedule, make-up in text or controls |
| 21 | No actions before a tap; only the tapped class has them; gone on second tap and on another day; two classes a day never mix |
| 22 | Exactly the four, with real effects read back from the database (message, cancelled, moved); staff see what the database allows them |
| 23 | Add on an empty day returns to that same day, class listed, its actions open on a tap |
| 24 | Nothing in any family's answers before approval; after it, exactly the approved text; also with a lost answer (once, not twice) and by REST as an invited coach |
| 25 | Child without class saved; same name twice gives a warning and two rows |
| 26 | Group text with a child's name refused by app and by database; a child's message read by that child's parent only. Open on purpose: spellings of names across scripts (QA-DEF-13739) are recorded, not counted as new |
| 27 | Tidied text holds no fact that was not said; an unclear name is asked; answer decides |
| 28 | Month = round(sessions a week x 52 / 12), hours likewise, for three different weeks |
| 29 | Label "hypothetical" in sight; result equals own arithmetic from the coach's numbers; no fee or number not set by the coach |
| 30 | Before publish and after unpublish a guest gets nothing (screen and REST); live in between |
| 31 | A question with a known fact answers that fact; without the fact, or about something else, goes to the coach; changing the fact changes the answer |
| 32 | Guest without session views, asks and enquires; the coach receives it |
| 33 | Each screen in loading, empty, offline and server error: V6 look, no blank page, no endless wait, no false sentence |
| 34 | One change in Make it yours changes Today, page, card and poster; screens do not read look tables themselves |
| 35 | One list with ids; specialisation changes the lessons without changing a chosen look, and a chosen look changes no lesson |
| 36 | No step asks for a persona; type follows the facts for 13 made-up coaches; correction in Settings stays after sign-in elsewhere |
| 37 | Kit and age are asked only where a lesson needs them; leaving them alone never blocks; the answer changes the lesson safely |
| 38 | Saved idea is kept; dismissed twice never returns (also next day, other phone); others still come |
| 39 | Look set on phone A stands on phone B and after signing out |
| 40 | No sentence claims likeness; avatars come from the library |
| 41 | Screens hold no words of their own; a published change of a line shows on its screen |
| 42 | For every theme and tone exactly one line per place, in shipped data and in the database |
| 43 | Free text for tone, colour, theme is refused by REST; no free-text box for app copy |
| 44 | Page, poster and brochure hold library words plus facts; earlier free text in the database is not shown |
| 45 | With the wording request failing, hanging or malformed every screen still has words |
| 46 | Character equals subject and gender in ring, card, poster, WhatsApp; none chosen gives the neutral one |
| 47 | "make-up" in no screen, menu or route; its code still in the repository |
| 48 | Admin edits, publishes, app shows it without a build; undo restores; a coach cannot |
| 49 | Slides alternate character and app picture, four screens, each with one benefit; pictures are photographs of the present app |

**Stages 1 to 12:** made from rows, compared with `reference/journey` for order of parts and with the table in section 3 for facts; each again in another subject.
**Setup paths:** found the app by text, by hand, by voice (voice and photo services are not in the local stack: refusal and own review only, else NOT RUN), later, skip; invited coach; academy found by search; a reload at each step.
**13 kinds:** made from facts only; name of the kind, next step and words fit; the facts changed so that the kind changes.
**Roles:** owner, administrator, invited coach, parent, guest. **Conditions:** offline, two phones, lost answers.
**Verdict:** a rule with an open defect of S1 to S3 against it is FAIL; S4 alone does not fail a rule. R-26 is reported FAIL if its open step is not built, as known.
