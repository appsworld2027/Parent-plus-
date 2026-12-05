# S-42 Camp with a kit fee: separate invoice lines, cancellation notifies in the app

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-42; `06-feature-list.md` CP-J7 (workshops and camps with capacity and fee) and CP-J8 (material kit fee as an extra line); `docs/product/coach-build/wave-5-tutor-extras.md` W5-T4 and W5-T5; `08` rules 2 (capacity) and 8 (money). Features: CP-J7 CP-J8. Level: D B (database and browser). Phase: V7. Owner: P44. Nothing is built yet: every test is blocked and fails by assertion.

> Pack text: Camp with kit fee: capacity, fee and kit appear as separate invoice lines; cancellation notifies enrolled families

## Given / When / Then
- **Given** a camp "Clay holiday camp" 21 to 23 Dec 2026 with capacity 10, fee 2000 rupees (200000 paise) and kit fee 300 rupees (30000 paise).
- **When** a family enrols a child (with the kit), and later the coach cancels the camp.
- **Then** the invoice has two lines (fee 200000, kit 30000, total 230000); without the kit one line (200000); the eleventh child is refused; a repeated request id adds nothing; cancellation tells exactly the enrolled families, in the app only, and refunds nothing automatically.

## Fixtures (fictional only)
Academy "Fictional Clay Studio" (owner coach); other academy "Other Studio". Eleven children "Camp Child 1" to "Camp Child 11". Camp id ...81. Request ids ...901 to ...911, ...950, ...960.
Contract proposed by the test author (nothing exists; the builder may rename with the reviewer), in a candidate `supabase/candidates/*workshop*.sql` (or `*camp*`): `create_workshop(target_academy, workshop_id, title_in, starts_on_in, ends_on_in, capacity_in, fee_paise_in, kit_fee_paise_in) returns uuid`; `enrol_in_workshop(target_academy, target_workshop, target_student, with_kit, enrol_request) returns jsonb {invoice_id, total_paise, lines:[{kind:'fee'|'kit', amount_paise}]}`; `cancel_workshop(target_academy, target_workshop, cancel_reason) returns jsonb {notified, channels:['in_app'], refunds:0}`; table `public.workshop_enrolments(workshop_id, student_id, ...)`.

## Expected screens (prototype v4)
View `feetypes` ("Packs, terms and camps", sub "Records only. No money moves through the app. Monthly fees stay under Fees.", Menu row "Packs, terms, camps"; type "Camp"). The prototype has no capacity or kit field yet; the browser leg therefore requires, as proposed copy: button "Add a camp"; fields labelled "Camp capacity", "Camp fee", "Camp kit fee"; button "Save camp"; resulting lines "Fee ₹2,000", "Kit ₹300", "Capacity 10". Empty state "No camps yet." is proposed, not asserted. Offline: save refused with the offline banner.

## Negative and boundary cases
- N1 capacity exceeded: tenth accepted, eleventh refused, 10 rows stay -> S-42 T3.
- N2 kit is optional: no kit gives a single line -> S-42 T2.
- N3 refund is not automatic: no payment or credit note row is created by cancelling -> S-42 T5.
- N4 notification in-app only, exactly the 3 enrolled families -> S-42 T5.
- N5 double tap or lost response: same request id returns the same invoice -> S-42 T4.
- N6 another academy cannot enrol or cancel -> S-42 T6.

## X1 to X10
- X1 Input: capacity 10 boundary (10 ok, 11 refused) and kit 0 vs 30000 in T2/T3.
- X3 Safe saving: T4 a repeated request id creates no duplicate invoice or enrolment.
- X5 Access: T6 another academy is refused (42501).
- Not applicable: X2 (screen states are the builder's browser leg), X4, X6, X7, X8, X9, X10 because the scenario's rules are database rules; the browser leg T7 only proves the form and the three displayed lines.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-42 T1 | db | testing/v4/db/progress/S-42-camp-kit-fee-lines.test.ts | enrol with kit gives two lines, total 230000 | BLOCKED-BY P44 |
| S-42 T2 | db | same | kit optional: one line of 200000 | BLOCKED-BY P44 |
| S-42 T3 | db | same | capacity 10: eleventh refused | BLOCKED-BY P44 |
| S-42 T4 | db | same | repeated request id returns the same invoice | BLOCKED-BY P44 |
| S-42 T5 | db | same | cancel notifies 3 families in-app, no refund | BLOCKED-BY P44 |
| S-42 T6 | db | same | other academy refused | BLOCKED-BY P44 |
| S-42 T7 | browser | testing/v4/e2e/S-42-camp-kit-fee-lines.spec.ts | camp form shows capacity, fee and kit as separate lines | BLOCKED-BY P44 (see run notes in the report: runs only with a local Chrome) |
