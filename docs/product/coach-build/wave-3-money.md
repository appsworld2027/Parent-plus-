# Wave 3: money (UPI link, fee plans, disputes, reconciliation)

Goal: a tutor sets fees, parents see what is due, pay by UPI from the app, the tutor confirms, records reconcile.
Entry: wave 0 merged (W0-T1 removes WhatsApp for child content; fee reminders handled by W0-T3 decision). No paid gateway: S3.2 is a founder gate.
Founder gates: whether fee reminders move off WhatsApp (default from W0-T3); gateway later.

## W3-T1 Payment settings and UPI link (voice plan Task 3, part 1)
Sub-features: C10.4. Files: (new) `supabase/candidates/202612040001_academy_payment_settings.sql` (columns or table for UPI VPA and payee name per academy, owner-only write), (new) `src/fees/upiLink.ts` exporting `upiLink({vpa, payee, amountPaise, note}): string | null` building `upi://pay?pa=…&pn=…&am=…&cu=INR&tn=…`.
Test first: `tests/upi-link.test.ts`: valid inputs produce the exact URL with two-decimal rupee amount and URL-encoded fields; invalid VPA (no `@`), zero or negative amount, empty payee return null; note truncated to 50 characters with no child name by default.
Done when: pure tests pass; migration applied to dev after checkpoint.

## W3-T2 Payment details card and parent display
Sub-features: C10.4, P9.3. Files: (new) `src/fees/PaymentDetailsCard.tsx` (tutor sets VPA, preview link), `src/fees/FeesScreen.tsx`, `FeeV3.tsx`; parent invoice view in `src/parent/*` shows "Pay by UPI" button using `upiLink`.
Test first: component tests: card validates VPA; parent view hides button when academy has no VPA; button href equals `upiLink(...)`.

## W3-T3 Tutor confirms payment
Sub-features: C10.3, C10.4. A "Parent says paid" flag (parent taps "I have paid", optional) and tutor "Confirm received" creates the `fee_payments` row with `method = 'upi'` (method exists). Needs-you shows awaiting confirmations (W2-T2 placeholder).
Test first: `tests/fees-database.test.ts` additions: only the owning coach can create the payment; confirming twice creates one row; invoice status updates; part payment works.

## W3-T4 Fee plan versions
Sub-features: C10.1. Files: `src/fees/plans.ts`, `FeePlanCard.tsx`. Changing a plan creates a new version effective from a date; past invoices keep their version.
Test first: `tests/fee-plans.test.ts`: change mid-month does not alter issued invoices; next invoice uses the new version.

## W3-T5 Invoice disputes
Sub-features: C10.2. Candidate `supabase/candidates/202612010071_fee_invoice_disputes.sql` exists, reviewed (DEBT-14). Do: fresh review of the migration, apply to dev after checkpoint, wire a small "Dispute" state to the invoice view and a tutor resolution action.
Test first: existing `tests/fee-disputes-candidate.test.ts` passes; add component test for dispute state and resolution.

## W3-T6 Reconciliation and reminders
Sub-features: C10.3. Files: `src/fees/receipt.ts`, `reminder.ts`, `summary.ts`. Add "expected vs received" for a month, listing unmatched items. Reminders per W0-T3 decision: if moved in-app, send as inbox message with content-free push.
Test first: `tests/fees-v3.test.ts` additions: totals match; part payments and disputes are shown separately.

## Wave 3 acceptance
UPI link opens a UPI app with correct amount on a phone (founder or AI browser test where possible; real phone NOT RUN is recorded); every money state has a test; no payment data beyond VPA and references stored; `npm run check`, `e2e/fees*.spec.ts` green; reviewer signs off.
