# Feature Contract: Coach Plus G6a — kind check-in

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace step "Kind check-in" (C11). Builds on the existing 3-absence alert and G5b parent messages.

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Who sends | (a) automatic; (b) the coach reviews, edits and approves | (b) |
| Content | (a) free text; (b) a fact-only draft the coach can edit, guarded against predictions, deadlines and comparisons | (b) |
| Channel | (a) WhatsApp only; (b) the in-app thread when the family is connected, else the coach copies the text | (b) |

## Criteria
| ID | Then |
|---|---|
| KC-01 | The card appears on a child's profile only when the latest 3 or more counted classes (not cancelled, already started) were all marked absent |
| KC-02 | The draft names the child, the number of classes and the dates, and asks "Is everything okay?"; it contains no prediction |
| KC-03 | Text with a prediction, deadline, comparison or diagnosis word, blank text, or over 1000 characters is refused with a reason and nothing is sent |
| KC-04 | "Approve and send check-in" sends once (double tap acts once) through the existing family message function; without an active parent connection there is no send button |
| KC-05 | A failed send or load shows a readable message and keeps the text; load failure shows Try again |
| KC-06 | An unmarked class ends the run; the academy name in the draft is not judged by the guard | 
| KC-07 | Dates in the message use the academy time zone |
Known limit: a child in several batches is judged on the latest 12 classes of all their batches together.
Out: automatic sending, reminders, push. The guard is client-side only (the message function checks length).
Tests: tests/g6-rules.test.ts, tests/component/G6.interact.test.tsx. NOT RUN: live preview; device; Cezar.
