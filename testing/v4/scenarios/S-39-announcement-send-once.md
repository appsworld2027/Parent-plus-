# S-39 Announcement counts, send once, retry failed only

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-39. Features: CP-H3 (9.2-F1, 9.2-F2). Level: D B. Phase: V4. Owner lane: P42. Tests written independently by the P45 test lane.

> Pack text: Announcement shows recipient count and unconnected children; send once; failed deliveries are retried only for failed

## Given / When / Then
- **Given** a batch of 12 children, 9 with an approved parent connection and 3 without, and a delivery that fails for 2 families.
- **When** the coach drafts, previews and sends an announcement, then taps retry.
- **Then** before sending the screen says "9 connected guardians" and "3 children have no connected parent and will not receive it. No family sees another."; the same text to the same batch is accepted once ("This announcement was already sent."); empty text and an unfilled {template} are refused; after a partial failure the list shows "<n> failed" with "Retry failed only", which sends to the failed families only and never repeats a delivered one.

## Fixtures (fictional only)
Database: academy "Fictional Studio", batches "Clay Saturday" and "Clay Sunday", 12 children "Fictional Child 01..12" (child 12 in the other batch until the count test moves it), parents p0..p8 with approved links, an unconnected parent "q", other academy coach; texts "Fictional: class starts at 5 pm sharp", "Fictional: hall closed on Saturday". Seam in the spec: `preview_batch_announcement(target_batch) -> (connected, unconnected)`, table `announcement_deliveries(announcement_id, link_id, status)`, function `retry_failed_announcement(target_announcement)`.

## Expected screens (prototype v4)
`announce` "Announcement" / "Preview the count, then send once." with batch chooser, message boxes (templates), card "<n> connected guardians" / "<m> children have no connected parent and will not receive it. No family sees another.", button "Send announcement" (disabled with 0 recipients), list "<text> . <batch> . in-app record kept . <n> accepted . <m> failed" with "Retry failed only". Errors: "Write the announcement.", "Fill in the missing template value before sending.", "The recipient list changed. Check the new count.", "This announcement was already sent.", offline "You are offline. Nothing was changed or sent." Product screen: "Announce to a batch", "Post", "Posted to <batch>.", "Could not post. Your text is kept — try again."

## Negative and boundary cases
- N1 empty text refused; 500 accepted; 501 refused (db T2, unit U1).
- N2 unfilled {template} refused with the exact sentence (unit U3).
- N3 resend of the same text not repeated (db T6).
- N4 resend of delivered families not repeated: needs deliveries (db T8).
- N5 recipient count and unconnected count (db T7, unit U4).
- N6 other academy coach cannot post; parents cannot post (db T1, T5); a parent sees only their own child; a child in another batch gets nothing (db T3, T4).
- N7 "no child name in group text" is not in the pack row for S-39; no rule is asserted. The class-share update has that rule (S-18 U7). Open question for P42.
- N8 the push for an announcement carries no coach text (unit U6).

## X1 to X10
- X1 Input: 1 to 500 characters, template placeholders refused (db T2, unit U1, U3).
- X3 Safe saving: the same text is sent once; a failed delivery keeps the text and can be retried (db T6, T8).
- X10 Connection: offline says nothing was sent; a partial failure is reported per family, not as success (db T8; unit U5).
- Not applicable: X2, X4, X5 (covered by N6 only for access, not as its own checks), X6, X7, X8, X9 because the scenario is about counts, once-only and retry.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-39 T1-T5 | db | testing/v4/db/classday/S-39-announcement.test.ts | owner posts, other coach refused; empty/501/500; own child only; other batch gets nothing; parents cannot post | PASS (5) |
| S-39 T6 | db | same | same text twice stored once | BLOCKED-BY P42 (second send accepted) |
| S-39 T7 | db | same | count 9 connected, 3 not (preview_batch_announcement) | BLOCKED-BY P42 |
| S-39 T8 | db | same | per-family deliveries and retry_failed_announcement | BLOCKED-BY P42 |
| S-39 U1, U2, U6 | unit | testing/v4/unit/classday/S-39-announcement-rules.test.ts | length bounds, normal text, push carries no text | PASS (3) |
| S-39 U3 | unit | same | unfilled {template} refused | BLOCKED-BY P42 |
| S-39 U4 | unit | same | screen shows "connected guardians" and the unconnected sentence | BLOCKED-BY P42 |
| S-39 U5 | unit | same | "Retry failed only" action | BLOCKED-BY P42 |
