# Q22 Lane D1 defects (6 Dec 2026)

Target `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`, backend parentplus-dev, headless Chrome. Real run-scoped accounts `qa-q22-r*-coach/parent@example.test`, fictional data. Pinned tests: `e2e/qa-hosted/q22-cross-cutting.spec.ts` (fixture transport, test.fail with the id; control run with `Q22_NOFAIL=1` showed each pinned test fails for the stated reason). Suspected files are QA reading only; no product code changed.

| ID | Sev | Summary | Pinned |
|---|---|---|---|
| QA-DEF-2201 | S3 | Fresh coach sign-up intermittently lands on "Let’s reconnect" | no (intermittent, real backend) |
| QA-DEF-2202 | S3 | ☰ Menu button is announced "Open support and diagnostics" | yes |
| QA-DEF-2203 | S3 | Space does not activate tabs or radios (Enter only) | yes |
| QA-DEF-2204 | S4 | Offline save error blames "200 open already" | no (needs real network drop) |
| QA-DEF-2205 | S3 | role=radio without aria-checked (Staff role, Parent child colour) | yes (skips under fixture: no staff form) |
| QA-DEF-2206 | S3 | Enter in Password does not sign in | yes |
| QA-DEF-2207 | S3 | Forgot-password copy "Never share it with your coding partner." | yes |
| QA-DEF-2208 | S3 | Menu items land on the wrong screen | yes (My Teaching Path) |
| QA-DEF-2209 | S3 | 200% zoom: header truncated, bottom tab labels overlap | yes |
| QA-DEF-2210 | S3 | Focus lost to page root after confirm/save | no (needs real save) |
| QA-DEF-2211 | S4 | Payment-method chips expose selection only as text | no |
| QA-DEF-2212 | S3 | Parent setup clears text typed in the first second | no (real backend timing) |

## QA-DEF-2201 (S3) Fresh coach sign-up intermittently shows "Let’s reconnect"
- Steps: /coach/signup, new email `qa-q22-r2-coach@example.test`, 15+ char password twice, Create account.
- Expected (v4 1.1-F4): onboarding "Your academy, your way."
- Actual: 1 of 4 sign-ups (r2) showed "Let’s reconnect. Your workspace could not be loaded… Reference: PP-R2NDZS-1"; the `academies?owner_id=eq.` request was `net::ERR_ABORTED`. Signing in again reached onboarding. r3, r4, r5 went straight to onboarding.
- Evidence: screenshots/QA-DEF-2201--coach-signup-r2.png, QA-DEF-2201--coach-signup-r3.png (good run).
- Suspected: sign-up → session hand-off in `src/auth/*` / academy load in the workspace loader (aborted request treated as failure).

## QA-DEF-2202 (S3) Menu button accessible name is wrong
- Steps: sign in as coach, inspect the ☰ button in the header.
- Expected: v4 `aria-label="Menu"`; WCAG 4.1.2 / 2.4.6.
- Actual: name "Open support and diagnostics"; it opens the Menu list (Families … Activity history).
- Evidence: screenshots/Q22-coach-menu--390x844.png. Suspected: coach top bar component (`src/coach/*TopBar*` / shell header).

## QA-DEF-2203 (S3) Space does not activate tabs and radios
- Steps: focus the Fees bottom tab, press Space; focus an attendance radio, press Space; Parent: focus "Parent Explore", press Space.
- Expected: ARIA tab/radio pattern, WCAG 2.1.1: Space (and Enter) activates.
- Actual: nothing happens (aria-selected/aria-checked stay false). Enter works.
- Evidence: kb runs in RUN_LOG; screenshots/Q22-KBJ-04-attendance-saved.png. Suspected: React Native Web Pressable used as tab/radio without a Space key handler.

## QA-DEF-2204 (S4) Offline save error message is misleading
- Steps: Today, type a follow-up title, go offline (DevTools offline), Add follow-up.
- Expected (v4 `online()`): "You are offline. Nothing was changed or sent."
- Actual: offline banner plus "Could not save the follow-up. You may have 200 open already." Data handling is correct (nothing saved, text kept, one item after reconnect, no duplicate on double tap).
- Evidence: screenshots/Q22-OFFLINE-01--offline-during-save.png, --back-online.png, --after-reload.png, Q22-OFFLINE-02--double-tap.png.

## QA-DEF-2205 (S3) Radios without aria-checked
- Steps: Menu → Staff and roles (Role Admin / Role Coach); Parent → Add a child (Child colour sun/rose/sky…).
- Expected: WCAG 4.1.2; axe aria-required-attr passes.
- Actual: axe critical, 2 nodes (Staff), 6 nodes (Add child colour). Screen readers cannot tell which role/colour is chosen.
- Evidence: screenshots/QA-DEF-2205--staff.png, QA-DEF-2205--parent-add-child.png.

## QA-DEF-2206 (S3) Enter in the password field does not submit sign-in
- Steps: sign-in, type email, Tab, type password, Enter.
- Expected: v4 prototype submits the primary action on Enter in an input.
- Actual: nothing for 15 s; focusing "Sign in" and pressing Enter signs in.
- Evidence: screenshots/QA-DEF-2206--enter-in-password.png.

## QA-DEF-2207 (S3) Developer wording on Forgot password
- Steps: sign-in → Forgot password? (Coach and Parent).
- Expected: v4 "Forgot password?" with plain recovery copy.
- Actual: "Let’s get you back in. Your password stays private. Never share it with your coding partner."
- Evidence: screenshots/Q22-coach-forgot-password--390x844.png.

## QA-DEF-2208 (S3) Menu items open the wrong screen
- Steps: ☰ → My Teaching Path; ☰ → Child cards; ☰ → Updates; Today → Speak feedback.
- Expected (v4): `paths`, `cards`, `updates`, `speak` views.
- Actual: My Teaching Path and Child cards open Students; Updates and Speak feedback open Post update. (The teaching-path editor exists inside a batch page.)
- Evidence: screenshots/PARITY-path--app.png, PARITY-cards--app.png, PARITY-updates--app.png, PARITY-speak--app.png (each next to its `--proto.png`).

## QA-DEF-2209 (S3) Content clipped/overlapping at 200% zoom
- Steps: 390 phone at 200% (195x422 CSS px, DPR 2), sign in to Coach and Parent.
- Expected: WCAG 1.4.4 / 1.4.10, pack rows "No clipped or overlapping content".
- Actual: Coach header shows "C" for "Coach Plus" and truncated academy; bottom tab labels overlap ("Today"/"Schedule", "Students" cut); Parent tab labels overlap the + button ("Home"/"Week", "Together"/"Explore"); Fees "Create monthly invoices" off-screen right. Sign-in, sign-up and forgot screens are fine.
- Evidence: screenshots/Q22-coach-today--195x422.png, Q22-coach-menu--195x422.png, Q22-coach-fees--195x422.png, Q22-parent-parent-home--195x422.png.

## QA-DEF-2210 (S3) Focus lost after confirm/save
- Steps (keyboard only): Fees → Create monthly invoices → Create these invoices → Confirm fee save; Record fee → Review → Confirm fee save; Parent Add child → Save child; Log a family moment → Save family record.
- Expected: WCAG 2.4.3, pack "dialogs trap and return focus".
- Actual: dialogs take focus correctly, but after confirming/saving `document.activeElement` is the page root (next Tab restarts at the top). Escape/Close on Parent sheets do return focus to the opener.
- Evidence: screenshots/Q22-KBJ-07-invoices-created.png, Q22-KBJ-10-fee-recorded.png, Q22-KBJ-14-parent-child-saved.png, Q22-KBJ-15-parent-moment-saved.png.

## QA-DEF-2211 (S4) Payment method selection not exposed as state
- Steps: Fees → Record fee for <child>; inspect CASH/BANK/UPI/OTHER.
- Expected: radio group with aria-checked (or aria-pressed).
- Actual: role=button, selection only as text "CASH · selected".
- Evidence: screenshots/Q22-KBJ-09-fee-error.png.

## QA-DEF-2212 (S3) Parent first-run setup clears early typing
- Steps: sign in as a new parent; as soon as "Your parent name" appears, type a name.
- Expected: typed text stays.
- Actual: value is "" 3 s later when typed at 0 s; kept when typed after 1 s or 3 s. Create my family workspace stays disabled without saying why.
- Evidence: screenshots/QA-DEF-2212--parent-name-cleared.png.

## Re-checks of earlier defects (605aba0f)
| ID | Result | Evidence |
|---|---|---|
| QA-DEF-502 | **Still reproduces**: Save child at y=847 in a 1280x800 window; click times out | QA-DEF-502--1280x800-add-child.png |
| QA-DEF-503 | **Still reproduces**: aria-required-children critical, 2 nodes, every signed-in Parent screen | Q22-parent-parent-home--390x844.png |
| QA-DEF-504 | **Still reproduces**: Coach Today 5, Schedule 1, Students 3, Menu 11, Support 1; Parent 3-5 per screen | sweep axe |
| QA-DEF-505 | **No longer reproduces** (no ⚡ button on Today) | Q22-coach-today--390x844.png |
| QA-DEF-509 | **Fixed on Coach** (0 targets <24 px on all Coach screens); **still on Parent** (Add 21x15 x2, See week 61x15, Refresh 42x15, Close 30x15) | Q22-parent-parent-home--390x844.png |
| QA-DEF-601 | **Still reproduces**: empty child name also shows "Retry family connection" | Q22-KBJ-13-parent-child-empty-error.png |
| QA-DEF-1101 | **Still reproduces**: one JS bundle 1,773,892 B decoded / 484,045 B transfer; sign-in usable 16.8 s at 400 kbps/400 ms, 6.7 s Fast 3G, 0.6 s normal | Q22-PERF-*.png, RUN_LOG |
| QA-DEF-1102 | **No longer reproduces as filed**: "Signed in" toast covers the header for ~1-3 s then auto-dismisses (<4 s) at 390 and 1280 | QA-DEF-1102--*-4s.png |
| QA-DEF-201/506 | **No longer reproduces**: "My week" once on Today, 0 on Schedule/Post/Students/Fees; regression test passes | q22 spec |
