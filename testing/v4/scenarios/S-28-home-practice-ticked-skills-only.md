# S-28 Home practice from ticked skills only

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-28. Features: CP-F16. Level: U. Phase: V7. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Home practice suggestions come only from ticked skills; none when no skills

## Given / When / Then
- **Given** a child with some ticked skills.
- **When** a home idea is suggested.
- **Then** suggestions come only from ticked skills; with no ticked skills none is shown.

## Fixtures (fictional only)
skills: coil ticked, glaze unticked; none ticked

## Expected screens (prototype v4 view)
`card` home idea. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- unticking removes the idea
- idea never invents a skill
- coach approval required

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X2 Screen states: apply to this scenario (see negatives above).
- Not applicable: X1, X3, X4, X5, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-28`, written by the lane that builds V7 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v7/`.
