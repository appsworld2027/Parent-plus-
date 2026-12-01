# Feature Contract: Coach Plus G3 — make-up classes

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction (30 Nov 2026); not separately approved. Closes trace step "Make-up classes" (REQUIREMENTS 5.3-F1).

## Options and recommendation (reversible)
| Decision | Options | Taken (Recommended) |
|---|---|---|
| Where a make-up lives | (a) write `make_up` into attendance; (b) separate offer record | (b): attendance is tied to the enrolled batch and its history must never change; a make-up never alters the original absence or excused mark |
| Who may be offered | (a) any absence; (b) a student marked excused, or a student enrolled in a cancelled class | (b) |
| Family contact | (a) in-app notification; (b) coach sends a WhatsApp message and logs the family reply | (b); an in-app parent view of the make-up is NOT built (listed as not covered) |
| Time | free text 1 to 120 characters ("Saturday 4 pm") chosen by the coach; no seat or capacity check | as stated |

## Criteria
| ID | Then |
|---|---|
| MK-01 | Coach can offer a make-up with a proposed time to a student who was excused for a class, or who was enrolled in a cancelled class, within that batch; the offer starts as "Offered" and a WhatsApp message names the missed class and the proposed time |
| MK-02 | A student who was present, late or absent (not excused), or a class that was held, cannot be offered one; a blank or over-long time is refused |
| MK-03 | Only one offer per student per missed class |
| MK-04 | Family reply (yes or no) is logged by the coach once; "no" closes the offer |
| MK-05 | "Make-up done" is allowed only after a "yes" and marks the offer Completed; the original attendance and class are unchanged |
| MK-06 | Offer, reply and completion failures show a readable message and keep typed text; double tap acts once |
| MK-07 | Private to the owning coach; parent, stranger, other academy and direct table writes are refused |
| MK-08 | Empty state: "No missed classes to make up." |
Out: in-app parent view of make-ups, capacity checks, automatic scheduling, fees for make-ups.
Tests: tests/makeup-classes.test.ts, tests/makeup-classes-candidate.test.ts (disposable DB), tests/component/MakeupCard.interact.test.tsx. NOT RUN: live run on the preview; real WhatsApp; device; Cezar.
