# S-25 180s recording auto-stop

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-25. Features: CP-F1. Level: B. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Recording reaches 180 seconds: it stops and uses what was said; no loss

## Given / When / Then
- **Given** a recording at 179 seconds.
- **When** it reaches 180 seconds.
- **Then** it stops automatically and uses what was said; no loss; the coach sees why it stopped.

## Fixtures (fictional only)
fake recorder advancing a clock to 180 s

## Expected screens (prototype v4 view)
`speak` recording. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- 179 vs 180 vs 181 s
- background tab pause
- stop tap at the same moment
- storage failure keeps the text

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X8 Usability: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X5, X6, X7, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-25`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
