# S-23 Cross-child mention refused

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-23. Features: CP-F5. Level: U B. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Voice about Ria mentions "unlike Aarav": approve is refused with "remove Aarav"; nicknames are not detected so the coach checks

## Given / When / Then
- **Given** feedback for Ria that mentions Aarav.
- **When** the coach tries to approve.
- **Then** approve is refused with "remove Aarav"; nicknames are not detected so the coach checks; no text naming another child ever reaches a family.

## Fixtures (fictional only)
prototype sample P-4 and eval cases E-41 to E-46

## Expected screens (prototype v4 view)
`speak` review. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- possessive "Aarav's"
- Hindi mention
- name appearing only after an edit is re-checked on approve
- direct API approve is refused too

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-23`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
