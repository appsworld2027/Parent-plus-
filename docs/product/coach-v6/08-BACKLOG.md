# Coach Plus V6: what is built, and the backlog

Status: APPROVED, kept current. Written 25 Dec 2026 by P314 on the founder's word ("take those pendencies and create a backlog to be completed"), when all V6 sessions were completed. This is the one list of open V6 work. Faults are described in full in [testing/QA_SESSION_STATE.md](../../../testing/QA_SESSION_STATE.md); decisions are in [05-DECISIONS.md](05-DECISIONS.md); the history of the build is in [LANES.md](LANES.md). When an item is done, take it out here in the same change.

> **V6.5 is built and merged (26 Dec 2026, #907)**; follow-up merged too (#909): "Keep link working" and 6207 (SQL 4120 and 4330 live since 27 Dec), files under Safari's rule, QA-DEF-15012 to 15015. V6.5: [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md); what the app had of it: [05-DECISIONS.md](05-DECISIONS.md) section 23. This list stays the one list of open faults. Vernacular items (B1, B2, 14986, 14473, 14911, 14968, 13729, 14906) are parked by the founder.

> **V6.6 is built and in `main`** (28 and 29 Dec 2026, #966 the last release): [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md). TRACE.csv has every row; five rows are still in progress (section 2a). Since 29 Dec the repairs for a first pilot go through `pilot/development`. **Founder, 29 Dec 2026: finish and release what is open, write the rest here, start nothing new until the founder says so.**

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
| Protection of children's names | Built and tested; two steps left on the database | SQL 202612253700, then 202612291000 (section 2a) |
| V6.5: publish, celebrate and share the page; one page for coach and parent; one address for good; own picture in link previews | Built and tested | CHG-18 to 22, 25; database and server (09, section 5) |
| V6.5: set-up screens: Your page is ready, lists that scroll inside, counts, one text size | Built and tested | CHG-23, 24, 26, 29, 30, with A1, A2, A5 |
| V6.5: title bars of one height, main button always in sight, small texts | Built and tested | CHG-27, 28, 31 |
| V6.5: an age group for a class (OPEN-1) | Waits | The founder shows the screen in the prototype first |
| V6.6: Record button and Record anything; Recordings; what Record starts with | Built and tested | A real microphone and camera; sorting by AI is off (section 2a) |
| V6.6: Fill in the notes for a video | Built, switched off | Off until a free service with zero data retention is measured |
| V6.6: Class review, by voice, writing or taps | Built and tested | A real phone, Safari; voice is off (section 2a) |
| V6.6: Class history, Saved class review, Activity memory, My teaching | Built and tested | R-83 |
| V6.6: Home, Class, Plan, Roadmap, Student, Feedback and the message to parents | Built and tested | R-84; section 2a |
| V6.6: a picture for a parent | Built and tested | R-87, GAP-26; agreement text needs a lawyer before real families |
| V6.6: database and server | On `parentplus-dev`, all files but one | 202612281900 closes the old ways for voice and video (section 2a) |
| Marketing: page, card, QR, WhatsApp, brochure, poster | Built and tested | One wording promise (13434) |
| Growth, glance, observations, simulator, opportunities | Built and tested | - |
| Fees, academy, settings, notifications, menu | Built and tested | - |
| Parent pages: coach page, questions, interest, an update | Built and tested | 13509 |
| Parent Plus app (family space) | Works in its earlier look; V6 does not redraw it | No plan yet; see [PRD_STATUS_MAP.md](../PRD_STATUS_MAP.md) |
| Admin: wording and courses | Built and tested | - |
| Offline use and lost answers | Built and tested | - |
| Release to the public site (`main`) | V6.6 and the first pilot repairs are in `main` (#966) | The second release is #979; section 4 |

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

## 2a. Open after the pilot work of 29 Dec 2026, by rank

Written when the workstream was closed on the founder's word. Nothing here is started. "-" under Sev.: nobody has set one. The proof of each line is in the report that is named (`testing/v6/<reviewer>/`). Repaired and merged on 29 Dec, waiting only for a retest: 15023, 15030, 15083 (#976); 15056 to 15061, 15063 to 15068, 15076 to 15079 (#955, #957 to #959, #961 to #964).

**With the release of 29 and 30 Dec 2026 (`release/train-1`):** done are the first opening step two (#965), the three small faults (#976), the waiting picture (15097, #977 with #980), Feedback and Home never starting with another coach's class (15089, 15095, 15096, #968, #973), names in Gujarati and held lines with "Add" (#971), a coach stays signed in after the page is closed (#978), and the class-safety test over midnight (#981). The names check on the server (#972) is in the repository only.

| Rank | Item | Sev. | What is open, and the first step | Proof |
|---|---|---|---|---|
| 1 | A half-typed "To parents" message and a second coach | - | It is lost without a question when another coach signs in in a second window of the same browser (came with #978, because the sign-in belongs to the whole browser). Ruling of P452, 30 Dec, PROVISIONAL: rare, it does not hold the release, the founder is told. First step: keep it by coach, as saved reviews are. A half-written message is also gone when the page is closed, as before | p452/REVIEW-982, later 1 and 2 |
| 1 | Harm in words the safety list does not know | - | A kept line about harm gets an "Add", or goes into the draft, when its words are on no list. Not marked, of 15 each: Bengali 15, Gujarati 8, Hindi 6, Hindi in Latin letters 4, English 2. One of them says that the father hits at home. The list alone will never be complete: ask first how a line that is not understood is shown | p449/REVIEW-971 |
| 1 | Lines of a review that are read late | - | A message can be approved and sent before a harm line that is read later than 2.5 s was shown, and no word says that lines are still being read, or could not be read. Nothing about harm goes to a parent. Smallest step: one sentence, "We could not check your review for lines kept back" | p452/REVIEW-971, later 1 |
| 1 | 15098 | - | A child on no list whose name is an everyday word, or a word with "-ed", can still pass into a line for another child's parent. No more word lists (ruling of P441) | p449/REVIEW-971 |
| 1 | R-84 | - | The name of a former classmate, about whom an invited coach never kept a line, is not known to that coach's app and can stand on a child's page | TRACE.csv, V6-R-84 |
| 1 | The database guard for names (15162) | S4 | SQL 202612253700, then 202612291000, in this order; never the first one alone. NOT APPLIED. **Only when the release with the waiting picture (#977, #980) is live and the founder allows it**; checkpoint first, then read back. Both points to correct before stand in DATABASE_CHANGES.md since 31 Dec 2026 (class names shown as "Your class"; captions). The founder said yes on 31 Dec 2026 | p436/REVIEW-972 |
| 1 | 15092 | S4 | An own activity called "Reehan jump" stands in full on another family's card, without a question | p429/REVIEW-970, L1 |
| 1 | 15093 | - | Spellings that pass without a question: "-ji" and "-bhai" first (Reehanji, Reehanbhai), then Reehans, Ree-han, Reeehan, Rihan, Neal, Niel, Oom. A name on no list, typed by hand, is not asked about either | p429/REVIEW-970, L2; p450/REVIEW-979 |
| 1 | 15088, third step of the first opening (#974, left out of the release) | S3 | A lesson can be saved from facts read before the class began, when Home was left open or from the coach's own Save, so for ages or kit that were changed on another phone since. The branch `perf/first-open-3` (28d01ec5b) repairs it and is not merged. Round one: typed words could be lost in the up to 6 s before they were stored. Round two stores them first, but then `testing/v6/offline-work.spec.ts:43` fails about 1 time in 3 (0 of 8 before): the connection returns between `holdPlan` and `replacePlan`, the words are sent, and "Plan saved" is not shown. First step: say what became of words that were sent in between; then a fresh review | p452/REVIEW-974; `testing/v6/p452/JOINER.md` |
| 2 | 15090 | - | The same words to a group and then to one child of it reach that parent twice, without a warning | p414/REVIEW-955 |
| 2 | Seven days offline are counted from the last start of the page | - | A page left open for 8 days and then closed loses a review that was not sent. Write "here" also while the coach works | p393/PR-959-outbox |
| 2 | 15094 | - | Taking a picture back with a lost answer says "Not taken back yet", although the parent has already lost it | p429/REVIEW-970, L3 |
| 1 | 15100 | - | Privacy, live code: a child's name joined to a word ("TeamMira", "MiraKabir", "KABIRcoach", "मीराKabir") goes to the AI unhidden in sorting and in feedback (`_shared/review`, prepareSort and prepareMoment). Repaired in the Voice lab only (`_shared/voice-lab/check.ts`, `namesOf`). Repair here before AI is switched on for coaches | P485 VL-E-07, P486 probe |
| 2 | A waiting picture is in memory only | - | If the phone ends the app, the still picture and its caption are gone (the recording is safe). Keeping them on the phone is a privacy decision (V6-R-77) | p447/REVIEW-977 |
| 3 | Voice gives no words | - | `REVIEW_WORDS_AI` is off. Install `review-words` again after #971, compare by script, then the founder sets the switch. Known only from computer voices: 16 of 20 short notes right, 3 of 21 with something false; Gujarati not measured | SESSION_STATE.md |
| 3 | Sorting and notes by AI | - | `review-sort` and `moment-notes` are not installed; sorting of heard words is not measured (V6-R-89) | SESSION_STATE.md |
| 3 | Badly heard words | - | "cant", "didnt", Gujarati "નહોતો", "hardly", "without" are not known as "not"; a removed line of one word comes back without a mark; `ready()` in `src/v6/review/work.ts` does not pass the full words | p413/REVIEW-960 |
| 4 | First opening | S3 | Home 17.6 s on a slow line, the aim is under 14 (1101). Fetching for the coach's parts cannot be called off after a second sign-in | p420/REVIEW-965, L1 |
| 5 | Class on the wrong day | - | Named by P370, not started. The record holds no more than these words: reproduce it first | SESSION_STATE.md, "Gaps found" |
| 5 | Screen for the photo agreement | - | Not started. The record holds no more than these words: read 10-V6.6-CHANGES (CHG-42) first | SESSION_STATE.md, "Gaps found" |
| 5 | SQL 202612281900 | - | Closes the old ways for voice and video; ends the easy way back. Own checkpoint, alone, after a release that has stood | DATABASE_CHANGES.md, section 12 |
| 5 | Stay signed in, two windows side by side | - | The window of the first coach can go on for a while after a second coach signed in beside it (4 of 20 tries); nothing is saved under the wrong name. Look again on the browser's `storage` event. Also: `keepalive` on the request that ends the sign-in at the server; a sign-in kept in one tab because the store was full does not hear another tab's sign-out; a reset link of another coach tells no other tab | p452/REVIEW-978; p448/REVIEW-978 |
| 5 | Sign-out and a waiting picture | - | Signing out in tab B asks nothing about a picture that waits in tab A, and A loses it; "Let's reconnect", Back, does not say that a waiting picture goes; a coach who opens another academy still sees the picture of the first | p452/REVIEW-980 |
| 5 | L1 of P446 | S4 | "Your page was not changed" lies over the Publish button until it is dismissed | p446/REVIEW-976 |
| 5 | L2 of P446 | S4 | That message outlives a later success on the other panel | p446/REVIEW-976 |
| 5 | L3 of P446 | S4 | A failure that comes after the coach has left stays on the next screen | p446/REVIEW-976 |
| 5 | L4 of P446 | S4 | Set-up by text: "... at Kothrud and Happy Hands Studio in Baner Tuesday 5 pm": the second class is taken for a place | p446/REVIEW-976 |
| 5 | L5 of P446 | S4 | Just before the bar folds, Record is 8 to 14 points off the middle; from 2.4 times text at 320 the bar is a little too wide | p446/REVIEW-976 |
| 5 | Video without its first frame | - | "Pause the video first, then try again" is shown when the video has no first frame yet, although it already stands still (`src/v6/picture/sharePart.tsx`, `readyState < 2`) | P452's builder |
| 5 | A parent's Home | S3 | No sign that a message was answered; the answer comes only when the page is loaded anew. "Connection request sent" stays above "Your coach is connected" | p376/REPORT |
| 5 | Held lines | - | A line changed by hand after "Add" is offered again at the next opening; one that was added and taken out by hand is not offered again; with two reviews of one child only the lines of one follow the form; an untouched draft loses its held lines when another child is opened from the review. Many questions stay for Gujarati and Bengali (53 and 85 of 120) | p449 and p452, REVIEW-971 |
| 5 | An administrator on Home | - | The card of a coach's running class stands there with Quick note, Moment and End class, although an administrator teaches no class. Decide first what an administrator may do there; Home does not use the `admin` mark of `loadTeam` | p452/REVIEW-968-973, later 1 |
| 5 | An administrator in an academy without children | - | Feedback says "No class of your own yet" and sends them to Students; only there it says that the owner adds the students. Say it already on Feedback | p452/REVIEW-982, third look |
| 5 | A class that changed hands | - | Back from Preview shows "No class of your own yet"; the words are kept and are found through the child, but the page does not say so | p452/REVIEW-968-973, later 2 |
| 5 | Staff list | - | A late, older answer can overwrite a newer staff list (`whoTeaches.ts:15`); when only the staff list fails, Home may offer no class instead of the coach's own | p421/REVIEW-967 |

**The five rows of V6.6 that are not finished (TRACE.csv, "In progress"):** V6-R-83 (a verdict in new words from the AI can pass, 15156), V6-R-84 (above), V6-R-87 (a shared picture: the server's part of the name check, 15162), V6-R-89 (zero retention of the real services is confirmed by a person), V6-GAP-26 (an invited coach's picture waits for the owner's approval: the approval is not built, only the owner shares).

**Tests and records, for the builders**

| Item | First step |
|---|---|
| `testing/v6/today.spec.ts:121`, "stage 8, gymnastics", fails about 1 time in 12 on a slow machine | Home may tighten its spacing only in its first second (`OPENS_MS`, `src/ui/v6/body.tsx`) |
| Defect 15101: `testing/v6/feedback.spec.ts:55` (P413, B1) was red once on GitHub, 31 Dec 2026, run 53044555693 | FOUND, a fault of the test, not of the product: one "Try again" asks twice; when the second request left after the test had repaired the server, the class came by itself and the button left under the test's second tap. Forced by holding one answer 100 to 200 ms. The test now waits for both refused requests before it repairs the server |
| Defect 15102: `tests/component/V6PublicHead.test.tsx` was red once on a busy machine, 31 Dec 2026 ("expected 0 to be greater than 40") | FOUND, a fault of the test: the subject's words are a file of their own and came after the six turns the test gave them. Forced with words 60 ms late. The test now waits for the page, at most 4 s |
| About 30 browser specs with the `readyClass` fixture can fail when their run crosses midnight in India, as `e2e/class-safety.spec.ts` did | The same repair as #981: hold the clock of the page in one India day. Files in `e2e/acceptance/**` only through a contract PR |
| No permanent test says that a class can still be marked, with its safety note, after midnight (tried by hand: it can) | Add one beside `e2e/class-safety.spec.ts` (p452/REVIEW-981) |
| `v6-feedback-late-answers.test.tsx` needs 132 seconds alone | Split it |
| Old wording "per tab" about signing in | 10-V6.6-CHANGES.md:242, `src/v6/outbox/README.md`, ARCHITECTURE.md, AUTH_SETUP.md, `week/kept.ts`, `two-tabs.offline.spec.ts` |
| The rule files still ask for `/approve` before `main`, against the founder's word of 29 Dec 2026 | AGENTS.md, RULES-DETAIL.md, JOB-3-RULES.md, PROMPTS.md, `scripts/check-docs.mjs`, `.ai-org/manifest.json`. BLOCKED: the permission check refused the edit; the founder allows it or not |
| The check at the end of a turn (#969) | Failed content can go in silence after a changed limit; it locks in for ever when the folder for temporary files is full; five sentences of the core rules are not guarded. Owed of the founder's order: the NOW block shown at the start, an outdated record refused (p428, p431, REVIEW-969) |

## 2b. Ordered by the founder, waits for the coach-app work to start again

**Every person's name has three parts: name, middle name, surname; standard, not compulsory** (founder, 31 Dec 2026, `governance/DECISIONS.md`). Today a child's name (`students.name`, `family_children.name`), a contact's (`student_contacts.name`) and a coach's (`profiles.display_name`) are one text field each. Reason: people with the same first name are told apart, and a message goes to the right child.

| Point | Rule | Status |
|---|---|---|
| Who | Children, coaches, parents and other contacts, staff. Not the names of classes or academies | the founder's order ("all names") |
| Parts | The three are always offered; a missing middle name or surname never stops saving and is not asked again and again | the founder's order |
| First part | Something must stand in "Name", as today; the other two may be empty | PROVISIONAL |
| Storing | Three fields by an addition to the database; the one field of today stays filled, so nothing that reads it breaks | PROVISIONAL |
| Names already stored | Never split by guessing; the person who owns the entry can fill in the parts | PROVISIONAL |
| Lists (typed, pasted, photo) | One line stays one person; how a line with several words is divided is shown before saving and can be changed | PROVISIONAL |
| What is shown | First name in short places; the full name in search, on the person's page and wherever two first names are the same | PROVISIONAL |
| Privacy | Middle name and surname are held back wherever the first name is: from an AI, from a push text, from another family. One that is also a classmate's first name (Dev) is asked about | PROVISIONAL |

The screens are drawn in the prototype first (V6.7). Database and children's data: full tests and an independent review. Class listener: the hint of the names box says that middle name and surname may be added, in the second test app; first names alone are still found.

## 3. Open faults in the register, V6

From the independent retest of 26 Dec 2026 (P321 and P324, `testing/results/2026-12-26`): what passed is out, what a later commit repaired waits for its retest. No S1. 14999 is repaired in 09ea4934 and waits for the retest. Next free number: ask P314.

| QA-DEF | Sev. | Fault | State |
|---|---|---|---|
| 13409 | S3 | Gate for new content is a word list: 40 of 45 dangerous lines pass | half on 8297eec2a (P336): 66 of 103 fresh dangerous lines are stopped, 1 of 60 harmless ones is refused. A list of words is never complete: the reader before Publish is the protection; stays open for the qualified reader (29 Dec: unchanged) |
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
| 15021 | S4 | Set-up by text: "House of Joy School", "Home of Football" become "Home" (made by the repair of W5; the coach sees it on Check your classes and can edit) | found by P339, 27 Dec; not started. In the same rule: L4 of P446 (section 2a) |
| 15022 | S4 | Set-up by text: "Tanvi's building", "the house belonging to Tanvi", "the house of yoga student Riya" (J2), "Riya plus Om's home" (J3) keep the name as the place | found by P339 and P338, 27 Dec; nobody yet. P439, 29 Dec: open. The same line as 15021 |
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
