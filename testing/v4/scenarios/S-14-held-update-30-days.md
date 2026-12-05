# S-14 Held update up to 30 days, none after disconnect

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-14. Features: CP-G4. Level: D. Phase: V3. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Update approved for an unconnected family is held up to 30 days and delivered on connect; after disconnect nothing is delivered

## Given / When / Then
- **Given** an approved update for a family not yet connected.
- **When** the family connects within, or after, 30 days; or disconnects.
- **Then** held update is delivered on connect inside 30 days; after 30 days it expires; after disconnect nothing is delivered.

## Fixtures (fictional only)
update approved day 0; connect on day 29, day 31

## Expected screens (prototype v4 view)
`families` held list. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- exactly day 30
- disconnect then reconnect (no old updates revive)
- two held updates keep order
- held item never visible in push

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X4 Two devices: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X3, X6, X7, X8 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/parent-database.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-14`, written by the lane that builds V3 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v3/`.
