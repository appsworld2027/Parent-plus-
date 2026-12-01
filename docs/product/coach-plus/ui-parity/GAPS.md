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
| Top bar | MISSING | MISSING | MISSING | V3: back arrow, "Coach Plus" + academy and role, bell with count (opens Today), compass, menu. App: logo, academy, menu only; no bell/count, no back. |
| Today | PARTIAL | PARTIAL | PARTIAL | Before/after: before-nav/owner-today.png vs owner-today.png. Parent messages item now mounted on Today (CoachMessagesToday; the capture shows its error state because the fixture backend has no inbox RPC; e2e MSG-T01..T04 cover rows, tap-through, empty and failure). Still missing vs V3: three stat tiles with Definition views, next-class hero, bell with count, V3 h1 size, V3 Needs-you list. K2/K3 wording kept. |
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
