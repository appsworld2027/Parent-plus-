# Coach Plus UI parity: V3 prototype vs current app (Track A, 1 Dec 2026)

Authority: `prototype/coach-plus-prototype.html` (sha256 in BASELINE.json). Same viewport 390x844, scale 1.
Captured by `UI_PARITY=1 npx playwright test e2e/ui-parity-capture.spec.ts --workers=1` (Chromium from /opt/pw-browsers).
- V3: `ui-parity/v3/` (Owner views `owner-*.png`, 42 screens; Coach role tabs `coach-*.png`). Coach role shows 4 tabs, Fees hidden.
- Current: `ui-parity/current/` from the Expo web dev server with the e2e fictional backend (not `dist`, because the export has no test Supabase URL baked in). Owner only; Coach-role app view does not exist (the app has one owner identity, K4 open).
- Verdict scale: MATCHED only when look, flow and behaviour were each checked in screenshots. Nothing is MATCHED yet. "NOT COMPARED" = V3 captured, app counterpart not captured in this pass (other tracks own it, or not reachable by the fixture).

## Verdicts (Look / Flow / Behaviour)
| Screen | Look | Flow | Behaviour | Gaps |
|---|---|---|---|---|
| Bottom navigation | PARTIAL | MATCHED | PARTIAL | Re-captured after the change (current/owner-*.png vs before-nav/). Look: in-flow bar, glyph tabs, white Post box above its label, active tab highlighted, no overlap with content; remaining differences: font not Inter, glyph sizes, and an Expo dev-tools bolt button overlaps the Today tab in dev-server captures (dev-only, not in the V3 or a build). Flow: exactly Today, Schedule, Post, Students, Fees; Profile and Listing under the menu (verified by e2e NAV-03). Behaviour: aria-current verified; Fees hidden for Coach verified by unit test only (no Coach role in the app, K4). Look is not marked MATCHED because the pixel comparison was not done. |
| Top bar | PARTIAL | MATCHED | PARTIAL | Pair: v3/owner-today.png and v3/owner-metric-upd.png vs current/topbar-today.png, owner-metric-upd.png, topbar-menu.png. Verified by TOP-01..03 and component tests: "Coach Plus", "academy · Owner", bell with count (2 in the fixture) opening Today, menu, back arrow only on non-Today screens. Behaviour PARTIAL: the bell shows no count and says "could not be loaded" when Needs you fails (TOP-04, current/topbar-bell-error.png), but V3 has no error state to compare against, and screenshots were compared by eye only. Look PARTIAL: no compass button (V3 prototype map, not a product function), emoji bell larger than V3, font not Inter, no pixel diff. |
| Today | PARTIAL | PARTIAL | PARTIAL | Pair: v3/coach-today.png and v3/owner-today.png vs current/owner-today-tiles.png, owner-today-hero.png. Now has three stat tiles (Fees collected, Attendance, Children updated; Definition views, pair v3/owner-metric-upd.png vs current/owner-metric-upd.png, owner-metric-att.png) and the Next class hero; Fees tile hidden for Coach by tileKeysFor (unit test; no Coach role in the app, K4). Honest gaps: Attendance tile shows Not available (needs a summary read or RPC, follow-up); greeting has no user name; V3 Needs-you list wording kept (K2/K3 open); Today still carries many extra cards below; Definition view also shows the existing Coach/Parent space switcher; 'Today's classes' with Full week and the Reports button not matched. Parent messages slot kept. |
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
