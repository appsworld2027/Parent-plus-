# S-18 One-minute class, 3 longest-unnoticed, absent excluded

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-18. Features: CP-E3 CP-E4. Level: U B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: One-minute class: topics tapped, 3 suggested children are those noticed longest ago, absent children cannot be noticed, a note naming another child is refused

## Given / When / Then
- **Given** a class just taught.
- **When** the coach taps topics and picks the noticed children.
- **Then** 3 suggested children are those noticed longest ago; absent children cannot be noticed; a note naming another child is refused.

## Fixtures (fictional only)
12 children with last-noticed dates, 2 absent

## Expected screens (prototype v4 view)
`wrap`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- fewer than 3 eligible
- ties broken stably
- note with another child's name refused
- timed run under 60 s (G4)

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X8 Usability: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X5, X6, X7, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/spotlight.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-18`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
