# Technical and product debt (Parent Plus)

Items parked on purpose. Each has an owner, a trigger for when it must be done, and a status.

| ID | Item | Why parked | Trigger to act | Status |
|---|---|---|---|---|
| DEBT-01 | Retire fictional test data on `parentplus-dev` (auth users fictional.coach / coach2 / parent@example.test, cascaded academies, verified provider row) | Still needed for open manual checks (row 35 and others). Fictional data only, low risk | After row 35 and remaining manual checks close, on founder word | Parked |
| DEBT-02 | Second independent review of migrations 062 (area screening, applied to dev) and 063 (separator allowance, not applied) | Founder chose to wait | Must close before any real family or child data | Waiting |
| DEBT-03 | Row 35: batch archive and restore success path (class 2026-11-30 cancelled; batch still reports upcoming classes) | Founder chose to wait | Must close before real coaches run batches | Waiting |
| DEBT-04 | Enable leaked-password protection in Supabase dashboard for `parentplus-dev` | Founder-only dashboard setting | Must be on before any real login | Founder action |
| DEBT-05 | Native Android push (needs Firebase key from founder) | Parked | Founder supplies key | Parked |
| DEBT-06 | Lunar holiday calendar (holiday prompts cover fixed-date holidays only) | Known limit | Product decision | Parked |
| DEBT-07 | Retry of coach-unwell notice can leave one family untold (no idempotency key) | Open review finding | Before unwell notice is used with real families | Open |
| DEBT-08 | Trial list and shared Accept/Decline reply field without confirm (low) | Open review finding | Next Coach Plus pass | Open |
| DEBT-09 | Fix stale backlog lines for Coach Plus (teaching path, others still unticked) | Docs drift | Next backlog update | Open |
| DEBT-10 | Gap-table fixes list (excused status, attendance correction history, instructor field, cancel reason, retention rules) | Verify whether already covered by P5 before acting | Before pilot | To verify |
| DEBT-11 | Support operator review screen (list parent message reports, mark in review / resolved). Database side is live (202612010001); ankit.mittal.mds02@gmail.com is the only enrolled operator | Founder chose to postpone, 1 Dec 2026 | Must be built before real parent families use message reporting; until then reports are stored with a receipt but nobody can read them in the app | Parked (founder) |
| DEBT-12 | K5 follow-up: safety card still requires the parent-agreement tick (SQL consent_recorded must be true; SafetyCardForm). Founder K5 says drop the tick for now | Found after Track E merged | Before the safety card is shown to founders for testing | Database side DONE (202612010062 applied 1 Dec); client side in PR #103, close when merged |
| DEBT-13 | Known limits from 1 Dec reviews: trial child match compares phone digits exactly and has no lock for simultaneous enrols; Attendance tile 'Not available'; assistant attendance screen and Classes screen show no safety badge; roster safety flags load once per mount; promise-wording screening of teaching-path stage text; coach-about-parent reports have no reader; parent unread badge and message alerts not built | Accepted by reviewers as LOW | Next Coach Plus pass | Open |
| DEBT-14 | Fee invoice disputes: candidate supabase/candidates/202612010071_fee_invoice_disputes.sql (table fee_invoice_disputes + function set_fee_invoice_dispute) is reviewed and its checkpoint is written (docs/product/checkpoints/2026-12-01-db-apply-fee-disputes.md) but NOT applied to parentplus-dev. Fees shows 'Disputes are not available yet' and hides Open dispute until it is applied | Founder chose to keep it as debt, 1 Dec 2026 | Before the Open dispute button is shown to founders for testing | Parked (founder) |
| DEBT-15 | Vercel preview deployments disabled on project parent-plus-varcel (previewDeploymentsDisabled = true) because the free plan hit 100 deployments/day. Production and domains untouched. Set at ~18:55 UTC 1 Dec 2026 on the founder's instruction (pause 24 hours) | Free-plan limit | RE-ENABLE at or after ~19:00 UTC 2 Dec 2026 or when the founder says: update_project previewDeploymentsDisabled=false. Until then no preview URL exists for new branches | Founder instruction, active |
| DEBT-16 | Other tests/specs compute 'today' in UTC and may fail after 18:30 UTC like J18c did: tests/roster-scan-database.test.ts, tests/coach-workflows-database.test.ts, e2e/roster-lifecycle.spec.ts, e2e/support/feesV3.ts, e2e/coach-v3-topbar-today.spec.ts | Found after the J18c fix (PR #110) | Next test-hygiene pass | Open |

Quick fixes done in this record: none. DEBT-04 is a founder-only switch; no code change can do it.
