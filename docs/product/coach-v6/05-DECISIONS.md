# Coach Plus V6: decisions

Status: **APPROVED** for sections 1 to 3 (founder directive, 23 Dec 2026; rulings marked "ruling" were made by the Product Manager role to apply it). Section 4 is open.

## 1. The directive

23 Dec 2026, 08:38 IST, founder in chat: V6 is the authorised prototype; every pixel guides the real product, including images, characters, themes, features and positions; the journeys direct how personas see the app; earlier work is only pre-built modules; this prototype replaces all other decisions taken earlier.

**How it is applied (ruling)**
1. V6 shows it: build it as V6 shows it.
2. V6 has a defect in section 5: build the corrected version written there.
3. V6 is silent and the product cannot run safely without it (password recovery, errors, data deletion, consent, safety notes): keep the existing module, in V6's look, reached from Settings or in place.
4. V6 is silent and it is optional: keep the code, remove the entry point. Nothing is deleted.

**Founder, 23 Dec 2026, 14:50 UTC (chat with P284), in their words:** "V6 is the main prototype and should be use for app design not hardcode the app intelligence. Intelligence to come from app backend and db with right and relevant content and field values to coaches so go ahead with b" ("b" = keep our lesson library as it is).
- V6 rules the design: layout, sizes, colours, where pictures stand, motion, and the app's fixed wording.
- V6's sample lessons, plans and field values are not written into the app. Lessons and values come from the backend and database and must be right for that coach. This replaces P125's ruling of the same day that V6's four activities and plans come first word for word.
- Comparison tests may swap V6's sample lessons for the app's real ones (try, plan, ideas, prep, today) and name this decision where they do.
- Confirmed by the founder to P125 the same day, and widened: a library for each course and each coach type in the database, from which the app picks the right content. Design and owners: [06-CONTENT-LIBRARY.md](06-CONTENT-LIBRARY.md) section 9. V6-R-10 now applies to the look only; a subject without its own course shows the general course.

## 2. What V6 replaces

| Earlier decision | Now |
|---|---|
| Prototypes v3, v4, V4+ and V5.1 as visual reference | V6 only |
| Onboarding v2 and its addendum (Gemini): role control, optional gender pills, launchpad as step 3, "Your dashboard unlocks after this step", no gate-skip | V6 steps: Profile, Academy, Classes, then building, page snapshot, Make it yours. The skip link is back. The academy naming, invite reading and academy search code are reused |
| Avatar never follows gender | Gender sets the starting avatar; the coach can change it |
| Coach photo on the profile | Illustrated character and avatars only |
| Theme document of 22 Dec: full-screen subject picture behind the app; loader that moves on by itself; 16 `TBP` requirements | No picture behind the app; the loader ends with a button; the service-layer parts live on as rules V6-R-34 to 40 |
| Class-actions document of 22 Dec: actions on the day | Actions on the tapped class (V6-R-21, V6-R-22) |
| Build plan of 23 Dec morning | [04-BUILD-PLAN.md](04-BUILD-PLAN.md) |
| No streaks (PRODUCT_MASTER C-01, streak part) | The coach's own weekly rhythm is shown. Children still get no scores or stars |
| Six accent colours on one dark base | 12 themes and 20 palettes, by subject |
| Password of at least 6 characters (founder, 16 Dec) | At least 8 whenever a coach chooses a password: a new Coach Plus account, as V6 shows, and also after a recovery and in Settings (ruling, 23 Dec 2026). Existing shorter passwords still sign in |
| The phone's location is asked at sign-up | Not asked: V6 has no such step |
| Coaches write their own page description and programme text | Library wording only (V6-R-43, V6-R-44); facts, lesson plans and feedback stay in the coach's words |

Not replaced: child privacy (A8), coach approval before anything is sent, no new paid service, fictional data until launch, additive database changes on `parentplus-dev` only, `main` by pull request.

## 3. Built features with no place in V6 (ruling: code stays, entry point goes)

Kept and reachable, because the product needs them: sign-in recovery and change password, download or delete my data, support cases, parent consent, safety notes for sport, assistant and owner permissions, conflict and offline handling.

Parked: make-up classes, holidays card, workshops and camps, monthly and academy reports, child report cards, class photos and portfolio, check-ins, trial-request board, attendance patterns, spotlight, home-practice cards, provider listing, language picker (V6 shows "Language: English").

Wave W0 checks this list against the running app and records any feature missed. Some of these are used by testers today, so they disappear from view only when the V6 screen that replaces them ships.

## 4. Open: the founder decides

Work starts without waiting; each has a safe default already in the plan.

| ID | Question | Recommendation (used until answered) | Needed by |
|---|---|---|---|
| OD-5 | The invited path verifies a phone number by code. Text messages cost money and you set no budget | Skip the code: the private invite link plus the coach's own sign-in proves who they are | W2 |
| OD-6 | On one phone, tapping a class both selects it and opens it (V6 shows these on two phones) | Tap selects it and shows its actions; the arrow opens the class | W4 |
| OD-7 | Three details V6 does not show: can a past class be cancelled, does Cancel mean one date or all, does adding a class on an empty day repeat every week | Past classes cannot be cancelled. Cancel means this date only. A class added in Classes repeats weekly, like the rest of the week | W4 |
| OD-8 | E-mail confirmation is off in Supabase (read 23 Dec 2026), so anyone can register any address. This is your own choice of 5 Dec 2026, to keep sign-up easy until launch (DEBT-21) | Switch confirmation on at launch. Until then, never give access by e-mail address alone: only to an existing account ID | Before launch |

**Answered by the founder, 23 Dec 2026, 10:19 IST**

| ID | Answer |
|---|---|
| OD-1 | The character follows the coach's gender. Two per subject, for ten subjects |
| OD-2 | Characters supplied as one sheet (`assets/characters-sheet-original.png`), split into 20. They replace the four earlier cut-outs. Each is 419 points wide at most: sharp in the ring and on cards, soft full-screen on Welcome |
| OD-3 | "Arrange a make-up" is removed. Earlier make-up code is parked, not deleted |
| OD-4 | Confirmed: features without a place in V6 stay in the code, hidden, not deleted |

## 5. Fix while building (do not copy these)

| ID | Wave | What is wrong in the prototype |
|---|---|---|
| V6-FIX-03 | W3 | Stage 6: the next-class band says "choose a course" although the course is set |
| V6-FIX-07 | W6 | Parent page opened from a link shows two browser address bars |
| V6-FIX-08 | W4 | Prepare: the help card text touches the card edge |
| V6-FIX-09 | W4 | Time format differs: "4 – 5 PM" and "4:00 – 5 PM" |
| V6-FIX-11 | W3 | Fixed sample values to compute for real: next class is always Monday, rhythm counts, dates, fees, "Mon · Wed · Fri" on page and card |
| V6-FIX-12 | W4 | Provide feedback, Broadcast, Cancel and Reschedule only show a confirmation; each needs its real flow |
| V6-FIX-14 | W1 | Football Purple palette: main button text contrast is 3.96 to 1; it needs at least 4.5 to 1. **Fixed 23 Dec 2026:** the main colour is `#966cf6` instead of `#8b5cf6`, 4.61 to 1; the text colour is unchanged |
| V6-FIX-15 | W7 | The short message at the bottom runs off the right edge of the phone. It keeps V6's look and place, with 14 points free on both sides, and long words wrap inside the phone (ruling, P125, 23 Dec 2026) |
| V6-FIX-16 | W7 | "Your coaching page is ready": the window on the page is 196 high and cuts the last line of the three facts in half. It grows until they are whole, about 22 points at 390 and Medium; the other tabs keep the same height (ruling, P125, 23 Dec 2026) |

Fixed in V6 itself on 23 Dec 2026: 01 hero tiles cut off, 02 unreadable football button, 04 make-up hint, 05 character ignores gender, 06 wrong avatar on the WhatsApp kit, 10 football pictures, 13 dark Welcome text.

## 6. Choices made while building the shared parts (W1, 23 Dec 2026)

| Choice | Why |
|---|---|
| **Ended by V6.5 (section 23): one text size.** Text size (92, 100, 112 %) enlarges the words, not pictures, spaces and bars | V6 zooms the whole page body; React Native has no such zoom. At Medium both are the same |
| Below 380 points wide the logo, date and two buttons stand 6 apart instead of 8; below 375 the date has no year, and below 350 no calendar sign | V6 has one width; on a narrower phone they do not fit on one line on a wide day such as "Wed, 30 Dec" (QA-DEF-13327). When the phone's own font is wider still, the year, then the sign give way, then the logo gets smaller, down to three quarters |
| When a hero tile would cut a word (a narrow phone with large text), the character stands above the tiles | Section 1 of the design specification: nothing is cut off between 320 and 430 |
| The blur behind glass cards is drawn on the web only | On a phone the background behind the card is already smooth, so the blur cannot be seen |
| A question that must be answered (leave without saving) opens as a sheet from the bottom | V6 has no pop-up; it uses V6's own title and buttons |
| On "Your coaching page is ready", a coach's name whose longest word would reach the WhatsApp sign stands under the picture | V6 runs such a name under the sign. Shorter names keep V6's place |
| **Ended by V6.5 (GAP-17): it scrolls inside itself.** The page snapshot on that screen grows so the three facts are whole, on every phone and text size | Nothing is cut off between 320 and 430 (V6-FIX-16) |
| On screens without the bottom bar the offline line says "Connect to the internet to go on" | V6's line promises that changes are saved on this phone; on those screens they are not |
| The browser tab says the kind of screen ("Students · Coach Plus"), never the name of a child, a parent, a class or the coach (`src/ui/v6/titles.ts`). A screen reader still hears the name | The browser's history keeps titles after sign-out (AGENTS.md A8) |
| Students, and the children on Feedback, are listed by name, numbers in number order | V6 shows six sample children in no order; with 300 a child must be found |

## Coaching page: two choices (P125, 23 Dec 2026)

| Choice | Why |
|---|---|
| A live page takes in new classes when the coach opens the page screen, with a short message naming them. Classes the coach left off stay off | V6 draws no button for it, and parents read class times straight from the classes, so the link and QR code stay the same |
| Unpublish and then Publish makes a new link | Deliberate privacy reset: a link that was switched off never works again. **Replaced by V6-R-71 with V6.5** (09-V6.5-CHANGES.md section 5.1): the address stays |
| "Correct what parents read" is one row under "Share it", opening each class (shown or left off), ages, area and fee note. No free text about the coach. The founder may veto it: delete `src/v6/identity/Correct.tsx` and its line in `PageScreen.tsx` | A page the public can read must be correctable (section 1 ruling 3; V6-R-43, V6-R-44). Until candidate 202612232000 is applied, a class left off cannot be promised to stay off, and the panel says so |

## 7. A child's name in what families read (P278, P125, 23 Dec 2026)

| Choice | Why |
|---|---|
| One rule decides whether a text names a child: `src/shared/childNames.ts`, the same in the database (`202612231930`). Any part of a name of 2 letters or more, a whole word, any script | V6-R-26 and AGENTS.md A8. Before, five places each had a rule of their own and "Om", "S. Anand" and "Zoe" for "Zoë" got through |
| "Will" and "May" are an ordinary word where they open a plain question to the reader ("Will you bring crayons? May we start at 5?"). Needed: the start of the sentence; you, we, I, it, they, your child or the class (after "May" not "you" nor "it"); the plain form of a listed verb, no word behind them that says something about somebody ("Will you know was sad?"), no second sentence, remark, "okay" or "right" behind the question ("Will you sing so nicely, can you teach us?"; behind a comma only a list or "please"), and one question mark. Everything else stays refused, also what could be read both ways ("Will you bring crayons" without its question mark, wishes such as "May your week be bright", "May classes start on Monday") (P328, narrowed by P314's ruling, 27 Dec 2026, provisional) | QA-DEF-13540. A child called Will made every such message impossible for ever. The same pattern in the app and in SQL `202612254400`; the public page keeps its older, stricter rule |
| ~~No refusal says the name~~ **Replaced by section 19, 24 Dec 2026:** the coach is shown the word of their own text; never a name that is not in it, and no name in an error or a log | A refusal can be read over a shoulder or land in a picture sent to support. Without the word nobody could know what to change (QA-DEF-13583) |
| A class named after its children is "your class" in messages | The class name is part of the message |
| In the private conversation only the coach's words are checked; children linked to the same parent may be named (`202612231940`) | A parent may write what they like; a coach may speak of both children of one mother |
| A child's name can be corrected on the child's screen by the owner and by a coach of a class the child is in (`202612231950`). PROVISIONAL, the founder may veto it | Two children with one name could only be told apart by a number, and a third can change the numbers |
| Known limit in the private conversation: When both of a parent’s children share a last name that is another child’s first name (Mira Dev, Ria Dev, and another child Dev), "Mira Dev and Ria Dev danced" is refused; the coach leaves out the last names | The safe side; rare |
| Known limits: nicknames; names in Chinese and Thai. **Replaced by section 19, 24 Dec 2026:** misspellings, and a name in Hindi on the list and in Latin letters in the message (मीरा / Mira) or the reverse, are now asked about | They need a dictionary, not a rule. The coach reads "Nicknames are not detected, so please check" |

## 8. Choices on the invited coach's path (23 Dec 2026)

| Choice | Why |
|---|---|
| An invited coach sees "Building your space" and then Make it yours, with no page snapshot (confirmed by the orchestrator P125) | The page belongs to the academy, not to the coach who joined it (QA-DEF-13346) |
| The signed-out invited Welcome says "Your academy wants you", without the academy's name | Nothing about an academy is shown before the link is checked, and it can only be checked after sign-in |
| V6-SCR-11 (number and code) is built and left out of the path | Text-message codes cost money (OD-5 default) |
| Accepting an invitation creates no academy of the coach's own | V6-SCR-10: "You will not get a second workspace" |
| A coach with no class yet is told "Your academy can add one" on Building, Today, Classes and Feedback, and is offered no course to confirm | V6 draws no such state; the one-tap invite link carries no class (QA-DEF-13486, 13490) |

## 9. Choices on opening, Back and the loading and error states (P290, 23 Dec 2026)

| Choice | Why |
|---|---|
| The app opens on V6's own loading state (logo bar, shimmer, bottom bar) until Today arrives. Before the coach's academy is known only the logo and the shimmer show | V6 draws one loading state; a visitor who has not signed in has no bell, menu or tabs yet. Contact support left this page: a request that hangs ends after a time limit on "Let's reconnect", which has it |
| The web page itself (`public/index.html`) draws the same picture before the app's code has arrived | Otherwise the longest wait on a phone is an empty white page. Parent pages, a coach's public page and wide screens get only the dark background |
| The browser's Back closes an open sheet, then goes one step back inside a screen, then one screen back. On Today with nothing behind it leaves, as on a phone | One list (`src/ui/v6/backStack.ts`) answers the browser's Back and the phone's Back |
| Closing the question "Sign out?" in setup without an answer keeps the coach signed in | Before, a tap beside it or Escape signed them out and dropped what they had typed |
| While loading, a screen shows the logo bar; when it cannot load, the title "Something went wrong" without Back | As V6 draws them. Exceptions: the setup and invited steps have no bottom bar and V6 draws neither state for them, so they keep their title and Back; Growth keeps its other cards when only the schedule cannot be read |
| Until the app knows who the coach is, the opening has drawing's glow (V6's default); another subject's coach sees the colour change once, nothing moves | The coach's look is read after sign-in is confirmed. Showing the look kept on the phone from the first frame is a possible later step (P284's review of #791) |
| On a phone shorter than V6's (812 points) the dark part of a Welcome slide starts where the headline starts, not at a fixed share of the height (QA-DEF-13550, 24 Dec 2026). At 812 and above it is V6's | V6 draws one height. On a short phone its headline would lie over the picture's own words |
| The visiting card, poster and WhatsApp files a coach shares are the pictures on their screens, with the character (V6-R-46, 24 Dec 2026). The page's code stands under the poster too, as V6 has it under the card. The poster no longer prints class times and area, because V6's does not. "New batch · admissions open" is left out of the file as of the screen (QA-DEF-13442). With no gender chosen the avatar stands on all of them, the group banner too. The WhatsApp profile picture is V6's avatar; the second file is V6's group banner, not the earlier square icon | The files came from an earlier drawing with dots instead of the coach: the coach saw one thing and shared another. A poster without a code would lead nowhere |
| The four app screens on Welcome are photographs of our own app in V6's state and cut (V6-R-49, 24 Dec 2026). They show the app's truth where V6's sample contradicts itself: the class is on the day in the bar, the topic is the course's own, fees stand by name | V6 had pictures of itself. `scripts/photograph-welcome.mjs` takes them again after a change of look |

## 10. Five small choices from the retest (P290 for P125, 23 Dec 2026)

| Choice | Why |
|---|---|
| Ideas shows one more card, "Your saved ideas", only once something is saved. It opens a list: V6's own ideas, course activities with their steps, and growth steps, which open Expansion opportunities | V6 says "Saved to your ideas" and draws no place for them (QA-DEF-13338). With nothing saved, Ideas is exactly V6's screen. An idea of a course the coach no longer teaches is left out, and so is an activity Ideas may not offer. A sport's list carries the draft notice |
| "Remind me later" opens Notifications, as in V6, and says "Okay. We'll ask again next time". What was put off waits there as one card, "Pick up with your next class", so the page does not say "All caught up" (P125, 24 Dec); it lights no red dot. The welcome back returns at the next opening, or the next day where the app was never closed | No message is sent to the phone: the card promises "We won't nag" (QA-DEF-13350). The visit is noted only when the coach goes on from the welcome back, so putting it off needs no request and holds without a connection (QA-DEF-13579); closing the app without a choice shows the welcome back again |
| After any other choice on the welcome back, Today is the usual one again | What was offered stays on Today: the next class, and Add a Batch for a changed schedule |
| The brochure file says what the brochure screen shows (what the child will gain, at a glance) and every class time; the days of one class share a line and a long week goes on on another page. The library's own lines (about the classes, the gains) that hold a word that is also a child's name are left out and stop no file; the brochure page leaves out the same lines; what the coach wrote is refused as before | The file left out both parts and all classes after the sixth (QA-DEF-13576) |
| Without a name, a class at times that are all taken already is a second tap, not a new class. With a name of its own it is added | QA-DEF-13332 |
| Leaving "Tell us when you teach" with typed words asks first, also for "I'll add this later" | As Add students and Prepare do (QA-DEF-13369) |

## 11. Typed words and slow lines (P290 for P125, 23 Dec 2026)

| Choice | Why |
|---|---|
| Support, Correct what parents read, Send broadcast message, Cancel the class and Correct the name ask "Leave without saving?" before typed words are lost: on Back, on Escape and on a tap beside a sheet | As Add students and Prepare do (QA-DEF-13505). "Not now" is itself an answer and asks nothing |
| Closing the row "Correct what parents read" keeps what was typed; only leaving the page asks | The row is one tap to open again |
| After Name your academy step 3 opens without asking the server whether setup is finished. Opening the app again on a slow line still shows Today after 4 seconds, with "Tell us when you teach" on it | Step 3 is never skipped (QA-DEF-13504); a late answer still pulls nobody away from Today |

## 12. Founder and orchestrator, 24 Dec 2026

| Decision | By |
|---|---|
| Who reads and approves the courses, sport and swimming included: the founder ("Both will be done by founder", to P287). Nothing is approved yet; swimming stays held | Founder |
| All finished work is merged into `v6/integration`, not `main`, so that the founder can look at it | Founder |
| The ages of a class are asked once, beside the kit question, when nobody has said them | P125, provisional |
| A guest reads a class name only when it is made of known class words, otherwise "Class group" | P125, provisional |
| After a pause a family sees the last 7 days of class messages; after leaving and coming back it does not see the time away | P125, provisional |

## 13. Choices on what each class is taught (P277, 23 Dec 2026, provisional, not separately approved)

| Choice | Why |
|---|---|
| One function (`src/v6/classes/picked.ts`) chooses the lesson, the idea and the month of a class from its name, ages, kit and turn. Today, Plan, Prepare, Try, Ideas, Roadmap, Class and Feedback all ask it | Screens could name different lessons for one class, and every class of a coach got the main subject's |
| Each class date has a place in the course: its week, then its order in that week. The place gives the lesson, whatever the number of classes in the week (`src/v6/classes/course.ts`). A weekly class that is moved keeps its place, because its id tells where it stood; one added by hand comes after the weekly ones; a cancelled one keeps its place. A lesson gives way only where it would come twice running (P299) | Adding or moving one class changed the lessons of others (review P297, QA-DEF-13603) |
| The weeks count from the first class; from the day of approval where the class already ran for a week or more. So approving in the first week changes no lesson, and a longer running class starts the month without repeating the last seven days (P299) | Before approval the first lesson depended on the calendar (QA-DEF-13602); approving in mid-week repeated a lesson |
| The month to approve holds as many lessons a week as the class usually has classes, and parents read those lesson names. After approval the lessons are those of the weeks parents were given, while they fit the class; else Plan and Roadmap tell the owner (P299) | With two classes a week 57 percent of the lessons were not of the week parents were given (QA-DEF-13601) |
| After four weeks the next month comes: another month of the course that fits, else one made of the lessons the class had longest ago. Today then shows the course with "Explore" as before the first approval; Roadmap offers the new weeks. Until they are approved the lessons go on with them, and approving changes nothing. If the course has no other weeks for the class, none are offered (P299) | "Week 4 of 4" for ever (QA-DEF-13606). V6 has no words for a second month, so none were added |
| The week on Today is the one of the running or next class (P299) | It was the one of the class approved first (QA-DEF-13607) |
| A class that has begun keeps its lesson: it is saved at Start, when a screen shows it after its hour, and before an answer about ages or kit is saved. While the class still runs, a lesson that is no longer safe is not shown; once it is over, what was taught stays (P299) | A taught lesson never changes; safety comes first while children are in the room |
| "Make it fit your style" shares the minutes of a lesson out differently: Playful is the course as written, Structured gives the main part half of the time to explore, Exam-focused gives that half to the calm end, where the class looks back. Warm-up and end never get less (P299) | The choice changed nothing (QA-DEF-13608). It stays the same lesson, so no safety rule is touched |
| Hours in a class name ("Sat 10-12", "Evening 4 to 6", a bare "4-6") say nothing about age, so the app asks. "Adults", "Ladies" and "Std X" do (P299) | Small children on Saturday 10 to 12 got lessons for ages 9 to 12 (QA-DEF-13605) |
| One word that is only a part of a subject (clay, reading, flexibility, breathing, science) never moves a class away from the coach's own subject. A subject's own name does (P299) | A craft coach's "Clay" class got drawing (QA-DEF-13609) |
| Older children in a course written for younger ones, outside sport: the plan shows the oldest work and says "This course has no lesson for these ages yet. You can write your own." (P299) | They got small children's lessons without a word (QA-DEF-13613). The line existed already |
| A kit question is also asked for a lesson of a kind most of the course belongs to. Skating asks for the protective kit first, then for skates and mats together, because falling is learned on mats before anything else on wheels (P299) | The yoga balance lesson and the skating kit check could never open (QA-DEF-13604) |
| A class that meets seven days or later after the approval starts with week 1 on that day (P299) | It missed the first week of the course it just got (QA-DEF-13558) |
| The closing lesson of a month (one that stands only in the last week) is no extra lesson of the first three weeks while another fits (P299) | The second class of a new course was "Everything you made" (QA-DEF-13560) |
| Approving a course renews the lesson of every class to come, also where an idea or own words were saved before; those stay in the plan. A plan saved after the approval, or of a class that has begun, stands (P299) | The app says "Your plans are updated" and the next class kept the old lesson (QA-DEF-13557) |
| Kit the class does not have stands as "No mats" in words. A tap asks the question again; only "Yes, we have it" brings the kit. New line `plan.kit-none` ("No {kit}"), because V6 has none (P299) | Only the grey colour said no, and one tap opened rolls and jumps, also against the owner's answer (QA-DEF-13556, 13563) |
| An answer about kit or ages is saved only over the answer the coach was looking at. Given meanwhile by somebody else: nothing is saved, "This class changed meanwhile. Open it again and check." and the other answer stands on the card; a clear yes after that counts. The same answer twice is no change (P291) | A plan left open from before undid the owner's "Not yet" with one tap, unseen, and brought rolls back (QA-DEF-13563) |
| "Let's reconnect" opens by itself when the server answers: at once when the connection returns, else after 5, 15, 30, then every 60 seconds, and nothing moves on the page until then. It shows the app's own line while something waits on the phone, and sends it. Not for an ended session (P291) | It stayed after the connection was back and did not say that marks and names wait (QA-DEF-13584) |
| A class photo in the parent app is shown in place, over a link that lives 10 seconds instead of 60. One that ran out before the picture came is replaced by a fresh one, three times at most. No link is offered to open or copy. The same for a video in the browser, which goes on where it was over the fresh link. Replaces the provisional ruling of 17 Dec (`coach-v4plus/05-DECISIONS.md`). Kept at 60 seconds: a video on an installed phone app, which the phone's own player reads on from; the coach's own preview (P125, P291) | A copied link opened the photo signed-out for a minute (QA-DEF-5505). A shorter link alone would have been dead before a parent tapped it |
| It stands under the button that was tapped and comes into view, clear of the bar at the bottom; so does what went wrong. While one is open the app asks every half minute, and when it comes back to the front, whether this parent may still see it. A clear no takes it away: "This photo is no longer shared with you." (new words of the parent app). No answer does not. Other media choices saved by the parent close it at once (P291) | Photo 1 of 12 stood below the last button (QA-DEF-13747); an open one stayed after the permission was withdrawn (QA-DEF-13749) |
| A message to families has at most 2,000 characters (`src/shared/noteLimit.ts`, the only place; the number is P300’s, by measurement). Over it the coach reads by how much and what to do, in the Type box, under each voice note and on Review; Preview and Approve wait. The boxes take 10,000, so no word is cut. New line `review.too-long`; nothing changes for a message within the limit (P291 for P125) | The server's check for other children's names of a very long note beside 400 children takes longer than its 8 seconds, and the note was not saved. The check runs when the note is saved, over the whole of it, so asking in parts in the app would not help |
| Moving a child back on the same day: the class they leave today is offered, and the move undoes that leaving. After "Undo leaving" the page adds "{student} is also in {batches}." (new line `enrolment.also-in`; V6 draws no such page) (P291) | "No other class to move to" was untrue, and Undo left the child in two classes without a word (QA-DEF-13566) |
| "Tap for messages." stands on the Parent card only for the owner, whose tap opens them. Others read the same sentence without it (`student.connected-no-messages`) (P291) | The tap did nothing for an administrator (QA-DEF-13567) |
| Fee records: what could not be read is said where it would stand, with Try again: the list, the month of the monthly invoices, the classes of the fee plan. The box stays for a tap that failed (a save, one invoice). The earlier look keeps its message (P291) | After Dismiss the page had no list and no word, and two parts said "Loading" for ever (QA-DEF-13850) |
| Prepare your class and the page after setup also say why a coach of a held course sees general lessons (P299) | QA-DEF-13513 |
| Skating: kit check, falling and stopping come before every other lesson, in this order, in the lesson of the class itself. A cancelled one does not count and is made up for in the next class that is held, also where that class could go on in shoes (QA-DEF-14022); a class whose course was not approved gets the kit check only. So here, and only here, approving in the first week can change the lessons still to come; the classes held before keep the lessons they were shown, and only those count as learned (P299, on the gate of P289; review P297) | A child who missed "Stopping" because of rain would have learned to glide without it |
| Approving a course a week or more after the first class changes no lesson of a class held before: those are worked out as if nobody had approved anything, for every course | A repeat gives way to the class after it, and those change with the approval, so the coach would have read another lesson for a class already held (P297) |
| A course approved later opens with week 1 as parents read it, also where the class was taught that lesson in the days before: another lesson of week 1 if there is one, else the same again (P125, 24 Dec) | Parents read "Week 1" while the class got a lesson of another week (13617) |
| A plan saved before the approval gives way for good: the lesson the coach saw before the class is the one Today, Class and Feedback name once it has begun, and it is saved in place of the old one; the coach's words and added ideas stay. Where the owner answers about kit or ages, the old plan of the invited coach is settled the same way; the owner is never shown that coach's own words | The old lesson came back when the class began, and the parents' draft followed it (13616) |
| A coach's plan is written only over the version that was read: on Prepare the words of another phone stay and the coach is told, and an added idea goes into the plan that is there now | Two phones saving in the same moment lost one of the two without a word (review P297) |
| Cancel, Move and Put back: where the answer gets lost the app reads the class and says what is true. It was saved: parents are told as approved. It was not: "That did not save". It cannot be read: "We cannot see yet whether that was saved", and the next press looks first | The sheet said "did not save" about a class that was cancelled, and families were not told (QA-DEF-13741) |
| A message to parents that gets no answer is sent once more by itself under the same key. Still no answer: the class says parents have not been told, and "Tell parents" offers those very words under that key | The message may have arrived; a new one would reach parents twice. Kept in memory until the coach signs out or the app is closed |
| The message about a cancelled, moved or restored class and the mark "told" are one step in the database. A class put back on after a cancellation nobody can be sure of tells parents that it is on again | Two steps, and the second one or an answer lost: families had read "cancelled" and nobody owed them a word (QA-DEF-13751) |
| After Cancel, Move, Put back, Tell parents and a class message the app says whom it reached. Every child has a connected parent: V6's words. Some: "Parents of 4 of 6 children were told. Please call the others." None: "No parent is connected yet, so nobody was told. Please call them.", and the class is not marked as told. The last two stay for 8 seconds | "Parents have been told" was said when nobody was connected (QA-DEF-14600). Feedback already names the families who are not connected |
| A class message with no answer says "We cannot see yet whether that was saved". The next message sheet for that class starts with the same text, and sent again it reaches parents once | "That did not save" was said although parents might have it, and a new try could send it twice (QA-DEF-14601) |
| A class can be started from 30 minutes before its time. Earlier, the app says "You can start it 30 minutes before the class" | Started 12 hours early, the owner could no longer cancel or move it (QA-DEF-14608) |
| In an academy, a class that an invited coach has is that coach's: the owner's Today does not ask the owner to mark or end it and does not count it in "Nice class". It is still the academy's next class. A class nobody was given is the owner's (P292) | The owner was praised for three classes others taught (QA-DEF-14014). Nothing records who stood in the hall, so the staff list decides |
| A message a coach saved for the owner waits on the owner's Today under V6's "Ready for your approval", with its words; "Approve and send all" sends it. If a word may be a name, or its child has left, nothing goes and the review opens (P292) | Only the bell said so, all week (QA-DEF-14013, V6-R-15) |
| While the owner has chosen no course, a coach who has already taught since joining reads "Prepare your next class" in place of "Meet your students" (P292) | The same card stood there every day (QA-DEF-14015) |
| A coach reads under the bell which of their classes to come the owner cancelled (new lines `notif.one-class-cancelled`, `notif.count-classes-cancelled`). The dot goes out once it was read on this phone; the line stays until the class would have begun. The same for a class that was moved or put back on: "{name} is now on {when}" (P292) | "All caught up" was said (QA-DEF-14016) |
| Under the classes of a day a coach reads "Tap a class to give feedback or message families."; an administrator, who only looks, reads no hint (P292) | The line offered to cancel and reschedule, which only the owner may (QA-DEF-14016) |
| Where so few lessons fit that an early week with three or more classes would end on the closing lesson of the month, next week's first lesson comes in the middle of this week instead. Where it cannot be avoided (four or five classes a week), it comes behind the other lessons of that week (P292) | The third class of a new course was "Bring it all together" (QA-DEF-14017) |
| After a late approval a lesson of the last seven days comes again sooner than one of the same week (P297, P292) | In the first week after it a class got the same two lessons twice, while parents read four different ones |
| A welcome back after a long time without a class to come does not promise one: the owner reads "Tell us when you teach.", a coach reads about their classes; the same under the bell after "Remind me later". "My schedule changed" is left out there, because it opens the same page (P292) | "Pick up with your next class. Your plan is ready" opened an empty plan (QA-DEF-14420) |
| A coach whose classes all stand at a home ("at my home", "Kabir's home", "मेरे घर") is a home tutor. Nothing is asked. A full week, others in the academy, their own answer and the correction in Settings count more (P292) | Nothing a coach says in V6 ever led to it (QA-DEF-14424, V6-R-36) |
| The sheet of a class (Cancel, Move, Tell parents, Put back, message) stands beside the list, not in it. It follows the class as it is read; from the press on it keeps the class and its words until it is known what became of it | After a move with a lost answer the class left its day when the connection returned, the sheet went with it, and parents were not told (review P267). A sheet that never followed the class could tell parents a time another phone had changed |
| A class put back on after families read "cancelled" says "Parents have not been told" and offers Tell parents until a message has gone out | The toast promised a second try that the class did not offer (QA-DEF-13740) |
| Without mats two courses have one lesson that fits: gymnastics while ages are not known, and yoga at every age. That one repeats, and no month is offered (P299) | The course library has nothing else that is safe there yet |
| Question about kit (V6-R-37), at the end of a sport class's plan: "Some lessons need mats. Does this class have that?" Yes or Not yet, per class, changed in the same place. No answer means only lessons that need no more. It shows only once the database can keep the answer, and not to an admin | A lesson that needs kit is never offered on a guess. V6 has no such line |
| A month that would be one lesson four times over is not offered | Parents would be shown the same week four times |
| The lesson follows the month the class is shown. Ages nobody said count as the youngest the course serves; in sport the picker's stricter rules hold | A phonetics class of 7 was shown a beginner month and got later lessons |
| The page's Programme goes by age and names nothing that waits for kit | Parents read it before anybody has said the kit is there (QA-DEF-13537) |
| "Not for me" under "Add to my next class" on Try this today puts an idea aside; another one shows at once. Once aside it steps back, twice it is not offered again, saving it starts afresh | V6-R-38 asks for it and V6 draws no place (provisional). Needs `202612231850` to count; until then once aside is for good |
| An idea opened from a class's plan is chosen for that class and added to it | An idea for another class could be for older children |
| "Not yet" to the kit question takes away every lesson, idea and month that needs that kit, also kit the course takes for granted | The coach said the class does not have it |
| A lesson the coach saved is shown while it fits the class. If its ages, kit or subject changed, Plan says so, shows one that fits and keeps the coach's own words. Today, Class and Feedback name the same lesson as Plan | A class of four year olds kept a saved lesson with rolls; Today could name another lesson than Plan |
| The subject of a class comes from its name, then from the coach who teaches it (the one invited coach who has the class, else the owner), never from who is looking | Owner and invited coach could see different courses for one class. Needs `202612231840`; until then the viewer's own subject decides |
| After approval, classes with different weeks each show theirs under their names | QA-DEF-13503 |
| Under a sport coach's page preview stands the draft notice, on all four tabs | QA-DEF-13411. Inside the preview it would be cut off, and only on one tab the page would jump |
| Beside the kit question: "How old are the children? Then the lessons fit them." with four age groups, only where neither the class's name nor its children's ages say it. Asked per class, can be left alone, changed in the same place. A child known to be younger than the answer counts | Without ages only lessons for the youngest are safe, so a class of teens got lessons for 3 to 5. Kept for the class, never for a child. Needs `202612231835`; until then nothing is asked |
| Mats are asked about wherever a lesson takes them for granted or a skill waits for them | Otherwise "no mats" could not be said (QA-DEF-13538) |
| When weeks parents were given no longer fit a sport class, Plan and Roadmap tell the owner, who confirms the course again. Until then parents still read the old week names | Nothing parents see changes without the coach's approval (QA-DEF-13539) |

## 14. Touch, keyboard and very large text (P291 for P125, 24 Dec 2026)

| Choice | Why |
|---|---|
| A chip with a row above it and a row below it answers in its whole row, 36.5 high; every other chip answers in 44. A tap on a chip's edge always chooses that chip | V6 draws the rows 36.5 apart: 44 for all would take taps from the neighbours or move the drawing (QA-DEF-13324) |
| With Small text a chip stays as high as at Medium | The rows would be 35 apart, too close for a finger |
| With reduced motion the next-class timer says "in 2 h 10 m", without seconds, and changes once a minute. For everyone else V6's seconds go on | 02-DESIGN-SPEC section 8: all of it stops. Seconds that stand still would be untrue (QA-DEF-13365) |
| Your profile, Name your academy and the invited steps show the line "Connect to the internet to go on" when the phone is offline | As the other screens without the bottom bar (section 6; QA-DEF-13367) |
| The football band keeps V6's colours: white on `#8b5cf6` is 4.23 to 1, and 3.3 to 1 for the small line, which V6 draws at 80 percent. **V6's own, not repaired** | None of V6's colours reaches 4.5 to 1 there: the dark ones give 3.9 to 4.45. It needs a new colour in V6 first (QA-DEF-13366) |
| At 200 percent of the phone's text size things that share a line go below each other: the top and bottom bar, the four tiles on Today, the page's tabs and facts, Coach and Parent on Create account. The visiting card and poster grow. A large logo is accepted. PROVISIONAL | Nothing may be cut off or out of reach (P125, QA-DEF-13530). At V6's own sizes nothing changes |
| When an answer takes away the button that was just used, the keyboard's place goes to what now stands there; when the button was only switched off while saving, it goes back to it | The browser puts it nowhere (QA-DEF-13528, `src/ui/v6/keptFocus.ts`) |
| A class added by hand on a date whose weekly class was moved away is made there, beside the moved one. If every date has that class already, nothing is written and the coach reads "Sketching is already on your schedule at that time." Confirming a week again leaves a moved class moved. PROVISIONAL | "Class added" was said and nothing was added (QA-DEF-14602). V6 draws no such line |
| Everyday words are read when they are clear: "and", "aur", "phir", Hindi day names, "shaam 4 baje", "at 10 in the morning". "4 baje" alone is not read and is said | Two classes joined by "and" became one at the wrong time (QA-DEF-14402) |
| "Every day", "daily", "weekdays" and "weekends" are days. "Except Sunday", "but not on Wednesday", "Sunday off" and "No class on Sunday" take that day away from "every day" and "Monday to Friday"; a day the coach said by its own name stays. "with Meera" beside the hour is no part of a name; "Class 5" is one. Day and time words in Hindi letters are read, and the class name stays as written, also "कक्षा 5" | "Every day except Sunday" became a class on Sunday only (QA-DEF-14464); "Class 5" became "5" (QA-DEF-14465); the voice service may answer in Hindi letters |
| "Half past 5", "quarter to 6", "saadhe paanch baje" and "4 pm to 5:30" are read. A word about the day or the hour that is not known is asked about on Your week: "We did not understand “alternate” for Art. Check the day and time." Where no class was made of it: "We did not understand “Sunday”. Add Dance with its days and time." So for "the first Sunday", "around 5 pm" and "onwards"; "for 90 minutes" gives the end of the class When a day stands beside "every day" after an unknown word, no class is made of it. PROVISIONAL. V6 draws no such line | "Half past 5 pm" became 5 PM and "every day leaving Sunday" a class on Sunday only, both without a word (QA-DEF-14464, 14468, 14469, 14472). Nothing a coach says about time may be dropped in silence (P125) |
| A class that is asked about stays in the list, with the question and Remove beside it; Confirm saves it (P125, provisional). "Happy Hours", "Power Hour" and "Five Minutes Yoga" are names; "for two hours" and "90 minutes" are asked about | Nothing a coach says about time is dropped, and nothing is asked for no reason |
| Also asked about: "Mahine ke pehle Ravivar", "आखिरी शनिवार" (as "first Sunday"), "from January", "January se". Read: "every weekday", "every weekend", "for an hour and a half", "saade paanch". "Sunday School" is a name, on a Sunday when no day is said beside it, and so is a day that is said twice: "Friday Dance on Friday". PROVISIONAL (P308, 25 Dec 2026) | The last sentences of QA-DEF-14473: a first Sunday became every Sunday, a start month part of the name, "Sunday School" only "School" |
| The answer about a planned fee goes in one step with the fee that was on the screen (`202612253400`, not applied yet; until then in two steps as before). "Create these invoices" stops with "Could not reach the server. Nothing was saved. Try again." when it is not known whether a planned fee has started, or when the new fees cannot be read. PROVISIONAL (P308, 25 Dec 2026) | A fee typed on another phone in between was overwritten; and families were billed last month's fee (P281) |
| The server lets ten messages an hour, and thirty a day, go to one class. The next one: "This class has had too many messages in a short time, so this one was not sent. Please try again later. If it cannot wait, call the parents.", in V6 and on the earlier screens; a class that was cancelled or moved says that it is saved and parents have not been told, and why. PROVISIONAL (P310, 25 Dec 2026, QA-DEF-13791) | "That did not save. Please try again." could not help for up to an hour, and a cancelled class stayed untold |
| "Leave without saving?" stops what was pressed and has not begun, in the class sheets and the reply to an enquiry; after "Keep editing" it can be pressed again. What has begun is finished, as before. PROVISIONAL (P310, 25 Dec 2026, QA-DEF-14901) | Behind the question a class was cancelled and parents were told |
| A private message goes on after leaving. If it does not arrive, the coach reads it at once on whatever screen they are, and the words stand in the conversation again, as long as the app is open. PROVISIONAL (P310, 25 Dec 2026, QA-DEF-14900) | It was lost without a word |
| Changed words in the feedback form after a lost answer. The first message has gone: the coach reads that, and "Approve as a correction" sends the new words as a second message and is then the main button. It has not: the new words take its place under its number, and a late first request is refused. That cannot be read: "Try again in a moment, or approve the new words anyway: parents may then get both." Was the child, or who is in the group, changed too, the first message is stopped before the new one goes, because the children of a saved note cannot be changed. An invited coach's words that the owner gave back wait for the owner under a new number. OPEN, QA-DEF-14957 (S4, a later batch): an invited coach who picks another child after a lost answer leaves two notes with the owner, because a coach cannot withdraw one; the owner still approves each, no family gets anything by itself. OPEN, QA-DEF-14959 (S4): an invited coach who puts the owner's "not sent" away and then sends again under the same number reads that the owner sees it; the app cannot read that it was put away, so this needs the server. PROVISIONAL (ruling of P309, built by P312, 25 Dec 2026; QA-DEF-14950, 14955) | A changed text was a new message, so a family could get both |
| What the app does not know it does not say: "Could not save the notes, so nothing was sent just now."; "We can't check right now whether your first message was sent"; "We don't know yet if your message to Aarav's family arrived"; an invited coach whose note the owner gave back is asked to tell the owner; one whose request to the owner got no answer reads "We don't know yet if your academy's owner sees this", and nothing about parents (QA-DEF-14914, also when only the look afterwards got no answer, QA-DEF-14964). PROVISIONAL (P312, 25 Dec 2026; QA-DEF-14953 to 14956). Where a message may have gone, Review says "Please read the note below" under its title in place of "Nothing is sent yet" (QA-DEF-14912) | "Nothing was sent to parents" and "did not arrive" were said where nobody knew |
| "Leave without saving?" also stops correcting and publishing the public page, and "Create these invoices" while today's fees are read. Attendance, plans, safety notes, added children and an invitation are the coach's own save or begin with the tap, and go on. PROVISIONAL (P312, 25 Dec 2026; QA-DEF-14951) | The page was published behind the question |
| A private message whose answer was lost is put back and its words are changed: the conversation is read first. The first is there: "Your first message had arrived: it is above. Tap Send message to send these words too." It is not: the new words go. It cannot be read: the coach reads that the family may then get both, and "Send anyway" is theirs to press. There is no number for a private message, so one that arrives only after that look cannot be refused. A refusal by the server names the word, but never the child's own first name; when it cannot tell, no word is shown (QA-DEF-14961). PROVISIONAL (same ruling as 14950; P312, 25 Dec 2026; QA-DEF-14960, 14910) | The family got the old and the new words, and nobody was asked |
| A private message that is lost while the coach writes another stands above the box with "Put it back in the box" once the box is empty; several can wait. PROVISIONAL (P312, 25 Dec 2026; QA-DEF-14952) | The next letter overwrote it, and it was gone |
| Changed words of a voice note that is saved already (the app was closed in between, sending was refused or got no answer) take the place of the saved ones while no family has them. Have the first words gone, the new ones do not go: "Your first message has already gone: to parents, or kept for those who are not connected yet ... Tap Edit, then “Don’t send this one”, and write a new one if it still matters."; of several messages it names the one it is about, and left out it reads "Already gone, with the words you approved first." The server refuses other words under the same number in any case. PROVISIONAL (P310, 25 Dec 2026; P306, P308 on #894) | "Try again" for ever; and no family may get both |
| Messages to families, too: the coach who goes back, closes the sheet or taps "Not now" before the first one has gone sends nothing (class sheets, Review, saved notes, Approve and send all; also what an invited coach shows the owner). Once the first family has it, the rest follows; once a class is cancelled, moved or put back, its families hear it. Went back while the note was being saved, corrected it and approved again: the corrected words go (P306, #894; not after the app was closed in between, there the save is still refused). After a lost answer it is not sent a second time, and the coach reads that nobody knows. A private chat message goes on after leaving. Words of a draft that were approved but stopped are shown again as they were approved. PROVISIONAL (P308, 25 Dec 2026) | A message cannot be taken back, but half a class told, or a class cancelled in silence, is worse. In a chat, sent and left is meant, and nothing on the screen would say that it did not go (P291). A note that is saved already can go only with those very words |
| An invited coach finds the academy's subject chosen on Your profile and can change it | V6 draws it so; ours fell to Drawing with nothing chosen (QA-DEF-14001) |
| A coach who closes a sheet, goes back or leaves while the app is still reading has changed their mind: publishing the page, correcting it, sharing or saving a file, making a class by hand, putting a planned fee in use, signing out, the microphone and a photo stop there. What is already being written is finished, never left half done. The coach's own saves (attendance, plans, ideas, ages and kit, a voice note) go on: they tapped Save. Work that ends on a screen that was left moves nobody. PROVISIONAL | It was done although they had gone (P125, 25 Dec 2026). One helper: `src/ui/v6/still.ts` |

## 15. Nothing hard-coded, every row proven (P295, 24 Dec 2026)

| Choice | Why |
|---|---|
| A coach whose subject is not known, or could not be read, gets the neutral course and words. Only the glow is drawing's | Before, everybody without a subject was a drawing coach (06-CONTENT-LIBRARY section 9 rule 1) |
| The time box of "Add a class" is empty; V6's 4:00 PM stands in it as the example | It was taken for the coach's own answer (QA-DEF-13447) |
| Your week names a class or day that was typed, spoken or photographed without a time: "No time was given for Dance. Add it with its time." The line goes once such a class is in the week. The same for an hour said without a day: "No day was given for Toddlers. Add it with its day." If a class of that name was read, the missing day or hour is named instead | It was dropped without a word (QA-DEF-13487, 14402). V6 draws no such state |
| A refused request to join an academy says to ask for its invite link or code | Two academies that look the same are refused on purpose; "Check your connection" helped nobody (QA-DEF-13489) |
| Setup opened again at step 3: Back shows step 2, Back again shows Your profile with what was saved, and Back there asks about signing out, as the first time. Continue goes forward through the same steps | Back on step 2 went forward to step 3, so name, subjects and gender could not be put right (QA-DEF-13564) |
| On the light parent page the offline line is dark on white with the paper's own brown edge | The dark screens' yellow was 1.4 to 1 there (QA-DEF-13565). V6 draws no offline line on that page |
| The error card says "Check your connection" only when the phone has none; otherwise "Please try again in a moment". The words of Let's reconnect, Families connected, Fees and every "not saved" of V6 give no connection advice either: the line at the top says it when the phone is offline | The advice was wrong when the server refused (QA-DEF-13507, 13738). V6 draws one sentence for both |
| While the app opens again, the first Back waits and is answered by the screen that comes; a second one leaves | After a new academy name Back left the app for half a second (QA-DEF-13585) |
| Create account, Sign in, Forgot password, Check your e-mail and New password say when the phone is offline, with the line of setup under the page's name | They said nothing until a request failed (QA-DEF-13367, V6-R-33) |
| On a laptop the phone is as high as the window allows (`src/ui/PrototypeFrame.tsx`), coach and parent | V6's phone has `max-height: calc(100vh - 80px)`; ours was 860 or 880 high, with the bottom bar below the window (QA-DEF-13202) |
| Try this today goes through the ideas that fit in turn, one a day, from a place of the coach's own | A draw by date gave the same idea two days running (QA-DEF-13615) |
| A class with one single date is no rhythm: Growth, At a glance, Schedule observations and the simulator leave it out | A workshop counted as weekly for a year (QA-DEF-13614). Setup writes every weekly class with all its dates |
| Someone away for a week or longer is welcomed back also when a class of today has just ended, unless attendance or a run says that it took place | "Nice class" came instead of the welcome (V6-R-19, QA-DEF-13618). A class that is running now still comes first |
| After the welcome back, the classes of the days away still do not count as taught. The phone keeps when the absence began and ended | The next opening praised them (QA-DEF-13619). The profile holds only the last visit; on another phone the timetable is taken at its word |
| A coach with single dates only reads "No weekly rhythm yet" on At a glance, Observations and Opportunities | "No schedule yet" was not true (QA-DEF-13620) |
| The parent inbox's Schedule tab shows this child's classes of the next seven days, cancelled ones named as such, without attendance marks (`src/parent/ParentSchedule.tsx`) | It said "No classes scheduled yet" to every parent (QA-DEF-13742). It reads what the server already gives a connected family, one day at a time; a day more on both sides, because the academy may live on another date (QA-DEF-13754). The inbox is there as soon as a coach is connected, before a first update |
| Your academy says when it cannot read who asks to join, with Try again | It looked as if nobody asked. A database without the function still shows nothing |
| The parent's bottom bar shows pictures without words when larger text leaves the words no room; names for screen readers stay | At 200 percent "Together" lay over "Explore" (QA-DEF-13745). It is what the bar already does on very narrow screens (QA-DEF-2209) |
| Back on Let's reconnect asks before signing out, because signing in again needs a connection | It signed the coach out at once (QA-DEF-13508) |
| PROVISIONAL (P125, 24 Dec): an invited coach may change the owner's "Not yet" about mats, with a clear yes of their own | They stand in the hall and see whether there are mats (QA-DEF-13563, V6-R-37) |
| Back after a crash reopens the app. Back from Building and from Your page is ready goes to Today | It left the app, or opened an empty first step; V6 empties what is behind when the week is confirmed (QA-DEF-13508, 13510) |
| No way from Coach to Parent is added inside the app. V6's own is "Sign up as a Parent" on Create account | V6 shows Parent as an app of its own (P125) |
| `tests/v6-no-sample-content.test.ts` reads the prototype's coaches, children, places, lessons, ideas and made-up numbers and fails when one stands in a screen or as a line of wording. What is still there is listed in it by key, with its owner; nothing may be added | 06-CONTENT-LIBRARY section 9 "Done when" |
| The three cards under the idea of the day are three more ideas of the class's course, chosen like the idea of the day, each with its own steps once saved. An idea the coach saved moves to "Your saved ideas" and another takes its place. Saving moves nothing else that day: the idea of the day stays (QA-DEF-13574). Where the course has nothing for the class the page says so (13572). V6's three (warm-up, closing ritual, rainy day) are offered to nobody; one saved before still opens | They were one list for every coach, and opened nothing (QA-DEF-13443) |
| Try this today shows a picture only beside the activity the picture was drawn for: one in each of V6's four subjects. Beside every other idea the card stands without one | No picture stands for two activities (V6-R-07, QA-DEF-13355). More pictures can be added to the library later: the course names its own by `pictureId` |
| Below everything V6 draws, under "Not for me", a card says how to make the idea easier and harder, in the course's words | V6 draws no such card; a mixed group needs both (QA-DEF-13419) |
| The page snapshot and Prepare also say when a course is still being checked and general lessons stand in its place | Plan, Try this, Ideas and the course already did; there the general month stood under "Swimming" without a word (QA-DEF-13513) |
| The roadmap's title and line are those of the class's course, for all 27. Today's card has the title's short form, as V6 does ("Clever moves await"). A course that is still being checked has those of the general lessons it shows | V6 words four subjects; the others got football's or the coach's main subject's (QA-DEF-13444) |
| A row of TRACE.csv is Done only when its comparison and behaviour tests pass today, an independent tester has passed it, and no defect of severity 1 to 3 is open against it. Smaller ones stand in the note | "Never mark Done without evidence"; 13 rows went back to In progress by it |

| When an answer takes away the button that was just used, the keyboard's place goes to the same child, class or button; when that is gone too, to the list itself, never to a button of another child or class. A key held down presses once | The browser puts it nowhere (QA-DEF-13528, `src/ui/v6/keptFocus.ts`). On a neighbour's button a second Enter would record another child's fee (review of #827) |
| After Confirm paid no other fee can be confirmed until the list has been read again | The old list still offered the fee that was just paid |
| Share on the QR code screen hands over the screen's own panel: dark code on white, 2,340 dots wide for flyers, with "Scan to enquire" and no other fact (`coach-plus-qr.png`, QA-DEF-14200) | The screen says "Opens your coaching page" to the coach; a parent reads the flyer, so it carries the poster's line (P284). It was the earlier "status" picture with three class times of a longer week. The earlier studio that still shortens a week can be opened only with V6 switched off |
| When no answer comes back, the app reads the state again before it says anything. Feedback is asked once more under its own number; Publish and Unpublish read the page; a private message reads the conversation. If that fails too, the coach reads "We don’t know yet…" | "Could not send" and "Your page was not changed" may both be untrue then (QA-DEF-14603, 14604; `src/shared/noAnswer.ts`) |
| A private message whose answer was lost is looked for before the next Send, so it is not stored twice | The database has no request number for these messages yet. A message that arrives after we have looked can still double (rest risk; a request number needs a database change) |
| "One by one": the last screen counts the waiting families of every draft that went | It named only those of the last draft (QA-DEF-14605) |
| On the phone app the page link goes through the share sheet, and nothing says "copied" | The app has no clipboard of its own there (QA-DEF-14614) |
| No wording speaks of our own work: decision numbers, database updates, a coding partner. "That is more than the balance. Enter the balance or less." | A coach can do nothing with "(D-23)" (QA-DEF-14615; `tests/copy-no-internal-words.test.ts`). The rule for overpayment itself stays open |
| Typed words of a reply to an enquiry are asked about on Back; "Not now" closes at once | As the other sheets with typed words (section 11); "Not now" is itself the answer (QA-DEF-14203) |
| Share without a connection says so at once and stays on the screen | The children's names must be read first to keep them off the file, and that takes 7 seconds to fail (QA-DEF-14205) |
| A parent who sends after the page was switched off reads "This page is not open. Ask the coach for a new link." | "Try again" cannot help then (QA-DEF-14207) |
| Every coach has Voice, invited coaches too, for the children of their own classes. What they approve waits for the owner, like typed words; an unapproved recording is theirs alone, and the owner does not see it | V6 draws Voice for every coach (QA-DEF-14206, V6-R-24; candidate `202612252100`) |
| A spoken line about a child's safety tells an invited coach also: "Tell the academy owner yourself." | Only that coach sees the line; the owner would never hear of it (P266; ruling of P125, 24 Dec) |
| Today shows an invited coach their waiting voice drafts with "Review one by one" only | "Approve and send all" is the owner's |
| What the coach typed under "What kids and parents call you" ("Rohan Sir") stands on everything parents get, instead of "Coach Rohan": snapshot, page, card, poster, WhatsApp kit, brochure, enquiry, invitation. With the box empty it is "Coach" and the first name; only the invitation and "From …" over an update then keep the first name alone. Inside the app the coach is still greeted by first name | One name for one coach (QA-DEF-14401; `src/v6/shell/called.ts`). "Coach Rohan Sir" would be wrong |
| When the coach type cannot be read, the Menu shows none | It called an academy owner "Independent coach" (QA-DEF-14440, V6-R-33) |
| Welcome says that the phone is offline in the free space under the logo | Create account and every later screen say it (QA-DEF-14441, V6-R-33); V6's words, pictures and buttons stay where they are |

## 16. Choices on feedback from the course (P293, 24 Dec 2026, provisional, not separately approved)

| Choice | Why |
|---|---|
| The skills to tap are what today's lesson looks for, then the course's areas for the child's age, up to five. V6's own five words for drawing, phonetics, gymnastics and football are samples | V6 decides the place, the course what stands in it (06-CONTENT-LIBRARY.md section 9). A drawing class never sees football words |
| For one child, skills not noted yet come first and the ones noted last come last | The coach sees what to look for next without a new part on the screen |
| The next step is the course's own line for the skill tapped last; with none tapped it is V6's "Practise …". The coach's own topic wins | The words fit what the coach saw |
| A milestone is a grey example in V6's empty field, for one child, after a skill is tapped. It is never in the message unless the coach writes it | V6-R-27: the assistant never adds a claim about a child |
| Words sent to the child, or to the class, in the last 28 days are not offered again. With nothing new left the field shows V6's "Practise …" or stays empty | The same family would read the same sentence each week |
| The topic is what the lesson that was taught looks for, such as "Catching and throwing"; with no lesson known it is empty. The fixed topic, skill and home lines are gone | After the letters s, a, t, p parents were told "letter sounds a, b, c" (QA-DEF-13600) |
| Try at home is the course's own line for the child's age and the skill tapped last, or the lesson's when none is tapped; nothing fitting, nothing offered. | Nothing is made up |
| The preview is made of exactly what the form showed; nothing is chosen a second time | V6-R-24 |

## 17. Growth, enquiries and what parents read (P294 for P125, 24 Dec 2026)

| Choice | Why |
|---|---|
| Expansion opportunities: the weekend card goes for a coach who teaches at the weekend, the trial card when every class is full. V6 always draws three (prototype line 482) | It is the coach's own data. Titles, signs and order stay V6's |
| With no classes planned that screen says "No schedule yet" and leads to the schedule. **V6 draws no empty state for it**; ours is borrowed from Schedule observations (line 480), with its own sign and sentence | Steps "that fit your week" need a week |
| "Early slots fill first" gives way to "You have no weekend class yet"; the workshop's line is an idea of the coach's course | V6's line reads as a claim about demand |
| At a glance: until the praise is earned, its card carries a tip of the course that fits the coach's stage and type. Facts not read: no tip | V6 has no other place for a tip there |
| A parent reads only what the coach said (V6-R-31). When the course knows an enquiry's question, its answer is a draft in the coach's Reply. No draft for a coach of several subjects, for a question of another kind, or when the answer speaks of "the coach" | The enquiry does not say which class it is about, and the coach is the one who sends it |
| Ask and learn says a fact only when the question is about nothing else; otherwise the coach answers | "Is the studio air conditioned?" was answered with the address (QA-DEF-13610) |
| "Studio" stands under the place only when the coach said they teach at their own place; otherwise the place stands alone | QA-DEF-13441 |
| The poster leaves out V6's "New batch · admissions open" | Nothing records either (QA-DEF-13442) |
| What children gain comes from the library for every subject; a course nobody has read yet uses the line for every class | V6 has lines for four subjects |
| The parent's page stays on its loading state until its subject's words are there, 5 seconds at most; then, or when they cannot be loaded, it opens with the neutral words | The headline changed in front of the parent (P284 on #834) |
| "Confirm paid" asks how the family paid: UPI, Cash, Bank transfer or Other. V6 has one tap | It always recorded UPI, so the receipt of a family that paid cash was untrue (QA-DEF-14606). The answers take a tap only after 0.45 seconds, so that a double tap chooses nothing |
| A fee saved ahead of its start day takes effect when Fees or the fee records are opened. The server's date decides; a fee typed by hand after the plan is left alone | Before, it took effect only inside "Create these invoices", which is hidden while the fee is 0, so a first fee never started (QA-DEF-14012). The owner puts it in force, and an administrator too once SQL 202612252900 is applied |
| Fees says "The planned fee of ₹3,000 for Beginners is not in use." with "Use the planned fee" and "Keep ₹1,500", which makes the typed fee the plan from today, so that the line can end. Additions V6 does not draw (P125, 24 Dec 2026, provisional); it shows only when a plan has reached its day and another fee was typed by hand | A typed fee keeps the plan from starting, and nothing said so (P266). "Not in use", not "has not started": the app cannot tell a fee typed before the plan's day from one typed after it |
| The public page of a subject V6 does not draw opens with its own course's headline, one for each tone, and shows the coach's avatar where V6 has the character. Inside a sentence the subject has small letters ("every martial arts class"), a language keeps its capital | One headline stood on all of them and the top was empty (QA-DEF-14220, 14222). The headlines are the courses' own (`src/library/data/copy/courses.en.json`), so they are not edited in the Library. A course still being checked (swimming) keeps the neutral words |
| Times that families read say whose time they are: "Class times are India time." in the Schedule and on the attendance card, "at 7 AM India time" in the notices of a cancelled, moved or restored class. Where a child is called like the zone ("India"), the notice leaves it out, or the rule against names would stop it | A family abroad read India hours under "your local time" (QA-DEF-14019, 13756). A family's own zone is a later step |
| An invitation gives one class, chosen like one of several; more can be given after the coach has joined | The boxes looked as if all of them counted (QA-DEF-14020) |
| "6 of 6 marked" on the class page counts marks that Done kept on the phone, as Today does, under the line that says they wait. Taps left halfway still count for nothing | Two screens said two things (QA-DEF-13856) |
| Monthly invoices name the date they will really be due | "The 10th" is untrue after the 3rd of the month: an invoice is due 7 days on at the earliest (QA-DEF-14607) |
| The coach's own name may stand on their card, poster, WhatsApp pictures and brochure also when a child has it: the words of the name on their page are theirs, no other detail may hold them. A page address that names a child who joined after publishing is no longer shared; the page's other address is. **Changed by the founder, 26 Dec 2026 (section 23, GAP-12):** an address made from the coach's own name stays | The files were refused with "Try again" (Q280G-NRTY-01). Same rule as the database's for a coach's name |
| The brochure file has its screen's title and line; what the coach typed in the earlier editor for "what you teach" stands in no file. It gives the page's fee note, or "Fees: ask the coach". It says nothing of a four-week plan, because each class has its own | QA-DEF-13800, 13802, 13803 |
| Words in Hindi or another script stand in the brochure as pictures drawn with the phone's own letters; most PDF readers cannot search these lines or read them aloud; the page behind the QR code can be read | The built-in PDF letters are Latin only, and no font is added (QA-DEF-13801, 13804) |

## 18. Rest of round 3 (P289 for P125, 24 Dec 2026, provisional, not separately approved)

| Choice | Why |
|---|---|
| "Weeks in a row" on Today and "structured, consistent" on At a glance count only classes that took place: attendance saved, or the class run in the app. A coach who marks nothing sees no weeks in a row and gets a tip in place of the praise | A date in the timetable is no class taught: a coach away for 40 days read "6 weeks in a row" (QA-DEF-13618). The card stays silent, it never blames (V6-R-18) |
| This week's own count ("2 of 4") still takes the timetable at its word, except for classes that ended while the coach was away for 7 days or more | Otherwise a coach who teaches and marks later would read "0" after a class |
| Coach-type words (QA-DEF-13415) stand only where V6 or the app already has a line: the owner's empty Students, Classes, Enquiries and Fees; the line under one door of Growth; every other day the tip on At a glance | Nothing new on screen (P125) |
| The independent coach and the coach without students read V6's own words in the empty places V6 draws; the independent coach also on Growth | V6 draws them |
| Growth waits one second at most for what the coach put aside, then shows V6's words and keeps them while it is open. Empty Feedback keeps "Start with a class" | A slow read held back all four doors; the type's lines there speak of a class already taught (reviews P267 and P284 on #850) |
| Staff keep the sentences that say who adds classes, students and fees. Growth ideas of assistants and invited coaches, and those about the academy, fees or At a glance, have no place in V6 and stay unsaid | QA-DEF-13486 and P280 finding 6; no line may be invented for them |

**The practice Google button is removed (founder, 24 Dec 2026, 11:40 UTC, "Ok" to "Shall we remove the practice 'Sign up with Google' button from the live test site?").** It replaces "Keep it simulator with endpoints ready for google apis" of the same morning. Why: Chrome marks the preview as a dangerous site, and a Google button that does not lead to Google beside a password form is what fake sign-in pages have (not proven to be the reason). V6 draws the button; one switch brings it back (`docs/engineering/AUTH_GOOGLE.md`).

## 19. A child's name in a message: refused, or asked (P300 for P125, 24 Dec 2026, provisional, not separately approved; second round after the reviews of P266, P267, P280 and P284)

**Why.** No list of endings or words is ever complete. The one rule for names (V6-R-26) was repaired four times and still let names through (QA-DEF-13580 to 13582) and refused sentences that name nobody (13583). Now what is certain is refused, and what is unclear is asked (V6-R-27).

**How it goes.** Coach writes → the app finds names and look-alikes → a name: "About “Rohan”: … Take the name out." A look-alike: "Is “Rohanbhai” a child's name? Other families must not read it." *Yes*: reword. *No, not a child*: the app tells the database the answer for exactly this text, then sends. The database runs the same rule and refuses a text with a look-alike that has no answer, so an older app is refused, never let through.

| Choice | Why |
|---|---|
| Certain: the name itself, alone or with one of the short, common endings (ने, ला, कु); also a Latin name with letters of another script written onto it ("Rohanने"). Refused, with the coach's own word shown | As before. A name that was read cannot be taken back |
| Asked: a word that begins with a name, sounds like it (Meera, Mira; অংকিতা, অঙ্কিতা; செல்வத்தின்), two words that make one ("यश राज"), and in a note for one child a word that can be that child's name or another's (ईशानं for ईशान and ईशा) | Option A, more word lists: rejected, it failed four times. Option B, refuse all look-alikes: rejected, 13 of 100 everyday sentences. Option C, ask: chosen |
| A list typed in one script and a message in another (Rohan, रोहन, روہن; both directions; రవి beside रवि) are compared in a rough sound form: consonants first, a short and a long "a" left out, the ways to write one sound made one. Such a word is always asked, never refused. Not compared: Urdu with an Indian script, and a three-letter last name with an ending (Das: दास is asked, दस "ten" and दासने are not) | The commonest real case: the list in English, the message in the coach's language (P125). The key is rough, so it may only ask |
| A word with a name inside it (#TeamRohan, श्रीरोहन) and the same consonants (Mohammad, Mohammed) are asked | P280 |
| A name with an ending that is an ordinary word as well (भूमिका, जीतने, மணிக்கு, "marks") is asked, not refused; everyday English words that names begin (said, same, part) are not asked | With a child Mani nobody could write the hour (P280, P267) |
| Not asked: small and very common English words, days, the ordinary words listed before. A last name of three letters (Sen) and a name of two (Om) only when the word has a capital | "send", "same" and "dash" would be asked about in every message, and a question that always comes is tapped away |
| An answer holds for one text of one coach and for whom it goes to (a child, a conversation, the classes of an academy): another family, or any other wording, is asked afresh. In the sheets of a class nothing is asked before the button is pressed; then once, for the finished text. (Tried and taken back: an answer that holds while the sheet is open. "दिया" is "gave" in one sentence and the child Diya in the next, QA-DEF-13733.) In a note for one child the question is "another child's name?", so that *No* is true for the child's own name. In the database it holds ten minutes, as hashes only: no text, no word, no name is kept. The app sends it just before the message | "Exactly this text"; a retry sends it again |
| The owner who sends what an invited coach saved answers too | The one who approves is the one who is asked (V6-R-24) |
| When a screen does not hold every child (invited coach, private conversation) the database says which word of the coach's own text it means, never a name that is not in the text | Else the coach reads "refused" and cannot know why. An invited coach may ask this 30 times in ten minutes, for 1,000 letters, and gets at most five words: each word tells that somebody in the academy may be called so (P266) |
| In a group note a capital in the middle of a sentence is asked, not refused, and days and months are free | It refused "We sang Twinkle" and "on Friday" |
| Where nobody can be asked, a look-alike counts as a name: class names families read, trial messages, the month card and the earlier screens | The strict side; "your class" harms nobody |
| The public page, the coach's own name and teaching plans are judged as before | There a stricter rule would take "development" off a published page of an academy with a Dev, with nobody to ask |
| The question looks like V6's own "Which Mira?" row (`src/v6/names/AskRow.tsx`, used by both) | V6 draws no such question for this |

**Measured** on the tester's 100 everyday sentences beside 20 common names: none is refused unless a word in it is exactly a child's name (6: आशा, दिया, सारा, તારા, આશા, સારા); 6 are asked about. With the list typed in English none is refused and 12 are asked, half of them for those same words. The 118 names of `tests/names-scripts-cases.ts` are all asked about, in both directions; the form was corrected on them, so names nobody tried will do less well (P280: 9 of 87 fresh ones passed in silence before the last correction).

**Other spellings of one name (24 Dec, QA-DEF-13722, 13737; provisional; candidate `202612252300_v6_names_joined`).** In one script Riya and Ria, Shreya and Shriya, Zahra and Zara, Dhriti and Dhruti, Ayesha and Aisha, उज्ज्वल and उज्जवल are asked, as two whole words only: "diary" is not asked about beside a Diya. Between English and Devanagari: a nasal in front of a consonant or at the end (Namrata, Ramya, Omkar, Swayam), Ronak and रौनक, Hriday, Ayesha, Rhea. Measured: of P280's 351 common names 14 were silent, now none, in both directions; 200 everyday sentences beside two classes of 20 names, with the list in either script (800 checks), gave 16 questions before and 17 after. It was corrected on those 351 names, so a fresh list will do less well.

**Names whose English spelling does not follow the sound (24 Dec, QA-DEF-13739; provisional; the same file).** John / जॉन, Grace, Michael, Mohammed: 365 of 517 usual spellings of Christian names in Hindi, Malayalam, Tamil, Bengali and Punjabi went out in silence, and Mohammed, Ahmed, Omar and Hussain with them. Option A, bend the sound rule: rejected, it would ask about more everyday words and still miss most. Option B, a table of 216 names with their spellings (`src/shared/englishNames.ts`, the same in the database): chosen (P280's proposal). A name of the table counts as it stands or with a known ending, not for what a word begins with, and it is asked, never refused. Balwinder, Harjinder and the like (-inder, written -indr) needed one line in the sound rule. Nine everyday words that sound like such a name ("आणि" and, "लिए" for, "ध्यान" attention) are not asked about. First try on a list written by somebody else: 90 of 106 caught; those and 78 more names were added after it. Other communities, first try and now: Muslim 65 of 67, North-East Indian 40 of 48, Parsi 27 of 40; now all. Names nobody listed will still be missed. Asked, because it is how the name is written: रोज़ (daily) beside a Rose, मेरी (my) beside a Mary.

**"How do you write it in your language?" (P125, 24 Dec, on P280's advice; provisional; `202612252300_v6_names_joined`, QA-DEF-13739, 13719, 13720).** Of 262 fresh names of all communities 39 were silent: a list never ends. So the coach is asked once per child whose name is typed in another script than they write to families in, with a suggestion to accept or correct, and may skip it (V6-R-37). The spelling counts like the typed name: refused where the name is refused, the child's own in a note for that child.

| Choice | Why |
|---|---|
| Which script to ask in: the ones of the last 30 class messages, notes and private messages this coach sent (English words inside another language do not count) | No setting to keep, and nobody who writes English to an English list is ever asked. Until a first message nothing is asked; the review says "not checked" from the text itself |
| The answer belongs to the child, not to the coach; it counts for the name it was given for. After a correction of the name it is asked again | One child, one name; an old spelling would refuse the wrong word |
| Who may: who may correct the name (the owner, an invited coach for a child of their class). Read by who may read the name | No new right. A spelling is as private as the name; it never stands in an error, a log or a message |
| PROVISIONAL (P125, 25 Dec): how the owner wrote a name stands. An invited coach adds a spelling only where none is written, also after a skip, and may correct their own (QA-DEF-13764; candidate `202612253300`). Left as it is: a coach who may correct the name itself makes the old spelling count no more | A coach could switch off the check of a child without anybody noticing |
| A word that begins with the short e or o of English names (ऍड्रियन, ऑस्कर) sounds like one with ए or ओ, and is asked about (QA-DEF-13762; the app, and the database with `202612253300`) | Coaches write Adrian both ways |
| Only letters of that script, 2 to 60, no digits | One letter would not be looked for, and the coach would believe it is |
| The suggestion: the table of English names, else by the sound; '' for Urdu and from Tamil, where it would be a guess | Exactly right in Hindi for 90 of 118 names it was not made with. The coach always sees it before it counts |

Two children of one family, and two ways to write one child, are each a name of its own, with its own first name (P266): in a note for Riya Das रिया is hers, also beside a Riya Shah who is रिया शाह; "रिया शाह" and "शाह" are not. In a message to a parent of Mira Sen and Ria Das, "Mira" and "Das" apart are both theirs, also beside a Mira Das; "Mira Das" is not.

Cost on a local Postgres 16, 400 children who all have a spelling: a note of 2,000 letters, the longest the app takes (P291), 4 to 5 seconds of the 8 a call may take. Slower than that is refused, never let through.

Still not covered: a child whose question was skipped or not answered (shown as "not checked in your language", never blocking); nicknames; a spelling the coach later writes differently, unless it sounds alike; the public page and the coach's own name, which are checked with the typed names only.

**Known gaps (P266, P280):** Rose and Mark in an English sentence beside a list in another script (plain English words); an English name that is not in the table, or in a Telugu, Kannada or Gujarati spelling unlike the Hindi one; a short name with a Latin ending in the other script ("Tarabhai" beside तारा) or with another spelling ("Riaji" beside Riya); names of three letters (Jay, Jai: "say" would be asked beside every Sai); "Karthikabhai" for Karthik beside கார்த்திகா; rare spellings such as Swetha சுவேதா, Yusuf یوسف. Of 2,843 made-up texts that name another child 127 passed in silence before this file; with the rule of 1998 it was 1,822.

**Gate before real families (P125 and P280, 24 Dec; now being built, see above):** no sound rule finds every spelling. Where a child is typed in English, Add students and Student ask once "How do you write it in your language?", with a suggestion to accept; the rule then compares with the exact spelling. A task of its own, not in this pull request. A native speaker of each language reads the sound rules and the table of English names before that.

**"How do you write it in your language?" (P125, 24 Dec; provisional; the screens by P281, the rule and database `202612251700` by P300).** Asked for a child whose name stands in other letters than the coach writes to families in.
| Choice | Why |
|---|---|
| One child at a time, in V6's own row for a question, with the suggestion, "Another way" and "Skip"; in the line's calm colours | Nothing is wrong, and nothing waits for it: Add students and Approve work without an answer |
| Nothing comes in above a button that is drawn: Review and the child's screen wait up to 1 second for the answers, and what comes later stands under everything; in Add students the question is under V6's two buttons | On a slow line "Approve and send" moved to where "Edit" had been, and a tap sent the message (P284 on #873) |
| What comes late moves no button (P310, 25 Dec 2026, PROVISIONAL; QA-DEF-13795, 13798; `src/v6/names/late.tsx`): in Review a refusal or a question that the late answers bring stands under the buttons, and the line about the audience keeps its room and its shorter words; what the coach's own press brings stands above them as before. In the class sheets, the reply to an enquiry and the private conversation the place under the buttons is as high as the longest sentence that can come, and stays when a refusal comes or the line goes; in the conversation it is under Block and Report. Options: a higher fixed place (rejected: long names need more at every size), or measure it (chosen) | A tap on Edit pressed Approve and send; one on Block opened Report |
| The child's own spelling, letter for letter, with a listed everyday ending (सुमितने, सुमितचा, सुमितसाठी, सुमितजी) is their own, also beside a classmate with a near name (सुमीत). Still asked about: the classmate's spelling with any ending; a word that is another child too (रविना for Ravi beside a Ravina); an ending that begins with a vowel sign (े, ं); an ending that is not on the list (सोबतच). PROVISIONAL (ruling of P309, P312, 25 Dec 2026; QA-DEF-14913; SQL `202612253600`) | The coach was asked in every new note whether the child it is about is another child |
| "Even" and "only" (-ही, -च) hide no child: a word that would be stopped without them is asked about with them (निशानेही, ईशानेही in a note for Ishaan beside Isha; "आशाच", only Asha, in a class with an Asha), and so is a classmate's own spelling with an ending beside a like name (देवीका for Devika beside Devi). Not for -च behind an everyday word (रंगमंच, stage, beside a Rangam); for the Gujarati -જ and -ય see the next row. Where the child's bare word is stopped, because a classmate is called so too, it is asked about with an ending as well (रविसोबत for Sumit Ravi beside a Ravi). All this goes before the row above. OPEN, QA-DEF-14968 (S4): "सुमीतसाठी" for Sumeet is still asked about beside a Sumit Shah, whose two names together sound like it. PROVISIONAL (P304, P307, P311, ruling of P309, P312, 25 Dec 2026; QA-DEF-14963, 14965, 14966, 14969; SQL `202612253600`) | Another child's name went to a class, and into a note, without a question |
| Gujarati "only" and "too": a word with -જ is asked about when it is stopped without it (ઇશાનેજ, ઇશાજ, for Isha), one with -ય, or with -જ behind a nasal sign, only when a listed ending stands before it, behind a word that is stopped too (ઇશાનેય). So સમય (time, beside a Sam), રાજય (beside a Raj) and સાંજ (evening, beside a Saanvi) stay free. It was written here that what stands before them "is asked about already": that was wrong. PROVISIONAL (P311's proposal, P315, 25 Dec 2026; QA-DEF-14981; the app, and the database with `202612253700`, not applied yet). Measured, 455 names without a Gujarati spelling, 8 endings: 1,084 of 7,280 words went in silence, now 0; the bare name with -જ 65 of 455, now 0. OPEN: the bare name with -ય (ઇશાય) goes in silence for 64 of 455, until the name is written in Gujarati; asking there would ask about રાજય as well. Cost: of 130 everyday words 2 more beside forty common names (તારાજ, માયાનીજ), 13 beside all 462 names at once | ઇશાને was asked about, and ઇશાનેજ, "to Isha only", went to the class |
| A word of the child's own that is a classmate's first name, and not this child's, makes no longer word this child's: रविमुळे, रविभाई, Ravibhai for Sumit Ravi beside a Ravi are asked about, as in the note for any other child. NO ending joins the list. Options: put मुळे, भाई, सारखे, ऐवजी, पर्यंत and more on the list (rejected: the next ending leaks again, and a listed ending turns the question "is this a child?" into a refusal nobody can answer: रविने is refused, रविमुळे is asked), or ask with any ending (chosen; P307's proposal). PROVISIONAL (P315, 25 Dec 2026; QA-DEF-14980; app, and `202612253700`). Measured, 460 names, 12 Hindi and Marathi and 9 Gujarati forms not on the list: 413 to 460 of 460 went in silence, now 0. Cost: 88 everyday words beside each of the 462 names, 42 more questions in 40,656, 40 of them asked in the note for any other child too (किरणे, rays, beside a Kiran). A child whose own name stands in English only is now asked about रवि, too, until it is written | किरणमुळे in a note for Sumit Kiran went to his family though it is about Kiran Rao |
| देवीकाही ("Devi's too") in a note for Devika beside a Devi is asked about by the database as well: it went there, and only the app asked. The same for a name whose word begins with a joined m or n (म्य्राला for Myra) (P315, 25 Dec 2026; QA-DEF-14979; `202612253700`) | A private message is checked by the database alone |
| The line of names that could not be checked names first, and never only counts, the children that no rule of sound compares with these letters (Urdu beside Hindi, Malayalam beside Tamil); then up to three in all; "and 1 more" is never said, that child is named (P310, 25 Dec 2026, PROVISIONAL; QA-DEF-14907) | The child who stands in the text could be the hidden one |
| Add students asks once typing has paused; the answers are saved after the children are. An answer that does not get there is asked for on the child's screen | A question between two letters would be in the way; a lost line must not lose a child |
| The child's screen shows the answer, and it can be corrected. "Skip" counts as no answer, and is not asked again | A slip can be put right |
| Review says "We could not check these names in your language: Kabir, Diya and Rohan. Please read once more." and stops nothing; also where the owner approves a message an invited coach wrote | The coach knows where to read twice. Children who have left are not listed: nobody can answer for them there |
| **Limit:** the letters a coach writes in are known from messages already sent. A new coach is not asked in Add students until then; the line on Review stands from the first message | V6 has no language in setup or Settings, and none is added (P125) |
| A name in Hindi letters, for a coach who also writes in English, is asked for "in English letters" | "Your language" would be wrong |
| The same line stands on every way a coach approves a text for families (P125, QA-DEF-13758): the five class sheets (message, cancel, move, tell parents, put back), the three review forms, and the private conversation from both its places. Today's "Approve and send all" opens the review instead, where the line is. The line says where to write the names | One rule for all of them; a one-tap approval has no place to read a warning |
| Before a class is cancelled, moved or put back the newest spellings are read (2.5 seconds at most) and the words judged once more; a saved reason that names a child is left out of "Tell parents" (QA-DEF-13759) | A class was changed with words that parents then could not be told |
| The question says why it is asked, that parents do not see it, and what Skip means. A spelling that does not sound like the name is saved only after a second press; each mistake has its own sentence; every saved spelling is shown and can be taken away (QA-DEF-13763, 13766, 13767, 13769, 13774) | A slip such as और, "and", stops every message; no list of such words is kept. A right spelling the sound rule does not know is asked about once more, too |
| Not known how the names are written, for whatever reason (slow, failed): Today's "Approve and send all" waits up to 2.5 seconds and then opens the review, but only when a message is in other letters than a name (else the review has nothing to say and the message goes; P284, P308, 25 Dec); the review, the class sheets and the private conversation say "We could not check the children’s names in your language just now", and nobody reads "No child is named" (QA-DEF-13780, 13784; P125, 25 Dec). Said only where a child's name is written in other letters than the text | Slow and failed looked like "nothing is known", and a message could go without the line |
| PROVISIONAL (P125, 25 Dec): with the names not known a class is not cancelled, moved or put back together with a message in other letters than the names; the coach reads that nothing was changed and tries again. "Not now" while the names are read changes nothing (QA-DEF-13759, P267) | Better a second try than a class that is cancelled and parents who cannot be told |
| A sheet keeps the place of that line from the start when the answer is late (QA-DEF-13785) | It grows upwards, and the buttons moved under a finger |
| Riya Das may be रिया in a note for her family when only Riya Shah is written so: the first word of a namesake's spelling is hers too, while nobody has written her own in those letters, and only where the name rule hears the shared first name in it: a middle name written alone, a last name written first or a name joined by a sign opens nothing (P266; QA-DEF-13779; the app, and the database with `202612253300`) | The coach could not write her name at all, and no answer helped |
| The same for every part of a name that two children share (P310, 25 Dec 2026, PROVISIONAL; QA-DEF-13794, 13796, 14908; the app, and the database with `202612253500`, not applied yet): पटेल is Kiran Patel's own beside a Riya Patel who is रिया पटेल; तारा रॉय is both Tara Roys; तारा is Tara Roy's beside a Tara Bose written बोस तारा. Only a word typed exactly the same in both names is shared, by its place in the name, a first name only to a first name and a later word only to a later one, only where the rule hears it, and never a word that is or sounds like a third child's first name. Options: also names typed in two ways of one name, Mira and Meera (tried three times and rejected by P306 and P307: Aman and Amaan, Kay and Kai, Amit and Ameet passed as one; in doubt it is refused, A8), or only what is typed the same (chosen, P309). So मीरा stays refused for Mira beside a Meera until Mira's own spelling is written. Still refused: ॲना for Anna, which the rule does not hear | Brothers and sisters share a last name, so a true sentence was refused often |
| Beside a child whose name differs by a long or short vowel (सुमित, सुमीत), the other child's exact spelling, also with anything written onto it that the general rule hears as a name (सुमीतनेही, P311), is asked about in a note for this child, once; the answer stands. The rule reads long and short vowels as one letter, so it went out in silence. The same for two names typed in one Indian script. An older app asks too; an earlier screen, which cannot ask, refuses and says which word (P309's ruling, P310, 25 Dec 2026, PROVISIONAL; QA-DEF-14909; the app, and the database with `202612253500`) | Another child's name in a family's note |
| The parts of a list of names are prepared once and looked up; the database test of 500 children is measured against 50, not against a fixed time (QA-DEF-13778) | Same answers on 100,000 random texts, old rule beside new; the weekly plan view with 400 names takes 11 ms, was 60 |

**Ruled by P125, 24 Dec:** a word that is exactly a child's name stays refused; the month card and teaching plans refuse look-alikes for now. The earlier screens (V6 off) cannot ask: they say "“Rohanbhai” looks like a child's name. Write it another way."

Code: `src/shared/childNames.ts` (`namesIn`), `src/shared/englishNames.ts`, `src/shared/nameAnswers.ts`, `src/v6/names/`. Database: `202612251000_v6_names_ask.sql`, `202612252300_v6_names_joined.sql`. Tests: `tests/names-scripts-pairs.test.ts`, `tests/names-ask.test.ts`, `tests/names-ask-db.test.ts`, `tests/name-answers.test.ts`.

## 20. Who processes the coach's voice (P125, provisional, 24 Dec 2026; QA-DEF-14008)

The screens where a coach speaks name the services that write down the words. V6 does not show these lines. They stay: a coach must be able to know where a recording goes. Small, in V6's note style, and nothing else moves.

## 21. Small faults of the final acceptance (P305 for P125, 24 Dec 2026, provisional, not separately approved)

| Choice | Why |
|---|---|
| Try this today: the line under the title is what the activity is for, as on Ideas. What to get ready stands as the first step of "How to run it", after "Get ready:" (words of P297) | It read "A soft ball." (QA-DEF-14002). Preparation also holds safety words ("The coach stays with the bag and counts them back in"), so it is moved, never dropped. A course has one such sentence for each activity, so "Why it works" says it again; a second one would be new course content |
| Children of one name stand in the order they were added, as their numbers count | "child 2" stood above "child 1" (QA-DEF-14004) |
| Today counts marks that wait on the phone, under the line that says they wait; they are not called saved. Marks the server refused do not count | "0 of 3" after three marks (QA-DEF-14005). The class page still counts saved marks only (QA-DEF-13856, open) |
| A running class without children says "No students yet" and offers the owner "Add students" in place of "Mark attendance"; where all are paused it says so | "0 of 0 marked present" (QA-DEF-14009) |
| A child never opened before, without a connection: the error card at once, and the page reads again when the connection returns | Grey for 6 to 10 seconds, while the request was tried four times (QA-DEF-14006) |
| A month made of only three safe lessons repeats the second in week 4, not the first | The gymnastics month ended as it began (QA-DEF-14010). No lesson, safety rule or course version is changed. Rejected: rewording "Flexible and calm" so that it is offered before ages and mats are known; the safety gate holds it back, and that is for the course's reader to decide |
| Without a gender, or where no character is drawn, the neutral avatar stands on the page's picture as on the visiting card (V6-R-46). On a narrow phone the headline ends where the character's hair begins | An empty dark area, and words over the hair at 320 with Large text (QA-DEF-14011). At V6's own width nothing moves |
| The guard against sample content reads every file the app can reach. In the courses only a person's or a place's name is a fault; seven known lines in earlier screens are listed one by one | A name planted in `ParentReceipts.tsx` passed (QA-DEF-14609, first half) |
| For 0.4 seconds after a sheet opens, taps on it and beside it do nothing; the same for the answer that comes up on Ask & learn | The second of two quick taps closed the sheet at once (QA-DEF-14202), opened Express interest (QA-DEF-14201), or could press the first button in it |
| "Feedback from N classes this week" counts the class held last before each note, so the evening and the next morning are one class | Feedback is stored without its class date, so the day of sending was counted (QA-DEF-14204) |
| Building your coaching space keeps its title while it waits for the connection, with Back as the other setup steps, and goes on when it returns | Grey without a title, and it stayed on the error card (QA-DEF-14007) |
| Try this today and Ideas say it when a course has no ideas for the children's ages, above the ideas for younger children, as "Written for younger children. Change it to suit your class." (words of P297; the empty page keeps its own). New line `try.all-aside`: "You have put every idea for this class aside." | Only Your plan said it (QA-DEF-14460); safety was named as the reason when it was the coach's own choice (QA-DEF-14423) |
| The pictures of the roadmap, on Today and on its own page, are those of the course that is named; none where V6 drew none (V6-R-07). Colours stay the coach's | Football weeks stood beside paint brushes (QA-DEF-14462) |
| The rhythm card has no count in a week without a planned class | "0 of 0 this week" (QA-DEF-14421) |
| Coach type: when the save fails or its answer is lost, the app reads what is stored and says that | "Not saved" stood under a choice that was saved (QA-DEF-14422) |
| The button on Your invitation is "Accept" while no number is asked (OD-5); V6's words return with the check | It promised a check that never comes (QA-DEF-14403) |

### What must come before what (QA-DEF-14018; P305 for P125, rules by P297, 24 Dec 2026, provisional, not separately approved; no sport coach has read them yet)

| Choice | Why |
|---|---|
| Where a child could be hurt, a lesson or an idea waits for the lessons it builds on: any age, any kit, 1 to 7 classes a week, approved or not. The list is `BUILDS_ON` in `src/curriculum/packs/safety.ts`, in the app and not in the course, so an edited course cannot lose it: skating, gymnastics, basketball, martial arts, tennis, badminton, cricket | A new skating class got a one-foot glide on its fourth day, before any glide. Measured over all sport courses it was not the only one, and it also happened at 1 to 3 classes a week |
| What counts is a class that was held, never a cancelled one. In place of a lesson that comes too early the class gets what it builds on; the rest follows | A missed first bowling action is made up for before pairs cricket |
| A skating lesson above beginner waits until the coach has said that level, as its ideas did. V6 has no such question yet, so "One-foot moments" is not offered | P297 |
| A week is named after the lesson it brings, when the lesson it is named after is not taught in it | Gymnastics once a week gets "Jump and land" or "Rolling safely" in week 4, not the routine |
| Tennis, 13 and over: week 1 is "Feet and forehand", week 2 "Smooth swings on both sides" (names the database knows already). The lessons stay. PROVISIONAL (P308, on P297's finding, 25 Dec) | "Both sides" stood over a week before the first backhand |
| Four written months start with the lesson the others need: tennis 9 to 12 and 13 and over, badminton 6 to 8, basketball 9 to 12. The names of the weeks stay | New names would need a change of the database's list of course lines |
| The order of other lessons stays as the course is written. Not built yet: that the app prefers, for an extra lesson, one whose base the class has had | P297: a preference, not a rule |
| REPLACED 27 Dec 2026 (P314 to P332): no lesson above beginner in the first month, in any course, for any age; the months written for 13 and over were put in another order with lessons that were there. Before: in sports other than skating a new class may get a lesson marked intermediate from week 3, once it has had the lessons that one builds on (QA-DEF-14023, S4). The coach can change it. Before real families a qualified coach reads the list of what builds on what | P125, provisional: what a lesson builds on protects the child; the level is a label for the coach |

### Children's names in a reply or an invitation to an enquiry (QA-DEF-13781; P295, 25 Dec 2026, provisional, not separately approved)

| Choice | Why |
|---|---|
| The words of Reply and Invite to connect go through the same check as a class message: a child on the coach's list is refused, a word that looks like a child's name is asked about once, on the button | They go to somebody who is no family of the academy yet (V6-R-26) |
| The parent's own first name and the child's name on the form are free. A child named only in the parent's note is asked about when a child here has that name | The parent wrote them; but in a free note the name may be of another child |
| When the list of children, or how the coach writes their names, cannot be read, nothing goes; the coach reads why and has "Try again". Leaving the sheet while the names are read sends nothing | Closed when unsure: no server checks these words |

## 22. V6.4 (P313, 25 Dec 2026; provisional and not separately approved unless a row says founder)

The change document is [07-V6.4-CHANGES.md](07-V6.4-CHANGES.md); its rulings GAP-01 to GAP-11 stand. This section adds what the independent review of #898 found and how each point is built.

| Point | Ruling | Why |
|---|---|---|
| **"Looks good" now goes to Today**, not to Make it yours; Make it yours opens from "Edit my profile look" | Built as V6.4 draws it; V6-R-13 and the journeys follow. The founder is told, because fewer coaches will see Make it yours during setup | V6 wins. The change document did not name it (now CHG-18) |
| Clash in the check step (V6-R-59) | "Same time as ..." under the class, as drawn; the yellow message is for the manual form | The prototype shows this |
| Time row opened on an empty box | Shows 4:00 PM in the box, as drawn. It counts only once the coach taps Add this class or Done | A visible value and a tap of the coach; never set by the app alone |
| Done in the edit step ends every "We guessed" mark of that class; Save my classes works with marks still open | As drawn | The coach has the class open, or sees the mark beside Save |
| The recording | In memory until its words arrive, so Try again works; then dropped. Never in a file or a table | V6-R-55 with V6-R-60 |
| Typed text and photo | Dropped on save **and on leaving**. V6.4 keeps typed text after the sheet is closed; the app does not. Closing the sheet with typed words asks first, as every screen with typed words does | V6-R-56; section 8 line 3 |
| "Try an example", the word SIMULATED | Not in the app | Prototype only |
| Times given by the coach that are not in fives (4:10 is, 4:12 is not) | Kept and shown as said; the row changes them only when the coach picks | Nothing the coach said is altered |
| End time and place | Kept, shown in the class line, and the real end time is used for clashes (GAP-06, OPEN-4); without one, one hour | |
| Who can set up classes | The owner of the academy, as in `batches`, `week-voice` and `scan-roster` today. An administrator can read the record; an invited coach cannot | The existing rule for adding classes |
| A week that came in more than one way | One record per way: each class carries the way it came in | "By which way" is asked per class |
| Extra list of who may be named | The line for Voice names Groq (hears and reads); for Photo Google (reads the photo) and Groq (finds the classes); for Text Groq | Section 20, GAP-05 |

### Which AI reads the coach's words (OPEN-3)

**Chosen: Groq, `openai/gpt-oss-120b`, on the free account the app already uses for speech.** It counts as chosen only when the measured pass rate is not below that of the fixed rules (07, section 8 line 2).

| Question | Answer, from the provider's own pages, read 25 Dec 2026 |
|---|---|
| Free? | The rate table lists 10 requests a minute, 100 a day, 8,000 tokens a minute and 200,000 a day for this model ([rate limits](https://console.groq.com/docs/rate-limits)). The page did not label which plan the table is for: check the account's own Limits page. All coaches share it; beyond it the fixed rules read, and nothing is charged |
| When it is full? | The 100 questions a day are counted for each model, so `openai/gpt-oss-20b` (same supplier, key and terms) is asked once with the same question: about 200 readings a day for all coaches together, then the fixed rules |
| Fixed answer form? | Yes, strict JSON schema ([structured outputs](https://console.groq.com/docs/structured-outputs)) |
| Trains on the words? | No: "Groq is not permitted to use Inputs or Outputs for training or fine-tuning" ([services agreement](https://console.groq.com/docs/legal/services-agreement), 4.2, last modified 22 June 2026) |
| Keeps the words? | "By default, Groq does not retain customer data for inference requests", but logs for faults or abuse may be kept up to 30 days, unless **Zero Data Retention** is switched on in Data Controls; the page says all customers may ([your data](https://console.groq.com/docs/your-data)) |
| Going away? | Not on the list of models to be removed ([deprecations](https://console.groq.com/docs/deprecations)) |
| Hindi? | Not promised on the models page; measured with our own sentences |

**Founder, before real coaches:** switch on Zero Data Retention in the Groq account (free). Until then only fictional words may be sent. A coach's own words can hold a child's name; the app sends the words only, with no account, academy or student details.

## 23. V6.5 (P314 and its sessions, 26 Dec 2026; provisional and not separately approved unless a row says founder)

The change document is [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md). Founder decisions in it: V6.5 is approved for building; a class may have an age group, optional and later (OPEN-1); no own web address now (OPEN-2). OPEN-3 and OPEN-4 keep their defaults.

### Rulings on what the prototype and the app do differently

| ID | Ruling |
|---|---|
| GAP-12 | A page gets one readable address and keeps it (V6-R-71): 09, section 5.1; design in [DATABASE_CHANGES.md](../../engineering/DATABASE_CHANGES.md). **Founder, 26 Dec 2026, 18:01 UTC (own click in P316's session, read by P314): "Keep link working".** An address made from the coach's own name stays open when a child with that first name joins later. It covers only that address: a child's name in any other text, and in a new address, stays blocked. **Not built yet:** it follows #907 as SQL 202612254120 with its app part; until then the address closes and the next publish gives a new one. **A page that is live already** gets its address at its next publish; until then it keeps its long link. Both are written out in 09, section 5.1 |
| GAP-13 | A link shows the coach's own character, from ready-made files: 09, section 5.2 |
| GAP-14 | No age for a class until the founder has shown the screen for it. The Batches tab shows days and time only, never the prototype's sample ages |
| GAP-15 | "3 batches · Weekly" as V6.5 has it, counted from the classes shown on the page |
| GAP-16 | Each share button does what 09 section 4.2 says; the prototype only shows a message |
| GAP-17 | The preview scrolls inside itself, so the higher window of V6-FIX-16 (section 5) goes. The three facts stay reachable whole |
| GAP-18 | The app keeps its corrections V6-FIX-03, 07, 08, 09, 11, 12, 14 and 15 although V6.5 still draws the faults |
| GAP-19 | No "admissions open" on the story picture or in a share sentence unless the coach recorded it (13442) |

### Choices made while writing the documents and building the shared parts

| Point | Ruling | Why |
|---|---|---|
| CHG-18 is used twice: V6.4 ended with a CHG-18 ("Looks good" goes to Today), and V6.5 begins with one (Page published) | In TRACE.csv the V6.5 rows are called `V6.5-CHG-18` to `V6.5-CHG-31`; the V6.4 row keeps `V6-CHG-18`. In V6.5 documents "CHG-18" means the V6.5 one | Test and trace IDs are permanent |
| Action `fz` (Text size) is not in V6.5 | Its row V6-ACT-15 left TRACE.csv, which lists only what the prototype has. The number is not used again; new actions are V6-ACT-90 and 91 | `check:v6` |
| Text size "Small" and "Large" (V6-R-72) replaces the first row of section 6 | One size, today's Medium. The phone's own setting works as before | CHG-26 |
| Title and subtitle on one line each, and the phone's text size at 200 percent | One line, getting smaller, as drawn. Where the phone itself enlarges text by about 130 percent or more, a title that still does not fit goes onto a second line instead of ending in "…" | V6.5 has no such setting; section 14 says nothing is cut at 200 percent |
| A title that ends in "…" | A screen reader reads it whole | Nothing is lost for somebody who cannot see it |
| Fixed button bar with the keyboard open | It stands above the keyboard; the field being typed in stays in sight | Section 10 line 8 of 09 |
| The part "tighter spacing" of V6.5 | Built as drawn: only on a screen that would scroll, spacing only | CHG-31, `.tight` in the prototype |
| A title or its line still too long at its least size ends in "…", as the prototype draws it: at 320 wide Make it yours, Your page is ready and Library, at 360 Library (QA-DEF-15006 is therefore V6.5's own drawing, no fault) | Measured in the locked prototype, 26 Dec 2026: the same titles at the same widths, none at 390. The words are heard whole by a screen reader |
| On the fee screens, which V6 does not draw, the sentence that says who takes the money stands under the title bar, whole | A title bar has one line; "Coach Plus takes no payment" may not end in "…" (V6-XSC-32 to 37) |
| At the phone's 200 percent text, tabs, figures and the three ways on Today go onto a second line when a word has no room; at V6's own size nothing moves | QA-DEF-15005. Every screen is now also asked at 320 wide (`testing/v6/access.big-text.spec.ts`) |
| A class is counted as one row of Your week: Beginners at 4 and Beginners at 6 are two (P319) | CHG-30 |
| Your page is ready shows V6.5's picture of a code while the page is a draft, and the real, working code once the page is open (P319) | A code that leads to a closed page would be a false promise (13449, V6-R-69) |
| A coach's long name on the two small cards of Your page is ready ends in "…", as V6.5 draws it; a screen reader hears it whole (P319) | The cards keep V6.5's size |
| "Scan QR code" on that card stays whole at 320 wide, where the prototype has no room for it: the two small cards are at least 148 high there, V6.5 draws about 120 (Y1, P314; built by P319) | Section 1 of the design specification: nothing is cut off between 320 and 430 |
| The coach's bottom menu that the prototype draws on parent pages is never shown to a guest; the comparison leaves it out there, and keeps it where the coach opens the parent's view | V6-R-70 |

| Your page: the app's own panel where the coach corrects age, area and fee and picks the classes; V6.5 has no place for it | It stays, because a refused detail "opens its correction" (09, section 4.1). It opens from the message that names the detail, and it can be reached by scrolling on below the page. As it opens, the screen looks exactly like V6.5 | The coach would have no way left to correct a public fact |
| Which button is the main one | The last full-width main button of a screen that is not in a card or on a sheet, as in the prototype. No screen has to ask for it; two buttons that belong together say so (`MainAction`) | One rule for every screen (V6-R-73) |
| A very small space (a small phone with the keyboard open) | The bar needs at least 96 points of the screen beside it; with less, the button stays in its place and is reached by scrolling | A bar over the whole rest hides what is being typed |
| A guest | The shell knows when a parent, not the coach, is looking; for a guest there is never a coach's bar or menu, whatever the list of routes says | V6-R-70 |

### How Facebook, Instagram and WhatsApp were checked

P320 read their public pages without signing in, 26 Dec 2026; none of the pages shows a date of its own. No paid or signed-in connection to any of them is used. **NOT RUN:** none of these links was opened in a real app or on a phone.

| Page | It says | So the app |
|---|---|---|
| [Facebook, Share dialog](https://developers.facebook.com/docs/sharing/reference/share-dialog/) | The documented dialog needs `app_id`; there is no place for a ready text | Does not use it: it needs a registered Facebook app |
| [Facebook, questions](https://developers.facebook.com/support/faq/) | "The sharer will not allow you to pass in custom parameters and will instead pull in the meta-data from the open-graph meta tags of the page directly." | Opens `https://www.facebook.com/sharer/sharer.php?u=(page link)` with the link only; the sentence is copied for the coach to paste |
| [Facebook, pictures](https://developers.facebook.com/docs/sharing/webmasters/images/) | "at least 1200 x 630 pixels", not over 8 MB; "We cache all images referenced based on each image's URL" | Uses 1200 × 630. A changed picture gets a new file name |
| [Instagram, sharing to stories](https://developers.facebook.com/docs/instagram-platform/sharing-to-stories/) | For Android and iOS apps, with a Facebook app id; websites are not mentioned. 9:16, at least 720 × 1280 | Gives the 1080 × 1920 picture to the phone's share sheet, else saves it |
| [WhatsApp, click to chat](https://faq.whatsapp.com/5913398998672934) | "To create a link with just a pre-filled message, use https://wa.me/?text=urlencodedtext"; then "a list of contacts you can send your message to" | Opens exactly that; the coach picks the chat |

**Risk:** Facebook names `sharer.php` on its question page, but no reference page was found that gives the full address or promises that it stays. So the ways out (the phone's share sheet, then copy the link) must always work.

### What the app had already (09, section 0, step 2)

Read in the code at a0fb0e282, 26 Dec 2026; nothing was run for it. No row was complete. CHG-18 to 22 and 25 by P320, CHG-23, 24, 26, 29 and 30 by P319, CHG-27, 28 and 31 by P317.

| Change | State | The app has | Missing |
|---|---|---|---|
| CHG-18 Page published | Missing | Publish waits for the server and reads the page again after a lost answer (`src/v6/identity/actions.ts`:19 to 36); a second tap does nothing, and nothing is said once the coach has left (`src/v6/identity/PageScreen.tsx`:36 to 53); refused details are named (:58 to 64). Success is only a short message (:54) | The screen and its route, 4 seconds, confetti, reduced motion and screen reader |
| CHG-19 Share your page | Partly | Real QR code of the live page (`src/v6/identity/Code.tsx`, `Qr.tsx`), copy link with the share sheet as way out (`ShareScreen.tsx`:12, `actions.ts`:54), a picture to the share sheet or saved (`actions.ts`:78) | The screen and its route, three previews, the WhatsApp and Facebook links, the story picture (`art.ts`:12 has card, poster, dp, group and qr only) |
| CHG-20 Your page | Partly | Draft and Live, Publish and Unpublish (`PageScreen.tsx`:35 to 70) | It is a short snapshot without tabs (:18), not the parent's page; no bar, no Share beside Unpublish; two cards to take away (:77) |
| CHG-21 Parent: coach page | Partly | Public page without an account (`src/v6/parent/PublicPage.tsx`:40); Enquire, Ask and "No account needed ..." (`Screens.tsx`:59); answers from the coach's own facts (`page.ts`:46) | Tabs; "Interested in Coach (name)'s classes?" and buttons that stay in sight |
| CHG-22 Parent view by the coach | Partly | The preview has no page reference, so it cannot send or count (`src/v6/parent/data.ts`:34, `Screens.tsx`:74, :102); a real parent gets no menu (`src/v6/shell/routes.ts`:30) | The title "Parent view", the coach's menu. Trap: a real parent uses the same route names, so the shell must know a guest, and a guest never gets the bar or the menu |
| CHG-23 Your page is ready | Partly | Help in the title, preview, QR and WhatsApp cards, Edit my profile look, Looks good (`src/v6/week/PageReadyScreen.tsx`:97 to 138) | Back, Skip, the new title and line; the preview is as high as its first tab and does not scroll inside; "Skip to Today" is still there (:139) |
| CHG-24 Tabs and Back | Partly | Tabs turn until touched and stand still with reduced motion (`PageReadyScreen.tsx`:68 to 73, :101) | Back to the step before Building (`src/v6/week/screens.tsx`:79, :140) |
| CHG-25 Batches tab | Partly | "1 batch" and "3 batches" (`Screens.tsx`:45, `PageReadyScreen.tsx`:92); the tab in setup only (:113) | The tab on Your page and the public page, days and time for each class; the count is by name (`src/v6/parent/page.ts`:37), so hidden names count as one (13546). Age: GAP-14 |
| CHG-26 One text size | Missing | - | Text size still offered (`src/v6/look/Personalise.tsx`:14, :41 to 43), saved (`src/v6/look/backend.ts`:8, :30, :37), applied (`src/ui/v6/look.tsx`, `TextSize`) and read for the public page (`src/v6/parent/page.ts`:24) |
| CHG-27 Fixed button bar | Missing | Every main button scrolls away with its screen (`src/v6/shell/Frame.tsx`, `Body`). `src/ui/StickyActionBar.tsx` belongs to the earlier app and looks different | The bar, and the rule when a button moves into it |
| CHG-28 Title bar | Partly | One shared bar for all screens (`src/ui/v6/kit.tsx`, `TitleBar`); Back, title, line, buttons at the right | Title is 23 and wraps, the line is 1.1 high, the height follows the words (no fixed 60), buttons have 13 at their sides |
| CHG-29 Manual and Your week | Partly | Remove on Your week (`src/v6/week/ReviewScreen.tsx`:18), "Added so far" (`src/v6/week/ScheduleScreen.tsx`:77 to 81) | Remove under "Added so far"; lists that scroll inside; the button in sight; a new class scrolled into view |
| CHG-30 Building | Partly | One and many in words (`src/v6/week/BuildScreen.tsx`:43) | Classes are counted by name only (`weekCounts`, `src/v6/week/week.ts`:276): Beginners at 4 and at 6 count as one |
| CHG-31 Small texts, cards | Missing | The sizes of V6.4: facts 11.5 and 13 (`src/ui/v6/parts.tsx`, `Facts`), parent tabs 12 (`PaperTabs`), one spacing for all cards | 12.5 and 14, 12.5, and the tighter spacing |

Rules: V6-R-67 and V6-R-69 hold today (nothing is posted; the preview cannot send), V6-R-70 holds and is at risk through CHG-22, V6-R-68 does not hold (the page is drawn three times: `PageScreen.tsx`:18, `PageReadyScreen.tsx`:98, `Screens.tsx`:40), V6-R-71 does not (the database design changes it). V6-R-74 holds for the pictures that exist.

## 24. The backlog round (P327 for P314, 27 Dec 2026; provisional and not separately approved)

| Decision | Why |
|---|---|
| The next-class band on Today is named by the words on it and then "open plan": "Next class, in 2 h 10 m 00 s, Mon, 4 – 5 PM, 6 students, open plan". V6's hidden name is "Next class, open plan". Nothing that can be seen changes; the comparison gives V6's band the same kind of name (`testing/v6/compare.ts`) | QA-DEF-504: who listens to the screen was not told the day and the hour, and who speaks to it could not say what they see |
| "at Riya home" is "Home", as "at Riya's home" is; ordinary words before "home" stay ("my home", "old age home"), and so do "house", "flat" and "place" without an apostrophe, because buildings are called so | W4 of P316; A8. Where it is not sure, a child's name is left out rather than kept |
| "At the house of Riya" is "Home" too, and so are "place", "villa" and the other words for a home with "of"; "House of Dance" and other activities stay, because buildings are called so. "At Riya and Om’s home" and "at the home of Riya and Om" are one home: neither name stays as the place or becomes a class. "Kothrud and Riya’s home" becomes "Home" by the same rule: the app cannot know that Kothrud is no child. After "the home of Riya", a name with its own day ("and Happy Hands on Tuesday 5 pm") stays a class (P337; `src/v6/week/week.ts`; the line in `week-read` is the same, NOT DEPLOYED) | W5 of P333; A8 |
| The other controls of QA-DEF-504 are named the same way: the words on them, in their order, and then what they do. "Confirm paid, Mira K, ₹2,000"; "Mira K, ₹2,000 · Paid, Open Mira K’s fee record"; "Parents pay you directly by UPI link. You confirm. Open fee records and payment details"; "Invite to connect, Priya"; "Parent, Not connected yet, ... Connect Aarav’s parent" and, for a connected family, "... Messages with Aarav’s family"; "Coach Ananya, Scan QR code, Digital visiting card: scan QR code" and "Coach Ananya, Business profile, One tap to enquire. WhatsApp profile link" (`src/ui/v6/named.ts`; P337). Nothing that can be seen changes. For the last two the comparison gives V6’s cards their own words and then V6’s own hidden name, both whole (`testing/v6/compare.ts`) | As above. Every screen of V6 is now asked (`testing/v6/names-seen.spec.ts`) |
| In a group note a capital in the middle of a sentence is asked about ("Is “Zubin” a child’s name?"). Not in the next step and the sentence for home that the app itself offers and the coach leaves as they are; there only a name the academy has is looked for, as the database does. One letter changed by the coach, and it is asked as before (P337) | QA-DEF-15020: a coach of Hindi or Spoken English had to say each time that "Hindi" is no child |

## 25. Avatars and characters (P314, 27 Dec 2026; provisional and not separately approved unless a row says founder)
| Decision | Why |
|---|---|
| Founder, 27 Dec 2026: "Please create all the avatars nicely. There should be multiple avatars for all the options that are there. Please make them more like Indian as we have in the same caricature. Make them in the background and integrate in the app." Eighteen painted faces replace the six drawings of V6; every subject on offer has its own woman and man | The six drawings did not look like the characters; fifteen subjects had no character at all |
| The avatar is the same face for every subject; V6's beret, headband, headphones and white collar for a subject are gone | One face in 25 outfits would be 450 pictures. The character beside it shows the subject |
| The two sentences on the Library's avatar page changed with it: "Pick the one you like." and "The big picture on Today follows your subject." | The old ones promised outfits and props |
| Turban, hijab and white cap are ordinary choices among the others, named by what is seen, never by religion | Coaches should find somebody like themselves; the app says nothing about who chooses what (V6-R-40) |
| The comparisons with V6 show V6 with the new faces, so place, size, ground and name of every avatar are still compared (`testing/v6/compare.ts`) | The prototype file is locked |

## 26. V6.6: what the app already has, and the rulings (P340 for P314, 28 Dec 2026; provisional and not separately approved unless a row says founder)
Read in the code at 58df3d296, 28 Dec 2026; the app was not run for it. No row is complete. The database part was read from, and tried on, a local PostgreSQL 16 built from every live SQL file; nothing hosted was touched. The corrections themselves stand in [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md), each marked "Corrected 28 Dec 2026 (P340)".

| Change | State | The app has | Missing | Reuse |
|---|---|---|---|---|
| CHG-32 Record button | Missing | The bar with four tabs, the first called Today (`src/ui/v6/bars.tsx`:35) | The button and its ring; "Home" in the bar and in three texts of the library | `BottomBar`; the list of screens with the bar (`src/v6/shell/routes.ts`:16) |
| CHG-33 Record anything | Missing | Sound recording in the browser, 3 minutes (`src/voice/Recorder.tsx`:13, `src/voice/service.ts`:12); a camera for still pictures (`src/v6/week/Camera.tsx`:11) | Video, pause, files up to 50 MB, PDF, the draft, the three steps | `createWebEngine`, not `<Recorder>` (it uploads at once); `useCamera`; `Sheet` and `Ask` (`src/ui/v6/Sheet.tsx`:15, :32) |
| CHG-34 Check and choose | Missing | Chips for child and skill in Feedback (`src/v6/students/FeedbackScreen.tsx`:64, :68) | The screen | `Chip`; `useLesson` for the activities (`src/v6/classes/lesson.ts`:90) |
| CHG-35 Fill in the notes | Missing | Nothing | All: the still pictures, the function, the agreement `allow_ai_notes` | The shape of `supabase/functions/week-read` (names hidden, answer checked) |
| CHG-36 Class review | Missing | The voice sheet records and asks which child is meant (`src/v6/students/VoicePanel.tsx`:16, :20) | Four groups, ticks, aim, taps, one review for each class date, saving | `WhoIsIt`; `flagsOf` and `SAFETY_FLAGS` (`supabase/functions/voice-draft/splitByChild.ts`); `src/v6/week/ClassSheet.tsx` as the pattern of a sheet that records |
| CHG-37 Class history | Missing | Nothing. Messages of today carry no class date: they are saved without one | The screen, all data | `Page`, `Segments` (`src/ui/v6/parts.tsx`:183), `ListRow` |
| CHG-38 Saved review | Missing | Nothing | All | `EmptyCard` (`src/ui/v6/states.tsx`:38), `Ask` |
| CHG-39 Activity memory | Missing | The stages of the plan as rows (`src/v6/classes/TeachScreens.tsx`:41) | The screen and a key: a stage has no id (`src/curriculum/types.ts`:38) | `useLesson().plan.stages` |
| CHG-40 My teaching | Missing | Nothing | All. An invited coach sees only Academy and Settings in the menu (`src/v6/growth/Menu.tsx`:24) | `LinkCard` |
| CHG-41 Recordings | Missing | Nothing. No IndexedDB anywhere in the app | Both screens, the store on the phone | `Page`, `ListRow`; sign-out hooks (`src/v6/outbox/signOut.ts`:8) |
| CHG-42 Share a picture | Partly, server and parent | Agreement, upload, sending, taking back for the owner (`src/class-media/service.ts`:19 to 40); the parent opens it privately (`src/parent/ClassMedia.tsx`:41, `PrivateMedia.tsx`) | The coach's screens; a picture without a child; deleting the file; coach, class and activity on the parent's card; the picture shown without a button before it | The existing path (section 6.4 of 10); `namesIn` (`src/shared/childNames.ts`:419); `reencodeJpeg` (`src/creative/reencode.ts`:9) |
| CHG-43 Home, class running | Partly | Class card with Attendance, Quick note and End class (`src/v6/today/TodayBody.tsx`:73 to 88), plan card (:89) | Today's activities with ticks and last time's words, "Moment" | `useLesson`, read there already (:34) |
| CHG-44 Home, class finished | Partly | "Share how it went" (`TodayBody.tsx`:99) for two hours, until the first feedback (`src/v6/today/model.ts`:56, :154) | The review card and its states. The title can also come from the kind of coach (`src/library/data/coach-types/`) | `view.ended` |
| CHG-45 Theme line | Missing | The next class with its time (`TodayBody.tsx`:173) | The line | The weeks of the course (`src/v6/classes/course.ts`:60, :87), for the date of that class |
| CHG-46 Class | Partly | Plan, prepare, attendance, start (`src/v6/classes/ClassScreen.tsx`:47 to 53); nothing takes the place of Start once it is over | Remember, history, review | `c.over` (`src/v6/classes/model.ts`:45) |
| CHG-47 Plan | Missing | The plan (`src/v6/classes/TeachScreens.tsx`:30) | "Remember for this class" | - |
| CHG-48 Roadmap | Missing | The weeks as rows (`TeachScreens.tsx`:157) | The count; no answer about the aim exists | The second line of `ListRow` |
| CHG-49 Student | Partly | One page (`src/v6/students/StudentScreen.tsx`:71 to 90); Share feedback (:76). **It shows a bar and "3 of 5 skills growing"** (:62, :72), which section 4.5 forbids | Three tabs, then and now, last five classes, Record a moment; the bar goes | `Segments`; `factsOf` (`src/v6/students/service.ts`:62) for messages sent before |
| CHG-50 Feedback | Partly | The screen that becomes "To parents" (`FeedbackScreen.tsx`:60 to 78). **Its voice tab uploads the sound** (`src/voice/service.ts`:43) | The two tabs, "After class", "Pictures you shared", the voice tab on `review-words` | `Segments` |
| CHG-51 Classes | Partly | "Provide feedback" opens Feedback with the class (`src/v6/classes/DayActions.tsx`:35); also for a class that has not begun (`model.ts`:69) | It opens the review | The same line |
| CHG-52 Message to parents | Partly | No claim about confidence or effort (`src/v6/students/model.ts`:93, :114) | Today's topic and a next step made from it still go out untouched (:95 to 110); starting from a child's kept notes | `compose` |
| CHG-53 Menu, Settings | Missing | Seven rows (`Menu.tsx`:23), settings rows (`src/v6/growth/Settings.tsx`:31) | Two rows in each | `LinkCard`, `ListRow` |

### Rulings on section 8 of 10-V6.6-CHANGES.md

| ID | Ruling | Why |
|---|---|---|
| V6-GAP-21 | Notes in the database, sound on the phone | V6-R-77 |
| V6-GAP-22 | On a child's page other names become "a classmate" when it is shown, with today's list; the review keeps the words as said | A child who joins later is covered too; nothing in the app replaces names yet, `childNames.ts` only finds them |
| V6-GAP-23 | Activities are the stages of the class's saved plan. Skills are the words of that lesson (`plan.observe`), not `skillsFor` | `skillsFor` adds general areas of the course to fill five places |
| V6-GAP-24 | A class is over as Classes says it (`src/v6/classes/model.ts`:45) | Three places in the app decide it, each a little differently |
| V6-GAP-25 | "The last class without a review" stands on Feedback, not on Home; within 7 days, at most two cards | So does the prototype |
| V6-GAP-26 | Only the owner sees the switch for sharing, not an invited coach and not an Admin | The database lets only the owner upload and send; `feedback_for_owner` carries no picture |
| V6-GAP-27 | A chosen PDF is kept on the phone like sound, in the same store | - |
| V6-GAP-28 | As in V6.6: off, with its warning | OPEN-6 |
| V6-GAP-29 | First those marked present or late, then the others; all when attendance was not taken | The app counts late as present |
| V6-GAP-30 | The 24 hours and the 30 days are really done | - |
| V6-GAP-31 | Home after a break, "2 parents asked about timings. Your page answered them": the page counts questions, not parents, and not whether it had the answer. The app shows "Parents asked about timings 3 times. On your page", counted from the day after the last visit; nobody asked or not known: no line. PROVISIONAL (P354, 28 Dec 2026) | - |

### Decisions of the check

| Decision | Why |
|---|---|
| Deleting a recording leaves its lines in a saved review; lines still waiting go with it | The prototype says "Lines already saved in a class review stay there"; the master said the opposite |
| What was said in a video is not stored, only the short quote behind a point | Section 12, line 3 of the master; the prototype shows it later from the browser's memory |
| A still from a video needs the agreement to photos, to videos and to sharing | It is uploaded as a photo and was taken as a video: the stricter reading |
| An owner reads a staff coach's class and student lines, also those with a safety word; never titles or words of recordings, never My teaching | Founder, 28 Dec 2026: "class and student notes, never My teaching or Recordings". A safety word is not named there |
| `class_reviews` keeps the course and its month beside the week (P342) | A class goes on from month to month; "week 2" alone would count for every month |
| Notes of a class that was made one with another stay with the old class; the history of the kept class shows both (P342) | No note is moved, and nothing the coach kept is lost from sight |
| A coach who left the academy reads nothing of it any more; nothing is deleted | Fail closed (A8) |
| Only the parent gives the agreement to AI, in their own account; a later change through the earlier app sets it back to no | The earlier functions cannot carry the answer; no is the safe side. A coach's own entry neither gives nor takes it (P342) |
| A picture nobody can see any more is deleted: taken back, agreement ended, family disconnected, or uploaded and never sent. With no parent connected it is refused from the start (P342) | Section 4.6; without triggers and a job the file would stay. A message may wait 30 days for a parent, a picture may not |

### Decisions of the lanes, train 1 (P359 keeps this list; 28 Dec 2026)

| Decision | Why |
|---|---|
| "Use as my notes" in the check step of a video stays, as in the prototype. What it takes over is saved as notes and marked "said", not as the coach's own words (P314, defect 15161) | The coach decides; the source stays true |
| The AI services for hearing, sorting and pictures, and what is not used: section 6.5a of 10-V6.6-CHANGES.md (P314) | Measured; free; nothing kept |
| "Kicked the ball" is no safety word, a ball kicked at somebody is. One list for phone and server: `tests/support/reviewSafetyWords.ts` (P314, P343, P346) | Football is not harm; in doubt the sentence stays with the coach |
| A name in another spelling is hidden and asked, never given to a child by itself. A classmate's name is hidden in Indian letters too (P343, P346, P358) | No child's page and no other parent may show another child's name |
| A next step made from the app's own topic is the course's own line; only the coach's own topic makes a new one (P347, P358) | CHG-52: nothing nobody chose |
| Lines without a word of their own ("{one} · {two}") are written in the code, not in the wording list; the Admin page never offers one (P346, P359) | The database refuses them, and there is nothing to word |
| Record keeps V6's place and size, but its empty top lets taps through (P359) | At 430 wide it lay over "Preview message" |

### Decisions of the lanes, train 2 (28 Dec 2026)

| Decision | Why |
|---|---|
| What stays on the phone, for how long, and when it goes: section 5 of 10-V6.6-CHANGES.md, "As built" (P353) | V6-R-77; a late save must not bring back what was deleted |
| A recording that ends by itself goes to the check and says so; a browser that cannot record offers a file or writing (P352) | Nothing the coach recorded is lost without a word |
| A class is over at its planned end on Home too (V6-GAP-24); the four hours for a class left open are gone (P347) | One rule in the whole app |
| Home keeps a finished class for two hours until it is reviewed and its parents were told; without the tables of V6.6 the first feedback ends it, as before (P347) | The app of `main` and V6.6 use one database |
| Every coach who teaches gets the review card after a class in place of the line of their coach type; an Admin keeps their own line (P347) | CHG-44 |
| "Theme" is the name of the week of that class's own date. Plan calls the lesson "Theme" too, and in most courses the two differ (P347) | CHG-45, as the prototype has it |
| A topic and a next step stand in grey until a tap or Enter takes them; "Try at home" stays filled in (P347) | CHG-52 |
| An activity's key is course, lesson and place; a title corrected in a newer edition of the course keeps the key (P347) | A tick must not get lost |
| The picture card says "The original never does", not V6.6's "never do"; the phone's own app has no switch yet, because no picture can be drawn there (P348) | Grammar; nothing is promised that does not work |
| The wait for sorting stays 15 seconds (6.4); long notes are cut into parts (P314, 28 Dec 2026; replaces P343's 60 seconds for long notes) | The coach does not stand waiting; the fixed rules take over |
| "What we heard. Check it", heard words standing open and two buttons while preparing are taken back; the sheet is V6.6's: "What you said", "See or edit" (P314, 28 Dec 2026) | V6.6 decides |
| When a recording that waited is sent later, nothing is announced; it stands in Recordings. Signing out asks as long as a refused recording's words are only on this phone (P358, P359) | "0 students added" was wrong; no word may be lost without a question |
| Words heard under To parents, Voice wait where typed feedback waits, not in a draft of the server: a reload keeps them, closing the browser's tab or another phone does not have them. Home, Notifications and Review count them (P359, QA-DEF-15048) | V6-R-77; nothing is kept in the cloud before the coach approves |
| A line about harm said under Voice does not leave the phone's memory with the notes that were sent: it stays, marked "Only for you", until the coach's own Remove or 24 hours (P314, 29 Dec 2026) | As an unfinished class review; before, it went without a word |
| What is harm under Voice is decided by the class review's rule alone (`safe.ts`), no second list (P314, 29 Dec 2026) | "Kicked the ball" was held back and could not be sent; harm in Hindi was not |
| Once a message to parents was approved, its words keep their number with their child, also when the coach never changed them and opens another child first (P370, 29 Dec 2026, QA-DEF-15064) | A second try without the number could reach the parent twice; `tests/v6-feedback-forms.test.ts` |
| An answer that comes after the coach signed out changes nothing on the phone (P370, 29 Dec 2026, QA-DEF-15065) | It cleared what the next coach on that phone had begun; `tests/v6-feedback-forms.test.ts` |
| Words heard while a typed message is being sent wait in that form; the sent text goes (P370, 29 Dec 2026, QA-DEF-15063) | It stood there as if unsent; `tests/v6-feedback-forms.test.ts`, `tests/component/v6-feedback-late-answers.test.tsx` |
| Words of a review that the coach cleared stay cleared for that child, also when another review was opened in between; another review still gives its own (P370 and P386, 29 Dec 2026, QA-DEF-15066, 15081) | They came back when another child was opened in between; `tests/v6-feedback-forms.test.ts` |
| Words begun for a child who left the class or is paused stay, with no name chosen and "Choose who this is about first"; the coach's own tap gives them to a child or the whole group. Words that a class review gave about that child do not go along: they wait under that child (P370, 29 Dec 2026, QA-DEF-15067, 15082) | They stood under "Whole group"; `tests/component/v6-feedback-late-answers.test.tsx` |
| Quick, Type and Voice keep their own words for each child, and Quick and Type each have a message number. An answer takes away only the part that was sent, also from an open form (P377, 29 Dec 2026, QA-DEF-15077) | Sending Quick deleted what was typed for that child; `tests/component/v6-feedback-late-answers.test.tsx` |
| Approved words keep their number, for that class and child, until the server has answered: also after they were cleared, another child was opened or the app was started again. A sign-out forgets it, with all else on the phone (P377, 29 Dec 2026, QA-DEF-15078) | The same words under a second number could reach the parent twice; `tests/v6-feedback-forms.test.ts` |
| Which reviews were sent or cleared, for which child, is kept on the phone (the last 1000, no words) until sign-out (P377, 29 Dec 2026, QA-DEF-15079) | After a restart the same words were offered again; `tests/component/v6-feedback-late-answers.test.tsx` |
| Preview keeps the message it was opened with when a transcript comes meanwhile (P386, 29 Dec 2026, QA-DEF-15080) | It said "Nothing is waiting"; `tests/component/v6-feedback-late-answers.test.tsx` |
