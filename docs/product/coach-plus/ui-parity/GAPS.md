# Coach Plus UI parity: V3 prototype vs current app (Track A, 1 Dec 2026)

Authority: `prototype/coach-plus-prototype.html` (sha256 in BASELINE.json). Same viewport 390x844, scale 1.
Captured by `UI_PARITY=1 npx playwright test e2e/ui-parity-capture.spec.ts --workers=1` (Chromium from /opt/pw-browsers).
- V3: `ui-parity/v3/` (Owner views `owner-*.png`, 42 screens; Coach role tabs `coach-*.png`). Coach role shows 4 tabs, Fees hidden.
- Current: `ui-parity/current/` from the Expo web dev server with the e2e fictional backend (not `dist`, because the export has no test Supabase URL baked in). Owner only; Coach-role app view does not exist (the app has one owner identity, K4 open).
- Verdict scale: MATCHED only when look, flow and behaviour were each checked in screenshots. Nothing is MATCHED yet. "NOT COMPARED" = V3 captured, app counterpart not captured in this pass (other tracks own it, or not reachable by the fixture).

## Verdicts (Look / Flow / Behaviour)
| Screen | Look | Flow | Behaviour | Gaps |
|---|---|---|---|---|
| Bottom navigation | MISSING | PARTIAL | PARTIAL | App: 7 tabs (adds Profile, Listing), label "Feedback" not "Post", floating raised + button overlaps the "Feedback" label (visible in every current/*.png), extra bolt button bottom-left overlaps the first tab, SVG icons vs V3 glyphs, aria-selected vs aria-current, Fees shown for every user. V3: Today, Schedule, Post, Students, Fees; Fees hidden for role Coach; in-flow bar. |
| Top bar | MISSING | MISSING | MISSING | V3: back arrow, "Coach Plus" + academy and role, bell with count (opens Today), compass, menu. App: logo, academy, menu only; no bell/count, no back. |
| Today | PARTIAL | PARTIAL | PARTIAL | V3 order: greeting + date, three stat tiles (Fees collected %, Attendance %, Children updated %, each opens a Definition view; Fees hidden for Coach), Next class hero, one-minute class card, Timing clash, kind check-in, Needs you (queues, empty text "All caught up. Everything loaded and nothing is waiting."), Today's classes list with "Full week", Trials/Messages/Reports links. App: greeting, Needs you (feedback, fees), Follow-ups form, Spotlight, class counts; no stat tiles, no next-class hero, wording differs (K2/K3 open, kept). Toast "Signed in" covers header in capture. |
| Schedule | PARTIAL | PARTIAL | NOT COMPARED | App is a date form + class cards; V3 is a week list. Owned by schedule work. |
| Post (Feedback) | PARTIAL | PARTIAL | NOT COMPARED | Title "Feedback for parents" vs V3 Post; "Coach space/Parent space" toggle not in V3. |
| Students | PARTIAL | PARTIAL | NOT COMPARED | Not deeply compared. |
| Fees | PARTIAL | PARTIAL | NOT COMPARED | Not deeply compared. |
| Menu / more (profile, listing, settings, support, staff, reports, my week, holidays) | MISSING | PARTIAL | PARTIAL | V3 owner-only entries behind menu; app has Profile and Listing as tabs and Settings in a menu sheet. |
| Other V3 screens (messages, trials, reports, myweek, holidays, staff, support, updates, attend, class, student, batches, quick, path, announce, followups, checkins, unwell, makeups, venues, plan, safety, wrap, sharekit, scard, infosheet, classpage, visitor, waitlist, problem, welcome, signup, forgot) | NOT COMPARED | NOT COMPARED | NOT COMPARED | V3 PNGs saved for other tracks. |

## Open conflicts that touch this work (kept as current behaviour)
- K2/K3: current "Needs you" and overdue-fee wording stay (locked acceptance tests).
- K4: no separate Coach role in the app, so the Coach-role nav (4 tabs) can only be unit-tested, not screenshotted in the app.
- Locked acceptance tests (e2e/acceptance) use tab names Feedback, Profile, Listing; changing them needs a human-requested contract PR (ui_tests.md).
