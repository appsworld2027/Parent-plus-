# Feature Contract: Coach Plus slice A — quick start + safety card

> **Baseline v2 (30 Nov 2026):** slice contract. Where it differs from the Coach Plus prototype, the prototype is the target ([decisions log](../coach-plus/DECISIONS_LOG.md)). Its tests prove this slice, not parity.

AI-drafted under founder direction of 29 Nov 2026; not separately approved. Flag: shows only for a coach with no children and no batches (the quick start) and only on classes where a child has a safety note (the card). No database change.

## Why
A new coach opens the app to an empty Today and must find Students, Batches and Schedule before marking anything. A coach taking a class must remember each child's allergy or health need; the note already exists on the profile but is out of sight at the moment it matters.

## In / Out
- In: one short form (class name, start time today, children, one per line, up to 12) that creates the batch, the children (enrolled) and today's class, then opens attendance. A card at attendance listing safety notes of the children in that class, coach-only.
- Out: voice setup, fees, guardian contacts, recurring schedules, showing notes to parents or other staff, any change to who can read a note.

## Acceptance criteria
| ID | Given | When | Then |
|---|---|---|---|
| QS-01 | a new coach with no children or batches | opens Today | "Start your first class" form shows on Today (below the Needs you card) |
| QS-02 | a coach who already has a child or batch, or data is loading or failed to load | opens Today | the form is not shown |
| QS-03 | blank name, bad time, no children, a name over 100 characters, more than 12 children, start 23:00 or later | taps Create | refused with a plain message; nothing created |
| QS-04 | valid form | taps Create | batch, children (enrolled in it) and today's class are created; attendance for that class opens with nobody pre-marked |
| QS-05 | a step fails (network) | taps Create | message says what is done and what is not; tapping again continues; nothing is created twice |
| QS-06 | the coach finished quick start | returns to Today | the form no longer shows |
| SC-01 | children in the class have safety notes | coach opens attendance | a card "Safety notes for this class (private to you)" lists only those children and notes |
| SC-02 | no child in the class has a note | opens attendance | no card |
| SC-03 | the notes cannot load | opens attendance | a warning says to check health needs yourself; never shown as "no notes" |
| SC-04 | a parent or another academy's coach | tries to read a note by any route | refused (database rule from M2-43, re-run here) |

## Agents may decide alone
Wording, layout, 12-child limit, one-hour class length. Must ask the founder before auto-marking anyone present, adding a paid service, or sharing a note outside the coach.

## Tests
tests/quick-start.test.ts, tests/class-safety.test.ts, tests/safety-notes-candidate.test.ts (SC-04), e2e/quick-start.spec.ts, e2e/class-safety.spec.ts. Hosted real-login check NOT RUN.
