# Q15 defects: Coach Plus V5-V8 (6 Dec 2026)

Lane `Claude QA | Q15 | Coach V5-V8`. Target commit `4ad87d4e` (MM/development tip), preview READY `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D` https://parent-plus-varcel-cdj7uzp24-appsworld2027.vercel.app (githubCommitSha verified with the Vercel connector), backend `parentplus-dev` (`zcgcnycnanqkbdlwojln`, verified in the served bundle). Fictional run `q159a0a5`. Screenshots are under `screenshots/` unless another folder is named. Severity: S1 blocker, S2 major, S3 moderate, S4 minor. Suspected files are where QA would look first; QA did not change product code.

## New defects

### QA-DEF-1501 · S4 · test defect · write-journey guard allow-list out of date
- **Steps:** run `qa/hosted/write-journeys.spec.ts` against the preview with run-scoped fictional accounts.
- **Expected:** journeys whose bodies pass are reported PASS.
- **Actual:** 5 journeys whose bodies passed are marked failed by the guard: new STABLE reads `get_my_coach_page` (My Class Page) and `announcement_audience` (Today), the owner-scoped money write `apply_due_fee_plans` (Fees) and the Edge Function `/functions/v1/notify-batch` (parent approval push) are not allow-listed. Also `core-classes-attendance-X-002` hits a strict-mode violation because "Attendance saved to your class. Present: 1" now appears twice (toast + inline), and `core-parent-identity-X-002` waits for an approval sentence that is no longer shown (the screen shows "Connected.").
- **Evidence:** `write-journeys/WRITE-JOURNEYS.csv`, `write-journeys/diagnostics/*.json`, `core-parent-identity-X-002--attempted-failure-0-1.png`.
- **Suspected file:** `qa/hosted/write-journeys.spec.ts` (`readOnlyRpcs`, `allowedRpcs`, route guard). Q15 tried to add the four entries and the `.first()` fix; the edit to this safety guard was refused by the session's permission classifier, so it is left for the owner of the write-journey guard (human-reviewed change).

### QA-DEF-1502 · S3 · duplicate fee start day refused with a misleading message
- **Steps:** Fees → Fee plan → choose QA-Batch → new fee 2,700 from tomorrow → Save (saved) → new fee 2,800 from the same day → Save.
- **Expected:** refused with the reason (one version per start day) and the saved versions listed (v4 V.plan).
- **Actual:** server 409; screen says "Not saved. Refresh and try again." Retrying can never succeed. The scheduled ₹2,700 version is not listed anywhere; the page only shows "Current fee: ₹2,500 a month".
- **Evidence:** `coach-w3-money-SC-021--fee-duplicate-day.png`, `coach-w3-money-SC-020--fee-version-saved.png`, `diagnostics/money2.json` (409 set_fee_plan).
- **Suspected file:** `src/fees/MoneyScreens.tsx` line 36 (catch-all message).

### QA-DEF-1503 · S3 · invoice receipts show raw UTC timestamps and internal ids
- **Steps:** open any invoice with a receipt or reversal.
- **Expected:** coach-friendly local time (IST), as v4 ("28 Nov 18:00").
- **Actual:** "Recorded 2026-12-06T03:16:15.525094+00:00 · by you", "Reversed 2026-12-06T03:16:30.772082+00:00", and "Ledger reference 78109a9f-…".
- **Evidence:** `coach-w3-money-SC-012--reverse-done.png`, `coach-w3-money-SC-028--invoice-open.png`.
- **Suspected file:** `src/fees/FeesScreen.tsx` line 403 (`entry.recorded_at` printed raw).

### QA-DEF-1504 · S2 · parents cannot see an invoice, the UPI link or "I have paid"
- **Steps:** coach saves UPI id and creates an invoice for the connected fictional child; parent signs in at /parent and opens Home, Week, Together, Explore.
- **Expected:** S-29 / v4 V.upi parent side: amount due, UPI link, "I have paid", then "Sent. The coach will check and confirm."; coach then sees "Parent says paid" and "Confirm receipt".
- **Actual:** no fee, invoice or pay element anywhere in the Parent app; `UpiPayCard role="parent"` is never mounted (only the coach MoneyPanel uses UpiPayCard). The coach "Confirm receipt" state is unreachable.
- **Evidence:** `coach-w3-money-SC-029--parent-home.png`, `coach-w5-tutor-extras-Q7-013--parent-explore.png`, `diagnostics/parent1.json`.
- **Suspected file:** `src/parent/ParentApp.tsx` (no fees mount), `src/fees/UpiPayCard.tsx`.

### QA-DEF-1505 · S3 · workshop form shows raw database errors
- **Steps:** Menu → Workshops → New workshop with start 2026-02-30, or fee 99999999999, or a 5,000-character title → Create workshop.
- **Expected:** plain refusal next to the field.
- **Actual:** `date/time field value out of range: "2026-02-30"`, `new row for relation "workshops" violates check constraint "workshops_fee_paise_check"`, `… "workshops_title_check"`.
- **Evidence:** `coach-w5-tutor-extras-Q7-001--camp-badDate.png`, `…--camp-hugeFee.png`, `…--camp-long.png`.
- **Suspected file:** `src/workshops/WorkshopsCard.tsx` (`run()` shows `e.message`), `src/workshops/service.ts` (no client validation of date validity, fee cap, title length).

### QA-DEF-1506 · S3 · Workshops enrol list empty after reload
- **Steps:** sign in, reload, open Menu → Workshops straight away.
- **Expected:** every active child listed with Kit / Enrol.
- **Actual:** no children and no Enrol buttons, no message; children appear only after Today has finished loading in the same session.
- **Evidence:** `coach-w5-tutor-extras-Q7-015--camp-after-reload.png` vs `coach-w5-tutor-extras-SC-005--camp-after-today-loaded.png`.
- **Suspected file:** `App.tsx` line 380 (`students={needsYouStudents…}`; loaded only while `screen === 'Today'`).

### QA-DEF-1507 · S2 · staff member with the Coach role gets an empty, owner-like workspace
- **Steps:** Owner → Staff and roles → add an existing verified fictional account as Coach with QA-Batch → that person signs in.
- **Expected:** (Staff screen copy) "A Coach sees only the batches you choose, takes attendance and messages parents, and never sees fees."
- **Actual:** header "QA-…-Academy · Coach"; Students "0 children · 0 batches"; Schedule "No batches yet"; Today "No classes this week"; "Families could not load" and "Safety flags could not load" (403 `get_coach_families`, `student_safety_flags`); owner actions offered (Add a student, Scan student list, Create my class, Create workshop → "Academy unavailable", 403). No Fees tab (correct).
- **Evidence:** `coach-w4-business-SC-011--staff-person-added-coach.png`, `coach-w4-business-SC-011--staff-coach-role-home.png`, `coach-w4-business-SC-012--staff-coach-students.png`, `…--staff-coach-schedule.png`, `…--staff-coach-families.png`, `diagnostics/staff3.json`.
- **Suspected file:** staff role scoping in the coach data loaders (`src/staff/*`, `src/roster/*`, `App.tsx`) and owner-only RPCs used for Coach staff.

### QA-DEF-1508 · S3 · My Class Page draft cannot be saved before a profile exists, with a misleading message
- **Steps:** new coach without a provider profile → Menu → My Class Page → fill valid text → Save draft.
- **Expected:** draft saves (page says "You can preview now"), or a clear "Save your profile first".
- **Actual:** "Your page was not saved. Your entries are still here; try again." (server 42501 "Get verified first"); after a profile is saved the same text saves.
- **Evidence:** `coach-w4-business-SC-021--classpage-valid-draft.png` (generic error), `coach-w4-business-SC-021--classpage-valid-after-profile.png`, `diagnostics/page1.json`.
- **Suspected file:** `src/coachpage/CoachPageCard.tsx` (error mapping); `save_coach_page` in `supabase/candidates/202611290040_coach_page.sql` requires a `provider_profiles` row.

### QA-DEF-1509 · S4 · trial request accepts phone "12"; empty proposal is silent
- **Steps:** batch → Add a trial request → phone "12" → Save; then Propose a time with the field empty.
- **Expected:** phone validated (10 digits); empty proposal explained.
- **Actual:** saved; empty proposal does nothing and shows nothing.
- **Evidence:** `coach-w4-business-Q7-001--trial-badPhone.png`, `diagnostics/trial2.json` (`emptyPropose`).
- **Suspected file:** trial request card in `src/trials/`.

### QA-DEF-1510 · S3 · a11y: staff role selector lacks required ARIA state
- **Steps:** axe (wcag2a/aa, 21aa, 22aa) on Staff and roles at 1280x800.
- **Actual:** `aria-required-attr` (critical) on 2 nodes, first `div[aria-label="Role Admin"]`.
- **Evidence:** `Q15-A11Y-staff-and-roles--1280.png`, `diagnostics/a11y-layout.json`.
- **Suspected file:** Staff roles form in `src/staff/`.

### QA-DEF-1511 · S3 · Reports has attendance only
- **Expected:** v4 V.reports chips Attendance, Enrolment, Collection, Communication and "Preview export"; menu subtitle "Attendance, enrolment, fees, updates".
- **Actual:** one attendance report with month arrows.
- **Evidence:** `coach-v8-reports-X-001--reports-previous-month.png`, `explore/Q15-EXP-reports--390.png`.
- **Suspected file:** `src/reports/`, `src/ui/menuRows.ts` (subtitle).

### QA-DEF-1512 · S2 · workshop cancellation never reaches the family
- **Steps:** enrol the connected fictional child in a workshop, cancel with a reason (coach sees "1 family told in the app. No refund is sent automatically"), then sign in as that parent.
- **Expected:** S-42: enrolled families are told inside the app.
- **Actual:** nothing on Home, Week, Together or Explore; `workshop_notices` is written by `cancel_workshop` but no parent screen or RPC reads it. The coach's confirmation is therefore untrue.
- **Evidence:** `coach-w5-tutor-extras-SC-005--camp-cancelled-families-told.png`, `coach-w5-tutor-extras-Q7-013--parent-home.png`, `diagnostics/parent1.json`.
- **Suspected file:** `src/parent/ParentApp.tsx`, `supabase/candidates/202612051600_workshops.sql` (no parent read path).

### QA-DEF-1513 · S4 · invite button disabled without a reason
- **Steps:** Families → child → leave email empty / type "not-an-email" / leave the check unticked.
- **Actual:** "Create Parent invitation" greyed out; no message.
- **Evidence:** `coach-w1-families-Q7-001--invite-empty-email.png`, `…--invite-bad-email.png`, `…--invite-unchecked-confirmation.png`.

### QA-DEF-1514 · S3 · invite flow differs from v4 and is hard for parents
- **Expected:** v4 V.invite: ready message "… invites you to join … Open this link to connect", no child content, send button.
- **Actual:** guardian email + checkbox, then a 64-character hex code to copy; status line stays "Not invited" after the invitation is created.
- **Evidence:** `coach-w1-families-SC-014--invite-screen.png`, `coach-w1-families-SC-001--invite-created-code-redacted.png`.

### QA-DEF-1515 · S4 · boundary messages
- Class Page "About" silently stops at 600 characters (no counter); profile years 200 refused as "Enter years of experience as a whole number"; fee 99999999999 refused as "Enter a fee above zero with up to 2 decimals".
- **Evidence:** `coach-w4-business-SC-022--classpage-after-profile-aboutLong.png`, `coach-w4-business-Q7-002--profile-yearsHuge.png`, `coach-w3-money-SC-021--fee-huge.png`.

### QA-DEF-1516 · S3 · Waitlist and seats not built
- Menu → Waitlist and seats shows "Not built yet" (v4 V.waitlist; S-12 database rules exist). All coach journeys and Activity history are also "Not built yet".
- **Evidence:** `explore/Q15-EXP-waitlist-and-seats--390.png`, `explore/Q15-EXP-all-coach-journeys--390.png`.

## Re-checks of open defects
| ID | Result on 4ad87d4e | Evidence |
|---|---|---|
| QA-DEF-902 / 302 (menu rows route to existing tabs) | **Partly fixed.** My Class Page now opens its own page. Still reproduces: My Teaching Path → Students, Child cards → Students, Packs, terms, camps → Fees (`src/ui/menuRows.ts` `TARGETS`). | `explore/Q15-EXP-my-class-page--390.png`, `explore/Q15-EXP-my-teaching-path--390.png`, `explore/Q15-EXP-child-cards--390.png`, `explore/Q15-EXP-packs-terms-camps--390.png` |
| QA-DEF-201 / 506 (My week stuck loading, duplicate card) | **Fixed.** One "My week" card, loaded, within 15 s (journey body passed; failure was only the guard, QA-DEF-1501). | `coach-v6-myweek-X-001--week-loaded-2.png` |
| QA-DEF-301 (cleanup misses academy_payment_settings, fee_plan_versions) | **Not re-checkable** without the service role; this run wrote both tables (UPI saved, one version), so leftovers exist (see RUN_LOG.md). | RUN_LOG.md |
| QA-DEF-507 (Fees month chips) | Still reproduces: Nov·Dec·Jan (v4 Oct·Nov·Dec). | `coach-w3-money-SC-028--fees-main.png` |
| QA-DEF-1102 (Signed-in toast stays over the header) | Still reproduces. | `explore/Q15-EXP-feeplan--390.png` |
| QA-DEF-904 (Q9 leftovers) | Not cleaned by this lane (no service key). | — |
| P44 (S-28 ideas only from ticked skills) | Still red in strict: S-28 T4-T7; S-27 T9 also red (card storage). | `vitest-lane-strict.json` |
| P28 (S-44 "Call them now") | Component test now green in strict; UI not run in this lane. | `vitest-component-strict.json` |
