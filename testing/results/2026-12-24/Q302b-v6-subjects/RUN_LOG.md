# Q302b: what coaches of the other subjects share, and QA-DEF-14200 again (session P302, 24 Dec 2026)

**Build:** `v6/batch-dec24i` @ `72198ea1`, local services, fictional coaches made in this run. Nothing hosted was contacted.
**Result:** 17 rows: 8 PASS, 9 FAIL.

- **QA-DEF-14200 is fixed**, V6-SCR-34 passes. One small rest: 14223.
- **16 other subjects**, a woman or a man each: 60 QR codes (with the four main subjects) all open the right coach's page. No page, card, poster or brochure has a word of another subject.
- **PASS:** music, dance, cricket, craft, skating, singing, martial_arts. **FAIL:** chess, yoga, badminton, handwriting, maths, storytelling, swimming, painting, hindi, all for one cause, QA-DEF-14220.
- Handwriting stands in no list of setup, so its subject was set by a row in the local database. The browser tab then still said "Phonetics & Reading"; with a subject changed on the screens the tab is right, so this is no defect.
- Swimming is a held course: it shows the gains for every class, as decided.
- **NOT RUN:** the other gender of each subject, a coach of two subjects, a real phone, the system share sheet, the hosted preview.
