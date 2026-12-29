# Coach Plus V6: what is built, and the backlog

Status: APPROVED, kept current. Written 25 Dec 2026 by P314 on the founder's word ("take those pendencies and create a backlog to be completed"), when all V6 sessions were completed. This is the one list of open V6 work. Faults are described in full in [testing/QA_SESSION_STATE.md](../../../testing/QA_SESSION_STATE.md); decisions are in [05-DECISIONS.md](05-DECISIONS.md); the history of the build is in [LANES.md](LANES.md). When an item is done, take it out here in the same change.

> **V6.5 is built and merged (26 Dec 2026, #907)**; follow-up merged too (#909): "Keep link working" and 6207 (SQL 4120 and 4330 live since 27 Dec), files under Safari's rule, QA-DEF-15012 to 15015. V6.5: [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md); what the app had of it: [05-DECISIONS.md](05-DECISIONS.md) section 23. This list stays the one list of open faults. Vernacular items (B1, B2, 14986, 14473, 14911, 14968, 13729, 14906) are parked by the founder.

> **V6.6 is being built (founder, 28 Dec 2026), branch `v6.6/development`:** [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md), lanes in [LANES.md](LANES.md). Its rows below say where each part stands; TRACE.csv has the detail.

## 1. What is built, feature by feature

"Built and tested" means: code, automated tests and an independent look exist, on fictional data. It does not mean ready for real families: nothing has been tried on a real phone.

| Feature | State | Open in it (section 2 and 3) |
|---|---|---|
| Welcome, create account, sign in | Built and tested | Google sign-in is off until the founder has a Google client |
| Password reset, coach app, parent app and Admin | Built and tested; the founder reset a real Admin password by e-mail | A real e-mail in the main app on the newest version |
| Set-up: profile, academy, week by hand | Built and tested | - |
| Set-up by voice, photo or text (V6.4, one sheet, AI reads, coach checks) | Built; robots pass | A person on a real phone; newest AI text not deployed; 100 free questions a day for each of two models |
| Building, coaching page, Help, Make it yours, Library | Built and tested | - |
| Invited coach: invitation, role, assigned classes | Built and tested | The number check is left out on purpose (OD-5) |
| Today with its 12 stages | Built and tested | Small wording faults |
| Classes: week, add, cancel, reschedule, broadcast, attendance | Built and tested | - |
| Plan, prepare, try, ideas, roadmap (course library) | Built and tested | Courses must be read and published by the founder; no more courses for now (founder, 25 Dec) |
| Students: add, one child, private conversation | Built and tested | - |
| Feedback by voice, quick or typed; review; sent | Built and tested | Voice with a real microphone; names in Indian languages (B1) |
| Protection of children's names | Built and tested; one step left on the database | SQL 202612253700 |
| V6.5: publish, celebrate and share the page; one page for coach and parent; one address for good; own picture in link previews | Built and tested | CHG-18 to 22, 25; database and server (09, section 5) |
| V6.5: set-up screens: Your page is ready, lists that scroll inside, counts, one text size | Built and tested | CHG-23, 24, 26, 29, 30, with A1, A2, A5 |
| V6.5: title bars of one height, main button always in sight, small texts | Built and tested | CHG-27, 28, 31 |
| V6.5: an age group for a class (OPEN-1) | Waits | The founder shows the screen in the prototype first |
| V6.6: Record button and Record anything; Recordings; what Record starts with | To do | CHG-32, 33, 34, 41, 53 (lane D); a real microphone and camera |
| V6.6: Fill in the notes for a video | To do | CHG-35 (lanes C, D); off until a free service with zero data retention is measured |
| V6.6: Class review, by voice, writing or taps | Built (P356), in review | CHG-36; NOT RUN: a real phone, Safari, a real speech or AI service (off) |
| V6.6: Class history, Saved class review, Activity memory, My teaching | To do | CHG-37 to 40 (lane E) |
| V6.6: Home, Class, Plan, Roadmap, Student, Feedback and the message to parents | To do | CHG-43 to 52 (lane F) |
| V6.6: a picture for a parent | To do | CHG-42 (lane G); agreement text needs a lawyer before real families |
| V6.6: database and server | To do | 10, section 6 (lanes B, C); 6.7, closing the cloud store for voice and video, only after V6.6 is in `main` |
| Marketing: page, card, QR, WhatsApp, brochure, poster | Built and tested | One wording promise (13434) |
| Growth, glance, observations, simulator, opportunities | Built and tested | - |
| Fees, academy, settings, notifications, menu | Built and tested | - |
| Parent pages: coach page, questions, interest, an update | Built and tested | 13509 |
| Parent Plus app (family space) | Works in its earlier look; V6 does not redraw it | No plan yet; see [PRD_STATUS_MAP.md](../PRD_STATUS_MAP.md) |
| Admin: wording and courses | Built and tested | - |
| Offline use and lost answers | Built and tested | - |
| Release to the public site (`main`) | Not started | Section 4 |

## 2. Backlog, in the order to do it

**In work since 27 Dec 2026 (founder: "Proceed with the open backlog items"), branch `v6/backlog-1`:** P327 the small faults that V6 shows and C3; P328 C5, 13540, 13749; P329 1101 (the app opens too slowly on a slow line); P330 retests everything marked "waits for the retest"; P331 reviews. Not in this round: vernacular items (parked), new lessons (13420, C4), what only the founder decides, and the earlier screens that V6 replaced.
Gone in this round and taken off the lists (P330, P336, P339): 13450, W4, 13540, C5, 13749, 13464, 14023, 13709, 15016 to 15020, W5, 504 and P330's fifteen (`testing/results/2026-12-27`).

A1 to A10 (14990 to 14998, 14985 and the item without a number) were repaired by P319 with V6.5 (900ec11e9, 26 Dec 2026); the independent retest is P321's. Only the Hindi part of 14986 stays. A11 is repaired by P322 (c55128ac5).

| Order | Item | Sev. | What to do |
|---|---|---|---|
| A5 | 14986: only its Hindi part is left (parked with the vernacular work) | S4 | `week.ts`; compare `testing/v6/v64/read-rate.mts` before and after. `week-read` uses the same rules |
| B1 | Names in Indian languages (14979, 14980, 14981): repaired in the app; the database step SQL 202612253700 (blob 27dfd28da) is reviewed, NOT APPLIED | S2 until applied | Checkpoint, apply on `parentplus-dev`, read back. Rest: "ઇશાય" is silent for 64 of 455 names, "Ravis" without apostrophe, 14968 |
| B2 | `week-read` in the repository is ahead of the deployed version 1 (Hindi days) | - | Measure the 28 remaining sentences, checkpoint, deploy, read back. Way back: deploy 82a7904b5 |
| C1 | The open faults of section 3 | S3 / S4 | Retest what is repaired; then the rest. The first retest of all of them was on 26 Dec 2026 |
| C4 | Extra lessons for ages 3 to 5 and others (`v6/lib-lessons-3`) | - | Not reviewed for children's safety. A child-safety reader and a coach first; never merge unread |

**Nobody may apply:** SQL 202612231910, 202612251400, 202612251700; blobs 09814c7e1 and f9a1ff73a. 202612232000 waits for the founder.

## 3. Open faults in the register, V6

From the independent retest of 26 Dec 2026 (P321 and P324, `testing/results/2026-12-26`): what passed is out, what a later commit repaired waits for its retest. No S1. 14999 is repaired in 09ea4934 and waits for the retest. Next free number: ask P314.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 13409 | S3 | Gate for new content is a word list: 40 of 45 dangerous lines pass | half on 8297eec2a (P336): 66 of 103 fresh dangerous lines are stopped, 1 of 60 harmless ones is refused. A list of words is never complete: the reader before Publish is the protection; stays open for the qualified reader |
| 13420 | S3 | No lesson for 13+ in gymnastics, football, music, maths, dance, yoga, skating, martial arts | still there on a0fb0e28: Football, music, maths, dance, yoga, skating, martial arts have them; gymnastics has none. P439, 29 Dec: open. Lessons for 13+ in src/curriculum/packs/gymnastics.ts, read by a qualified coach, then the load file in supabase/course-seed again |
| 13463 | S3 | Course library: gate for new content. Both merged: 17 of 98 caught, 81 pass; 3 of 42 harmless refused. Arts 7 of 78, sport 15 of 77. Hindi 0 of 11, | as 13409 |
| 13478 | S3 | Course headlines (arts branch): 3 S3, 5 S4 to fix before a coach gets it | not tried on 26 Dec: Hindi wording is parked (founder, 26 Dec) |
| 13479 | S3 | Course headlines (sport branch): 1 S3, 2 S4 to fix before a coach gets it | not tried on 26 Dec: Hindi wording is parked (founder, 26 Dec) |
| 13765 | S3 | A refusal that comes from the server does not show the word on the class sheets and in the private conversation | not tried on 26 Dec: Its rest is about unusual spellings (vernacular, parked) |
| 14906 | S3 | V6 off: no word that a name in another script could not be checked | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 13729 | S4 | App and database give different answers for one Cyrillic word | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 13777 | S4 | Four of eleven suggestions are wrong, Justin, Fathima, Balwinder and Aditya among them (known limit: 90 of 118 right) | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| G6 of P335 | S4 | A page published before the coach joined an academy tells once, at joining, which of its words are names of children there, uncounted | found by P335, 27 Dec; nobody yet. P439, 29 Dec: open. supabase, `recheck_on_staff_change` |
| K2 of P335 | S4 | The check of course texts passes "let go when your partner taps" for the whole lesson, not for that one sentence | found by P335, 27 Dec; nobody yet. P439, 29 Dec: open. One rule in src/curriculum/danger.ts, RULES_VERSION one higher, and every file in supabase/course-seed written again and loaded |
| K6 of P334 | S4 | On a slow line that works, a tap on Try again starts the file over: 86 s instead of about 45 | found by P334, 27 Dec; nobody yet. P439, 29 Dec: open. src/start/Later.tsx and Arriving.tsx |
| 15021 | S4 | Set-up by text: "House of Joy School", "Home of Football" become "Home" (made by the repair of W5; the coach sees it on Check your classes and can edit) | found by P339, 27 Dec; nobody yet. P439, 29 Dec: open. One line, `SOMEONES_HOME`, that must be the same in src/v6/week/week.ts and supabase/functions/week-read/check.ts (a test holds them equal) |
| 15022 | S4 | Set-up by text: "Tanvi's building", "the house belonging to Tanvi", "the house of yoga student Riya" (J2), "Riya plus Om's home" (J3) keep the name as the place | found by P339 and P338, 27 Dec; nobody yet. P439, 29 Dec: open. The same line as 15021 |
| 15023 | S4 | Set-up by text: "Rose and Lily Hall" becomes "Rose" | repaired by P439, 29 Dec (src/v6/week/week.ts, `onePlace`); waits for the retest |
| 15024 | S4 | After 20 refused name guesses in a day an invited coach's everyday notes with words such as story, posters or Diwali are refused too, until the day is over | found by P339, 27 Dec; follows from P314's ruling on 13709. P439, 29 Dec: open. supabase, `coach_private.note_words` |
| 14473 | S4 | "First Sunday of the month" in Hindi becomes every Sunday; "Every weekday" goes into the name | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14911 | S4 | "ओम पटेल" is refused beside a child written last name first, "पटेल रिया" | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14968 | S4 | The child's own form is still asked about when its ending sounds like the near classmate's last name (rest of 14913) | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14986 | S4 | The fixed rules keep "same days" in the name, and lose the name after a correction | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |

### V6 does not draw it: the founder decides

These are not repairs. The app follows the locked V6; changing them means changing V6 first.

| QA-DEF | Sev. | What is missing | What V6 shows |
|---|---|---|---|
| 13436 | S3 | Help to find the first student | Nothing |
| 13434 | S3 | "A safe, structured gymnastics programme" promises safety nobody confirmed (the promise of mats and supervision is gone) | That very sentence |
| 13437 | S3 | Words for a home tutor | "Your coaching business at a glance", "Hours / year" |
| 13439 | S3 | An overview for an owner with staff: who teaches what, what waits | The same Today as everyone |
| 13446 | S4 | The name of the next class | Only its time |
| 13496 | S4 | The name of the open academy on Today, Classes, Students and Feedback, for a coach in two academies (that it stays open after a reload is repaired) | Nothing |
| 13347 | S3 | Classes grouped by place for a coach with several venues | The place on each class |
| 13855 | S4 | Something other than noughts on Growth for a coach without a class (the words on Try are repaired, f6ad0e6c) | 0 / 0 / 0 |
| 3508 | S3 | A tone and a preview for a fee reminder, and a reminder before the due day | WhatsApp opens at once |

### Older faults, found before V6

Retested on 26 Dec 2026: 1902, 2104, 4101 and 6205 pass. Open on the earlier screens only, which V6 replaced: 2413, 2902 and 2905 among others. 5505 is kept by a provisional ruling.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 5505 | S2 | A copied class-media signed URL opens the image signed out for up to 60 s | not tried on 26 Dec: Kept by a provisional ruling; needs file storage |
| 508 | S3 | Open, fix track | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 1101 | S3 | Single 1.76 MB (479 KB br) JS bundle for Coach and Parent, no code splitting; sign-in usable only after 16.5 s on a 400 kbps / 400 ms link (DCL 10.6 s). Evidence Q11-P... | built in #913 (P329): 417, 411 and 582 KB, before about 1,160; waits for the retest. P339 on 9d3492917, slow line: coach 15.7 s, parent 15.5 s (before 36 and 37), a VISITOR still 20.0 s (before 36.9): that part stays open |
| 3301 | S3 | Auth service accepts passwords shorter than the 15-character rule | not tried on 26 Dec: A setting of the hosted sign-in service; left easy until launch (DEBT-21) |
| 3510 | S3 | Archiving a batch with upcoming classes is refused instead of the v4 second-tap confirm | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3705 | S3 | Teaching path: promise and empty-name refusals are wiped by the draft autosave when Approve is tapped soon after typing | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 12909 | S3 | Signup accepts `<15`-char password (11 chars) and documents 6-char min | still there on a0fb0e28: Account made |
| 3401 | S4 | Text fields cut input silently at their limit instead of refusing with a message | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3403 | S4 | A class saved on 2100-12-31 (an accepted boundary date) cannot be shown: the day fails to load | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3404 | S4 | A failed instructor save closes the form and drops the typed name | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3406 | S4 | Announcement and instructor failure messages carry no support reference | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3702 | S4 | Child card "Sent in the app. Ria Test's family will see it once their account is linked." although the family is linked | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3704 | S4 | Offline photo error says "your text is retained" and "Reopen this record" | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 3708 | S4 | Double-tap on a WhatsApp button opens WhatsApp twice | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 4003 | S4 | Group class update draft differs from the v4 recap | **Not to be repaired:** only on an earlier screen, which V6 replaced (P314, 27 Dec) |
| 15043 | S4 | Inside the coach's app the font of the app before V6 (Bricolage) never loads, so the older pieces there stand in the phone's own letters. `src/start/parts.ts`, `letters`: `loadAsync(earlierFont() as never)` gives expo-font one family where it wants a list | Repaired on `v6.6/console` (P365, 28 Dec): the bare object also made the browser ask for a font at the address `/Bricolage`. Now a list, asked for only when a screen of the app before V6 is opened; no V6 screen asks or waits (P314). On that first opening the letters change once. `testing/v6/console.spec.ts`, `tests/fonts-asked-for.test.ts` |

## 4. Before real families use it

| What | Who |
|---|---|
| Walk the app on a real phone: voice, photo and text set-up, a class, feedback, the reset e-mail; iPhone Safari; a screen reader | A person |
| Read and publish the courses; Chrome's "Dangerous site" mark (deferred by the founder, 25 Dec) | Founder |
| Consent text and data terms read by a lawyer (DEBT-19, FR-03) | Lawyer |
| Swimming, the martial arts "strong voice" lesson and the sport courses; Hindi, Marathi and Gujarati wording | Qualified coach, child-safety reader, native speakers |
| Groq: switch on Zero Data Retention (free) and delete the key that was once pasted in a chat | Founder |
| E-mail confirmation on, sign-in limits, stronger passwords (DEBT-21, FR-04, FR-06, FR-07); remove the pretend transcriber if it is still on (DEBT-20) | Builder, founder |
| Production uses the same database as previews (`parentplus-dev`). A separate one needs all V6 SQL in order, and the Admin pages its address | Founder decides |
| Release: `v6/integration` to `v6/development` to `MM/development` to `main`. A merge into `main` publishes V6 on the public site at once; `main` has no branch protection | Founder's own word |

## 5. Not run

Real phone, microphone, camera, screen reader, native app; a real reset e-mail in the main app on the newest version; many users at once; V6 with an academy made in the old app, and the old app on data written by V6; most hosted paths. The six V6.4 screens and V6-R-13 stay "In progress" in TRACE.csv until an independent comparison is recorded.
