# Q16 Parent app: defects (6 Dec 2026)

Target: `MM/development` @ 4ad87d4e, preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` (githubCommitSha 4ad87d4e8995, Vercel API) https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app, backend parentplus-dev. Headless Chrome, real backend, fictional run `q169ag99`. Evidence paths are relative to `testing/archive/2026-12-06/Q16-parent/`. QA files the defects; builders fix them (no product code changed by QA).

## New defects

### QA-DEF-1601 · S3 · Family plan with end time before start shows a server-failure message
- **Test:** core-parent-workspace (family plan sheet), parent-prd-trace quality bar. Data: title "Clay fair q169ag99", date today+2, start 17:00, end 16:00.
- **Steps:** Parent → Explore → Add a family plan → fill the fields with end before start → Save family record.
- **Expected:** a plain field message such as "End time must be after start time."; nothing saved.
- **Actual:** "This could not be confirmed. Keep your entries and retry, or refresh your saved records before entering them again." plus a "Retry family connection" button. No request reached the server (no 4xx logged), so the parent is told about a connection problem that does not exist. Fixing the end time saves normally.
- **Evidence:** screenshots/Q16-PLAN--01-end-before-start.png
- **Suspected file:** `src/parent/service.ts` `parentFailure()` maps every error without a code to the generic message; `src/parent/ParentApp.tsx` line ~174 (`classValues` throws a plain Error for the time order).

### QA-DEF-1602 · S3 · Parent attendance shows class times in UTC
- **Test:** parent-attendance-X-010 (Code rule: times follow the academy time zone), parent-prd-trace-X-055.
- **Steps:** Coach creates a class today 09:45-10:30 IST for the batch; parent (linked) opens Home.
- **Expected:** "09:45" (Asia/Kolkata), like the rest of the Parent app ("Running late · sent to coach at 08:49" is IST).
- **Actual:** "2026-12-06 04:15 UTC · scheduled" with the note "Class times below are shown in UTC." An Indian parent reads 4:15.
- **Evidence:** screenshots/parent-attendance-X-010--01-utc-times.png
- **Suspected file:** `src/parent/ParentAttendance.tsx` (line 33 copy and the time formatting).

### QA-DEF-1603 · S3 a11y · Enter in the Password field does not submit Parent sign-in
- **Test:** core-parent-workspace-X-022 (keyboard only).
- **Steps:** /parent at 390x844 → type email and password → press Enter in Password.
- **Expected:** sign-in starts (Q11 recorded Enter submitting on the Coach sign-in on 5 Dec).
- **Actual:** nothing happens for 12 s; Tab, Tab to "Sign in" then Enter works.
- **Evidence:** screenshots/core-parent-workspace-X-022--03-enter-in-password.png
- **Suspected file:** Parent sign-in form in `src/auth/` (missing `onSubmitEditing` / form submit on the password field).

### QA-DEF-1604 · S3 (Coach side, affects parent revoke) · "Disconnect Parent access" missing on the student profile after reload
- **Test:** core-parent-identity-X-034.
- **Steps:** Coach approves a parent; reload; Students → View profile for the student.
- **Expected:** the active connection with "Disconnect Parent access" (ParentLinkCard).
- **Actual:** card shows "Approved" and "Connected." but no disconnect button; the active-links list is loaded only inside `issue()` (after creating an invitation). Workaround that worked: ☰ → Families → Open family → Disconnect parent → Disconnect now.
- **Evidence:** screenshots/QA-DEF-1604--01-profile-no-disconnect-button.png, screenshots/Q16-COACH--01-profile-no-disconnect-after-reload.png, screenshots/core-parent-identity-X-034--00-coach-families.png
- **Suspected file:** `src/roster/ParentLinkCard.tsx` (`load()` never called on mount).

### QA-DEF-1605 · S3 · Coach feedback card lacks coach, class/session and visibility scope
- **Test:** parent-prd-trace-X-141 (PRD P7.2: show coach identity, class/session, date, intended recipient and visibility scope).
- **Steps:** Coach Post → One child → save → Review and share; parent opens Home → From coaches.
- **Expected:** coach name, class/session (batch and date), date, recipient child, who can see it.
- **Actual:** "QA-q169ag99-Academy · COACH FEEDBACK", the coach's student name, the note, "Reviewed 2026-12-06". No coach person, no batch/session, no visibility line.
- **Evidence:** screenshots/parent-prd-trace-X-141--02-card-fields.png
- **Suspected file:** `src/parent/ParentInbox.tsx` / `src/parent/ChildFeedbackList.tsx`.

## Re-checks of open parent defects
| ID | Result on 4ad87d4e | Evidence |
|---|---|---|
| QA-DEF-502 (S2) Save child off-screen at 1280x800 | **Reproduces.** Save child bottom at 893 px in an 800 px window; mouse wheel and PageDown do not move it. Also reproduces in landscape 844x390 (sheet starts below the fold). Q10 pinned test still fails as expected. Fine at 320, 390, 768, 1440x900. | screenshots/QA-DEF-502--01-sheet-1280-viewport.png, QA-DEF-502--1280x800-after-wheel.png, QA-DEF-502--844x390-after-wheel.png |
| QA-DEF-503 (S2 a11y) aria-required-children | **Reproduces**, critical, 2 nodes on Home, Week, Together, Explore at 390 and 1280 (the "Add a child" button sits inside the child tablist). | screenshots/core-parent-identity-X-025--01-explore-axe.png, logs/p5.json |
| QA-DEF-504 (S3 a11y) label-content-name-mismatch | **Reproduces**, serious, 5 nodes Home and 4 on other tabs. | logs/p2b-parentA.json |
| QA-DEF-509 (S3 a11y) targets under 24 px | **Reproduces**: Home 5 (Add ×2 21x15, See week 61x15, Refresh 42x15, Dismiss 324x15), Week 2-3. Explore 0 at 390 (was 1). | logs/p2b-parentA.json |
| QA-DEF-601 (S3) validation shows "Retry family connection" | **Reproduces and is wider**: shown with empty child name, empty family names, empty moment, invalid and reused invitation codes, and QA-DEF-1601. Q10 pinned test still fails as expected. | screenshots/core-parent-identity-X-007--02-spaces-child-name.png, Q16-FAMILY--01-empty-family-submit.png, QA-DEF-601--01-q10-spec-retry-shown.png |
| QA-DEF-1101 (S3 perf) single bundle | **Reproduces**: one `index-*.js` 1,771,553 bytes raw, 482,747 bytes brotli for /parent. | RUN_LOG.md |

## Known gaps confirmed (not new defects)
- No parent fee view and no "I have paid" UPI flow: after the coach created a ₹2,500 invoice the parent app shows nothing on any tab (PRD_STATUS_MAP P9.1/P9.2/P9.3 "Not touched"; `UpiPayCard` is mounted only with `role="coach"` in `src/fees/MoneyPanel.tsx`). Fee rows are BLOCKED. Evidence screenshots/parent-prd-trace-X-169--01-parent-no-fee-view.png.
- Parent account deletion, session list, notification preferences, support cases: not built (P10/P11 partial or not touched); rows BLOCKED.
