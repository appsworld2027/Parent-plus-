# S-22 Nickname/unknown name unassigned

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-22. Features: CP-F3. Level: U. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Nickname or unknown name: not guessed; text goes to unassigned; coach assigns

## Given / When / Then
- **Given** a roster without "Chhotu".
- **When** the transcript says "Chhotu was very patient".
- **Then** the text is not guessed; it goes to unassigned and the coach assigns.

## Fixtures (fictional only)
prototype sample P-3 (roster RA)

## Expected screens (prototype v4 view)
`speak` review. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- "She also helped tidy up" never attaches to Ria
- Kiki is not Kiara
- Ari is not Aarav

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-22`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
