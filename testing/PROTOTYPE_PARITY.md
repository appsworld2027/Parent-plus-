# Prototype parity: Coach Plus and Parent (Q5, cross-cutting QA)

**Build under test:** `MM/development` @ `caf329270f25c77017a1aaefa5944aa64fba4038`, run locally in Chromium through the in-browser fixture transport (fictional data, no backend writes). The hosted Vercel preview could not be reached from this sandbox; the same spec (`e2e/qa-hosted/cross-cutting.spec.ts`) runs against the preview in `qa-hosted-headless.yml` once this PR lands.
**Baselines:** Coach: `docs/product/coach-plus-pm-pack/prototype/coach-plus-prototype-v4.html` (v3 where v4 is silent). Parent: `founders/prototypes/Parent_Plus_Aurora.html`.
**Method:** each app screen captured at 390x844 next to the prototype view reached through its bottom nav. Side-by-side images: `testing/qa-x5/screenshots/QA-X5-PARITY--<screen>-prototype-vs-app.png`.
**Limit:** app screens show fixture data (1 child, 1 batch), the prototype shows sample data (18 children). Differences that come only from data volume are not counted. Screens behind deeper journeys (Menu, Settings, Trials, Staff, Reports, Path, Parent Week/Together) were not compared in this run (NOT RUN).

Severity: S1 blocks a journey · S2 major gap · S3 visible gap or wrong copy · S4 cosmetic.

| Screen | Functional gaps | Visual gaps | Severity | Defect |
|---|---|---|---|---|
| All Coach and Parent tabs | none | A floating "⚡" button sits on top of the first bottom tab ("Today" / Parent "Home"), covering its label in every 390x844 capture (Coach and Parent). Not in either prototype. | S3 | QA-DEF-505 |
| Coach Schedule, Students, Fees, Post | A "My week · Loading your week…" card renders above the page title on every tab except Today; with fixture data it never leaves the loading state. Not in the prototype. | Pushes the page title below the fold on 360x640. Extra back chevron in the header on these tabs (prototype has none). | S3 | QA-DEF-506 |
| Coach Today | Prototype shows Next class banner, "Run one-minute class", Timing clash and Kind check-in cards. App shows tiles + Speak your feedback; families block reads "Families could not load" under the fixture (fixture gap, triaged as test/data, not product). Greeting has no coach name ("Good evening" vs "Good evening, Meera"). | Tile set matches (Fees collected / Attendance / Children updated). | S3 (greeting); rest QUESTION pending hosted run with seeded data | - |
| Coach Schedule | Day strip, Weekly rhythm and per-day class list match. Prototype "Missing attendance" section and bottom chips (Add a class · Repeating schedule · Holidays) not seen in app view at 390x844 (fixture has no missed class; chips not located). | Class card expands into stacked full-width action buttons vs prototype's compact row with status pill. | S4 / QUESTION | - |
| Coach Students | Search, batch filter chips, Archived filter, row with attendance line match. | Extra eyebrow "THE PEOPLE BEHIND YOUR TEACHING" and an "Add a student" button not in prototype. | S4 | - |
| Coach Fees | Month chips show next month (Nov · **Dec** · Jan) where the prototype shows two past months and the current one (Oct · Nov · Dec). Totals, overdue follow-up button and status filters match. | Matches. | S3 | QA-DEF-507 |
| Coach Post | Prototype is one form: batch, audience, reusable snippets, "What happened today", skills chips, milestone, try-at-home. App wraps it in an "Observation draft" card led by "Speak feedback" (disabled until a batch is chosen); snippets/skills not visible before batch choice. Subtitle copy differs: app "…Feedback is sent by WhatsApp." vs prototype "Nothing reaches a parent until you review the audience and publish." | Different layout order. | S3 | QA-DEF-508 |
| Coach sign-in / signup | Match the v4 welcome flow fields; keyboard order is logical (Email → Password → Show → Sign in → Create account → Forgot). | Matches. | none | - |
| Parent Home (Aurora) | Child chip, This week (Together / Classes / Moments), 7-day strip, Coming up match. Prototype "Next · Tomorrow" countdown card and "Today · 1 to go" timeline replaced by "Make a little time together" plan card and "Coming up". Prototype header bell + shield icons replaced by a single Refresh icon. At 1280x800 a parent **cannot add a first child**: the "Save child" button sits below the viewport and the dialog does not scroll. | Gradient, typography, tab bar match closely. | **S2** (1280x800) · S3 (rest) | QA-DEF-502 |
| Parent Explore | Reached at 360-768; not reachable at 1280x800 (same cause as QA-DEF-502). | Not compared in detail. | S2 | QA-DEF-502 |

Evidence: `testing/qa-x5/findings/*.json` (one per screen × size: load time, axe violations, overflow, unlabeled controls, small targets), `testing/qa-x5/screenshots/`.

## Q11 re-check (5 Dec 2026, hosted preview 48a0139b)
App captures at 390x844: `testing/2026-12-05/Q11-cross-cutting/q11/Q11-PAR-01--app-*.png`; prototype openings `Q11-PAR-01--proto-coach-v4.png`, `Q11-PAR-01--proto-parent-aurora.png`.

| Screen | Functional gaps | Visual gaps | Severity | Defect |
|---|---|---|---|---|
| All Coach tabs | Bottom nav now matches v4 (Today · Schedule · + Post · Students · Fees); ⚡ button gone | v4 header has bell + compass + menu; app has bell + menu (no compass/journeys) | S4 | QA-DEF-505 closed by re-check |
| All Coach tabs | Duplicate "My week · Loading your week…" card still present (also on Today) | Pushes content down | S2 (CI) | QA-DEF-201/506 |
| Coach header after sign-in | "Signed in" toast lingers over header | covers bell/menu row | S4 | QA-DEF-1102 |
| Coach Fees | Month chips still Nov · Dec · Jan | - | S3 | QA-DEF-507 |
| Coach Post | v4 copy "Nothing reaches a parent until you review…" now present; layout still wrapped in "Observation draft" | order differs | S3 | QA-DEF-508 |
| Parent Home / Explore | Tabs Home · Week · + · Together · Explore match Aurora; at 1280x800 first child still cannot be saved | - | S2 | QA-DEF-502 |

## Q17 re-check (6 Dec 2026, preview cdj7uzp24 @ 4ad87d4e, real parentplus-dev sign-up)
Method: v4 prototype and Aurora opened locally in headless Chrome (views reached through the prototype's own coverage links and bottom nav); app screens captured at 390x844 after real sign-up with fictional accounts (one class, three children). Side-by-side images: `testing/2026-12-06/Q17-crosscut/screenshots/Q17-PAR-<screen>--prototype-vs-app.png`; single captures `Q17-PAR-<screen>--proto-v4.png` / `--proto-aurora.png` and `Q17-<screen>--390x844.png`. Differences caused only by data volume (prototype has 18 children) are not counted.

| Screen | Prototype screenshot | App screenshot | Functional gaps | Visual gaps | Severity |
|---|---|---|---|---|---|
| Coach sign-in | Q17-PAR-coach-signin--proto-v4.png | Q17-coach-signin--390x844.png | Enter in password does not submit (QA-DEF-1704) | Extra "Sign up as a Coach/Parent" pills and "Explore interface preview" | S3 |
| Coach sign-up | Q17-PAR-coach-signup--proto-v4.png | Q17-coach-signup--390x844.png | none | v4 labels password "(at least 15 characters)"; app has no rule text on Coach | S4 |
| Coach forgot password | Q17-PAR-coach-forgot--proto-v4.png | Q17-coach-forgot--390x844.png | none | Body copy "coding partner" (QA-DEF-1710) | S3 |
| Coach onboarding | Q17-PAR-coach-onboarding--proto-v4.png | Q17-coach-onboarding--390x844.png | none | Matches; extra Coach/Parent space switch | S4 |
| Coach Today | Q17-PAR-coach-today--proto-v4.png | Q17-coach-today--390x844.png | Greeting without coach name; Timing clash / Kind check-in cards not shown (no such data) | No compass in top bar (QA-DEF-1709); hero, tiles, Run one-minute class, Speak feedback match | S3 |
| Coach Schedule | Q17-PAR-coach-schedule--proto-v4.png | Q17-coach-schedule--390x844.png | Day strip, weekly rhythm, Add a class · Repeating schedule · Holidays chips now present | Stacked full-width action buttons; "Remind families…" overflows (QA-DEF-1703) | S3 |
| Coach Post | Q17-PAR-coach-post--proto-v4.png | Q17-coach-post--390x844.png | Draft card leads; snippets and skills below; Speak feedback disabled until batch | Different order and subtitle (QA-DEF-508) | S3 |
| Coach Students | Q17-PAR-coach-students--proto-v4.png | Q17-coach-students--390x844.png | Separate Search button | Extra eyebrow, chevrons as ")" (QA-DEF-1708) | S4 |
| Coach Fees | Q17-PAR-coach-fees--proto-v4.png | Q17-coach-fees--390x844.png | Months Nov·Dec·Jan (QA-DEF-507) | Matches otherwise | S3 |
| Coach class attendance | Q17-PAR-coach-class--proto-v4.png | Q17-coach-class--390x844.png | v4 one flow (attendance, topics, children); app attendance then "Write feedback for this class" | Marks as chips per child match | S4 |
| Coach Menu | Q17-PAR-coach-menu--proto-v4.png | Q17-coach-menu--390x844.png | Three "Not built yet" rows (All coach journeys, Waitlist, Activity history); Families and Workshops rows above "New in v3" | Chevrons as ")"; ☰ named "Open support and diagnostics" (QA-DEF-1709) | S3 |
| Coach Families | Q17-PAR-coach-families--proto-v4.png | Q17-coach-families--390x844.png | none | Matches | none |
| Coach Reports | Q17-PAR-coach-reports--proto-v4.png | Q17-coach-reports--390x844.png | Attendance only; no Enrolment / Collection switch; only "Previous" month | Different layout | S3 |
| Coach Settings | Q17-PAR-coach-settings--proto-v4.png | Q17-coach-settings--390x844.png | Holidays inside Settings | Minor | S4 |
| Coach Teaching Path | Q17-PAR-coach-path--proto-v4.png | Q17-coach-path--390x844.png | none seen (empty path) | Matches heading and copy | none |
| Coach Trials | Q17-PAR-coach-trials--proto-v4.png | Q17-coach-trials--390x844.png | Empty card only; v4 shows request cards and statuses (no data here) | Data-only difference | QUESTION |
| Parent Home (Aurora) | Q17-PAR-parent-home--proto-aurora.png | Q17-parent-home--390x844.png | Next countdown card and Today timeline replaced; bell + shield replaced by Refresh; first-run form flashes for 0.6 s (QA-DEF-1707); at 1280x800 Save child unreachable (QA-DEF-502) | Gradient, chips, This week tiles, 7-day strip match | S2 (1280) · S3 |
| Parent Week | Q17-PAR-parent-week--proto-aurora.png | Q17-parent-week--390x844.png | Plans and memories lists instead of time rings | Header matches | S3 |
| Parent Together | Q17-PAR-parent-together--proto-aurora.png | Q17-parent-together--390x844.png | none | Matches | none |
| Parent Explore | Q17-PAR-parent-explore--proto-aurora.png | Q17-parent-explore--390x844.png | none | Matches | none |
| All screens at 1280x800 | - | Q17-RESP-1280--coach-after-background-scroll.png | Bottom bar below the fold (QA-DEF-1701) | Phone frame taller than the window | S3 |

Changes since Q11: QA-DEF-505 still gone; QA-DEF-1102 fixed; QA-DEF-201/506 not seen on the real backend; QA-DEF-507, 508, 502 still reproduce.
