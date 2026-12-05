# S-44 Safeguarding alert failure shows call now

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-44. Features: CP-K5. Level: B. Phase: V8. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Urgent safeguarding case: if the alert to the owner fails, the coach sees "call now"; emergency number shown; app is not an emergency service

## Given / When / Then
- **Given** an urgent safeguarding case.
- **When** the alert to the owner fails.
- **Then** the coach sees "call now" with the emergency number; the app states it is not an emergency service.

## Fixtures (fictional only)
alert sender returns error

## Expected screens (prototype v4 view)
`safety` case. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- alert succeeds shows reference
- retry
- case private to staff
- missing safety card shows "not provided"

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X2 Screen states: apply to this scenario (see negatives above).
- X10 Connection: apply to this scenario (see negatives above).
- Not applicable: X1, X3, X4, X5, X6, X7, X8, X9 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/safety-flags.test.ts`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-44`, written by the lane that builds V8 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v8/`.
