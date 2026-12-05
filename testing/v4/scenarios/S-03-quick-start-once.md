# S-03 Quick start creates batch, children and today's class once

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-03; `03-coach-journeys.md` stage 2 ("Quick start must never create duplicates if tapped twice"); `08-rules-states-data.md` rule 3. Features: CP-A5, CP-C1. Level: D B. Phase: V6. Owner of open gaps: P41.

> Pack text: Given a new coach, when quick start has a class name and 3 first names, then batch, children and today's class exist; tapping twice creates one

## Given / When / Then
- **Given** a new coach (academy "Fictional Academy", time zone Asia/Kolkata) with no batch and no child.
- **When** they enter class name "Pinch pots", start time 17:00 and the names Ria, Aarav, Kiara (one per line) and tap Create twice quickly (double click, or a repeat after a lost reply).
- **Then** exactly 1 batch "Pinch pots", 3 children (each enrolled in that batch) and 1 class today 17:00 to 18:00 exist; the second tap and any retry create nothing new; the coach lands on attendance showing "0/3 marked" (nobody pre-marked).

## Fixtures (fictional only)
- Academy id `academy-1`, time zone `Asia/Kolkata`; today `2026-12-10`.
- Class name "Pinch pots"; start time `17:00`; names `Ria`, `Aarav`, `Kiara`; Devanagari name `आरव`, `रिया शाह`.
- Fake backend that upserts by id (the real services use the ids minted by `nextPlan`).

## Expected screens (prototype v4)
- View `quick`: heading "Start with one class", sub line "No forms yet. One class and a few first names give you something to use today.", fields "Class name", "Type", "Day and time", "First names, one per line", buttons "Use sample register photo instead" and "Create my class", footer "Ages, fees and parent details can wait."
- View `quickdone`: "<class> is ready", "3 children", then "Pick your next step".
- Prototype errors: "Name your class." / "A class with this name already exists." / "Add at least one first name." / offline refusal.
- Built app today shows "Start your first class" and "Create class and take attendance" (copy gap, T9 and T13). States: loading and load-error show nothing (no zero-state claim); busy button reads "Setting up…" and is disabled.

## Negative and boundary cases
- N1 blank class name refused ("Enter a class name, up to 100 characters."), 100 characters ok, 101 refused: T6, T12.
- N2 zero names (spaces only) refused ("Add at least one child so you can mark attendance."): T6, T12.
- N3 13 names refused ("Add up to 12 children now; you can add more later."), 12 ok (the product limit; no source gives 50): T6.
- N4 two children with the same first name are both created and warned about, never merged by name (rule 3): T8 (BLOCKED).
- N5 retry after a lost response keeps one batch, three children, one class and the same ids even if the form was edited: T3.
- N6 Hindi and spaced names kept exactly: T7.
- N7 another academy sees nothing: every write carries only the coach's own academy id and its time zone: T4.
- N8 a class name that already exists is refused (prototype): T10 (BLOCKED).
- N9 "today" is the academy date (23:30 UTC on 9 Dec is 10 Dec in Kolkata): T5.

## X1 to X10
- X1 Input: empty required, 100/101 characters, 12/13 names, Indian scripts (N1 to N3, N6).
- X2 Screen states: nothing is shown while loading or after a load error (existing QuickStartGate tests); busy state disables the button (T11 double click).
- X3 Safe saving: double tap saves once, lost response then retry creates no duplicate, failed save keeps the input (T2, T3, e2e QS-05).
- X5 Access: each write is scoped to the coach's academy (T4).
- Not applicable: X4 two devices (single first-run form), X6 navigation (no draft kept beyond the unfinished plan), X7 volume (max 12), X8 usability (reviewed in the general UI lane), X9 history (creation only), X10 connection (a failed step reports and retries; covered by X3).

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-03-T1 | unit | testing/v4/unit/onboarding/S-03-quick-start.test.ts | one batch, 3 linked children, 1 class today 17:00-18:00 | PASS |
| S-03-T2 | unit | same | tapping Create twice at once creates one set | PASS |
| S-03-T3 | unit | same | lost response then retry with an edited form, one set | PASS |
| S-03-T4 | unit | same | every write carries the academy id and time zone | PASS |
| S-03-T5 | unit | same | today is the academy date | PASS |
| S-03-T6 | unit | same | refusals and boundaries | PASS |
| S-03-T7 | unit | same | Hindi names kept | PASS |
| S-03-T8 | unit | same | same first name twice is not merged | BLOCKED-BY P41 |
| S-03-T9 | unit | same | prototype copy "Start with one class" | BLOCKED-BY P41 |
| S-03-T10 | unit | same | existing class name refused | BLOCKED-BY P41 |
| S-03-T11 | browser | testing/v4/e2e/S-03-quick-start-once.spec.ts | double click makes 1 batch, 3 children, lands on 0/3 marked | PASS |
| S-03-T12 | browser | same | blank name and empty names refused, nothing created | PASS |
| S-03-T13 | browser | same | prototype copy on screen | BLOCKED-BY P41 |
