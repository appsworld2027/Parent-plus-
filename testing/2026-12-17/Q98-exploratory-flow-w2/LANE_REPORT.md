# Lane Q98 (exploratory-flow-w2): cross-role flows, V4+ on by default

Build cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Own accounts only: qa-q98-coach, qa-q98-parenta (Aarav Q98), qa-q98-parentb (Meera Q98); Kabir Q98 has no connected parent. 390px Chrome. Fictional data left in place. No founder seed accounts used.

## What ran (26 rows in RESULTS.csv)
Set-up of a flag-default-on coach with two connected parents; attendance coach -> parent; parent -> coach messages; batch announcement; fee plan, UPI, invoice creation and parent fee view.
Counts: PASS 10, FAIL 6, BLOCKED 1, NOT RUN 9 (see RESULTS.csv for each reason).

## Defects (DEFECT_DRAFTS.csv, 8 drafts, none S1/S2)
D01 message row opens profile not thread (S3), D02 invoice born overdue with full-month charge (S3, money), D03 invoices default to next month and confirm label mismatch (S4), D04 stale error banner beside loaded Needs-you data, D05 absence is a dead end for the parent, D06 send during load gives no feedback and duplicates plus ISO timestamp, D07 404 on RPC list_pending_changes every load, D08 forced M/F gender, overwritten academy name, internal record id.
Not re-reported: QA-DEF-6315/6316/6317 (receipts and fee block), 6318, 6336, 6339.

## Not run and why
Feedback studio cross-role, make-up/cancel, enquiry (public page not served, QA-DEF-6308), parent claim paid/coach confirm/receipt on V4+, CH-45, CH-46, CH-50 (covered by QA-DEF-6339), CH-54, 360/1280px spot checks, a11y pass. Cause: from about 13:00 IST the backend answered every call in 13 s or more, then Supabase REST and the SQL tool timed out entirely (000 after 20-30 s, "connection timeout" twice). Other QA lanes were running on the same machine and dev project, so contention is likely; this is environment, not a product verdict. Rows marked NOT RUN, not PASS.

## Honest limits and corrections
- An early attendance save in a 3-browser run showed "saved" text but the database had 0 rows; two re-runs with network capture saved correctly (RPC 200, rows present, revision 1). Unreproduced, so not filed; worth a Q99 re-run with throttled network. My first assertion matched the words "saved class attendance" already on the screen (weak), so those rows were discarded and rebuilt.
- Several runs had backend-slow load errors ("could not load ... Reference PP-..."); the app copy there is plain and offers Try again (good), but results taken while loading were discarded.
- A fee-start date in the past is refused by design ("starts today or later"); my first expectation was wrong and was re-written, not edited to fit.
- Parent home took 10-26 s to first useful paint in several runs (probably the same backend slowness): needs a clean Q-perf re-measure.
- Scripts are in scripts/ (lib.js helpers; a*.js attendance, m*.js messages, f*.js announcements, h*.js fees, s*.js set-up).
