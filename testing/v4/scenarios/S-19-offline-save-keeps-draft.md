# S-19 Offline save keeps unsent draft

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-19. Features: CP-E1. Level: B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Offline at save: not saved, marks kept as unsent draft, no success message; reconnect asks to review

## Given / When / Then
- **Given** a coach marking attendance with no connection.
- **When** they tap Save.
- **Then** nothing is saved, marks stay as an unsent draft, no success message appears, and reconnecting asks to review before sending.

## Fixtures (fictional only)
toggle offline in prototype / Playwright `context.setOffline(true)`

## Expected screens (prototype v4 view)
`attendance` offline banner. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- success text never appears while offline
- draft survives refresh
- reconnect never sends silently
- second device edited meanwhile gives stale warning

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X4 Two devices: apply to this scenario (see negatives above).
- X6 Navigation: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X5, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-19`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
