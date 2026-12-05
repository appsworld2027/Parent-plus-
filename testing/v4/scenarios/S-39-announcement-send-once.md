# S-39 Announcement counts, send once, retry failed only

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-39. Features: CP-H3. Level: D B. Phase: V4. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Announcement shows recipient count and unconnected children; send once; failed deliveries are retried only for failed

## Given / When / Then
- **Given** an announcement to a batch with some unconnected children.
- **When** the coach sends, then retries after a partial failure.
- **Then** it shows recipient count and unconnected children; sends once; retry sends only to failed deliveries.

## Fixtures (fictional only)
12 children, 9 connected, 2 failing

## Expected screens (prototype v4 view)
`sendan`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- empty text
- unfilled {template} refused
- resend of delivered not repeated
- no child name in group text

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/class-announcements.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-39`, written by the lane that builds V4 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v4/`.
