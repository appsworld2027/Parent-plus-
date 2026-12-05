# S-27 Monthly card on a thin month; approval withdrawn when records change

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-27 ("Monthly card on a thin month says little was noted and implies nothing; if records change after approval, approval is withdrawn and recheck is required"); `08-rules-states-data.md` (state model "Child card: Ready to check, Approved (with signature of records), Withdrawn when records change"; rule 13 "thin data says so"); `09-ai-privacy-safeguarding.md` guardrails 3 and 4 (no diagnosis, no labels). Features: CP-F14. Level: U B (unit; the browser leg waits for the card screen). Phase: V7. Owner of the open parts: P44 (progress lane).

> Pack text: Monthly card on a thin month says little was noted and implies nothing; if records change after approval, approval is withdrawn and recheck is required

## Given / When / Then
- **Given** Aarav Test (age 5) in November 2026 with exactly one coach observation (4 Nov, "Rolled a coil pot with help.") and no other facts (1 fact is thin; 2 facts is not thin; 0 facts is empty).
- **When** the coach opens his November card, approves it, and afterwards one more attendance mark is added or edited for November.
- **Then** (a) the card says little was noted and implies nothing about the child; (b) at the moment the record changes the approval is removed, the coach sees "The records changed after you approved this card. Check it again." and must approve again; (c) the parent sees a card only while it is Approved; (d) with zero facts the card cannot be approved.

## Fixtures (fictional only)
Academy "Fictional Clay Studio", time zone Asia/Kolkata, month 2026-11. Child "Aarav Test" (others: "Meera Test"). Marks: `{present, 2026-11-03T12:00Z}`. Notes: `{2026-11-04T08:00Z, "Rolled a coil pot with help."}`, `{2026-11-05T08:00Z, "Seems slow, maybe ADHD"}`, `{2026-11-05T08:00Z, "Better than Meera Test today"}`. Next-line text "Will be fluent in 6 weeks". Approval signature = the list of (came, total, topics, observations) as in prototype `cardSig`.

## Expected screens (prototype v4)
View `card` (title "<name> · November", sub "This card compares no child with another."), list view `cards` ("November child cards", pills "Little to show" when fewer than 2 observations, "Ready to check", "Approved"). Exact copy: thin month "Only a little was noted this month. This says nothing about how the child is doing."; withdrawal "The records changed after you approved this card. Check it again."; approved "Approved. Share it with this family only."; buttons "Approve card", "Reopen to edit", "Use a suggested idea"; sections "Attendance", "What the class worked on while <name> was there", "What the coach saw"; empty attendance "No saved attendance"; empty topics "Not recorded"; nothing to approve "There is nothing recorded to share yet.". States: empty month (above), loading and offline = refuse approve with the offline banner, never a false "Approved"; load error = no card, no zero. Existing text report (v3, `monthlyReport`) says "Not much was recorded this month, so this is a short update." and "Nothing was recorded this month."; the two wordings differ (open question below).

## Negative and boundary cases
- N1 zero observations and no attendance: empty, "Nothing was recorded this month.", no class line, no next line -> S-27 T1; approving it is refused with "There is nothing recorded to share yet." -> S-27 T10.
- N2 boundary of thin: 1 fact is thin, 2 facts is not thin -> S-27 T2.
- N3 a thin month implies nothing: no rank, comparison, prediction, percentage, "behind/ahead/struggle/concern/improve" -> S-27 T3.
- N4 promise language in the next line (`Will be fluent in 6 weeks`) is left out with the reason shown -> S-27 T4.
- N5 no diagnosis or labels: "slow", "ADHD" in a coach note raise the review warning -> S-27 T5.
- N6 another child's name never enters this child's card -> S-27 T6.
- N7 the exact thin-month sentence is on the card page -> S-27 T7.
- N8 an edit after approval withdraws it and shows the exact withdrawal sentence -> S-27 T8.
- N9 parent sees only Approved cards; table keeps student, month, status (approved or withdrawn), signature, idea -> S-27 T9.

## X1 to X10
- X2 Screen states: T1 empty month text, T7 thin text, T10 nothing-to-share refusal; loading and error states are the builder's, covered by T9 (no card row means no parent view).
- X9 History: T8 and T9 require the approval, its signature and the withdrawal to be stored (status approved or withdrawn, signature) so that the change is traceable.
- X5 Access: T9 requires the parent read to be limited to Approved cards.
- Not applicable: X1 (no free-typed field beyond the idea line, covered by S-28), X3 (approve is a single idempotent state change), X4, X6, X7, X8 (no photo, undo or bulk action), X10 (offline approve refusal is part of the card screen; flagged to the builder, not a separate test).

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-27 T1 | unit | testing/v4/unit/progress/S-27-monthly-card-thin-month.test.ts | zero observations: empty, says nothing recorded | PASS |
| S-27 T2 | unit | same | two facts not thin, one fact thin and says little was noted | PASS |
| S-27 T3 | unit | same | thin month implies nothing | PASS |
| S-27 T4 | unit | same | promise language in next line left out | PASS |
| S-27 T5 | unit | same | label words flagged for review | PASS |
| S-27 T6 | unit | same | other child's name kept out | PASS |
| S-27 T7 | unit | same | card page shows the exact thin-month sentence | BLOCKED-BY P44 |
| S-27 T8 | unit | same | changed records show the exact withdrawal sentence | BLOCKED-BY P44 |
| S-27 T9 | unit | same | child_card stored with signature; parent reads approved only | BLOCKED-BY P44 |
| S-27 T10 | unit | same | approve with nothing recorded refused with exact copy | BLOCKED-BY P44 |

Open questions: which thin wording wins (prototype card sentence vs the v3 report sentence)? The test requires the prototype sentence on the card page and accepts either wording in the text report. Source-text oracles are used for T7 to T10 because no card module exists yet.
