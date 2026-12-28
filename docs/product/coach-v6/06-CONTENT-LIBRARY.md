# Coach Plus V6: content library (words, looks, pictures)

Status: **APPROVED** direction (founder, chat, 23 Dec 2026, 10:12 and 10:26 IST). Founders own the wording and change it at any time from the Admin page. Built on branch `v6/w1-library`: service, data, checks and tests. Not yet connected to any screen; wave W1 connects it.

## 1. The rule

Coaches choose, they do not write. Every word the app says, every colour and every picture comes from a library. A coach picks a **theme** and a **tone**. For that pair the app shows **exactly one** line in each place.

**Founders change any wording at any time, without an app release**: open the Admin page, edit, publish. This covers wording shared by the whole app, greetings and messages by tone, and the lines for each theme and tone.

**Still in the coach's own words**, because these are facts or teaching, not app copy: their name and what families call them, academy name, class names, times, place and fees, their own lesson plan, and feedback to parents (approved by them before it is sent).

**Closed by this rule** in wave W6: the free-text boxes for page and poster wording in `src/coachpage/PageEditorV2.tsx`, `src/coachpage/CoachPageCard.tsx` and `src/creative/AssetStudio.tsx` (About, experience, programme description, outcomes, poster lines). Text already typed there stays stored and is no longer shown.

## 2. How it fits together

```
        FOUNDERS                               COACH
  Admin page: edit, publish          picks theme, palette, avatar,
        │                             tone, font (ids only)
        ▼                                      ▼
 library_copy (drafts)                 coach_look (database)
 library_release (published)                   │
        └───────────────┬──────────────────────┘
                        ▼
          src/library  = the one door
          words · looks · pictures
                        ▲
     wording shipped with the app = safety copy
     pictures on the delivery network (/library/…)
                        │
                        ▼
      every screen, the parent page, card, poster, brochure
```

## 3. Separate module, not a separate server

| Option | Verdict |
|---|---|
| Mixed into the screens | No. Every wording change touches many screens, and nobody can see what the app says |
| Its own server (a microservice) | No. This is about 80 KB of text that rarely changes. A server adds a wait on every screen, fails when offline, needs its own running and may cost money |
| **Its own module inside the app, with one door** | **Yes.** `src/library` has no screen, database or network code (a test enforces it), so it can become its own package or server later without changing a screen |

What keeps the app light: only the taught subject's words load (about 4 KB each); pictures load when seen and are then kept by the phone.

**Move it out only if** another product needs the same library.

## 4. Where each thing is stored

| What | Where | Why |
|---|---|---|
| **All wording, founders' working copy** | Database, `library_copy`: 692 lines, each with up to 9 versions and one chosen | Founders edit it at any time |
| **All wording, published** | Database, `library_release`: per Publish, the lines whose words are not the app's own (from `202612253100` on; before, a full copy of every line) | The app reads one small file and shows its own words for every other line, so an app update never brings earlier words back; history and undo |
| Safety copy of the wording | Files shipped inside the app | First opening, no network, or a database problem never leaves a blank screen |
| Themes, palettes, fonts, sizes, avatar recipes | Files shipped inside the app | They change with design work and must pass the contrast check |
| The list of pictures: subject, gender, address | Database, `library_picture` (the image files themselves are not in the database) | One list the app, tools and founders can read |
| Which ids are on offer | Database, `library_item` | Lets the database itself refuse free text |
| Each coach's choices | Database, `coach_look`: ids only | Same look on every device |
| App pictures: characters, activity, week pictures | `public/library/`, sent by Vercel's delivery network, long-lived cache | Close to India; the database project is in Sydney. File names carry a fingerprint, so a new picture is a new name and never shows stale |
| Avatars | Pictures since 27 Dec 2026: 18 faces, two sizes each, 128 and 320 wide, about 20 KB together per face; V6's drawing stands in when one cannot be fetched | Founder: painted Indian faces in the style of the characters; the see-through ground keeps the coach's own colour |
| Logo and icons | Inside the app | Needed before the network answers |
| A coach's finished poster, card or brochure | Made on the phone when shared; not stored | Nothing to keep, nothing to leak |
| Private files (children's class photos, voice notes) | Supabase Storage, private, as today | Must stay behind sign-in; never in the library. From V6.6 no sound and no video is stored in the cloud any more (V6-R-77); only a picture the coach shares with a parent is |

**Why not Supabase Storage for app pictures:** the account is on the free plan, with 1 GB of files and 5 GB of traffic a month plus 5 GB cached, shared with class photos and voice notes, and no automatic resizing. Vercel's free plan gives 100 GB a month. Checked 23 Dec 2026.

**Before launch:** Vercel's free plan is for non-commercial use only, and this account is on it. That applies to the whole app, not just the library.

## 5. What is in the library today

| Set | Amount |
|---|---|
| Lines shared by the whole app (`copy/app.en.json`) | V6 wording with real values as placeholders, plus the sign-in words V6 does not draw |
| New lines per build lane (`copy/lanes/<lane>.en.json`) | One file per lane, so two lanes never edit the same file; `shell` holds the words every screen shares |
| Specialisations (`specialisations.json`) | 62: the course reads the id, the look reads the theme it suggests (V6-R-35) |
| Tone lines (`copy/tones.en.json`): greeting, ready states, rhythm, class done, welcome back and so on | 15 places × 3 tones × 2 options = 90 |
| Theme lines (`copy/themes/`): page headline, page about, roadmap title, poster headline | 12 themes + 1 shared set, × 3 tones × 4 places × 2 options = 312 |
| Looks (`look.json`) | 12 themes, 20 palettes, 18 painted avatars (7 women, 7 men, 4 neutral; founder, 27 Dec 2026), 3 fonts, 3 tones. The 3 text sizes are retired (V6.5): nobody is offered one, and everyone gets Medium |
| Pictures (`media.json`) | 146: 50 characters, 25 women and 25 men, each as portrait and wide scene; 18 avatars; 16 week pictures; 4 activity pictures (still small cut-outs) |

Where V6 has a line, it is option 1 for the default theme in the Playful tone. Three corrections: "Sound adventures await" (V6 says "awaits"), Football's roadmap title follows V6, and the Football Purple button is slightly lighter so its text can be read (V6-FIX-14).

Subjects V6 does not draw yet (dance, music, chess and others) use the shared set with their own name in the sentence, and the nearest look, until they get their own.

## 6. The Admin page

`/admin` on the app's web address (`public/admin/`). Founders sign in with their Coach Plus account.

| Tab | What is there |
|---|---|
| By subject and theme | Page headline, about text, roadmap title, poster headline for each theme and tone, with a live preview |
| Greetings and messages | 15 places, each in three tones |
| Whole app | Every other line, by screen, with search |

- **Edit or add a version**, and tap the one to use. It saves as a draft at once.
- **Publish** sends all drafts together as a new version. **History** goes back to any older version, or to the wording that came with the app.
- If an edit was not saved, Publish and Go back try it once more, then stop and say so; the words stay on the page.
- Two founders cannot overwrite each other silently: the second is told the line changed.
- The page and the database both refuse an empty line, one without a word of its own, one too long for its place, or a wrong placeholder. A line that sounds like a promise gets a warning, not a refusal.
- **Who can enter:** the app's existing platform admins (`coach_private.provider_admins`) with a confirmed e-mail. The database checks this on every action, not only the page.
- New and changed lines of a later app arrive by themselves when the page is opened. The words in use change only where they are still the app's own; what a founder wrote, or a version they chose, stays. The page says how many lines have newer words, and they wait for Publish like any draft. `public/admin/copy-seed.json` carries a number that `scripts/build-copy-seed.mjs` raises with every change, so an older copy of the page never brings old words back.

After changing the shipped wording files, run `node scripts/build-copy-seed.mjs`. `npm run check:library` fails when a V6 screen holds words of its own.

## 7. Adding or replacing a picture

Save it under a new fingerprinted name in up to three widths (about 200, 600, 1200), list it in `media.json` with subject and gender, and add the same row to `library_picture`. No screen changes. A character that does not exist returns "none", and the screen shows the neutral avatar.

## 8. Connecting the screens

Done in W1 (23 Dec 2026): `src/v6/shell/V6Look.tsx` loads the newest published wording when the app opens or comes back, and every screen that uses `useLook()` shows it. Since 24 Dec 2026 Welcome, Create account, the password pages and the setup steps read it too, and the Admin page says so (`CONNECTED`). The rest of the original list:

Connect the screens, load the published wording with `savedRelease` then `refreshRelease` (built and tested in `src/library/release.ts`), and set `CONNECTED` to true in `public/admin/copy.js`; copy each coach's existing theme into `coach_look`; move picture lines still written inside screens into the library. The public parent page needs the coach's look without sign-in, so W6 adds it to the published page snapshot, not by opening `coach_look`.

## 9. Course library: the right content for each coach

Status: **APPROVED** direction (founder, chat with P125, 23 Dec 2026). In their words: "V6 is the main prototype and should be use for app design not hardcode the app intelligence. Intelligence to come from app backend and db with right and relevant content and field values to coaches. Hence we should build library for each course and persona type in db or some storage system where app intelligently pick right and correct content for coaches in line with high fidelity ui ux that v6 shows." The design below is P125's way of doing it.

**The split.** V6 decides how a place looks: its size, position, picture frame, length of text. The library decides what stands in it. The picker decides which item, from facts about this coach. No screen holds a lesson, tip or sample value.

```
 content files in the repository ──load──▶ course library (database, drafts)
                                                │  publish: safety checks must pass
                                                ▼
                                        published course (one per version)
                                                │  read once, kept on the phone
 facts: subject, specialisation, ages,          ▼
 level, class length, place, equipment, ──▶  the picker (src/curriculum) ──▶ V6 screen
 coach type, stage, saved and dismissed ideas
```

**What the library holds, per course:** lesson plans, activities with steps, month roadmaps, what to observe, words for feedback, questions parents ask, what to bring, growth ideas. **Per coach type** (the 13 in 01-PRODUCT-SPEC section 2): next best action, tips, growth ideas and empty-state help. Every item is tagged: course, specialisation, age band, level, minutes, equipment, supervision, picture, coach types, stages.

**Rules**
1. **Every V6 subject gets its own course.** Until one is ready, the coach sees the general course and never another subject's lessons: no football drills for a cricket coach. The look may still come from the nearest theme (V6-R-10).
2. **The picker uses facts, never asks.** Coach type is worked out (V6-R-36). A missing fact widens the choice, except age, equipment and supervision in sport: there a missing fact means the safe choice only.
3. **The picker is plain rules**: free, the same answer for the same facts, works without a connection, and can say why it chose. It learns only from what the coach saves or dismisses (V6-R-38). No paid AI service.
4. **Safety stays**: age band, supervision, equipment and gated skills are checked when a course is published and again when the phone loads it. A course that fails is not shown. Sport keeps the "Draft content" notice until a qualified coach has read it. The founder reads and approves every course, sport included (24 Dec 2026); that does not end the notice.
5. **The coach's own data is never sample data.** Names, dates, fees and counts come only from their own records; with none, V6's empty state shows.
6. **Coaches read published courses only.** Only content admins write. No child data is ever stored here.
7. **The packs in the app** (`src/curriculum/packs`) stay as the copy used without a connection. The database wins when its version is newer.
8. **A picture fits its item.** One that fits none uses the subject's neutral picture, never a wrong one.
9. **Content is original**, written for home tutors in India, plain English, checked by someone who did not write it.

| Work | Owner |
|---|---|
| Tables, load, publish, reading, picker, tags | P287 `v6/lib-backbone` |
| Courses: arts, language and school subjects | P288 `v6/lib-arts-language` |
| Courses: sport and movement | P289 `v6/lib-sport` |
| Coach-type content, pictures per item, screens reading the picker | P277 `v6/lib-screens` |
| Independent check of content and picking | P280 |

**How it is built** (P287; the database part is a candidate until P125 applies it)

| Part | Where |
|---|---|
| Shape of a course, tags, the 13 coach types, places | `src/curriculum/types.ts` |
| Add a course | `src/curriculum/packs/<code>.ts` and one loader line in the lane's own file: `packs/lanes/artsLanguage.ts` or `packs/lanes/sport.ts`. Sport also needs `pack:<code>` rules in `packs/safety.ts` |
| Is it fit to show? | `courseErrors` and `coachTypeErrors` in `src/curriculum/check.ts`: the same answer for the shipped course, the load and what the phone reads. On the phone a course that comes with the app is not asked the kinds of danger again (`quick`), because the tests and the load script have; a copy from the database is |
| Who watches, what is needed (QA-DEF-13464) | Every lesson and idea of every course says in its words who watches (coach, adult, helper) and lists what is needed; "nothing needed" is an answer, blank is refused, in the app and in the database (`202612254430_v6_course_care.sql`). Courses without movement write both once, in `care` of `CourseExtras` (`packs/lesson.ts`); an idea without its line in `care.kit` stays blank and is refused |
| "Try at home" | `homeTasks` of a course: `{ id, text, ageBands, skills }`, at most 62 letters, `skills` from what the course observes. Each course has a line for every age it teaches and every skill. A screen takes one for the child's age and the skill tapped, and shows nothing when a course has none (an older published copy). No coach or kit is at home, so `homeTaskErrors` in `packs/words.ts` is stricter than class: no heights, water, heat, sharp tools, small things, jumps, rolls or kicks at people |
| What children gain | The public page's line `profprev.gains-<course>` in the wording files: four short things, one line for every course and for general classes |
| Own words of a course on Today, the roadmap and the page | `today.road-line-<course>` and `roadmap.title-<course>` for every course; `page.headline-<course>` and `page.about-<course>` for the 23 courses V6 does not word itself (V6's four take these from the theme). QA-DEF-13612 |
| Which tip when | `tags.stages`: new coach (1, 2, 4), first classes (3, 5, 6), steady (7 to 12). A growing coach is not a stage: those tips carry `tags.coachTypes` (`GROWING` in `packs/words.ts`) and take turns with the steady ones. So a screen passes both `stage` and `coachType` to `pickItem(course, 'tips', …)`. Tip ids follow their order: add new tips at the end |
| Hold a course back | `hold(m(…), 'reason')` in the lane's file, and its loader line in `packs/held.ts` instead of the lane's file. It is registered and tested, but only its manifest is shipped: its lessons are not in the app or the web build, only in its database load file. Its coach gets the general course until a named person has published it. `courseHeld(code)` tells a screen, which then says why with the line `shell.course-held` |
| Load | After changing a course run `node scripts/build-course-seed.mjs`: it writes `supabase/course-seed/<course>.sql` and `public/admin/course-seed.json`. A content admin then presses "Load the newest courses" on the Courses page (`library_course_sync`, `202612233020_v6_course_sync.sql`, one course a call). Anyone can open the page's file, so a held course is only named in it: the database owner loads that one with its own SQL file. Loading fills drafts only, never overwrites an admin's edit, and the second time changes nothing |
| Tables, checks and publish | `supabase/candidates/202612233000_v6_course_library.sql`; the new course codes in `202612233010_v6_course_codes.sql` |
| Older or careless files | A load file with a lower course or safety-rule number is refused, and so is other content under a number already loaded: raise the course's `version`, or `RULES_VERSION` in `src/curriculum/danger.ts` when safety rules change. All files are built once, after every lane is in |
| Publish | On the Courses page (`/admin/courses.html`) a named admin first reads the full list (`library_course_review`: every item, what changed, what stops it), then publishes with their name and the mark of that list. If anything changed since, Publish is refused. The name stays with the copy. The word list of dangers is a net under this, not a replacement for it: of 280 dangerous lines it had never met it stopped 201 (P332, 27 Dec 2026, `testing/v6/p332`), so about three in ten get past it |
| Reading | `connectCourses` once at start; then `loadPackResult(subject)` gives the newest fit copy. A copy that arrives after 1.5 seconds is used from the next opening |
| Coach type (P292) | `src/v6/coachType`. `whyCoachType(facts)` gives one of the 13 types and the reason, in this order: the role in somebody else's academy; 30 days away or more; the coach's own correction in Settings; others work in the academy; classes with neither students nor a course; teaches at the children's homes; two venues; 18 hours in one week; teaches at their own home; four classes; a few evenings or weekends; a week that came in by photo or text; no students; else the independent coach. If the owner's record cannot be read there is no type, and V6's own words stay. The numbers are assumptions until real use says otherwise. `nextStep`, `emptyLine` and `ideaLine` choose the words. On Today they stand only in V6's next-step card (stages 2, 4, 5, 6, 9, 12) and, at stage 2, in the owner's empty place for students; the independent, new and returning coach read V6's own words there. Elsewhere: the owner's empty places (`useEmptyLine`), one door of Growth (`doorIdea`) and every other day the tip on At a glance (`tipToday`); see 05-DECISIONS section 18. A line never opens what the coach may not do |
| Picking | `pickItem(course, list, facts)` and `pickCoachLine(entry, list, facts)` in `src/curriculum/pick.ts`: the item, the facts it matches, the facts left aside, and the reason |

**Done when:** each V6 subject, for each age band it serves, gives a coach their own subject's lesson, idea, month plan and feedback words; each of the 13 coach types gets its own next step; a test fails if any subject shows another subject's content, or if a screen holds a lesson in its code.

### Sport courses: what is in them and what a qualified coach must check

Written by P289 on 23 Dec 2026. **No qualified coach has read any of it.** The "Draft content" notice stays on all ten courses until one does.

| Course | Ages | Lesson plans | Activities | Months |
|---|---|---|---|---|
| Cricket | 6 and up | 10 | 21 | 3 |
| Swimming, dry land and water safety (whole course held until the founder has read and published it; 24 Dec 2026) | 6 and up | 5 | 10 | 1 |
| Swimming, held back: pool lessons, in the file but never loaded | 6 and up | 8 | 16 | 3 |
| Badminton | 6 and up | 11 | 21 | 3 |
| Tennis | 6 and up | 10 | 21 | 3 |
| Basketball | 6 and up | 10 | 21 | 3 |
| Football | 3 and up | 11 | 22 | 3 |
| Gymnastics | 3 to 12 | 12 | 22 | 4 |
| Skating | 3 and up (ages 3 to 5 in shoes only) | 11 | 21 | 3 |
| Martial arts | 3 and up (ages 3 to 5 without techniques) | 11 | 21 | 3 |
| Yoga | 3 and up | 11 | 20 | 4 |

**Kit (24 Dec 2026).** `basicKit` is what every normal class of a sport has. It never holds what a child's safety depends on. Until the coach names the mats, no jump, roll, landing, kick, breakfall or sun flow is shown; until then a gentle lesson may still list mats for comfort. When the coach says the class has no mats, nothing that lists mats is shown (`lacks` in `src/curriculum/pick.ts`). A saved plan is checked again with `planFits`. Breakfalls need `thick mats`, named by themselves; a thin yoga mat does not do.

**Skating order (24 Dec 2026).** Kit check, falling, stopping: until a class has had these three lessons, in this order, nothing else on wheels is shown, neither lesson nor idea (`FIRST_LESSONS` in `packs/safety.ts`, `waitsFor` in `pick.ts`). Without mats nobody can learn to fall, so the class stays in shoes. Ideas of a higher level wait until the coach says the level. A cancelled lesson does not count: it is made up for in the next class. Tests: `tests/curriculum/sport-order.test.ts`, `tests/v6-right-lesson.test.ts`.

Tests: `tests/curriculum/skill-needs-kit.test.ts`, `sport-basic-kit.test.ts`. Newest texts, read by nobody yet: `bd-hands-first`, `gy-month-floor`, `yo-tall-still`.

Not covered: ages 3 to 5 in the five new courses, and 13 and up in gymnastics. Those coaches are told that nothing fits the age.

| Sport | The safer choice we made; a qualified coach should confirm or change it |
|---|---|
| Swimming | **A qualified swimming teacher must read the pool lessons before they are published** (`POOL_LESSONS`, `POOL_GAMES`, `POOL_MONTHS` in `packs/swimming.ts`). Shoulder-depth water only; one adult in the water for every four beginners and a trained person on the side who only watches; what to do when a child panics; about 30 minutes in the water; no deep water, diving or jumping in, underwater swimming or breath holding; no water classes under 6; the support holds for back floats |
| Cricket | Nobody closer than five steps to the batter; only the coach feeds; soft ball only; hard ball, diving and fast bowling from 13; high catches from 9; at most 18 balls in a first bowling lesson, 24 for ages 9 to 12 and 36 above |
| Badminton | Smashes and net kills from 9, jump smash from 13; one racket length back from the net; no hitting down at a person; balloons in one game (latex allergy) |
| Tennis | Soft balls until 13 and which colour for which age; height of the serve toss; overhead serves and volleys from 9; at most 18 serves in a session |
| Basketball | Lay-ups and rebounds from 9; contact and full court from 13; ball sizes and hoop heights by age |
| Football | No heading or slide tackles; goalkeeping on the feet, no diving; ball size by age; shin pads in small games |
| Gymnastics | Beam no higher than the smallest child's shin; low beam and trampoline from 6, with a second adult at the trampoline; no cartwheels, handstands or somersaults; the only bridge is hips up with the shoulders on the mat; log rolls and tucked rocking from 6 |
| Skating | Full kit always; wheels from 6; stopping is taught before the first longer glide (confirm the order); at most four beginners on wheels for each coach; one-foot glides, T-stop and first backward steps from 9 |
| Martial arts | No contact, sparring, throws, chokes, weapons or board breaking; sitting breakfalls from 6 and squat or side breakfalls from 9, on thick mats; the class promise at each bow; the "strong voice" lesson needs a child-safety reader too |
| Yoga | No breath holding or weight on the neck; warrior, triangle and sun flow from 9; one-leg balances from 6 |

### Wording places that are new in V6.4

| Place | Holds | File in `src/library/data/copy` |
|---|---|---|
| `cap.*` | The class sheet: titles, the three steps, hints, failure messages, "We guessed the ...", buttons | `lanes/week.en.json` |
| `b_schedule.*`, `b_review.*`, `build.*` | Time row, clash message, "Same time as ...", Back to your classes | `lanes/week.en.json` |
| `help.*` | Help on "Your coaching page is ready": four groups, each question and its answer | `lanes/help.en.json` |
| `personalise.*`, `library.*`, `profprev.*` | New titles, Profile, Skip, Edit my profile look, Looks good | `lanes/look.en.json`, `app.en.json` |

Which question a typed word leads to is a fixed rule in code; the words of every question and answer are the founders' to edit in Admin (V6-R-41, V6-R-64). They reach `library_copy` through the existing update; no new content table.

### Wording places that are new in V6.5

| Place | Holds | File in `src/library/data/copy` |
|---|---|---|
| `published.*`, `pubshare.*` | The celebration; Share your page: headings, previews, buttons | `lanes/identity.en.json` |
| `page.*` | The publish bar in both states, and every message of 09-V6.5-CHANGES section 4.1 | `lanes/identity.en.json` |
| Three share sentences | WhatsApp, the story picture, Facebook. No "admissions open" unless the coach recorded it (GAP-19); no price, no promise, no child (V6-R-74) | `lanes/identity.en.json` |
| `par_open.*` | "Interested in Coach (name)’s classes?", Parent view and its line | the parent lane's file |
| `profprev.*`, `build.*`, `b_schedule.*` | New title and line; one and many of class, session and batch | `lanes/week.en.json`, `lanes/look.en.json` |

Founders change all of it in Admin; `node scripts/build-copy-seed.mjs` brings new lines there.

**Text size is retired (V6.5, V6-R-72).** The app no longer reads or writes `coach_look.size_id`; the column, its library entries and old values stay, so nothing needs a migration. Its wording leaves the Make it yours screen, not the library.

**Pictures for link previews (V6.5).** Ready-made files, 1200 × 630, under 300 KB, one for each subject and gender from the characters of this library, kept with the library pictures and chosen by `api/coach-head.ts`. Unknown subject, closed page or slow database: the present picture `public/og-coach-page.png`. Never made while a parent waits, never from a private photo.

### Wording places that are new in V6.6

| Place | Holds | Owned by lane |
|---|---|---|
| `shell.*` | Home, Record and its name for a screen reader | D |
| `rec.*` | Record anything: every title, button, message and refusal of the sheet, 03-SCREENS rows V6-SHT-01 to 27 | D |
| `recs.*`, `rec1.*`, `settings.*`, `menu.*` | Recordings, One recording, "The Record button starts with", My teaching | D |
| `rev.*` | Class review, rows V6-SHT-28 to 45 | E |
| `memory.*` | The sentences of 10-V6.6-CHANGES section 4.5: one line for each, with {child}, {skill}, {count}; one and many read correctly | E |
| `chist.*`, `crec.*`, `actm.*`, `teach.*` | Class history, Saved class review, Activity memory, My teaching | E |
| `today.*`, `class.*`, `plan.*`, `roadmap.*`, `student.*`, `feedback.*`, `review.*` | The changed screens | F |
| `share1.*` | A picture for a parent: switch, reasons why not, caption, take back, what the parent sees | G |

Rules for this wording:
- **What leaves the phone is said beside the button** that sends it, and the sentence changes only together with the code (V6-R-79). Founders may change its style in Admin, never its meaning.
- Never in this wording: a score, a percentage, a rank, "mastered", a promise that a screenshot is impossible, "safe for 30 days" (V6-R-83, 10-V6.6-CHANGES sections 4.2 and 5).
- Prototype-only words do not go in: SAMPLE, SAMPLE WORDS, SAMPLE HISTORY, SIMULATED, "Go on with a simulated recording", "No speech service is connected to this prototype".
- Each lane adds its lines to one file of its own in `src/library/data/copy/lanes/`; `node scripts/build-copy-seed.mjs` brings them to Admin.

**How notes name skills and activities.** The course library has no ids for skills or stages, only words. A note keeps the course code and the skill's word as it stood that day, checked against `knownSkills` and compared in small letters. An activity is the course code, the lesson and the place of the stage; one the coach typed is a cleaned form of its name. Its title is kept as it was on the day, so a later change of the course does not rewrite history. When a word in the library changes, older notes keep the older word and count as another skill: change a skill's word only for a real reason. Skills belong to the lesson; none is made up for a stage (V6-GAP-23).

## Technical appendix

| Term | What it is | Why | PM picture |
|---|---|---|---|
| Module with one door | Code others can only use through one entrance | Change the inside without breaking the outside | A shop counter: you ask, staff fetch |
| Release | One numbered copy of all wording | Switch or undo everything at once | A restaurant's menu for the month |
| Delivery network (CDN) | Copies of files kept in many cities | Short trip to the phone | Local warehouses |
| Fingerprinted name | File name built from its content | Phones can keep it for a year safely | A new edition gets a new ISBN |
| Foreign key | The database accepts only ids from a list | Free text is impossible, even for a faulty app | A form with tick boxes and no blank line |
