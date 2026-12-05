# S-11 Same-name enrol warns, never merges

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-11; PRD R-J3 ("Enrol: one atomic action creating the child record, enrolment, first invoice setup and a parent invite; requires 'parent confirmed joining'; never merges records by name; respects capacity"); journeys `03-coach-journeys.md` stage 5 ("no automatic merge by name"). Features: CP-J3. Level: D B (database and browser). Phase: V6. Owner: P41.

> Pack text: Enrol after trial when a child with the same name exists, then a warning appears and records are never merged by name; parent confirmation is required

## Given / When / Then
- **Given** an enrolled child "Aarav" (guardian phone +910000000101) and an accepted trial request also named "Aarav" whose family has replied yes.
- **When** the coach enrols after the trial.
- **Then** the screen warns "A child with this name already exists. Records are never merged by name."; the enrol creates a separate child (or is refused) and never reuses the existing child record by name; without the recorded parent confirmation it is refused ("Not ready to enrol").

## Fixtures (fictional only)
- Existing children: Aarav (phone +910000000101, guardian "Fictional Parent"); second Aarav in the two-children case (same phone).
- Trial requests: Aarav with phone +910000000202 (different parent) and Aarav with phone +910000000101 (same parent); Meher (+910000000202); Anaya (+910000000101).
- Browser fixture: the fixture backend child "Fictional Ria" is the existing child; trial child also "Fictional Ria".

## Expected screens (prototype v4)
View `convert`. Exact copy: heading "Convert to enrolment" with sub-line "All of this happens together, or none of it."; warning "A child with this name already exists. Records are never merged by name."; label "Parent confirmed joining?"; chip "Yes, confirmed"; button "Enrol"; refusal "Record the parent's confirmation first."; "Already handled."; success "Enrolled. One record, one place used."; also bullets "Child record and roster entry in <batch>" and "Parent invited. No access until you approve."

## Negative and boundary cases
- N1 different parents, same name: two separate children -> S-11 T1.
- N2 same parent, same name and phone: still never merged by name -> S-11 T2 (defect: the current guard reuses the existing child when name and phone match).
- N3 same parent, two children with the same name: refused, nothing created -> S-11 T3.
- N4 enrol twice creates one enrolment and one child -> S-11 T4.
- N5 no parent confirmation, no enrolment -> S-11 T5.
- N6 merge attempted by API is denied -> S-11 T6.
- N7 same phone different name is a new child -> S-11 T7.
- Browser warning copy -> S-11 T8.

## X1 to X10
- X3 Safe saving: T4 (enrol twice = one record) and T3 (refusal creates nothing).
- X4 Two devices: T4 the second enrol attempt is refused after the first.
- X5 Access: T6 the coach role cannot write the merge link directly.
- Not applicable: X1, X2, X6, X7, X8, X9, X10 because the guardian-name length rule is covered by tests/trial-guards-candidate.test.ts, and the scenario adds no list, media, undo or history view.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-11 T1 | db | testing/v4/db/trials/S-11-same-name-enrol.test.ts | different parents, same name: second Aarav created | PASS |
| S-11 T2 | db | same | same name and same phone is not merged | BLOCKED-BY P41 |
| S-11 T3 | db | same | same parent two Aaravs: refused, nothing created | PASS |
| S-11 T4 | db | same | enrolling twice creates one enrolment | PASS |
| S-11 T5 | db | same | no parent confirmation, no enrolment | PASS |
| S-11 T6 | db | same | merge cannot be forced through the API | PASS |
| S-11 T7 | db | same | same phone, different name is a new child | PASS |
| S-11 T8 | browser | testing/v4/e2e/S-11-same-name-enrol-warning.spec.ts | same-name warning copy | BLOCKED-BY P41 (strict run red by expect; default run NOT RUN, see notes) |
