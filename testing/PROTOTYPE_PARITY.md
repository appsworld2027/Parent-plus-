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
