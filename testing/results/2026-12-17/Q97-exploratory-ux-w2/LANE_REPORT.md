# Q97 lane report: exploratory UX, parent and guest (wave 2)

Target MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0, preview parent-plus-varcel-o2jl6n2bj (V4+ on by default), backend parentplus-dev. Run 17 Dec 2026. Own accounts qa-q97-* only; no product code, e2e/acceptance, workflow or founder seed account touched. Two SQL writes on own rows (expired one invite; reads of pg_stat_activity).

## What ran
Real Chromium at 390 (main), 360 and 1280 as a signed-out guest and as a connected parent with two children, plus REST for coach setup. Walked: guest sign-in, invite deep link, sign-up, family setup, add child, connect-coach sheet (wrong, short, valid code, approval, pending, reload), Home (feedback, reactions, today's class, fees, UPI claim, messages, notices), message loop with coach (empty, normal, rapid triple send, Hindi/emoji/HTML text, 6,000 chars, coach reply, offline send, block/cancel/unblock), notifications, Explore, Disconnect confirm, Coach space switch, guest page /c/<slug>, reload and Back mid-flow, tap targets, focus order, offline refresh. CH-34 (draft leakage) and CH-36 (invite states) done by REST plus UI.

## Results (RESULTS.csv, 65 rows): PASS 41, FAIL 18, BLOCKED 1, NOT RUN 4, NOT APPLICABLE 1
- Privacy held: draft note never reached the parent through 7 tables and the announcements RPC; recorded notes cannot be rewritten; family B sees nothing of family A; every unavailable invite state (expired, superseded, wrong guardian, unknown, garbage) gives the same generic message; anonymous preview refused.
- Message loop works end to end (coach reply visible after reload; new-message cue shows; rapid triple tap sends once; offline keeps text; block asks to confirm and the coach is refused while blocked).
- Money: UPI claim recorded once, survives reload with "Waiting for the coach to confirm".
- New findings (DEFECT_DRAFTS.csv, 15 drafts, none S1/S2): Schedule tab is an empty stub (S3); Today's class cards identical with no time (S3); slow load shown as failure (S3); attendance save hang reproduced a third time (S3, BLOCKED row); plus S4 copy, hierarchy, date format, tap-target, duplicate-alert, Back-in-sheet, raw upi link, long-message and page-text-guard issues.
- Already filed, not re-reported: QA-DEF-6319 (offline Refresh silent, row NF-05), 6318 (ended-class signals), 6315/6317 (receipts and fee balance), 6336.

## Not done, and why
CH-28, CH-30, CH-31 (staff charters) NOT RUN: this run stayed on parent and guest; staff accounts not built. HI-03 (Hindi coach persona generated notices) NOT RUN. Real push, WhatsApp and real-device Back NOT RUN (founder-owned). Attendance leg of the coach-to-parent loop BLOCKED by the save hang. Guest readable page could not be seen live (no verified provider profile) so rows are about the not-available path. No journey matrix cell id was walked one by one; coverage is by charter and exploratory theme, not by cell.

## Honest limits
Dev database was shared with other lanes (lock waits, 503-like timeouts), so some slow-load rows are contention-dependent (D08 capped S3). Early script regexes mis-judged four rows (INV-05, UX-09, UX-07, NOT-01); each was re-run with a corrected check and the final CSV holds the re-run result with the reason recorded in the row. One-run rows (not twice): MON-01, GUE-01, FR-05..07, UX-02, UX-05. Q100 should re-run every FAIL.
