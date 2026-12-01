# Track I checkpoint: Fees V3 parity (1 Dec 2026, Dev/Quinn)

- Branch: `ai/v3-fees-parity`
- Immediate parent: `origin/MM/development`
- Starting SHA: `a374f596379202533ce6b3dbe5256676528adc94`
- Purpose: build `docs/product/coach-plus/ui-parity/BUILD_LIST.md` items 1-11 (Fees list, invoice, monthly invoices) to the V3 prototype, test first.
- Intended destination: merge into `MM/development` by the controller after independent review. No PR opened by this track.
- Skills used: test-driven-development, verification-before-completion.

## Design decisions (recorded, reversible)
- Month chips are previous / current / next month of the academy's today (V3 shows Oct/Nov/Dec around a November today).
- List rows are invoices of the chosen month (V3). Students not yet invoiced are handled by "Create monthly invoices".
- Locked `e2e/acceptance/coach-needs-you-fees-overdue.spec.ts` (AC-03, AC-16) still requires a heading "Overdue" with `fees-overdue-section` above the exact text "Collected for this month". V3 has no such section. Kept (below the month chips, above the headline card) and reported: removing it needs a human-requested contract PR.
- Dispute has no database home today. Candidate SQL adds `fee_invoice_disputes` and `set_fee_invoice_dispute`; until the controller applies it the UI shows an honest "not available yet" state.

## Slices
See the final report and the Fees rows of `docs/product/coach-plus/ui-parity/GAPS.md` for evidence.

## Review fixes (independent review of PR #108: approve with fixes)
- F1 fixed test-first: only missing-table/function codes (42P01, 42883, PGRST202, PGRST205) mean "Disputes are not available yet"; any other read error shows "Disputes could not be loaded. Retry." with a "Retry loading disputes" button and keeps the dispute buttons hidden (e2e FV3-10r red first, then green; FV3-10v covers the missing case).

## Known limits (accepted follow-ups)
- F2: an interrupted bulk "Create these invoices" retry finishes one invoice only (the pending save holds one request); reopen Monthly invoices to create the rest.
- F3: the older Overdue card (per student, active enrolments only, K3 locked test) and the headline Overdue figure (this month's invoices) can show different overdue amounts.
- F4: the Disputed chip persists after the invoice is fully paid until the dispute is resolved.
- F5: credit note and payment matching are not built (no database function; matching parked 10.3-F1).
