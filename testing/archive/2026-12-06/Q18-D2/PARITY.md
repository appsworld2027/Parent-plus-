# Screen-by-screen prototype parity (Q29, 6 Dec 2026)

Coach: V4 prototype `docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html` (opened as a local file in headless Chrome, each view reached through its own coverage hook, requirement-id chips hidden) vs the app on preview `605aba0f` at 390x844, signed in as a fresh fictional owner (Q29 Test Academy, 1 class, 3 children). Parent: Aurora `founders/prototypes/Parent_Plus_Aurora.html` vs the Parent app; Parent pairs and the Coach attendance app capture are reused from lane Q22 (`testing/archive/2026-12-06/Q18-D/`, same commit) and combined here. Images: `screenshots/PARITY-<screen>--proto.png`, `--app.png`, `--prototype-vs-app.png` (left prototype, right app). Data differs by design (prototype sample academy vs our 3-child account): only structure, controls and styling are compared. Severity: S2 core job blocked or misleading, S3 feature or flow missing/misplaced, S4 cosmetic.

Cross-cutting visual gaps (every Coach screen): app headings and buttons use Bricolage Grotesque bold; back button glyph renders as "(" and list chevrons as ")" (QA-DEF-2901); top bar has no compass / All coach journeys button (QA-DEF-2902); grouped lists in the prototype are separate cards in the app; avatars are all blue instead of per-letter pastels.

| Screen | Functional gaps | Visual gaps | Severity | Defect |
|---|---|---|---|---|
| Today | No coach name in greeting; no "Timing clash today" and "A kind check-in may help" cards above the fold (appear only with data); extra Families ring, My week form, Spotlight, Parent connections and workspace cards make the page much longer | No compass in top bar; tiles show "No data" text; button typeface | S4 | QA-DEF-2902, QA-DEF-2901 |
| Schedule | Same sections (day strip, Weekly rhythm, day list, Add a class / Repeating schedule / Holidays); no "Missing attendance" section; per-class actions shown as four extra buttons (Attendance, Edit, Remind, Cancel) instead of a tappable row | Day chips read "Sun, 6 Dec" with comma; rows not grouped | S4 | none |
| Post | Prototype skills chips, milestone and try-at-home fields missing; app adds "Observation draft" card, Speak feedback and Selected students; subtitle differs (V4 line appears lower on the page) | Layout longer, chips bold | S3 | QA-DEF-508 (Q11, layout part) |
| Students | Same search, batch chips, list and Add; no fee-overdue pills in rows; no per-child attendance % | Eyebrow "THE PEOPLE BEHIND YOUR TEACHING" not in prototype; cards not grouped; avatars all blue; chevron ")" | S4 | QA-DEF-2901 |
| Fees | Month chips Nov/Dec/Jan instead of ending at current month (Oct/Nov/Dec); extra Create monthly invoices / Fee plan / Reconciliation / Refresh fees buttons | Chip typeface | S3 | QA-DEF-507 |
| Menu | Families and Workshops added above "New in v3"; "Not built yet" pills on All coach journeys, Waitlist and seats, Activity history; V4 "New in v4" block (Families connected, Children’s stories, Speak feedback, All journeys and scenarios) missing | Same list styling | S3 | QA-DEF-2208 (Q22) |
| Sign in | Equivalent fields and actions; app adds Coach/Parent toggle and "Explore interface preview" | Card frame and eyebrow | S4 | none |
| Sign up | Equivalent; password hint shown as helper line | Card frame | S4 | none |
| Forgot password | Equivalent; copy "Never share it with your coding partner." | Card frame | S4 | QA-DEF-2207 (Q22) |
| Settings and account | Prototype academy name, time zone, reminders, quiet hours, data export, account deletion, change password, report a problem not on this screen; app shows Coach/Parent switch, Settings, Sign out and Holidays only | Different structure | S3 | QA-DEF-2906 |
| Reports | Only an Attendance report for one month; Enrolment, Collection and Communication tabs and the per-record list are missing | Text-only card | S3 | QA-DEF-2905 |
| My Teaching Path | Menu item opens Students instead of the path list per batch | n/a (wrong screen) | S3 | QA-DEF-2208 (Q22) |
| Trials | Empty state only ("No requests yet"); no status tabs (Requested/Proposed/Accepted), Add a request or Your listing | Single card | S4 | none (data-dependent) |
| Staff and roles | Admin/coach and assistant invite forms present; no list of members with status pills (empty academy); "Recent actions" missing | Form-first layout | S4 | none |
| Families | Equivalent ring, per-batch % and not-connected list with Invite | Rows as separate cards | S4 | none |
| All coach journeys | "Not built yet" placeholder; prototype has 15 coach stages with steps | Placeholder card | S3 | QA-DEF-2208 (Q22) |
| Child cards | Menu item opens Students (spinner) instead of the monthly child cards list | n/a (wrong screen) | S3 | QA-DEF-2208 (Q22) |
| My Class Page | Preview as a parent present; editing "About your classes", show-open-seats and page preview missing; "Loading your coach page…" then gated by profile | Different structure | S3 | none (gated by profile check) |
| Waitlist and seats | "Not built yet" placeholder; prototype shows seats per batch and waiting families | Placeholder | S3 | QA-DEF-2208 (Q22) |
| My Week | Own slot form present; prototype day-grouped timeline with travel and clash warnings missing (only one line per class) | Form-first layout | S4 | none |
| Packs, terms, camps | Menu item opens Fees instead of the packs records and "Add a record" form | n/a (wrong screen) | S3 | QA-DEF-2208 (Q22) |
| Quick start | Menu item opens Today (quick-start card hidden once a class exists); prototype has its own "Start with one class" form with type and day/time | n/a | S4 | QA-DEF-2208 (Q22) |
| Messages and announcements | Announce-to-batch present; prototype thread list per family ("Manu (Ria’s papa)") missing (no messages yet), Follow-up queue chip missing | Card layout | S4 | none |
| Updates | Menu item opens Post update instead of the drafts/published/failed list | n/a (wrong screen) | S3 | QA-DEF-2208 (Q22) |
| Batches | Menu item opens Students instead of the batch list with Create batch | n/a (wrong screen) | S3 | QA-DEF-2208 (Q22) |
| Profile and verification | Fields differ: app has full name, phone, about, sports, years; prototype has type, service area, subjects, ages, delivery, qualifications and a verification status pill | Form card | S4 | none |
| Listing | App asks "Get verified first" with Go to Profile; prototype shows the listing form and preview | Gate card | S4 | none (gated by design) |
| Support and safety | Prototype case list (CASE-104) and "Open a case" missing; app shows diagnostic report and developer "Development checks" buttons and "coding partner" copy | Different content | S3 | QA-DEF-2907 |
| Activity history | "Not built yet"; prototype lists session changes and a privacy note | Placeholder | S4 | QA-DEF-2208 (Q22) |
| Speak feedback | Today "Speak feedback" opens Post with Speak disabled until a batch is chosen; prototype has a dedicated screen with batch chips, Start recording, Type instead and samples | Different screen | S3 | none (recorded here) |
| I cannot teach today | Inline card on Today with "Cancel today’s classes"; equivalent action, no per-class list | Inline card | S4 | none |
| Follow-ups | Inline section on Today with add form; prototype queue items with outcome chips (Open record, Paid, Parent replied, No longer needed) appear only with data | Inline section | S4 | none |
| Class attendance | Equivalent: Mark all present, per-child present/late/absent/excused, Save; app lacks "Not marked" pills | Chip typeface | S4 | none |
| Children’s stories | No app screen (prototype-only demo view) | n/a | S4 | none (prototype demo) |
| Parent Home | Greeting, child chips, Next plan card, This week tiles, day strip present; prototype countdown timer, "Today · 2 to go" agenda and coach items need data | Close match | S4 | none |
| Parent Week | Prototype ring chart, This week/Moments/Coach notes tabs, Then & now and Missed a class missing; app shows plans and memories lists only | Much simpler | S3 | none (Q22 remark) |
| Parent Together | Prototype streak/activities counters and big activity card missing; app lists three idea cards | Simpler cards | S4 | none |
| Parent Explore | Prototype tiles (Classes near you, Pick & drop, Schools, Health) and "On radar" missing; app shows family tools buttons and Connected coaches | Button list | S3 | none (Q22 remark) |
| Parent child view | Matches Home for the selected child; prototype per-child agenda needs data | Close match | S4 | none |
| Parent log moment | Prototype sheet "Add a moment or log" with Photo/Video/Voice/Gallery and log chips; app sheet is a text form (moment, date, minutes) | Different sheet | S3 | none (Q22 remark) |
