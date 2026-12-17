# Q119 independent verification of Q97, Q98, Q114, Q115 (build cfd8cd03)

## Honest limit first
The dev backend degraded in my window: auth 504 and 25 s timeouts, `create_academy` statement timeout (57014) and 100 s hangs repeated, the SQL tool gave "connection timeout". I could create 5 qa-q119 auth accounts but not a coach workspace, so I could NOT re-execute coach-to-parent flows. What I did: (1) re-ran what needs no workspace (sign-in tap targets at 390 and 360, password boundary by REST), (2) read the product source for every FAIL that is a UI or copy claim, (3) audited evidence of all 54 PASS rows (files exist; one missing log) and read the text and screenshots of the 20% sample (seed 119, ids in `sample_ids.txt`), (4) judged every proposed fix. Rows I could not re-run are `NOT RUN`, agrees `-` in VERIFY.csv.

## Disagreements
1. Q98-FEE-03 (FAIL): disagree, should be PASS. Its own expected text allows "or clearly says which month it will bill"; the screen says "Invoices for January 2027" with Dec/Jan/Feb chips. Default to next month is deliberate (FeesScreen.tsx:61,349). Keep only as an S4 UX suggestion; Q98-D03 should drop the "default month" claim and keep only the confirm-label mismatch (FEE-03c, not re-run).
2. Q97-FR-02 (PASS): disagree, should be FAIL S4. Expected is a plain "sign in instead of waiting for a mail"; screen leads with "Check your email... a confirmation message will arrive" and a 57 s resend timer, which also contradicts the 5 Dec founder directive (no e-mail confirmation). Draft Q119-D01 filed.
3. Q97-FR-03 (PASS): weak, not wrong. It proved only that 8 chars is accepted. I proved the 5-char refusal (422, "at least 6 characters"). Now sound.
4. Q97-UX-02 screenshot was taken while "Loading today's classes" was visible, so the screenshot alone does not prove the stub. Source proves it (inboxTabs comment: Schedule arrives with waves 4 and 5). FAIL stands.
5. Q114-01 PASS cites scripts/d2.log which does not exist (d2.js does; png exists). Minor evidence gap.

## Confirmed FAILs (re-run or source)
Q97-FR-01 (re-run live), FR-05, FR-06, UX-01, UX-02, MON-01 (raw link text), Q114-02, Q114-05, Q98-D07 (candidate migration `supabase/candidates/202612161030_fb16_pending_changes.sql` is not applied). The other FAILs (Q97 FR-07, FR-10, GUE-01/02, NF-02, NF-05, NF-09, UX-03/05/06/13/14; Q98 ATT-03, MSG-01, MSG-03, FEE-05, FEE-03c; Q114-03, 07, 08, 11) are plausible and consistent with code, not re-run.

## False positives / over-statement
- Q98-FEE-03 (above). Q97-FR-10 and Q114-11/Q114-08 (slow load, slow sign-in) are contention-dependent: the dev DB was visibly saturated, so S3 should be provisional until re-measured on a quiet backend (Q97 already capped D08 at S3; I would keep S4 until re-measured).
- Q97-D13 / ATT-01 "third reproduction" of the attendance save hang (REJ-06): in my window every write RPC timed out, so this is more likely environment contention than an attendance-specific lock bug. Do not reopen REJ-06 as a product S3 without a run on a quiet database. Q98 reached a clean save twice (ATT-01 PASS), supporting this.

## Fix review (for P125)
Correct, minimal, safe: Q97-D01 (but ship "hide tab" first), D02, D07, D09 (shared minHeight 44), D11, D12; Q98-D04, D05, D07 (apply the existing candidate under rule C2, additive, then re-run); Q114-D01 (also fix AuthGate.tsx:303, which the draft does not name), E03, D04.
Needs change: Q98-D02 (invoice due date): "due_on = max(10th, today+7)" changes money semantics server-side; make it a PROVISIONAL product decision first, add the test, keep existing invoices untouched. Q98-D01: reusing the parent thread component on the coach side is larger than minimal; a small step is to route the row to the existing thread with reply box. Q97-D15: check whether a server limit already exists before adding 1,000. Q97-D10: whole-word match on names can still leak a child's first name if it is a common word; keep screening strict, fix the message to name the word. Q97-D08 "retry twice then error": fine, plus a test with a delayed RPC. Q114-D06 "15-20 s deadline" is acceptable but do not claim the service is slow when it may be the user's network; use neutral wording.
Unsafe as written: none.

## Missed issues
Q119-D01 (sign-up copy). Not otherwise found; coverage of staff, fees confirm/receipt on V4+, feedback studio, make-up/cancel and 360/1280 passes remains absent in all lanes.

## Verdicts
- Q97: ACCEPT WITH CHANGES. Strongest lane; 41 PASS plausible, FAILs real. Change FR-02 to FAIL, treat slow-load and attendance-hang as provisional, 4 charters still NOT RUN.
- Q98: ACCEPT WITH CHANGES. Drop FEE-03 FAIL, keep FEE-05 as a product decision, 9 rows NOT RUN; its unreproduced "saved but 0 rows" lead should stay a lead.
- Q114: ACCEPT WITH CHANGES. The 6 FAILs are low-risk copy and polish; 24 of 34 rows NOT RUN, needs the Q114b re-run it already proposes; missing d2.log.
- Q115: ACCEPT WITH CHANGES (as an honest BLOCKED record only). 60 of 60 BLOCKED(backend) is credible (I saw the same outage), but it is zero product coverage and must be re-run when auth is stable. Do not count it toward coverage.
