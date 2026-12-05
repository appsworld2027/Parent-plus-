# S-33 Cannot teach today cancels all, no health reason

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-33. Features: CP-D7. Level: B. Phase: V1. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: "I cannot teach today": every class left today cancels in one action with a reason; no health reason is shared; notices await the coach's send

## Given / When / Then
- **Given** a coach with 3 classes today.
- **When** they tap I cannot teach today and give a reason.
- **Then** all remaining classes today are cancelled in one action; no health reason is shared; notices wait for the coach to send.

## Fixtures (fictional only)
three classes today; reason "unwell" must not appear in any notice text

## Expected screens (prototype v4 view)
`today` Cannot teach today. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- a class already finished stays
- a class already cancelled is untouched
- double tap once
- offline refused
- notice text contains no reason words

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X4, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/unwell-notice.test.ts`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-33`, written by the lane that builds V1 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v1/`.
