# Q66-review: independent functional re-execution (lens: functional)

Own fictional accounts (qa-r3-q66-review-coach/parent/parent2@example.test), studio "Fictional R3 Q66-review Studio", target preview dpl_GFJJHCq7ad3btnCydTcZkkJ8eZmB. Read-only SQL not used.

## Result
Verdict PARTIAL: every PASS/FAIL the lane claimed that I could re-execute was confirmed, but one piece of evidence is wrong and several rows could not be re-run.

Re-executed and CONFIRMED: FIX-2001 (Fees, UPI, I have paid, coach confirm, other-family isolation) plus new QA-DEF-6602; FIX-502 at 390x844 and button position at 1280x800; FIX-2205 parent radios; FIX-509 (0 targets under 24 px on every parent tab and both sheets at 390x844, Home and Add child at 1280x800); FIX-2103; FIX-6101 Students flow; QA-DEF-504 still open (3 nodes per screen with one child; lane's 5-6 had three children); new QA-DEF-6601.

NOT CONFIRMED: QA-DEF-5601 evidence. Its screenshot shows the coach Ria Test connection page with a leftover QA overlay, not the skills checkboxes. Recommend keep "Still open" but recapture.

COULD NOT CHECK: 1280x800 save completion, FIX-6101 Families flow, FIX-409, FIX-5901 enrol, fault injection. From about 00:15 UTC the dev auth/write calls from my browser aborted ("This request could not finish", Saving... hung; curl to the host answered), so no new sign-in or save worked. Not a lane fault.

## Notes
- 20 lane screenshots opened; all consistent except 5601. FIX-5901--03 does not show the refusal text the lane quotes; QA-DEF-504 screenshot shows only the sheet (axe output is in logs).
- FIX-6101 families screenshot shows a full single-use invitation code (dev, fictional); no secret-pattern match.
- Lane commits touch only the Q66 folder. FIX_RESULTS has 7 rows, valid statuses.
