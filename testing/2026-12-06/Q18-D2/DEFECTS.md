# Q29 lane D2 defects (6 Dec 2026, commit 605aba0f, preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa)

Oracle: V4 prototype (coach), Aurora (parent), pack expected results. No cross-account or cross-family leak seen. Product code not changed; fixes belong to the P28 fix track.

| ID | Sev | Title | Pinned |
|---|---|---|---|
| QA-DEF-2901 | S4 | Back and chevron glyphs render as "(" and ")" on Coach screens | no (visual) |
| QA-DEF-2902 | S4 | Coach top bar has no compass / All coach journeys button | no |
| QA-DEF-2903 | S4 | Hashed JS bundle and font served `max-age=0, must-revalidate`; 255 KB TTF font | yes, e2e/qa-hosted/q29-performance.spec.ts (test.fail) |
| QA-DEF-2904 | S3 | Every return to Today refetches about 53 requests and settles in 1-6 s (once 15 s) | no (real backend timing) |
| QA-DEF-2905 | S3 | Reports shows only an Attendance report; Enrolment, Collection, Communication and per-record list missing | no |
| QA-DEF-2906 | S3 | Settings and account lacks time zone, reminders, quiet hours, data export and deletion | no |
| QA-DEF-2907 | S3 | Support and safety shows developer diagnostics instead of the case list and "Open a case" | no |

## QA-DEF-2901 (S4) Back and chevron glyphs render as "(" and ")"
Steps: sign in as a coach at 390x844; open Schedule, Students, Families or any menu screen. Expected (V4): back button "‹", list rows end with "›". Actual: back button shows "(" and list chevrons ")" (the app font has no glyph for ‹ › and falls back). Evidence: screenshots/PARITY-students--prototype-vs-app.png, PARITY-families--prototype-vs-app.png. Suspected: header/list row components using the text characters with the Bricolage Grotesque font (src/coach/ui or theme). Seen on 605aba0f.

## QA-DEF-2902 (S4) No compass button in the Coach top bar
Steps: sign in as a coach, any tab. Expected (V4 top bar): back, Coach Plus / academy · role, bell with count, 🧭 All coach journeys, ☰. Actual: bell and ☰ only; All coach journeys is reachable only from the Menu (and shows "Not built yet"). Evidence: screenshots/PARITY-today--prototype-vs-app.png. Suspected: coach top bar component. Seen on 605aba0f.

## QA-DEF-2903 (S4, performance) Static assets not cacheable
Steps: load the preview; read response headers of `/_expo/static/js/web/index-<hash>.js` and `assets/fonts/BricolageGrotesque.<hash>.ttf`. Expected: content-hashed assets cached long-term (`immutable`), font in a compressed web format. Actual: `cache-control: public, max-age=0, must-revalidate` on both, so every load revalidates each asset (one extra round trip each; on a 400 ms link that adds about 0.4-0.8 s); the font is a 255 KB (br) / 408 KB TTF. Evidence: data/bundle.json, data/q29-spec-results.json. Suspected: vercel.json headers / Expo web export settings (build lane). Seen on 605aba0f.

## QA-DEF-2904 (S3, performance) Today refetches everything on every visit
Steps: sign in as a coach; switch Today → another tab → Today, 26 times. Expected: returning to Today is quick and reuses loaded data (prototype: instant); pack quality bar: usable within 3 s. Actual: each return fires about 53 Supabase requests (41-55) and shows "Loading today’s classes…" / "Checking…" for 1.0-5.9 s, once 15.1 s; first open after sign-in 1.7-8.5 s. Requests are aborted when you leave early (net::ERR_ABORTED, no error shown). Evidence: data/sweep-parity-390x844.json (`todayRevisit`), data/sweep-resp-*.json, screenshots/Q29-RESP-today--390x844.png. Suspected: Today screen loaders without cache (src/coach/today*). Seen on 605aba0f.

## QA-DEF-2905 (S3, parity) Reports is reduced to one attendance card
Steps: Menu → Reports. Expected (V4): Attendance / Enrolment / Collection / Communication tabs, summary pills, one row per saved mark. Actual: "Attendance report · December 2026" text card with Previous and definitions only. Evidence: screenshots/PARITY-reports--prototype-vs-app.png. Suspected: src/coach reports screen. Seen on 605aba0f.

## QA-DEF-2906 (S3, parity) Settings and account incomplete
Steps: Menu → Settings and account. Expected (V4): academy name, time zone, reminders, quiet hours, Save preferences, data export, account deletion, change password, report a problem. Actual: Coach/Parent space switch, Settings, Sign out, Your holidays. (Once, under load, "Holidays could not be loaded. Nothing was changed." with Try again; recovered on retry.) Evidence: screenshots/PARITY-settings--prototype-vs-app.png. Seen on 605aba0f.

## QA-DEF-2907 (S3, parity) Support and safety shows developer tools
Steps: Menu → Support and safety. Expected (V4): "Not an emergency service. In immediate danger, call 112.", case list, Open a case, safeguarding note. Actual: Report a problem (diagnostic report, "coding partner" copy), Clear local diagnostic report, "Development checks" (Run safe error check, Test screen recovery), typography credit; no case list or Open a case. Evidence: screenshots/PARITY-support--prototype-vs-app.png. Seen on 605aba0f.

## Re-checks of earlier defects (605aba0f)
| Defect | Result | Evidence |
|---|---|---|
| QA-DEF-502 | **Reproduces**: Parent Add child at 1280x800, "Save child" at y=847 in an 800 px window; mouse wheel does not move it; click times out | screenshots/QA-DEF-502--1280x800-add-child.png, QA-DEF-502--1280x800-after-scroll.png, data/parent.json |
| QA-DEF-1101 | **Reproduces**: one JS file, 484 KB br transfer / 1,773,892 B decoded; 400 kbps/400 ms usable 16.8-16.9 s, Fast 3G 6.4-6.7 s (Q22 numbers, same commit) | data/bundle.json, q29-performance.spec.ts |
| QA-DEF-507 | **Reproduces**: Fees month chips Nov, Dec, Jan on 6 Dec | screenshots/PARITY-fees--prototype-vs-app.png |
| QA-DEF-2208 (Q22) | **Reproduces and wider**: My Teaching Path → Students, Child cards → Students, Batches → Students, Packs → Fees, Updates → Post, Quick start → Today | PARITY.md, screenshots/PARITY-path/cards/batches/packs-terms-camps/updates/quick-start--prototype-vs-app.png |
| QA-DEF-2204 (Q22) | **Not seen on attendance**: offline save shows "Not saved. You are offline. Your marks are kept as an unsent draft." (clear) | screenshots/Q29-OFFLINE-01--attendance-save-offline.png |
