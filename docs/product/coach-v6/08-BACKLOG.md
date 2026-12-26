# Coach Plus V6: what is built, and the backlog

Status: APPROVED, kept current. Written 25 Dec 2026 by P314 on the founder's word ("take those pendencies and create a backlog to be completed"), when all V6 sessions were completed. This is the one list of open V6 work. Faults are described in full in [testing/QA_SESSION_STATE.md](../../../testing/QA_SESSION_STATE.md); decisions are in [05-DECISIONS.md](05-DECISIONS.md); the history of the build is in [LANES.md](LANES.md). When an item is done, take it out here in the same change.

> **Being built, 26 Dec 2026:** V6.5, in [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md); what the app had of it: [05-DECISIONS.md](05-DECISIONS.md) section 23. This list stays the one list of open faults. Vernacular items (B1, B2, 14986, 14473, 14911, 14968, 13729, 14906) are parked by the founder.

## 1. What is built, feature by feature

"Built and tested" means: code, automated tests and an independent look exist, on fictional data. It does not mean ready for real families: nothing has been tried on a real phone.

| Feature | State | Open in it (section 2 and 3) |
|---|---|---|
| Welcome, create account, sign in | Built and tested | Google sign-in is off until the founder has a Google client |
| Password reset, coach app, parent app and Admin | Built and tested; the founder reset a real Admin password by e-mail | A real e-mail in the main app on the newest version |
| Set-up: profile, academy, week by hand | Built and tested | V6.4 small faults 14990 to 14998 |
| Set-up by voice, photo or text (V6.4, one sheet, AI reads, coach checks) | Built; robots pass | A person on a real phone; newest AI text not deployed; 100 free questions a day for each of two models |
| Building, coaching page, Help, Make it yours, Library | Built and tested | - |
| Invited coach: invitation, role, assigned classes | Built and tested | The number check is left out on purpose (OD-5) |
| Today with its 12 stages | Built and tested | Small wording faults |
| Classes: week, add, cancel, reschedule, broadcast, attendance | Built and tested | 14990 to 14992 |
| Plan, prepare, try, ideas, roadmap (course library) | Built and tested | Courses must be read and published by the founder; no more courses for now (founder, 25 Dec) |
| Students: add, one child, private conversation | Built and tested | - |
| Feedback by voice, quick or typed; review; sent | Built and tested | Voice with a real microphone; names in Indian languages (B1) |
| Protection of children's names | Built and tested; one step left on the database | SQL 202612253700 |
| V6.5: publish, celebrate and share the page; one page for coach and parent; one address for good; own picture in link previews | **Being built** | CHG-18 to 22, 25; database and server (09, section 5) |
| V6.5: set-up screens: Your page is ready, lists that scroll inside, counts, one text size | **Being built** | CHG-23, 24, 26, 29, 30, with A1, A2, A5 |
| V6.5: title bars of one height, main button always in sight, small texts | **Being built** | CHG-27, 28, 31 |
| V6.5: an age group for a class (OPEN-1) | Waits | The founder shows the screen in the prototype first |
| Marketing: page, card, QR, WhatsApp, brochure, poster | Built and tested | A few wording promises (13434, 13442) |
| Growth, glance, observations, simulator, opportunities | Built and tested | 13443 |
| Fees, academy, settings, notifications, menu | Built and tested | - |
| Parent pages: coach page, questions, interest, an update | Built and tested | 13509 |
| Parent Plus app (family space) | Works in its earlier look; V6 does not redraw it | No plan yet; see [PRD_STATUS_MAP.md](../PRD_STATUS_MAP.md) |
| Admin: wording and courses | Built and tested | - |
| Offline use and lost answers | Built and tested | - |
| Release to the public site (`main`) | Not started | Section 4 |

## 2. Backlog, in the order to do it

| Order | Item | Sev. | What to do |
|---|---|---|---|
| A1 | 14990: a week that is refused for good opens Your week at every start, with no way to put it aside; the renewal of all classes waits | S3 | `start()` in `src/v6/week/screens.tsx`: a "put aside" mark in `kept.ts`, then Today opens and `keepWeekAhead` runs; Classes shows "Not finished yet". Trap: `topUp.ts` drops a slot six or more days older than the newest of the same class and weekday |
| A2 | 14991: "Add a class" from an empty day, refused in the middle and left, may keep 2 of 8 weeks | S3 | Put `result.partly` in `unfinished` of `store.ts`; needs A1 |
| A3 | 14992: holidays over all eight weeks still count as a class made | S4 | Count what was made (`save.ts`, `weekCounts`), say why. An hour already gone today is not a holiday |
| A4 | 14994: "3 classes to check", then "Created 2 classes" for two of one name | S4 | Small product decision: count cards or names |
| A5 | 14993 (rest of 14985): the fixed rules make a class of a place after days with only commas or "in the". 14986: only its Hindi part is left | S3 / S4 | `week.ts`; compare `testing/v6/v64/read-rate.mts` before and after. `week-read` uses the same rules |
| A6 | V6.4 without a number: waiting students may go into the next class saved after a failed save and Back; the server's name check slows with long lists (47 ms at the limit) | S4 | Reproduce first |
| A7 | 14995: a class begun by a broken-off save and finished later beside a new class is missing in the setup record (V6-R-57) | S4 | A record of their own for `owed` classes |
| A8 | 14996: the first write arrives and its answer is lost: the class is missing in the setup record, or, if removed, leaves one date in the schedule | S4 | Look at the week (`lookWeek`) after a failed write |
| A9 | 14997: a recording that ends with an error loses what was said (simulated) | S4 | `Recorder.tsx`: done at stop only |
| A10 | 14998: the fixed rules make a class of "City Club" or of "Sorry" in two kinds of sentence | S4 | Together with A5 |
| A11 | After a reset link: somebody who signs in within moments of a page load can still be asked for a new password (179 of 24,000 simulated runs) | S4 | `AuthProvider.tsx`; testing/v6/p311/902-verdict.txt |
| B1 | Names in Indian languages (14979, 14980, 14981): repaired in the app; the database step SQL 202612253700 (blob 27dfd28da) is reviewed, NOT APPLIED | S2 until applied | Checkpoint, apply on `parentplus-dev`, read back. Rest: "ઇશાય" is silent for 64 of 455 names, "Ravis" without apostrophe, 14968 |
| B2 | `week-read` in the repository is ahead of the deployed version 1 (Hindi days) | - | Measure the 28 remaining sentences, checkpoint, deploy, read back. Way back: deploy 82a7904b5 |
| C1 | The open faults of section 3 | S3 / S4 | Retest first: many were last tried on older commits |
| C2 | GitHub's `browserless-report` stops at 13 minutes and comes close (7.9 to 10.0 on four green runs) | - | Done as far as it goes without a workflow change (P318, 5ac43156): the type check runs beside the suites, 33 seconds less. Splitting the three slow files saves nothing (measured). A lasting margin needs a second machine: the founder's word |
| C3 | 14609, second half: GitHub never runs the offline tests in shared sign-in mode | S3 | Needs a workflow change, so the founder's word |
| C4 | Extra lessons for ages 3 to 5 and others (`v6/lib-lessons-3`) | - | Not reviewed for children's safety. A child-safety reader and a coach first; never merge unread |

**Nobody may apply:** SQL 202612231910, 202612251400, 202612251700; blobs 09814c7e1 and f9a1ff73a. 202612232000 waits for the founder.

## 3. Open faults in the register, V6 (71: 37 S3, 34 S4)

As recorded on 25 Dec 2026. No S1. Next free number: 14999.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 13002 | S3 | SPA URL stays at `/coach/signup` or `/parent/signup`; scroll carries across screens | waits for a retest or a repair |
| 13205 | S3 | Sticky `Account / Sign out` footer overlaps `Quick start` row | waits for a retest or a repair |
| 13347 | S3 | Classes, Today: Persona value missing | partly fixed |
| 13358 | S3 | Ideas never learn and cannot be dismissed | partly fixed |
| 13384 | S3 | Database file 202612231910, if ever applied, lets a coach send to parents past the owner | partly fixed |
| 13409 | S3 | Gate for new content is a word list: 40 of 45 dangerous lines pass | waits for a retest or a repair |
| 13420 | S3 | No lesson for 13+ in gymnastics, football, music, maths, dance, yoga, skating, martial arts | partly fixed |
| 13431 | S3 | Try at home is filled in and sent for any age, without an adult | not fixed at the last retest |
| 13432 | S3 | No water break in lessons of 60 to 240 minutes | partly fixed |
| 13434 | S3 | Page promises supervision, mats and age-fit nobody confirmed (V6 wording) | not fixed at the last retest |
| 13436 | S3 | A coach without students gets no help to find the first one | waits for a retest or a repair |
| 13437 | S3 | Home tutor gets business language and the same cards as everyone | waits for a retest or a repair |
| 13439 | S3 | Academy owner with staff has no overview | waits for a retest or a repair |
| 13442 | S3 | Poster says "admissions open" without the coach saying so | waits for a retest or a repair |
| 13443 | S3 | Ideas, opportunities and phonetics weeks are lists fixed in screen code | not fixed at the last retest |
| 13463 | S3 | Course library: gate for new content. Both merged: 17 of 98 caught, 81 pass; 3 of 42 harmless refused. Arts 7 of 78, sport 15 of 77. Hindi 0 of 11, | waits for a retest or a repair |
| 13464 | S3 | Course library: check on new content. Movement courses: refused (11 of 11), apart from a blank equipment word. The other 16: supervision and equipme | waits for a retest or a repair |
| 13476 | S3 | Course calligraphy: 7 S3, 2 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13477 | S3 | Course sketching: 1 S3, 3 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13478 | S3 | Course headlines (arts branch): 3 S3, 5 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13479 | S3 | Course headlines (sport branch): 1 S3, 2 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13480 | S3 | Course music: 7 S3, 5 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13481 | S3 | Course singing: 7 S3, 3 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13482 | S3 | Course tuition: 4 S3, 2 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13483 | S3 | Course library: picker and month plan. Class of 3 to 5: no lesson and no idea for 6+, once. Week names of an older lesson stay in 4 courses (drawing, | waits for a retest or a repair |
| 13484 | S3 | Course library: loader and check. Accepted by app and database; a month without ages stops the picker | waits for a retest or a repair |
| 13485 | S3 | Course football: 8 S3, 4 S4 to fix before a coach gets it | waits for a retest or a repair |
| 13540 | S3 | Joy and rose cannot be written any more once such a child has left | partly fixed |
| 13575 | S3 | Settings names another coach type than the one Today uses, and it cannot be corrected to Independent | waits for a retest or a repair |
| 13621 | S3 | One message takes 4 to 9 seconds to check where the database has JIT on | waits for a retest or a repair |
| 13709 | S3 | An invited coach can find first names of children in other classes by guessing words in v6_words_to_ask | not fixed at the last retest |
| 13723 | S3 | "Friday", "Send" and "bed" are asked about as if they were names | waits for a retest or a repair |
| 13726 | S3 | V6 off: Retry is offered for a notice that can never go, and the way that works is not said | partly fixed |
| 13756 | S3 | Every new family is saved with India’s time zone: a family abroad reads India hours on Schedule without a word which zone | waits for a retest or a repair |
| 13765 | S3 | A refusal that comes from the server does not show the word on the class sheets and in the private conversation | partly fixed |
| 13771 | S3 | V6 off: the 13751 fault is still in the earlier screens: message there, only the mark (or its answer) lost, restored: families keep reading 'cancelled' and nobody is o... | partly fixed |
| 14906 | S3 | V6 off: no word that a name in another script could not be checked | waits for a retest or a repair |
| 13364 | S4 | Headings are all level 1 and Today has no heading for its own content | partly fixed |
| 13376 | S4 | Specialisation is never read from the coach, so the list has no effect | waits for a retest or a repair |
| 13446 | S4 | Next class is not named: a coach with 8 classes sees only a time | waits for a retest or a repair |
| 13449 | S4 | "Scan QR code" on the page snapshot is a picture that no phone can read | waits for a retest or a repair |
| 13450 | S4 | Language names lose their capital letter; "1 weekly sessions" | waits for a retest or a repair |
| 13493 | S4 | "No child is named" stands above the refusal that a child is named | not fixed at the last retest |
| 13495 | S4 | Classes: The hint is the same for every role (src/v6/classes/ClassesScreen.tsx) | not fixed at the last retest |
| 13496 | S4 | Reload: The choice is not kept (src/auth/AuthProvider.tsx, selectSpace) and no tab names the academy | not fixed at the last retest |
| 13509 | S4 | A coach’s public page, opening: A parent first sees the coach app’s opening | not fixed at the last retest |
| 13531 | S4 | Refused parent connection asks for a "saved status" that the sheet does not have | not fixed at the last retest |
| 13546 | S4 | The page counts all hidden class names as one batch | not fixed at the last retest |
| 13547 | S4 | The owner cannot take the only class away from a coach | not fixed at the last retest |
| 13548 | S4 | Set-up speaks of the plan for the next class although there is none | not fixed at the last retest |
| 13568 | S4 | Today says "course confirmed" where nothing was confirmed | waits for a retest or a repair |
| 13569 | S4 | Approve sheet: general weeks for the swimming class without the line why | waits for a retest or a repair |
| 13715 | S4 | "No child is named" is shown beside the question and beside the refusal | not fixed at the last retest |
| 13729 | S4 | App and database give different answers for one Cyrillic word | waits for a retest or a repair |
| 13748 | S4 | After a new admin password another device’s old key still passes library_admin_check for up to an hour | waits for a retest or a repair |
| 13749 | S4 | After media permission is withdrawn a photo already open stays until reload | waits for a retest or a repair |
| 13757 | S4 | A Schedule left open keeps a class that is over and misses the new seventh day | waits for a retest or a repair |
| 13777 | S4 | Four of eleven suggestions are wrong, Justin, Fathima, Balwinder and Aditya among them (known limit: 90 of 118 right) | waits for a retest or a repair |
| 13804 | S4 | Hindi and other words drawn as pictures cannot be found or read as text in most PDF readers | waits for a retest or a repair |
| 13851 | S4 | "Check your connection" when the server refused, in the messages after a save | waits for a retest or a repair |
| 13852 | S4 | They wait with the word "Loading…" | waits for a retest or a repair |
| 13853 | S4 | Coach type and Let coaches find my academy stand without their value and nothing says why | waits for a retest or a repair |
| 13854 | S4 | A parent reads "Your work is safe" | waits for a retest or a repair |
| 13855 | S4 | Zeros and "your next class" for a coach without a class | waits for a retest or a repair |
| 13856 | S4 | "0 of 2 marked" right after two marks were kept on the phone | waits for a retest or a repair |
| 14023 | S4 | A new class of 9 and over that meets four times a week or more gets lessons marked intermediate in its first month | waits for a retest or a repair |
| 14221 | S4 | The avatar wears another subject's things | waits for a retest or a repair |
| 14473 | S4 | "First Sunday of the month" in Hindi becomes every Sunday; "Every weekday" goes into the name | waits for a retest or a repair |
| 14911 | S4 | "ओम पटेल" is refused beside a child written last name first, "पटेल रिया" | waits for a retest or a repair |
| 14968 | S4 | The child's own form is still asked about when its ending sounds like the near classmate's last name (rest of 14913) | waits for a retest or a repair |
| 14986 | S4 | The fixed rules keep "same days" in the name, and lose the name after a correction | waits for a retest or a repair |

### Older faults, found before V6

The S2: 5505, a copied photo link works for some seconds after sign-out (kept by a provisional ruling); 6205, a holiday fails in silence, only on the earlier screens; 1902 (Type instead leaves the voice flow) and 2905 (Reports shows only Attendance), both only on the earlier screens. Repaired in code and never tried again: 2104 and 4101 (S2). Also open: 2413 (S3, Waitlist and seats says Not built yet) and 2902 (S3, no compass in the top bar). Most are in the earlier screens, which V6 replaced. Retest them on V6 or close them.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 5505 | S2 | A copied class-media signed URL opens the image signed out for up to 60 s | waits for a retest or a repair |
| 6205 | S2 | Marking a day as a holiday fails silently when cancelling the classes fails | waits for a retest or a repair |
| 504 | S3 | Open, fix track | waits for a retest or a repair |
| 508 | S3 | Open, fix track | waits for a retest or a repair |
| 509 | S3 | Open: #327 merged a fix but the 24 px target check still fails on MM 881e484e (pin kept); reported to P28 | waits for a retest or a repair |
| 1101 | S3 | Single 1.76 MB (479 KB br) JS bundle for Coach and Parent, no code splitting; sign-in usable only after 16.5 s on a 400 kbps / 400 ms link (DCL 10.6 s). Evidence Q11-P... | waits for a retest or a repair |
| 3301 | S3 | Auth service accepts passwords shorter than the 15-character rule | waits for a retest or a repair |
| 3305 | S3 | A bad email link opened while signed in shows no M13 message | waits for a retest or a repair |
| 3402 | S3 | Cancel reason box stops at 100 characters although the rule allows 300 | waits for a retest or a repair |
| 3407 | S3 | After a lost answer, cancel says "The class was not cancelled" twice although the class is cancelled | waits for a retest or a repair |
| 3501 | S3 | Age "1000" is silently saved as 100 | waits for a retest or a repair |
| 3503 | S3 | Impossible or far-future fee start date gives a generic "Not saved. Refresh and try again." | waits for a retest or a repair |
| 3507 | S3 | A saved pause is not shown on the student: no dates, no Resume | waits for a retest or a repair |
| 3508 | S3 | Fee reminder has no tone choice, no preview and no "opened, unknown if sent" record; not-yet-due invoices get no reminder | waits for a retest or a repair |
| 3509 | S3 | Scan keeps only the first word of every name | waits for a retest or a repair |
| 3510 | S3 | Archiving a batch with upcoming classes is refused instead of the v4 second-tap confirm | waits for a retest or a repair |
| 3601 | S3 | Lost response on "Save trial request" makes the retry create a duplicate request | waits for a retest or a repair |
| 3701 | S3 | Parent timeline: when the feedback feed fails, the From coaches card still shows the "no updates yet" empty state | waits for a retest or a repair |
| 3703 | S3 | Thin month: card with 0 observations shows no "Only a little was noted this month…" notice and can be approved | waits for a retest or a repair |
| 3705 | S3 | Teaching path: promise and empty-name refusals are wiped by the draft autosave when Approve is tapped soon after typing | waits for a retest or a repair |
| 3707 | S3 | Trial WhatsApp button offered for numbers that cannot form a link; tapping does nothing | waits for a retest or a repair |
| 3709 | S3 | Teaching path stage approved with no signs | waits for a retest or a repair |
| 3710 | S3 | Parent "Turn on notifications" fails silently when the browser refuses the push subscription | waits for a retest or a repair |
| 3802 | S3 | When the parent's earlier reaction cannot load, the card shows plain reaction buttons with no warning (PR-14) | waits for a retest or a repair |
| 4002 | S3 | Second "Remind families" tap says the reminder failed and families were not told, though they were | waits for a retest or a repair |
| 4004 | S3 | Child card silently drops a "One idea for home" line with a rank/deadline or another child's name | waits for a retest or a repair |
| 6207 | S3 | Two devices sending the same reminder or announcement at the same moment both succeed and store two identical rows (families told twice) | waits for a retest or a repair |
| 12906 | S3 | Internal `Reference: PP-*` codes exposed on auth & cancel failures | waits for a retest or a repair |
| 12909 | S3 | Signup accepts `<15`-char password (11 chars) and documents 6-char min | waits for a retest or a repair |
| 1102 | S4 | "Signed in · Opening your workspace" toast stays over the Coach header after the workspace is open (covers bell/menu row on 390x844). Evidence Q11-PAR-01--app-coach-*.png | waits for a retest or a repair |
| 3302 | S4 | Fee plan helper treats a blank sibling discount as 0 | waits for a retest or a repair |
| 3401 | S4 | Text fields cut input silently at their limit instead of refusing with a message | waits for a retest or a repair |
| 3403 | S4 | A class saved on 2100-12-31 (an accepted boundary date) cannot be shown: the day fails to load | waits for a retest or a repair |
| 3404 | S4 | A failed instructor save closes the form and drops the typed name | waits for a retest or a repair |
| 3405 | S4 | Holiday says "Families of 1 batch notified." with 0 connected guardians and posts the notice without a send step | waits for a retest or a repair |
| 3406 | S4 | Announcement and instructor failure messages carry no support reference | waits for a retest or a repair |
| 3408 | S4 | After a lost answer, the correction retry hangs about 15 s and says "not saved" although the first correction is stored | waits for a retest or a repair |
| 3502 | S4 | Student and batch names over 100 characters are silently cut to 100 | waits for a retest or a repair |
| 3504 | S4 | Received-date errors always say "cannot be empty or in the future", also for past or impossible dates | waits for a retest or a repair |
| 3505 | S4 | Over-balance message shows an internal decision id "(D-23)" | waits for a retest or a repair |
| 3506 | S4 | Void time shown as raw UTC ISO string | waits for a retest or a repair |
| 3702 | S4 | Child card "Sent in the app. Ria Test's family will see it once their account is linked." although the family is linked | waits for a retest or a repair |
| 3704 | S4 | Offline photo error says "your text is retained" and "Reopen this record" | waits for a retest or a repair |
| 3706 | S4 | Teaching path card says "In this web preview it is kept in this browser only; closing this browser tab clears it." but the approved path is on the server | waits for a retest or a repair |
| 3708 | S4 | Double-tap on a WhatsApp button opens WhatsApp twice | waits for a retest or a repair |
| 4001 | S4 | Guardian phone accepts any text | waits for a retest or a repair |
| 4003 | S4 | Group class update draft differs from the v4 recap | waits for a retest or a repair |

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
