# S-37 Missed 2 classes check-in, dismiss hides

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-37. Features: CP-H4. Level: U B. Phase: V4. Owner lane: P42. Tests written independently by the P45 test lane.

> Pack text: Missed the last 2 recorded classes: kind check-in appears with a fact only; sending is in-app; dismiss hides it

## Given / When / Then
- **Given** batch "Clay Saturday" with 4 recorded classes (14, 21, 28 Nov and 5 Dec 2026): Fictional Aarav absent on 28 Nov and 5 Dec; Fictional Kiara absent only on 5 Dec; Fictional Dev present throughout.
- **When** the coach opens Today.
- **Then** one card "Worth a kind check-in" lists Aarav only, with the fixed fact message ("we missed Fictional Aarav in the last two ... classes. Hope all is well. No reply needed if you are busy."); it is sent inside the app (not WhatsApp); Dismiss hides it and it stays hidden for the same pair of classes; a later, different pair of absences can bring it back.

## Fixtures (fictional only)
Students s1 Aarav, s2 Kiara, s3 Dev enrolled from 2026-09-01; sessions c1..c4; now 2026-12-05 12:00Z. Variants: absent/present/absent, absent then excused, a cancelled newest class, one recorded class only, archived child, ended enrolment, three straight absences, later pair on 19 and 26 Dec.

## Expected screens (prototype v4)
`checkins`: heading "Worth a kind check-in", sub "Only a fact: missed the last 2 recorded classes. The app does not guess why or who will leave. Only you see this.", card per child with “Hello, we missed <name> in the last two classes. Hope all is well. No reply needed if you are busy.”, buttons "Send in Parent Plus" (v4 override of the WhatsApp button) and "Dismiss", empty "Nothing to check." Product card: same heading and sub, message with academy and batch, "Dismiss for <name>". The in-app-only rule is checked on controls (a "Send in Parent Plus" button, no wa.me link, no WhatsApp button), not on any explanatory sentence (round 2: an earlier draft of this spec invented one; it is not in the prototype). Error: "Check-ins could not be loaded. Nothing was changed." with "Try again".

## Negative and boundary cases
- N1 absent, present, absent: no check-in (T2).
- N2 excused is not absent (T3). Open question recorded: excused counts as not absent here, following the prototype.
- N3 dismissed does not reappear for the same pair; a later pair is a new card (T7, T8).
- N4 no WhatsApp: the card has no wa.me or WhatsApp link (T13); the loader still fetches phone numbers for a button that no longer exists (T14, BLOCKED).
- N5 cancelled class is not recorded (T4); one recorded class only (T5); archived child or ended enrolment (T6).
- N6 3 straight absences are never silently dropped: a check-in or an attendance alert covers them (T8b). The product shows the check-in at exactly 2 and the absence alert from 3; whether 3 should also show the kind check-in is an open product question.
- N7 an unrecorded class between two absences ends the run in the product ("never alert on missing data"); the pack says "recorded classes", so a skipped unrecorded class could also be read as in-run. Open question; not asserted.
- N8 wording: no prediction, deadline or comparison (T10, T11); sending is one in-app message call (T12).

## X1 to X10
- X5 Access: only the coach sees the card; an archived child or ended enrolment never appears (T6); the send goes to one linked family thread (T12).
- X8 Usability: a fixed, kind, fact-only message and a dismiss that sticks (T7, T10).
- Not applicable: X1 (no free text unless the coach edits, checked by T11), X2, X3, X4, X6, X7, X9, X10 because the card is a derived read with a local dismiss list (corrupt or oversized storage is covered by T9).

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-37 T1-T7, T8, T8b, T9-T13 | unit | testing/v4/unit/classday/S-37-checkins.test.ts | candidates, non-consecutive, excused, cancelled, new joiner, archived/ended, dismiss, new pair, 3 straight absences, storage fallback, message wording, prediction refused, in-app send, no WhatsApp link | PASS (14) |
| S-37 T14 | unit | same | loader reads no phone numbers | BLOCKED-BY P42 |
| S-37 T15 | unit | same | in-app send button "Send in Parent Plus" on the card | BLOCKED-BY P42 |
