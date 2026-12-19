# Q20 lane B1 defects (6 Dec 2026)

Commit seen on: `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`, backend parentplus-dev, fictional run `q20r1`. QA did not change product code.

| ID | Sev | Summary | Status |
|---|---|---|---|
| QA-DEF-2001 | S2 | Parent app has no fee/UPI pay screen: "I have paid" is unreachable (S-29 parent leg) | Open |
| QA-DEF-2002 | S3 | Family detail header/footer stale after Create invitation and after Approve | Open |
| QA-DEF-2003 | S4 | Receipt and reversal times shown as raw UTC ISO strings | Open |
| QA-DEF-2004 | S4 | Fee plan shows "Add a batch before setting a fee plan." while batches load | Open |
| QA-DEF-2005 | S3 | Adding a student with the same name as an active child: no warning (rule 3) | Open |
| QA-DEF-2006 | S4 | Open Pause form carries over to the next child's detail screen | Open |
| QA-DEF-2007 | S3 | Future leave date not shown on the enrolment and no Undo control | Open |
| QA-DEF-2008 | S3 | UPI pay amount stale after a credit note until the invoice is reopened | Open |

## QA-DEF-2001 (S2) Parent cannot reach the UPI pay screen
- Steps: coach `qa-q20-r1-coach` saves UPI id, sets fee Rs 1,500, creates Dec invoices; parent `qa-q20-r1-parent` claims the invite for Ria Test and the coach approves; parent signs in and looks at Home, Week, Explore.
- Expected (V4 `upi` view, S-29, CP-I3/I4, pack `coach-w3-money-SC-029`): the parent sees "Pay by UPI · Ria", the amount due, and a "I have paid" button; the claim then appears for the coach.
- Actual: no fee, pay or "I have paid" control anywhere in the parent app. `UpiPayCard` is mounted only as `role="coach"` inside the coach invoice (`MoneyPanel`).
- Evidence: screenshots/coach-w3-money-SC-001--parent-home(-full).png, --parent-explore.png, --parent-week.png.
- Suspected: src/fees/MoneyPanel.tsx:29 (only mount), src/parent/ParentApp.tsx (no pay surface). Pinned: e2e/qa-hosted/q20-coach-v5-v8.spec.ts `QA-DEF-2001`.

## QA-DEF-2002 (S3) Family detail state not refreshed
- Steps: Menu → Families → Ria Test → enter guardian email, tick check, Create Parent invitation. Later, after the parent's claim, tick "I verified…" and Approve.
- Expected (V4 `invite`: status Not invited → Invited → Pending approval → Approved, "Connected."): header follows the action.
- Actual: after Create the header stays "Not invited" (the list says "Invited"); after Approve the screen says "Connected." but the header still reads "Pending approval" and the footer "This family is not connected, so they see nothing."
- Evidence: screenshots/coach-w1-families-SC-001--after.png, coach-w1-families-Q20--kiara-invited-detail.png, coach-w1-families-Q20--list-after-invite.png, coach-w1-families-SC-002--approved.png, coach-w1-families-SC-002--list-connected.png.
- Suspected: src/ui/FamiliesMount.tsx (detail does not reload `get_coach_families` row after the action).

## QA-DEF-2003 (S4) Raw UTC timestamps on receipts
- Steps: record Rs 500 on an invoice, then reverse it.
- Expected: local date/time (academy time zone Asia/Kolkata), as elsewhere in the app.
- Actual: "Recorded 2026-12-06T04:00:37.712283+00:00 · by you", "Reversed 2026-12-06T04:00:50.788608+00:00".
- Evidence: screenshots/coach-w3-money-SC-012--reversed-full.png. Suspected: src/fees/FeesScreen.tsx:403 (`entry.recorded_at` printed raw).

## QA-DEF-2004 (S4) False empty message on Fee plan
- Steps: Fees → Fee plan immediately after load.
- Expected: loading state, then the batch list (a batch exists).
- Actual: "Add a batch before setting a fee plan." for about 2 s, then the batch card.
- Evidence: fees1.json (step "fee plan open"), screenshots/coach-w3-money-SC-028--feeplan-before.png. Suspected: src/fees/FeesScreen.tsx:329 passes `context?.batches ?? []` while loading to src/fees/MoneyScreens.tsx:31.

## QA-DEF-2005 (S3) Same-name student saved without a warning
- Steps: Students → Add a student → name "Ria Test" (an active Ria Test exists) → Save student.
- Expected (rule 3, 08-rules-states-data; S-03 N4, S-11): same name is kept as a separate child and the coach is warned; never silently duplicated or merged.
- Actual: saved with no warning; the list shows two identical "Ria Test" rows.
- Evidence: screenshots/core-roster-Q20--duplicate-name.png, core-roster-Q20--list-after.png. Suspected: src/roster (save student form).

## QA-DEF-2006 (S4) Form state leaks between children
- Steps: Students → Aarav Test → Pause (form opens) → Back to students → Students tab → Kiara Test.
- Expected: Kiara's detail opens with no form open.
- Actual: "Pause Kiara Test in Pinch pots" form is already open.
- Evidence: ros3.json (first run), screenshots/leave-one-batch-Q20--leave-open.png (first run). Suspected: student detail keeps the open-form state across student ids.

## QA-DEF-2007 (S3) Future leave date invisible, no undo
- Steps: Kiara Test → Leave this batch → 2026-12-31 → Confirm.
- Expected (V4 `leave`/`student`, S-41; app copy "A future date can be undone"): the enrolment row shows the end date and offers Undo.
- Actual: success line once, then the row reads "Active · From 2026-12-06" with Pause/Leave/Transfer only; no end date and no Undo. (Jan invoices correctly exclude Kiara.)
- Evidence: screenshots/leave-one-batch-Q20--saved-future.png, fees-v3-parity-Q20--filter-Jan.png.

## QA-DEF-2008 (S3) UPI amount stale after a credit note
- Steps: open Ria's Dec invoice (Rs 1,500), issue a Rs 200 credit note with a reason.
- Expected (S-29 N5: amount comes from the server balance): pay card shows Rs 1,300 and `am=1300.00`.
- Actual: balance updates to Rs 1,300 but the pay card still says "Rs 1,500 due" and `am=1500.00` until the invoice is reopened (then correct, `amount_paise 130000`).
- Evidence: screenshots/coach-w3-money-SC-013--credit-saved-full.png, coach-w3-money-Q20--upi-after-credit-reload.png, fees7.json, fees8.json. Suspected: src/fees/MoneyPanel.tsx (credit `onChanged` reloads the invoice, not the payment target).

## Re-checks of earlier defects
- QA-DEF-507 (fees month chips): **still reproduces**: Fees shows Nov · Dec · Jan (v4 Oct · Nov · Dec). Evidence screenshots/core-fees-Q20--fees-tab.png.
- QA-DEF-508 (Post layout): out of B1 after the scope change; Post tab captured only (screenshots/Q20-EXP-tab-Post--phone.png), not re-assessed.
- QA-DEF-301: **still reproduces** on parentplus-dev: read-only check of the deployed `qa_cleanup_parent_plus_run` definition: covers neither `academy_payment_settings` nor `fee_plan_versions` (also absent from testing/support/dev-only/qa_cleanup_parent_plus_run.sql).
- QA-DEF-904: **leftovers still exist** (read-only SELECT, 6 Dec): academy 292e5ea4… 1 row, family 91f45d93… 1 row, 3 auth users `*q9172720*`.
- QA-DEF-902/302 (menu): moved to Q25. Observed before the scope change: My Teaching Path and Child cards still open Students, Packs/terms/camps opens Fees, Quick start opens Today; **My Class Page now opens its own view** (screenshots/Q20-SCR-*--phone.png, menu-phone.json).
