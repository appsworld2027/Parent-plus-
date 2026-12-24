# Q284 expected results, written before the run (session P284, 24 Dec 2026)

**Rows under test:** V6-SCR-36 (Programme brochure) and V6-R-44 (library wording plus the coach's facts, no free-text box).
**Build:** `v6/integration` @ `df7ca29c8`. **Baseline:** the locked prototype (`SC.brochure`, `SC.creative`, `pubPage`, `SC.par_open`), 01-PRODUCT-SPEC V6-R-44, 03-SCREENS V6-SCR-36, 05-DECISIONS lines 105, 150, 278, 279, QA-DEF-13576.
**Independence:** P284 built none of this. The code of the brochure was read before this list was written, to find the ways to the file; what is expected comes from the baseline.
**Known, not counted against a row alone (P125):** NRTY-01, a child with the coach's own first name stops the files (P281).

| Row | Expected |
|---|---|
| S36-01 to 04 | The brochure screen is V6's for drawing, phonetics, gymnastics and football: words, places, sizes, colours. Only the coach's own facts may differ |
| S36-05 | Nothing is cut off or overlaps at S, M and L text on 320, 390 and 430 |
| S36-06 to 09 | The shared PDF of each of the four subjects says what the screen says: the subject's programme, "with Coach <name>", every line under "What your child will gain", the whole "At a glance" line |
| S36-10 | A week of 9 classes: all 9 class times are in the file. A week of 30: all 30, on further pages, none cut |
| S36-11 | A coach without ages, area or classes: neither the screen nor the file invents a fact |
| S36-12 | The file can be read as a page: no words cut, on top of each other or outside the paper; the code leads to the coach's page |
| S36-13 | A name, area or class name the file cannot print, or a very long one: the coach gets a true file, or is told why not. Never a silent loss |
| S36-14 | Real local services: a coach who signs up, sets a week and publishes gets the same screen and file from the database's own answers |
| R44-01 to 04 | The page snapshot, the parent's page, the poster and the brochure of the four subjects say V6's own sentences word for word, with the coach's facts in them |
| R44-05 | No box for free words about the coach, on Your page, Kit, Poster, Brochure, Create & share. "Correct what parents read" takes only ages, area and fee note (05-DECISIONS line 105) |
| R44-06 | Free words from the earlier editor (about, experience, qualifications, philosophy, programmes) stand nowhere: snapshot, parent's page, poster, brochure screen, brochure file |
| R44-07 | Every sentence in the brochure file is fixed app or library wording, the same for every coach, and true for this coach, also when the course is approved and when a fee note is given |
| R44-08 | The poster file and screen say only V6's words and the coach's subject and name |
| R44-09 | Real local services: a page published with old free words in the database shows a guest none of them |

**Control pair:** the comparison of file and screen must fail on a file with one gain and one class time taken out.
