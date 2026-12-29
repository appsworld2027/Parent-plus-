# `v6.6/roster-photo` a69ff503c (P354, QA-DEF-15049): MERGE

P358, 28 Dec 2026. One commit on development 20822620b: under "Import from a photo" the app says "Google reads the photo for the names. We do not keep the photo."

- **The words are true.** Read in `supabase/functions/scan-roster/handler.ts`: the photo goes to Google Vision only and is written nowhere, neither stored nor logged. The sentence says "we", so it promises nothing about Google. The hosted copy of the function: not looked at.
- **The right place.** Same style as under classes from a photo (`ClassSheet.tsx:112`). It is the only door in V6 that sends a roster photo.
- **V6-R-79, P354's question: no second tap needed.** The rule asks for a tap on a button that says so, and the master for what leaves the phone to be said beside the button. Both hold now: the button says "from a photo", the line says who reads it, and nothing is sent until a photo is chosen. A "Use this photo" step, as classes have after the camera, would help against a wrongly chosen picture; that is a new step for P314 to weigh, not a fault here.
- **Look** (`roster-photo-a69ff503c.png`): at 320, 390 and 430, and with 200 percent text, nothing is cut or covered. The V6 comparison leaves out this one sentence only.
- LOW: a screen reader hears the button before the sentence, as in classes from a photo. An accessibility hint on both buttons would say it first.

**Ran:** typecheck clean; unit 144 of 144 (students, words); check:v6 and check:library pass; browser 27 of 27 (addstudents, with six of my own for the widths). **NOT RUN:** the full suites, a real phone, the hosted reader.
