# S-26 Photo without consent blocks publish

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-26. Features: CP-F6 CP-K3. Level: D B. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Draft includes a photo for a child without recorded consent: publish blocked for that child with reason

## Given / When / Then
- **Given** a draft that includes a photo of a child without recorded consent.
- **When** the coach publishes.
- **Then** publishing is blocked for that child with the reason; children with consent are unaffected.

## Fixtures (fictional only)
Ria consent=yes, Kiara consent=no

## Expected screens (prototype v4 view)
`speak` / `post` media, `consent`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- consent withdrawn after publish removes from parent view
- batch audience vs private consent
- oversized file
- non-image

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/class-media.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-26`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
