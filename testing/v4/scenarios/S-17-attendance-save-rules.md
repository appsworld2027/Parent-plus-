# S-17 Attendance: none pre-marked, unmarked list, stale roster, single save

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-17. Features: CP-E1. Level: D B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Attendance: nobody is pre-marked; saving with unmarked children lists their names; roster changes while marking cause a review prompt; saved class cannot be saved twice

## Given / When / Then
- **Given** a class with 12 children.
- **When** the coach saves with some unmarked, the roster changes mid-marking, then saves again.
- **Then** nobody is pre-marked; unmarked names are listed; a roster change prompts review; a saved class cannot be saved twice (corrections need a reason).

## Fixtures (fictional only)
12 children, 2 added after open

## Expected screens (prototype v4 view)
`attendance`, `attview`, `correct`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- save with 0 marks
- all Excused
- double tap
- stale edit on second device (X4)
- offline keeps draft (see S-19)
- child leaves mid-marking

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X5, X6, X7, X8 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/workspace-attendance.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-17`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
