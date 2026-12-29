# Coach Plus V6.6 live preview, independent walk, 29 Dec 2026, 02:17 to 02:58 UTC (7:47 to 8:28 AM IST)

Address: https://parent-plus-varcel-git-v66-development-appsworld2027.vercel.app (asked for as commit b7b0dd770; the page does not show its commit, so I could not confirm it. Bundle seen: index-085cdc2b4727cf0fe9e4c3dee404954e.js).
Real database parentplus-dev. Chromium 390 x 812, pretend microphone and camera, Asia/Kolkata. Invented people only.
Accounts made through the app: p314-v66b-coach@example.test (Tara Finchley, "Tara's Drawing Classes"), p314-v66b-parent@example.test (Nila Finch).
Children: Aarav Finch, Diya Kestrel, Kabir Lark, Mira Plover, Mira Wren, Rehan Teal; later Zuno Marsh, Pella Reed, Orin Dale.
Classes: Beginners Tue/Thu 8:05 to 8:25, Explorers Mon/Wed 5 to 6 PM; later Sparks Tue 8:25 to 8:35. Both Tuesday classes really ran during the test.
Pictures are NN-*.png in this folder; full log in log.json.

| Step | Result | What was seen | Pictures |
|---|---|---|---|
| 1 Open, sign-up, set-up | PASS | Welcome pictures move and are sharp. Sign-up, profile, academy, two classes from one written text, six children, each put in a class | 00 to 21 |
| 2 Four tabs, Record, Home | PASS, see fault 1 | All tabs and the Record sheet open. Back to Home from Classes, Students, Feedback: full page in the first frame, no grey cards. Grey for a moment after a child was added | 22 to 24, 129 |
| 3 Attendance | PASS | 4 present, 1 absent, Done: "4 of 5 marked present" on the first Home frame (about 0.6 s after Done) | 60 to 63 |
| 4 Record: note, photo, voice | PASS | Sheet up in 0.1 s; "Beginners drawing, Tue, 29 Dec" chosen by itself. Note, photo (deleted after saving), sound with words: all still there after a reload | 64 to 71, 82 to 86, 134 |
| 5 Class review by writing | PASS, with fault 3 | "Which Mira?" with both names; Save waits for the answer. Saved; Aarav's page 3 lines, Mira Wren 1, Mira Plover none, My teaching has "I spent too much time explaining the rules" | 88 to 96 |
| 5 Worrying line | PASS | "Kabir fell and hurt his knee" is asked: "You said Kabir. Who is it?" and "This line stays with you. It is never offered for a parent." Also "Kabir is marked away in the register." Same line for Aarav, whose parent is connected: "Write to a parent" filled in his other lines and left the knee out. Kabir: empty box | 98 to 106 |
| 6 Parent and picture | PASS | Families > Invite opens the right sheet; parent asked; the notification opens the question itself; confirmed; parent agreed to photos. Picture and caption reached the parent. Taken back on the recording's own page. A fresh address still opened 1.8 s after, refused (400) when next noticed at 10.2 s; parent's open page dropped it between 10 and 30 s: "This picture is no longer shared with you." After 11.8 minutes: 400, no picture. The addresses live 10 seconds, so the refusal I saw is the expiry | 25 to 45, 72 to 81, 135 |
| 7 Feedback by voice, service OFF | PASS, with fault 4 | Before the tap: "The recording is sent once to be turned into words, and is not kept there." Speech service was OFF at 02:25 and 02:46 UTC (503 OFF): "Voice isn't available right now. Type it instead." Typed message was sent and read by the parent. Requests to voice-notes in the whole walk: 0; the only upload was the shared picture | 46 to 54, 131 |
| 7 Page hidden while recording | PASS | Real second tab in front (visibilityState hidden): the microphone track ended by the time the tab switch had finished (well under 0.1 s), nothing sent; on return "Your recording waits here. Tap to turn it into words." | 55 |
| 8 Import from a photo | PASS | "Google reads the photo for the names. We do not keep the photo." stands before the tap. An invented list was read correctly; its heading "Class list" was offered as a child too. Not added | 12, 56, 57 |
| 9 Review offline | PASS, with fault 2 | Done twice (adding to a review; a whole new review). "Not saved yet. Keep this page open". Online again: one save request each, notes there once, also after signing in again | 120 to 127, 136 to 141, 149 |
| 10 Sign out | PASS | Asks first, then Welcome page. Kept sound and session gone; no name or text left in the page or on the phone (left: coach's id with settings, and a time mark). Address opened again: Welcome | 143 to 147 |
| 11 Console | See below | | log.json |

## Faults
1. S3. Home can stay on grey cards while one database call is slow. Seen once: after adding a child, Home was still grey about 4 s after opening it (picture 120; I had just gone offline). In the same seconds `class_lessons` ended with 500, "canceling statement due to statement timeout" (02:43:08). 1 of 137 calls. The link between the two is my inference from the times. Three more tries did not bring it back (grey 0.3 to 0.7 s only). To look for it: add a child, go to Home at once, with a slow answer from class_lessons.
2. S3. A review not yet saved is shown as saved. Offline: end class, review, Save, Done. Home says "CLASS REVIEWED ... 2 notes saved" although nothing was sent. The yellow line above does say "your changes are saved when you're online again" (picture 140).
3. S3. "Who your notes mention" leaves out a child named in a class note. Quick note for the class "... Diya Kestrel mixed two colours", kept in the review: My teaching says Diya "None", and the line is not on her page (pictures 90, 96).
4. S3. When the speech service is off, the message is gone after about 2 s; what stays is "Your recording waits here. Tap to turn it into words.", which fails again on every tap (pictures 49, 50-again2, 50-again7).
5. S4. Small things:
   a. "Save 10 notes" then "9 notes saved" (92, 96-fb).
   b. Ages written in the class text ("ages 5 to 7") are dropped without a word; the plan says "ages 3-12" and asks again (08, 58).
   c. Empty class > Attendance leads to typing new names; children already in the app cannot be picked, only one by one from their pages (17-att). 
   d. Add a Batch: after "Save my classes" a second "Confirm my week" is needed, then the first set-up pages run again (111 to 114).
   e. "Add to a class" and "Share feedback" touch each other (18-kid).
   f. The parent's app still says "Connection request sent" above "Your coach is connected" (41).
   g. Text offered to a parent reads "Aarav: unsure at first but became more confident" (102).
   h. The two "I checked ..." boxes in the invitation look like labels until tapped (26, 39).

## Console and requests
- review-words: 503 OFF, 4 times. Expected.
- review-sort: preflight refused (CORS), 2 times, console error plus failed request. Expected; the app went on with its own rules.
- moment-notes: never called in this walk.
- class_lessons: 500 statement timeout, once. NOT expected, fault 1.
- Offline steps: 343 failed requests, all "disconnected".
- No page error, no other failed request. The Welcome fonts and all later ones (37 answers) were 200 font/ttf, none HTML.
- The short extra browser used for the hidden-page test logged requests only, not console lines.

## Faults of the 28 Dec walk looked at again
Invite from Families: fixed. Notification opens the request: fixed. Take back on the recording's page: fixed. "AI idea" label now "Idea": fixed. Quick note offline during a class: not tried again.

## NOT RUN
Speech service ON. A real phone. Quick note offline during a class. Video. Picture refused before the parent agreed. Withdrawing the agreement. Confirming the commit number.
