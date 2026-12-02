# Coach Plus UI parity: build list (Track H, 1 Dec 2026)

Authority: V3 prototype. Each item is one test-first slice (acceptance test or component test first, shown failing). Evidence: `GAPS.md` and the `cmp-*.png` pairs. Section IDs are the V3 requirement tags shown under each title in the prototype. Constraints: locked `e2e/acceptance/**` names (Feedback, Profile, Listing) change only through a human-requested contract PR; K2/K3 wording stays; no Coach role in the app (K4).

## P1: Fees (money screens, highest founder visibility)
1. Fees list: replace the "Billing month" text field and Show month with Oct / Nov / Dec month chips (V3 Fees, 10.2-F1).
2. Fees list: collected-of-total headline with a progress bar and "Due X · Overdue (this month) Y" line (V3 Fees, 10.1-F1).
3. Fees list: per-student rows (initial avatar, name, "batch · month · amount", balance if part paid, status chip Paid / Overdue / Due) opening the invoice (V3 Fees, 10.2-F2).
4. Fees list: All / Overdue · all months / Due / Paid / Voided filter chips (V3 Fees, 10.2-F3). Overdue wording stays per K3.
5. Fees list: "Review all overdue follow-ups" button on the summary card (V3 Fees, 10.2-F4).
6. Fees list: remove the My week and Fee plan helper cards from the top of Fees; move "Fee plan" to a bottom action row with "Create monthly invoices" (V3 Fees, bottom row; from the prototype source, not seen in the PNG).
7. Fees list: subtitle "A record of money received outside the app. Coach Plus takes no payment." (V3 Fees).
8. Invoice: title "Student · YYYY-MM", chips Paid / Balance, "batch · amount fixed at X · due date" line (V3 Invoice, 10.2-F1..F4, 9.3-F1).
9. Invoice: Receipts list with amount, date and "UPI (outside app)" style method, and a Reverse action in place of Correct manual record (V3 Invoice, 10.2-F3).
10. Invoice: Corrections block with required reason, Void invoice, Open dispute, Preview receipt to this family (V3 Invoice).
11. Monthly invoices screen: month chips and "N invoices · total" with one Create these invoices button (V3 Monthly invoices, 10.2-F1).

## P1: Students
12. Students list: Search by name with a Search button first, then batch chips plus Archived chip; move Refresh, Scan student list, Add a student to a lower or menu position (V3 Students, 3.2-F1).
13. Students row: show "N% attendance · update <date>" (or "no update yet") and the batch name (V3 Students, 3.2-F2).
14. Students row: Fee overdue chip for children with an overdue invoice (V3 Students, 3.2-F2; needs a fees read).
15. Students row: chevron row opens the profile; Edit and Archive move inside the profile (V3 Students).
16. Student profile: header "Name", "Age N · level · record id" line (V3 Student, 3.2-F1).
17. Student profile: private safety fact banner at the top (V3 Student, 3.2-F4).
18. Student profile: Enrolments card with status chip and From date, plus Pause, Leave this batch, Transfer (V3 Student, 3.2-F5).
19. Student profile: Parent connection card with Approved chip, "A contact is not a Parent account." and Disconnect parent (V3 Student, 8.2-F2).
20. Student profile: Photo and video consent card with Permitted chip and Record withdrawal (V3 Student, 8.3-F1).
21. Student profile: drop the large avatar card and the photo upload card from the top order; keep Add photo lower (V3 Student).

## P2: Schedule
22. Schedule: horizontal date strip replacing the date input and Show date (V3 Schedule, 5.1-F1).
23. Schedule: day heading plus class rows with initial avatar, "time · room · N children" and a status chip (V3 Schedule, 5.1-F2).
24. Schedule: Weekly rhythm list of batches with "Next: day time" (V3 Schedule, 5.1-F3).
25. Schedule: Missing attendance list with a Not marked chip (V3 Schedule, 5.2-F1).
26. Schedule: bottom chips Add a class, Repeating schedule, Holidays; remove the full-width Create a class, Mark this day as a holiday and Refresh classes buttons (V3 Schedule, 5.2-F2).
27. Schedule: drop the "Note to families" field and the timezone line from the first screen (V3 Schedule).

## P2: Post (Feedback)
28. Post: show the form directly on Post update (Batch select, Whole batch / One child chips); "Write feedback" button removed (V3 Post, 8.1-F1).
29. Post: One child shows a child chip picker (V3 Post, 8.1-F2).
30. Post: Reusable snippets chips Effort, Confidence, Try at home append to the note (V3 Post, 8.1-F3).
31. Post: "What happened today?" multi-line field with placeholder (V3 Post).
32. Post: Skills worked on chips and Milestone field (V3 Post, 8.2-F1).
33. Post: Try at home field and review-audience-before-publish step (V3 Post, 8.3-F2). The title and subtitle already match.
34. Post: remove the Coach space / Parent space toggle from this screen (not in V3).

## P3: Menu
35. Menu: "Menu" title and a row list with avatar, title, subtitle, chevron replacing "Setup & support" and Your account buttons (V3 Menu).
36. Menu rows, in V3 order: Reports, Messages and announcements, Updates, Trials, Batches, Profile and verification, Listing, Staff and roles, Support and safety, Settings and account, Activity history (Owner). Each opens its existing screen where one exists; one slice per missing screen (Staff, Activity history, Updates list).
37. Menu: "New in v3" list (All coach journeys, My Teaching Path, Child cards, My Class Page, Waitlist and seats, My Week, Packs terms camps, Quick start) linking to existing screens (V3 Menu).
38. Menu: move Connection status, diagnostics, holiday add, support cases and the font licence note under Support and safety / Settings (not on the Menu root).

## Cross-cutting
39. Dismiss the "Signed in" toast automatically after a short time so it does not cover the header in screenshots (app behaviour; V3 has no such toast).
40. Run a pixel diff per screen after items for that screen ship, and only then mark Look MATCHED. Replay one V3 interaction per screen before marking Behaviour MATCHED.

## From pixel diff (Track N, 2 Dec 2026; evidence in PIXEL_DIFF.md)
Ordered by how much of the screen each fix changes. Each is a look change only unless stated; items 41-43 are shared and shrink every screen's diff.
41. Vertical rhythm: match V3 spacing (title to subtitle about 8-12 px tighter, block gaps, row heights 60 px) in the shared screen header and list-row components; every band below y 168 differs on all ten screens.
42. Typeface: use the V3 font (Inter-like) for all text, or record the licence decision (K-note); this alone turns every text line red.
43. Shared buttons: replace the full-width light bars (Search, Add a student, Scan student list, Refresh invoice, Back to fees, class actions) with V3 compact chips or plain rows (Schedule 504-588 band 75%, Students, Invoice).
44. Bottom nav: labels regular 13 px not small bold 11 px, Post box 2 px taller with larger plus, bar 3 px higher, larger tab glyphs.
45. Top bar: title block 4 px higher, grouped 44 px icon buttons with 8 px gaps, smaller bell glyph.
46. Today: build the missing blocks V3 shows under the hero (Run one-minute class card, Timing clash row, kind check-in row) or record them as parked; move the Follow-ups form and the Messages-error card below Needs you or into their own screens; add the user name to the greeting.
47. Schedule: class actions as a plain tappable row (no four white bars), Weekly rhythm rows with a chevron, Missing attendance visible without scrolling.
48. Post: remove the "Observation draft" intro card and "Feedback batch" label so the form starts at Batch like V3 (needs the contract change in CONTRACT_NEEDED.md for the locked specs); drop the duplicate Reusable snippets block and the Selected students counter above the note.
49. Students: remove the eyebrow line and the footer sentence; compact Search button; Add a student and Scan student list as chips under the list.
50. Student profile: amber Safety banner (also when "not provided"); Pause (needs data model); Edit details and Add to another batch as chips; remove the extra "Connect this parent" card from the first screens or move it lower.
51. Fees: tighten row height from about 74 to 61 px, smaller month chips, follow-up button as a chip.
52. Invoice: chips row under the subtitle, Receipts above the action card, drop Refresh invoice and Back to fees bars (top bar back covers it).
53. Menu: avatar colours per title as V3, drawn chevron, 60 px rows.
54. Pixel-diff harness: seed the fixture with the V3 sample names and amounts and run under `E2E_NOW` so like-for-like text overlaps; add Coach role once K4 is decided; re-run `scripts/ui-pixel-diff.py` after each item and keep the table in PIXEL_DIFF.md current. Only a diff limited to dev chrome and font may move a Look verdict to MATCHED.
