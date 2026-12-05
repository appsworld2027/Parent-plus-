# S-24 Transcription failure retry, 24h audio retention

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-24. Features: CP-F2. Level: D B. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Transcription fails or times out: coach sees retry and keeps the audio up to 24 hours; nothing is sent; after approve or discard the audio is deleted

## Given / When / Then
- **Given** a recording whose transcription fails or times out.
- **When** the coach views the result.
- **Then** a retry is offered, the audio is kept up to 24 hours, nothing is sent; after approve or discard the audio is deleted.

## Fixtures (fictional only)
prototype sample P-5 "(audio unclear)"; fake transcriber returns error/timeout

## Expected screens (prototype v4 view)
`speak` failure state. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- retry succeeds
- 24h purge
- discard deletes audio now
- audio and text never in logs
- offline during retry shows wait

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X2 Screen states: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X4, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-24`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
