# S-21 Shared first name, needs assigning, approve blocked

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-21. Features: CP-F3. Level: U B. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Two children share a first name: the sentence goes to "needs assigning"; approve is blocked until the coach assigns or discards it

## Given / When / Then
- **Given** two children both called Ria.
- **When** the coach speaks "Ria made a lovely flower".
- **Then** the sentence goes to Needs assigning and Approve is blocked until the coach assigns or discards it.

## Fixtures (fictional only)
prototype sample P-2 (roster RB)

## Expected screens (prototype v4 view)
`speak` review (Needs assigning). Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- assign to either child works
- discard works
- full name "Ria Das" auto-assigns
- two names in one sentence also goes to Needs assigning

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X3 Safe saving: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-21`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
