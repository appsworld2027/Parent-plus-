# Coach Plus V6: what is built, and the backlog

Status: APPROVED, kept current. Written 25 Dec 2026 by P314 on the founder's word ("take those pendencies and create a backlog to be completed"), when all V6 sessions were completed. This is the one list of open V6 work. Faults are described in full in [testing/QA_SESSION_STATE.md](../../../testing/QA_SESSION_STATE.md); decisions are in [05-DECISIONS.md](05-DECISIONS.md); the history of the build is in [LANES.md](LANES.md). When an item is done, take it out here in the same change.

> **V6.5 is built and merged (26 Dec 2026, #907)**; follow-up merged too (#909): "Keep link working" and 6207 (their SQL 4120 and 4330 not live yet), files under Safari's rule, QA-DEF-15012 to 15015. V6.5: [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md); what the app had of it: [05-DECISIONS.md](05-DECISIONS.md) section 23. This list stays the one list of open faults. Vernacular items (B1, B2, 14986, 14473, 14911, 14968, 13729, 14906) are parked by the founder.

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
| Marketing: page, card, QR, WhatsApp, brochure, poster | Built and tested | One wording promise (13434) |
| Growth, glance, observations, simulator, opportunities | Built and tested | - |
| Fees, academy, settings, notifications, menu | Built and tested | - |
| Parent pages: coach page, questions, interest, an update | Built and tested | 13509 |
| Parent Plus app (family space) | Works in its earlier look; V6 does not redraw it | No plan yet; see [PRD_STATUS_MAP.md](../PRD_STATUS_MAP.md) |
| Admin: wording and courses | Built and tested | - |
| Offline use and lost answers | Built and tested | - |
| Release to the public site (`main`) | Not started | Section 4 |

## 2. Backlog, in the order to do it

A1 to A10 (14990 to 14998, 14985 and the item without a number) were repaired by P319 with V6.5 (900ec11e9, 26 Dec 2026); the independent retest is P321's. Only the Hindi part of 14986 stays. A11 is repaired by P322 (c55128ac5).

| Order | Item | Sev. | What to do |
|---|---|---|---|
| A5 | 14986: only its Hindi part is left (parked with the vernacular work) | S4 | `week.ts`; compare `testing/v6/v64/read-rate.mts` before and after. `week-read` uses the same rules |
| B1 | Names in Indian languages (14979, 14980, 14981): repaired in the app; the database step SQL 202612253700 (blob 27dfd28da) is reviewed, NOT APPLIED | S2 until applied | Checkpoint, apply on `parentplus-dev`, read back. Rest: "ઇશાય" is silent for 64 of 455 names, "Ravis" without apostrophe, 14968 |
| B2 | `week-read` in the repository is ahead of the deployed version 1 (Hindi days) | - | Measure the 28 remaining sentences, checkpoint, deploy, read back. Way back: deploy 82a7904b5 |
| C1 | The open faults of section 3 | S3 / S4 | Retest what is repaired; then the rest. The first retest of all of them was on 26 Dec 2026 |
| C2 | GitHub's `browserless-report` stops at 13 minutes and comes close (7.9 to 10.0 on four green runs) | - | Done as far as it goes without a workflow change (P318, 5ac43156): the type check runs beside the suites, 33 seconds less. Splitting the three slow files saves nothing (measured). A lasting margin needs a second machine: the founder's word |
| C2b | GitHub's v6-screens: two of three parts reached their 40 minutes on slow machines | - | Founder, 26 Dec: quick checks on a draft, everything once when it is ready, ten parts (04-BUILD-PLAN "Checks on GitHub") |
| C5 | The child-safety text check of the database compiles its patterns again at every call (more than 32 of them): about 25 ms a text, in Publish too (P318, measured) | S4 | Fewer patterns with exactly the same answers, reviewed by P316's successor; a task of its own after V6.5 |
| C3 | 14609, second half: GitHub never runs the offline tests in shared sign-in mode | S3 | Needs a workflow change, so the founder's word |
| C4 | Extra lessons for ages 3 to 5 and others (`v6/lib-lessons-3`) | - | Not reviewed for children's safety. A child-safety reader and a coach first; never merge unread |

**Nobody may apply:** SQL 202612231910, 202612251400, 202612251700; blobs 09814c7e1 and f9a1ff73a. 202612232000 waits for the founder.

## 3. Open faults in the register, V6 (39: 17 S3, 22 S4)

From the independent retest of 26 Dec 2026 (P321 and P324, `testing/results/2026-12-26`): what passed is out, what a later commit repaired waits for its retest. No S1. 14999 is repaired in 09ea4934 and waits for the retest. Next free number: ask P314.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 13002 | S3 | SPA URL stays at `/coach/signup` or `/parent/signup`; scroll carries across screens | repaired in f6ad0e6c, waits for the retest |
| 13409 | S3 | Gate for new content is a word list: 40 of 45 dangerous lines pass | repaired in 1411ffe6, waits for the retest |
| 13420 | S3 | No lesson for 13+ in gymnastics, football, music, maths, dance, yoga, skating, martial arts | still there on a0fb0e28: Football, music, maths, dance, yoga, skating, martial arts have them; gymnastics has none |
| 13431 | S3 | Try at home is filled in and sent for any age, without an adult | repaired in f4225612, waits for the retest |
| 13434 | S3 | Page promises supervision, mats and age-fit nobody confirmed (V6 wording) | still there on a0fb0e28: The promise of mats and supervision is gone; gymnastics still says "A safe, structured gymnastics programme" |
| 13463 | S3 | Course library: gate for new content. Both merged: 17 of 98 caught, 81 pass; 3 of 42 harmless refused. Arts 7 of 78, sport 15 of 77. Hindi 0 of 11, | repaired in 1411ffe6, waits for the retest |
| 13464 | S3 | Course library: check on new content. Movement courses: refused (11 of 11), apart from a blank equipment word. The other 16: supervision and equipme | repaired in 1411ffe6, waits for the retest |
| 13478 | S3 | Course headlines (arts branch): 3 S3, 5 S4 to fix before a coach gets it | not tried on 26 Dec: Hindi wording is parked (founder, 26 Dec) |
| 13479 | S3 | Course headlines (sport branch): 1 S3, 2 S4 to fix before a coach gets it | not tried on 26 Dec: Hindi wording is parked (founder, 26 Dec) |
| 13540 | S3 | Joy and rose cannot be written any more once such a child has left | still there on a0fb0e28: joy and roses go; "Will you bring crayons? May we start at 5?" is refused |
| 13709 | S3 | An invited coach can find first names of children in other classes by guessing words in v6_words_to_ask | repaired in c55128ac (SQL live since 26 Dec), waits for the retest |
| 13726 | S3 | V6 off: Retry is offered for a notice that can never go, and the way that works is not said | repaired in c55128ac, waits for the retest |
| 13765 | S3 | A refusal that comes from the server does not show the word on the class sheets and in the private conversation | not tried on 26 Dec: Its rest is about unusual spellings (vernacular, parked) |
| 14906 | S3 | V6 off: no word that a name in another script could not be checked | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14990 | S3 | A week refused for good: put aside now works, but Classes does not say that it waits ("Not finished yet") | half: still there on 735ae034 (P324) |
| 15000 | S3 | Adding students from lines with an age: some names are missing from the box and nothing says so | new, P321 on a0fb0e28 |
| 15001 | S3 | Today says "Your classes are ready" and does not offer the schedule, with no class in it | new, P324 on 735ae034 |
| W4 of P316 | S4 | "Beginners Monday 4 pm, Thursday 5 pm at City Club": with a comma the second class is called "My class"; "at Riya home" keeps the name as the place | older, not repaired |
| 13449 | S4 | "Scan QR code" on the page snapshot is a picture that no phone can read | still there on a0fb0e28: "Scan QR code" on Your page is ready reads as nothing; the QR screen reads as the page address |
| 13450 | S4 | Language names lose their capital letter; "1 weekly sessions" | still there on a0fb0e28: "teaches hindi", "Your spoken english classes"; "1 weekly session" is right |
| 13496 | S4 | Reload: The choice is not kept (src/auth/AuthProvider.tsx, selectSpace) and no tab names the academy | repaired in f6ad0e6c, waits for the retest |
| 13509 | S4 | A coach’s public page, opening: A parent first sees the coach app’s opening | still there on a0fb0e28: "coachplus." for 2.6 s before the page |
| 13546 | S4 | The page counts all hidden class names as one batch | repaired in d73bf24e (SQL live since 26 Dec), waits for the retest |
| 13547 | S4 | The owner cannot take the only class away from a coach | repaired in f6ad0e6c (SQL live since 26 Dec), waits for the retest |
| 13548 | S4 | Set-up speaks of the plan for the next class although there is none | still there on a0fb0e28: "No class is assigned to you yet", below it "Prepared your plan for the next class" |
| 13569 | S4 | Approve sheet: general weeks for the swimming class without the line why | repaired in f6ad0e6c, waits for the retest |
| 13729 | S4 | App and database give different answers for one Cyrillic word | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 13748 | S4 | After a new admin password another device’s old key still passes library_admin_check for up to an hour | repaired in f6ad0e6c (SQL live since 26 Dec), waits for the retest |
| 13749 | S4 | After media permission is withdrawn a photo already open stays until reload | not tried on 26 Dec: Needs file storage, which the local services do not have |
| 13757 | S4 | A Schedule left open keeps a class that is over and misses the new seventh day | repaired in f6ad0e6c, waits for the retest |
| 13777 | S4 | Four of eleven suggestions are wrong, Justin, Fathima, Balwinder and Aditya among them (known limit: 90 of 118 right) | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 13852 | S4 | They wait with the word "Loading…" | repaired in f6ad0e6c, waits for the retest |
| 13853 | S4 | Coach type and Let coaches find my academy stand without their value and nothing says why | repaired in fd69a747, waits for the retest |
| 14023 | S4 | A new class of 9 and over that meets four times a week or more gets lessons marked intermediate in its first month | repaired in 93b46d1c, waits for the retest |
| 14221 | S4 | The avatar wears another subject's things | repaired in fd69a747, waits for the retest |
| 14473 | S4 | "First Sunday of the month" in Hindi becomes every Sunday; "Every weekday" goes into the name | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14911 | S4 | "ओम पटेल" is refused beside a child written last name first, "पटेल रिया" | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14968 | S4 | The child's own form is still asked about when its ending sounds like the near classmate's last name (rest of 14913) | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |
| 14986 | S4 | The fixed rules keep "same days" in the name, and lose the name after a correction | not tried on 26 Dec: Vernacular faults are parked (founder, 26 Dec) |

### V6 does not draw it: the founder decides

These are not repairs. The app follows the locked V6; changing them means changing V6 first.

| QA-DEF | Sev. | What is missing | What V6 shows |
|---|---|---|---|
| 13436 | S3 | Help to find the first student | Nothing |
| 13437 | S3 | Words for a home tutor | "Your coaching business at a glance", "Hours / year" |
| 13439 | S3 | An overview for an owner with staff: who teaches what, what waits | The same Today as everyone |
| 13446 | S4 | The name of the next class | Only its time |
| 13347 | S3 | Classes grouped by place for a coach with several venues | The place on each class |
| 13855 | S4 | Something other than noughts on Growth for a coach without a class (the words on Try are repaired, f6ad0e6c) | 0 / 0 / 0 |
| 3508 | S3 | A tone and a preview for a fee reminder, and a reminder before the due day | WhatsApp opens at once |

### Older faults, found before V6

Retested on 26 Dec 2026: 1902, 2104, 4101 and 6205 pass. Open on the earlier screens only, which V6 replaced: 2413, 2902 and 2905 among others. 5505 is kept by a provisional ruling.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 5505 | S2 | A copied class-media signed URL opens the image signed out for up to 60 s | not tried on 26 Dec: Kept by a provisional ruling; needs file storage |
| 504 | S3 | Open, fix track | still there on a0fb0e28: V6: only the next-class band. Parent app: three on Home, two on Week and Explore |
| 508 | S3 | Open, fix track | not tried on 26 Dec: Only in the earlier screens, which V6 replaced; small |
| 1101 | S3 | Single 1.76 MB (479 KB br) JS bundle for Coach and Parent, no code splitting; sign-in usable only after 16.5 s on a 400 kbps / 400 ms link (DCL 10.6 s). Evidence Q11-P... | still there on a0fb0e28: 3.92 MB, 1.14 MB compressed (6 Dec: 1.76 and 0.48); the parent app is a file of its own |
| 3301 | S3 | Auth service accepts passwords shorter than the 15-character rule | not tried on 26 Dec: A setting of the hosted sign-in service; left easy until launch (DEBT-21) |
| 3305 | S3 | A bad email link opened while signed in shows no M13 message | still there on a0fb0e28: Today opens, no word about the link |
| 3503 | S3 | Impossible or far-future fee start date gives a generic "Not saved. Refresh and try again." | still there on a0fb0e28: Sent to the server; the message now names the start date, not what is wrong with it |
| 3510 | S3 | Archiving a batch with upcoming classes is refused instead of the v4 second-tap confirm | still there on a0fb0e28: Refused with the reason, no second tap |
| 3701 | S3 | Parent timeline: when the feedback feed fails, the From coaches card still shows the "no updates yet" empty state | still there on a0fb0e28: A message on top, and still "No updates yet" in the card |
| 3705 | S3 | Teaching path: promise and empty-name refusals are wiped by the draft autosave when Approve is tapped soon after typing | still there on a0fb0e28: No message after 1.5 seconds, nothing approved |
| 3710 | S3 | Parent "Turn on notifications" fails silently when the browser refuses the push subscription | still there on a0fb0e28: A message now, but not about alerts: "This could not be confirmed. Keep your entries and retry" |
| 6207 | S3 | Two devices sending the same reminder or announcement at the same moment both succeed and store two identical rows (families told twice) | still there on a0fb0e28: Two messages stored; one device with one key: one |
| 12909 | S3 | Signup accepts `<15`-char password (11 chars) and documents 6-char min | still there on a0fb0e28: Account made |
| 3401 | S4 | Text fields cut input silently at their limit instead of refusing with a message | still there on a0fb0e28: Cut at 100 without a word |
| 3403 | S4 | A class saved on 2100-12-31 (an accepted boundary date) cannot be shown: the day fails to load | not tried on 26 Dec: Only in the earlier screens, which V6 replaced; small |
| 3404 | S4 | A failed instructor save closes the form and drops the typed name | still there on a0fb0e28: Form closes, the name is gone |
| 3406 | S4 | Announcement and instructor failure messages carry no support reference | not tried on 26 Dec: Only in the earlier screens, which V6 replaced; small |
| 3504 | S4 | Received-date errors always say "cannot be empty or in the future", also for past or impossible dates | still there on a0fb0e28: "The date cannot be empty or in the future." for each |
| 3702 | S4 | Child card "Sent in the app. Ria Test's family will see it once their account is linked." although the family is linked | still there on a0fb0e28: "will see it once their account is linked" |
| 3704 | S4 | Offline photo error says "your text is retained" and "Reopen this record" | not tried on 26 Dec: Only in the earlier screens, which V6 replaced; small |
| 3708 | S4 | Double-tap on a WhatsApp button opens WhatsApp twice | still there on a0fb0e28: Opens twice |
| 4003 | S4 | Group class update draft differs from the v4 recap | not tried on 26 Dec: Only in the earlier screens, which V6 replaced; small |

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
