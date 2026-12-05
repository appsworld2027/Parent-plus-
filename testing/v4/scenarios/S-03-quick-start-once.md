# S-03 Quick start creates batch/children/class once

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-03. Features: CP-A5 CP-C1. Level: D B. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given a new coach, when quick start has a class name and 3 first names, then batch, children and today's class exist; tapping twice creates one

## Given / When / Then
- **Given** a new coach with no class.
- **When** they enter a class name and 3 first names and tap Create, twice quickly.
- **Then** one batch, three children and today's class exist; second tap creates nothing new; Today shows the class.

## Fixtures (fictional only)
class "Pinch pots", names Ria, Aarav, Kiara

## Expected screens (prototype v4 view)
`quickstart`, `today`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- blank class name
- 0 names
- 51 names
- duplicate first names (warn, no merge)
- retry after a lost response keeps one batch
- Hindi names
- another academy sees nothing

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X4 Two devices: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/quick-start.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-03`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
