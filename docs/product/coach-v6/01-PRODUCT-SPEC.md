# Coach Plus V6: product specification

Status: **APPROVED** (founder directive, 23 Dec 2026). Owner: Product Manager. Source: the locked prototype. Requirement IDs `V6-R-..` are tracked in [TRACE.csv](TRACE.csv).

## 1. The product in one page

**Problem.** An independent coach in India runs classes from memory, a notebook and WhatsApp. Existing apps ask for a lot of setup and give back an empty dashboard.

**Promise.** *Teach. We'll do the rest.* The coach says when they teach, once. In return they get their classes, a plan for the next one, a page parents trust, and a space that looks like their subject.

**What Coach Plus must do for a coach:** reflect their identity, improve their teaching, help them understand their operations, connect them with parents, and show where they can grow.

**Principles**
1. **Value before effort.** One small input, a visible result.
2. **One next step.** At most one highlighted card on Today.
3. **It is mine.** Character, theme, colours and words follow the subject taught.
4. **The coach is the author.** Help is offered, never forced. Nothing reaches a parent without approval.
5. **No guilt.** Rhythm is celebrated. A break is welcomed back.
6. **Only the truth.** Numbers come from the real schedule. Estimates are labelled.
7. **Notes come back.** What a coach says after a class returns when the next one is prepared. Progress is told in the coach's own notes, never as a score (V6.6).

## 2. Who it is for

The 13 personas are lenses on **one app**, not 13 apps. Each starts at a different stage and with different facts. No coach is ever asked to pick a persona.

| Persona | Wants to | First value | Starts at stage |
|---|---|---|---|
| Independent coach | Run my own classes and look professional | Weekly schedule becomes classes, plan and page | 1 New · discovery |
| Invited coach | Join my academy and start teaching fast | Assigned classes already on Today | 1 New · discovery |
| Existing timetable | Bring my timetable in without retyping | Photo or text becomes the week | 1 New · discovery |
| New, no students yet | Be ready before the first student | Plan, roadmap and page draft | 3 First batch created |
| Multi-batch coach | Manage many batches calmly | One clear next class | 7 Course confirmed |
| Home tutor | Teach small groups from home | Simple, personal Today | 5 Students + batches |
| Part-time coach | Fit coaching around a day job | Only my teaching days | 6 Batch + course only |
| Full-time coach | Grow income and reputation | Operate and grow | 7 Course confirmed |
| Academy owner | Run coaches, batches and fees | Academy overview | 7 Course confirmed |
| Academy administrator | Keep operations on track | Attendance and fees | 9 Class completed |
| Employed or assistant | Support the lead coach | Assigned class and attendance | 5 Students + batches |
| Multi-location coach | Teach at several venues | Venue-aware schedule | 7 Course confirmed |
| Returning, inactive | Restart after a break | Welcome back and what changed | 12 Returning · inactive |

## 3. The journey: 12 stages

Today is chosen from facts, never from a setting. This table is the logic to build, in this order: **the first line that is true wins**, and stage 7 is the result when none of the others match.

| Check | Fact | Stage | What the coach sees on Today |
|---|---|---|---|
| 1 | Signed out | 1 New | Welcome, account |
| 2 | Setup not finished | 2 Profile and workspace | The setup steps; on Today, "Tell us when you teach" |
| 3 | A class is running | 8 Class in progress | Time left, Mark attendance, Quick note, End class |
| 4 | A class has just ended | 9 Class completed | "That's 3 this week", then Share how it went |
| 5 | Long time away | 12 Returning, inactive | "No rush. We kept it all safe." Pick up, my schedule changed, or remind me later |
| 6 | Short time away | 11 Returning, active | "Good to see you again", what happened meanwhile, next class |
| 7 | Updates waiting for approval | 10 Feedback review | The drafts, Approve and send all, Review one by one |
| 8 | Students, no classes | 4 Students only | "Turn them into a class", student names |
| 9 | Classes only | 3 First batch created | Next class, roadmap |
| 10 | Classes and course, no students | 6 Batch and course | "Add your first students" |
| 11 | Classes and students, no course | 5 Students and batches | "Pick a course for these classes" |
| 12 | Classes, students and course | 7 Course confirmed | Next class, rhythm, roadmap, the "Explore what's ready" rail |

**Name (V6.6):** coaches read "Home" on the first tab and on every button to it. These documents, the code and the ids go on calling this screen Today.

What changes in the table with V6.6: in stage 8 "Today's activities" takes the place of the plan card, with Moment and Quick note; in stage 9 "Review (class)" takes the place of Share how it went, then "Class reviewed" and "Tell the parents". A last class without a review, at most 7 days old, is offered too.

Pictures of all 12 stages for each subject are in `reference/journey/`. V6 shows each stage alone, so it does not say what wins when two are true at once; the order of checks 3 to 7 is this document's ruling (a running class beats everything). How many days count as a short or long time away is not set in V6; the build uses 7 and 30 days until real use says otherwise (assumption).

## 4. Onboarding

V6 has 63 screens since V6.6 (56 with V6.5, 54 before). The seven new ones, Activity memory, Recordings, One recording, Class history, Saved class review, My teaching and Shared picture, are not part of setup.

**Coach who finds the app:** Welcome → Create account → Your profile → Name your academy → Tell us when you teach → (Your week, when given by hand) → Building your space → Your coaching page is ready → Today. Make it yours is one tap away on the page snapshot (V6.4).

**Coach invited by an academy:** Welcome → Your invitation → Verify your number (decision OD-5) → Your role → Your profile → Your classes → Building your space → Your coaching page is ready → Make it yours → Today.

What matters in this flow:
- Profile asks for a name, what kids and parents call the coach, up to three subjects, and gender. Gender sets the coach character shown across the app and the starting avatar. Continue works without choosing one; a neutral avatar is used.
- The week can be given by voice, photo, text or by hand. Voice, photo and text share one sheet with three steps: tell us, AI reads, you check (V6-R-50). By hand ends in Your week. Both show one row per class.
- Building ends with a button, "Your profile is ready", which opens **the page parents will see**. Pride first, settings second.
- Make it yours is a choice there, no longer a step (V6.4). Everything in it can be changed later from Today → Personalize.

### From publishing to an enquiry (V6.5)

```
Your page ──Publish my page──▶ server checks and publishes ──▶ Page published ──▶ Share your page
                                     │ refused, offline or no answer                    │ the coach picks WhatsApp, Instagram,
                                     ▼                                                  ▼ Facebook, the QR code or Copy
                         a message, never a celebration              a parent opens the link (no account)
                                                                                        │ Enquire now, or Ask a question
                                                                                        ▼
                                                                          the coach's Enquiries, answered from there
```

- **Your page is the parent's own view** with one bar under it: Publish while it is a draft; Unpublish and Share while it is live (V6-R-68).
- **The celebration follows the server's word, not the tap** (V6-R-66). Every case is in [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md) section 4.1.
- **The app opens other apps, it never posts** (V6-R-67). What each button really does, and what happens when it cannot: section 4.2 there.
- **One address for good** (V6-R-71), so a QR code on a wall keeps working after the page was closed and opened again.
- A coach looking at Parent view leaves no visit and no enquiry (V6-R-69); a parent never sees the coach's bar or menu (V6-R-70).

### From a class to its memory (V6.6)

```
Record button, an activity, a child's page or the class card
        │
        ▼
Capture (on the phone) ──▶ Review (the coach checks every line) ──▶ Keep (only what is ticked)
                                                                      │
        ┌──────────────┬───────────────┬───────────────┬──────────────┤
        ▼              ▼               ▼               ▼              ▼
     the class     the activity     the child      My teaching    the next plan
        │              │               │           (coach only)       │
        └──────────────┴───────┬───────┘                              │
                               ▼                                      ▼
             only if the coach wants: a message,        "Remember for this class"
             or one picture, to a parent                before the next class
```

- **One way for everything.** Voice, video, photo, a file or typed words go through the same three steps, and nothing is saved before Save (V6-R-76).
- **Sound and video never reach the cloud** (V6-R-77). Video and photos are deleted at Save; sound stays on the phone only if the coach asks for it. The one thing that may leave is a still picture for a parent (V6-R-87).
- **AI prepares, the coach decides.** It is asked after a tap that says so, every line shows its source, and ideas start switched off (V6-R-79 to V6-R-81). With AI off, full or refused a review can still be made and saved.
- **A pattern needs three classes** (V6-R-82). No score, percentage or rank (V6-R-83).
- **Curriculum is covered when the coach says the aim was reached or partly reached** (V6-R-88), not when a class is over.
- **My teaching and Recordings are the coach's alone** (V6-R-85). The owner of the academy may read a staff coach's class and student notes; another coach and an admin may not.
- Flows, limits, failures and exact sentences: [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md) section 4.

## 5. Features by area

| Area | What V6 contains | Screens |
|---|---|---|
| Today | Character and greeting, four quick tiles, next-class band with a ticking timer, roadmap band, Add Students and Add a Batch, three doors | `today` |
| Record (V6.6) | One button in the bottom bar for audio, video, photo, file or words; what it is for is chosen afterwards; everything kept in one list | sheet Record anything, `recs` `rec1` |
| After class (V6.6) | Class review; history of a class; saved review; memory of an activity; My teaching | sheet Class review, `chist` `crec` `actm` `teach` |
| Teach | Plan with timed steps, prepare your own, one new activity, ideas, four-week roadmap; since V6.6 the plan opens with what to remember | `plan` `prep` `try` `ideas` `roadmap` |
| Classes | Week strip, day list, actions for the selected class, add a class on an empty day, attendance, start and end class | `classes` `class` `cancel` `attendance` |
| Students | List, add by typing, pasting or photo, one child's page: since V6.6 Overview with then and now, Moments, Next steps | `students` `addstudents` `student` |
| Feedback | Quick, Voice or Type; whole group or one child; review; sent. Since V6.6 the tab opens on After class, with To parents beside it; one picture for a parent | `feedback` `review` `sent` `par_update` `shr1` |
| My identity | Theme, avatar, web page with publish, celebration and share (V6.5), visiting card, QR, WhatsApp kit, brochure, poster | `personalise` `library` `page` `published` `pubshare` `kit` `card` `qr` `wa` `brochure` `creative` `share` |
| Growth | At a glance, schedule observations, simulator, opportunities | `growth` `glance` `observe` `sim` `opps` |
| Operate | Menu, enquiries, notifications, fees, academy, settings | `menu` `inbox` `notif` `fees` `academy` `settings` |
| Parent view | Public page, ask and learn, express interest | `par_open` `par_faq` `par_enq` |

## 6. Rules

| ID | Rule |
|---|---|
| V6-R-01 | The bottom bar has exactly four tabs: Home, Classes, Students, Feedback (V6.6; the first one was called Today) |
| V6-R-02 | The top bar on tab screens shows the logo, today's date, the bell (red dot when something waits) and three bars |
| V6-R-03 | One accent colour is shared by the character ring, the next-class band, Add Students, Add a Batch and the three door icons |
| V6-R-04 | Theme, palette, avatar, font and tone come from fixed sets: the same choice always gives the same look |
| V6-R-05 | Theme and palette choices are offered by subject taught, never by gender |
| V6-R-06 | Screens never contain theme values; they read them from one theme service |
| V6-R-07 | Pictures: relevant to the activity; no picture is used for two different activities; no schedule or people-in-class photos |
| V6-R-08 | Reduced motion stops every slide, flip and celebration; the first picture stays. The time to the next class is said without seconds |
| V6-R-09 | Up to 3 subjects; the first one drives theme, copy and course |
| V6-R-10 | An "Other" subject maps by a fixed table to one of the four ready looks. Its lessons are its own course, or the general course until it has one; never another subject's |
| V6-R-11 | Academy search needs 3 letters, shows name and area only, and never shows an academy that did not choose to be found |
| V6-R-12 | Coaches see classes, not sessions: one row per class name and time |
| V6-R-13 | The first week given by voice, photo or text goes from Save my classes straight to building; a week given by hand, or added to one, goes through Your week. Then: building, parent-page snapshot, Today. Make it yours is opened from the snapshot with Edit my profile look, and from Today with Personalize (V6.4) |
| V6-R-14 | The coach can skip: "I'll add this later" and "Skip to Home" always work, also without a connection |
| V6-R-15 | Today is chosen by lifecycle stage from facts (classes, students, course, live class, updates waiting, time away), never by a setting |
| V6-R-16 | At most one card on Today carries the blue "next step" outline |
| V6-R-17 | The next-class timer ticks every second and the whole band opens the plan |
| V6-R-18 | The rhythm card celebrates and never shames a missed week |
| V6-R-19 | A returning coach is told that nothing was lost before anything is asked |
| V6-R-20 | A day with no class offers only + Add a class; no cancel, reschedule or make-up anywhere for that day |
| V6-R-21 | Class actions belong to one selected class and appear only after it is tapped; tapping again or changing day clears it |
| V6-R-22 | Class actions are: Provide feedback, Send broadcast message, Cancel the class, Reschedule to another day or time |
| V6-R-23 | Adding a class from an empty day returns to that day with the class listed and its actions available |
| V6-R-24 | Nothing reaches a parent until the coach approves the exact text |
| V6-R-25 | Students can exist without a class; two children with the same name are both kept and the coach is warned |
| V6-R-26 | A group message never names a child; a child's message goes only to that child's parent |
| V6-R-27 | The assistant tidies the coach's words and never adds a claim; an unclear name is asked, not guessed |
| V6-R-28 | Growth numbers come from the real schedule: sessions a week × 52 ÷ 12, one hour each |
| V6-R-29 | The simulator is labelled hypothetical and uses only the numbers the coach sets |
| V6-R-30 | A coach page is a draft until the coach publishes it, and can be unpublished |
| V6-R-31 | Parent answers use only the coach's own facts; otherwise the question goes to the coach |
| V6-R-32 | A parent can view, ask and enquire without an account |
| V6-R-33 | Every screen has loading, empty, offline and error states in the V6 look |
| V6-R-34 | Identity is a separate service layer: profile, expertise, theme and avatar are decided there and only read by screens |
| V6-R-35 | Specialisation (watercolour, classical dance, Jolly Phonics) is its own list, read by both theme and course, so look and curriculum stay separate |
| V6-R-36 | The coach is never asked for a persona; coach type is worked out from setup and can be corrected in Settings |
| V6-R-37 | The app asks for one more detail only when a feature needs it, and it can always be skipped |
| V6-R-38 | Ideas learn from what the coach saves; an idea dismissed twice is not offered again |
| V6-R-39 | Look choices are saved to the coach, not the phone: the same look on every device |
| V6-R-40 | Avatars are generic illustrations; the app never says or suggests one looks like the coach |
| V6-R-49 | Welcome alternates coach characters with real app screens (home, attendance, feedback, fees), each with one benefit under it; the screens are photographed from the finished app, never drawn |
| V6-R-46 | The coach character follows the main subject and the gender chosen, on every screen and shared item; with no gender chosen the neutral avatar is shown |
| V6-R-47 | Arrange a make-up is not offered anywhere in Coach Plus; its earlier code is parked, not deleted |
| V6-R-41 | All app wording, looks and pictures come from the content library through one door; screens hold none of their own |
| V6-R-42 | For one theme and one tone there is exactly one live line in each place; founders choose which |
| V6-R-43 | A coach picks from the library and never types app copy, a tone or a colour; the database refuses anything that is not a library id |
| V6-R-44 | The parent page, poster and brochure use library wording plus the coach's facts; free-text description boxes are closed |
| V6-R-45 | The library works offline; published wording that fails to load never blanks a screen |
| V6-R-48 | Founders can change any app wording at any time from the Admin page and publish it without an app release; every publish can be undone |
| V6-R-50 | Voice, Photo and Text use one shared sheet with the same three steps |
| V6-R-51 | AI is called once, only after the coach has finished |
| V6-R-52 | The check step always shows what the coach gave next to the classes found |
| V6-R-53 | Every class can be edited in place (name, days, start time), removed, or added |
| V6-R-54 | Nothing is saved until the coach taps Save my classes |
| V6-R-55 | The recording is never kept: it stays in the phone’s memory only until its words have arrived, so that a failed reading can be tried again, and is dropped then or when the coach leaves |
| V6-R-56 | The photo and the typed text are not kept either: dropped when the classes are saved or the coach leaves the sheet (OPEN-2) |
| V6-R-57 | Each setup records date, time and way (voice, photo, text, manual) in the background, once per class; the coach does not see it |
| V6-R-58 | Anything the AI worked out is marked "We guessed the ..." with That's right and Edit. Missing details stay empty and must be completed before saving |
| V6-R-59 | In the check step a clash shows “Same time as ...” under the class, as on Your week; the yellow message belongs to the manual form. An exact repeat is not saved twice |
| V6-R-60 | With no microphone, camera or connection, or nothing found, the coach sees why and can try again or switch to another way. Nothing given is lost while the sheet is open |
| V6-R-61 | Time is picked, not typed, with one shared time row everywhere a class time is set |
| V6-R-62 | The time row closes when focus moves elsewhere and keeps what was picked |
| V6-R-63 | A clash warns and offers the next free time, but the coach may still add the class. An exact repeat is blocked |
| V6-R-64 | Help answers come from the content library only. No match means "No answer for that yet" |
| V6-R-65 | From Make it yours and Library the coach can always go back to the profile or skip to Today |
| V6-R-66 | The celebration appears only after the server confirms the page is live, each time it goes from draft to live |
| V6-R-67 | Publishing, sharing and posting are three separate steps. The app never posts or sends; the coach chooses the app and the people |
| V6-R-68 | What the coach sees on Your page is what a parent sees: one page component for setup, Your page and the public page |
| V6-R-69 | The coach's preview never counts as a visit and can never create an enquiry |
| V6-R-70 | The coach's bar and menu never appear on the public page |
| V6-R-71 | A page keeps one address. Unpublishing closes it; publishing again opens the same address, so printed QR codes keep working |
| V6-R-72 | One text size in the app. The phone's own text size setting still works |
| V6-R-73 | The main action is in sight without scrolling on every screen from 320 points wide |
| V6-R-74 | Only public page content and the page link go into a shared message, picture or preview. Never a child's name, phone number or private fact |
| V6-R-75 | Record is in the middle of the bottom bar on every screen that has the bar. It is an action, not a tab |
| V6-R-76 | Everything recorded goes through Capture, Review, Keep. Nothing is saved before the coach taps Save |
| V6-R-77 | Video and sound are never saved in the cloud. Sound may stay on the phone; video and photos are deleted at Save |
| V6-R-78 | The app offers no way to download, share, enlarge to full screen or cast a video or photo |
| V6-R-79 | Sound or pictures leave the phone only after a tap on a button whose text says so, and are not kept there |
| V6-R-80 | Every line shows where it came from, and the exact words behind it |
| V6-R-81 | AI ideas and AI notes are never final: ideas start off, notes are checked by the coach |
| V6-R-82 | A pattern needs 3 classes. Before that the app says it is too early |
| V6-R-83 | No score, percentage, rank or "mastered" about a child |
| V6-R-84 | A child's page never shows another child's name, also not in the exact words behind a line |
| V6-R-85 | My teaching and Recordings are seen by the coach alone, not by an owner or admin |
| V6-R-86 | A moment knows its class, and if possible its activity and child, before the coach writes anything |
| V6-R-87 | A shared picture goes to parents only, inside the app. It shows one child or none, needs that parent's agreement, names no other child, and can be taken back |
| V6-R-88 | Curriculum counts as covered only by the coach's own answer |
| V6-R-89 | AI is used only through a service that keeps nothing of what it is given (zero data retention), and only free |

Rules 34 to 40 come from the founder's brief of 22 Dec 2026 on coach profile and theme. V6 cannot show them because they work behind the screens; nothing in V6 contradicts them. Rules 41 to 45 are the founder's content-library direction of 23 Dec 2026: [06-CONTENT-LIBRARY.md](06-CONTENT-LIBRARY.md). Rules 66 to 74 came with V6.5 on 26 Dec 2026: [09-V6.5-CHANGES.md](09-V6.5-CHANGES.md). Rules 75 to 89 came with V6.6 on 28 Dec 2026: [10-V6.6-CHANGES.md](10-V6.6-CHANGES.md) section 7. V6-R-55 and V6-R-56 stay as they are, for setting up the week.

## 7. Class actions, exactly

```
Coach picks a day
 ├─ no class that day → "No class on Tue" + [+ Add a class]   (nothing else)
 └─ classes that day → list of classes
        └─ coach taps one → it is outlined, and its actions appear:
              Provide feedback · Send broadcast message · Cancel the class · Reschedule to another day or time
```
Build this once, as one function of "the day's classes and the selected class", and call it from every place that offers a class action. "Arrange a make-up" was removed by the founder on 23 Dec 2026.

## 8. How we will know it works

No target has been measured yet; these are the measures to record from the first test user.

| Question | Measure |
|---|---|
| Is setup light? | Share of new coaches who reach Today; time from account to Today |
| Is the first value felt? | Share who open or share their page on day one |
| Does the page reach parents? | Share of coaches who publish; pages with a visit or an enquiry. Shares are not counted: the app cannot know whether a coach really posted |
| Does it feel theirs? | Share who change something in Make it yours, and who keep it |
| Does it help teaching? | Classes where the plan was opened |
| Do parents hear more? | Classes followed by approved feedback |
| Do notes come back? (V6.6) | Classes with a saved review; reviews opened again before the next class |

## 9. Outside V6

The Parent app beyond the four parent screens above is unchanged and stays with its own documents. Features that exist in the code but have no place in V6 are listed in [05-DECISIONS.md](05-DECISIONS.md) section 3.
