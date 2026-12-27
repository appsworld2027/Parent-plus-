# Q284: the brochure and library wording (session P284, 24 Dec 2026)

**Rows:** V6-SCR-36 **FAIL**, V6-R-44 **FAIL**. **Build:** `v6/integration` @ `df7ca29c8`. **Expected results:** `EXPECTED.md`, commit cec8e7ce7, before the run.
**Result:** 23 checks: 15 PASS, 8 FAIL. New defects 13800 to 13803 (two S3, two S4).

- The screens are V6's. What was missing in the file (QA-DEF-13576: gains, At a glance, class times after the sixth) is there. Both rows fail on the file's title, which is not the screen's and can be the coach's old free words.
- **Known, not counted:** QA-DEF-13735 (a child with the coach's first name stops the files, P281). Not run again.
- **Two ways to run:** fixtures where the day must be fixed or V6 is measured; everything about the title, old words, Hindi and approved courses on the local services of `testing/v6/w7/stack/up.sh`, with every SQL file except 202612050041 and 202612231910.
- The app was served there under an https name, because a file is made only for one; the browser keeps such a page away from this machine's address, so the test carried the services' answers over unchanged.
- In the fixtures the published page has no subject, so their files are titled "Classes with ...". That title is the fixture's, not a fault; the titles above come from the local services.
- **Control:** a file without its first gain is noticed. For drawing the comparison names it; for phonetics and gymnastics the same words stand in another line of the file, so that control says nothing there. The class times were counted one by one by day, time and group.
- Corrected during the run: my first way to the marketing kit does not exist for a coach without classes, and two services were not reached at first. Such runs are not counted.
- **Independence:** P284 built none of this; the code was read before the expected results were written.
- **Repeat:** `LOOK2_OUT=<folder> PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 npx playwright test -c testing/v6/w7/playwright.config.ts look2-real`; `look2-file` needs the V6 server of `playwright.v6.config.ts`.
- **NOT RUN:** a real phone's share sheet, Safari, Firefox, a screen reader, the hosted database.
