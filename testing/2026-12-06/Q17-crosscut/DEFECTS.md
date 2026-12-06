# Q17 cross-cutting defects (6 Dec 2026)

**Build:** `MM/development` @ `4ad87d4e`, Vercel preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` (https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app, githubCommitSha verified with the Vercel connector), backend `parentplus-dev`, real sign-up with fictional `@example.test` accounts, headless Chrome (`/usr/bin/google-chrome`).
Severity: S1 blocks a journey · S2 major gap · S3 visible gap, wrong copy or an accessibility failure with a workaround · S4 cosmetic.
Screenshots are in `screenshots/`, measurements in `evidence/`, the scripts that produced them in `scripts/`.

## New defects

| ID | Sev | Summary | Suspected file |
|---|---|---|---|
| QA-DEF-1701 | S3 | At 1280x800 (and at 200% zoom, 640x400) the Coach and Parent bottom navigation sits below the fold (tabs end at y 882 Coach / 897 Parent in an 800 px window). Scrolling over the app only scrolls the inner list; the bar is reached only by scrolling the dark page background. Same fixed-height phone frame as QA-DEF-502. | web shell frame height (app root layout for web, e.g. `src/ui/` phone frame / `App.tsx`) |
| QA-DEF-1702 | S3 a11y | Parent "Choose their colour" options are `role=radio` without `aria-checked` (axe aria-required-attr, critical, 6 nodes) in the Add child and Edit child sheets. The child sheet dialog also has no accessible name. | `src/parent/ParentApp.tsx` |
| QA-DEF-1703 | S3 | Coach Schedule: the class action "Remind families about <class> at <time>" is wider than its card and the screen (right edge 415 px in a 360 or 390 px window, also at 200% zoom); the label is cut off ("…at 17:3"). "Attendance for …" also overflows at 360 px. | `src/classes/ClassesScreen.tsx` |
| QA-DEF-1704 | S3 a11y | Pressing Enter in the password field does not sign in (Coach and Parent): 0 requests to `/auth/v1/token`; keyboard users must Tab to "Sign in". | `src/auth/AuthGate.tsx` (field has no `onSubmitEditing`) |
| QA-DEF-1705 | S4 | Coach Today, adding a follow-up while offline shows "Could not save the follow-up. You may have 200 open already." The real cause is the lost connection (the offline banner is shown above). Recovery after reconnect works, no duplicate. | `src/followups/rules.ts` |
| QA-DEF-1706 | S3 | Parent app has no offline feedback: Refresh family records while offline shows no message and no banner (Coach shows "You are offline…"). Data stays visible; refresh after reconnect works. | `src/parent/ParentApp.tsx` |
| QA-DEF-1707 | S4 | An existing parent sees the first-run form "Your family, your space / Create my family workspace" for about 0.5-0.6 s on every sign-in before Home loads (button disabled, 3 of 3 runs). Longer on slow networks. | `src/parent/ParentApp.tsx` |
| QA-DEF-1708 | S4 | The back chevron "‹" and row chevrons "›" are drawn with the Bricolage font and look like "(" and ")" in the Coach top bar, Menu and Students rows. | `src/ui/CoachTopBar.tsx`, list row component |
| QA-DEF-1709 | S3 a11y | The ☰ button is named "Open support and diagnostics" but opens the whole Menu (v4: "Menu"); the v4 compass button "All coach journeys" is missing from the top bar. | `src/ui/CoachTopBar.tsx` |
| QA-DEF-1710 | S3 content | Forgot-password screen (Coach and Parent) says "Your password stays private. Never share it with your coding partner." | `src/auth/AuthGate.tsx` line with `coding partner` |

### Steps, expected and actual

**QA-DEF-1701.** Steps: open the preview at 1280x800, sign in as a coach (or parent), look at the bottom of the window, scroll with the mouse over the app. Expected: the bottom tabs are visible without scrolling the page, as at 390x844. Actual: tabs are 82-97 px below the window; the wheel over the app scrolls only the content; the tabs appear only after scrolling the page background. Evidence: `evidence/QA-DEF-1701.json`, `screenshots/Q17-coach-today--1280x800.png`, `screenshots/Q17-RESP-1280--coach-after-background-scroll.png`.

**QA-DEF-1702.** Steps: Parent app, Home, "+ Add child". Expected: each colour option exposes its checked state. Actual: axe aria-required-attr (critical) on `Child colour sun/rose/sky/mint/grape/tang`. Evidence: `evidence/audit.json` (screen parent-add-child), `screenshots/Q17-parent-add-child--390x844.png`.

**QA-DEF-1703.** Steps: coach with one class today, Schedule tab at 360x640 or 390x844. Expected: every action fits its card. Actual: "Remind families about QA-q17 Maths Grade 5 at 17:30" spans 33-415 px; label clipped. Evidence: `screenshots/QA-DEF-1703--schedule-360x640.png`, `screenshots/QA-DEF-1703--schedule-390x844.png`, `screenshots/Q17-zoom200-coach-schedule--640x400.png`, `evidence/coach2.json`.

**QA-DEF-1704.** Steps: sign-in screen, type email, Tab, type password, press Enter. Expected: sign-in starts (standard form behaviour, and the v4 welcome form is a real form). Actual: nothing happens, no auth request. Evidence: `screenshots/QA-DEF-1704--coach-enter-in-password.png`, `screenshots/QA-DEF-1704--parent-enter-in-password.png`, `evidence/keyboard.json` (`coachEnterSubmits:false`, `parentEnterSubmits:false`).

**QA-DEF-1705.** Steps: Today, type a follow-up title, go offline, tap Add follow-up. Expected: "You are offline. Nothing was saved." (v4 wording "You are offline. Nothing was changed or sent."). Actual: "Could not save the follow-up. You may have 200 open already." Evidence: `screenshots/Q17-PERF-03--coach-followup-offline.png`, `evidence/offline.json`.

**QA-DEF-1706.** Steps: Parent Home, go offline, tap Refresh. Expected: offline banner or "Could not refresh". Actual: no feedback. Evidence: `screenshots/Q17-PERF-04--parent-refresh-offline.png`, `evidence/offline.json`.

**QA-DEF-1707.** Steps: sign in as a parent who already has a family and a child. Expected: a loading state until the family is known. Actual: the create-family form shows for about 0.6 s. Evidence: `screenshots/QA-DEF-1707--parent-setup-form-flash.png`, `evidence/QA-DEF-1707.json`.

**QA-DEF-1708.** Steps: open Schedule or Menu. Expected: chevron icons as in v4. Actual: glyphs look like brackets. Evidence: `screenshots/Q17-PAR-coach-menu--prototype-vs-app.png`.

**QA-DEF-1709.** Steps: inspect the top bar with a screen reader or axe. Expected: "Menu" (v4 `aria-label="Menu"`) and a compass "All coach journeys" button. Actual: "Open support and diagnostics", no compass. Evidence: `screenshots/Q17-PAR-coach-today--prototype-vs-app.png`, `evidence/audit.json`.

**QA-DEF-1710.** Steps: sign-in, Forgot password?. Expected: recovery explanation. Actual: "Never share it with your coding partner." Evidence: `screenshots/QA-DEF-1710--parent-forgot-copy.png`.

## Re-checks of open defects

| ID | Result on 4ad87d4e | Evidence |
|---|---|---|
| QA-DEF-1101 (single JS bundle, slow first load) | **Reproduces.** One `index-0b32a339….js` of 1.77 MB raw / 472 KB transferred plus a 250 KB font; sign-in usable after 0.70 s normal, 4.9 s fast 3G (1.6 Mbps, 150 ms), 16.5 s at 400 kbps / 400 ms. | `evidence/perf.json`, `screenshots/Q17-PERF-01--coach-slow.png` |
| QA-DEF-1102 ("Signed in" toast over the header) | **Fixed.** The toast now sits above the header and pushes it down; the menu button is not covered at 1 s and the toast is gone by 6 s. | `screenshots/QA-DEF-1102--coach-1s-after-signin.png`, `evidence/keyboard.json` (`toast1102`) |
| QA-DEF-503 (Parent tablist holds a non-tab button) | **Reproduces.** axe aria-required-children (critical), 2 nodes on every signed-in Parent screen at every size. | `evidence/audit.json` |
| QA-DEF-504 (label-content-name-mismatch) | **Reproduces.** Coach Today 3-6, Schedule 1, Students 2-3, Menu 8-11, Families 3, Teaching Path 2-3, Parent Home 4, Week/Together/Explore 3, Add child 2. | `evidence/audit.json` |
| QA-DEF-505 (⚡ button over the first tab) | **No longer reproduces.** No ⚡ control on any Coach or Parent screen at any size. | `evidence/audit.json` (control lists), `screenshots/Q17-coach-today--390x844.png` |
| QA-DEF-507 (Fees months Nov · Dec · Jan) | **Reproduces.** Chips Nov · Dec · Jan with Dec selected on 6 Dec; v4 Oct · Nov · Dec. | `evidence/texts.json`, `screenshots/Q17-PAR-coach-fees--prototype-vs-app.png` |
| QA-DEF-508 (Post layout vs v4) | **Reproduces (layout).** Still wrapped in "Observation draft"; top subtitle is "Write feedback… never sent by WhatsApp"; the v4 sentence appears lower on the page. | `screenshots/Q17-PAR-coach-post--prototype-vs-app.png`, `evidence/texts.json` |
| QA-DEF-509 (targets under 24 px) | **Partly fixed.** Coach: 0 small targets on every screen. Parent still: Home 4 (See week 61x15, Add 21x15 x2, Refresh 42x15), Week 2, sheets 5 (Close 30x15, Dismiss 324x15). | `evidence/audit.json` |
| QA-DEF-502 (Parent 1280x800 Save child off-screen) | **Reproduces** (not in the list, re-checked because it is the same root as 1701). Save child at y 847-893 in an 800 px window; Playwright click fails "element is outside of the viewport"; child not saved. | `evidence/QA-DEF-502.json`, `screenshots/QA-DEF-502--1280x800-add-child-open.png` |
| QA-DEF-201/506 (My week stuck loading, duplicate) | Seen in passing: **does not reproduce on the real backend.** One "My week" card, loaded within 13 s ("No classes this week" / class list). | `evidence/texts.json` |
