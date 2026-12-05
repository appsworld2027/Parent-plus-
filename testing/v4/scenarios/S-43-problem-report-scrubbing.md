# S-43 Problem report scrubbing

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-43. Features: CP-M5. Level: U. Phase: V8. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Problem report: emails, numbers, child and parent names, tokens are scrubbed; coach checks before sending

## Given / When / Then
- **Given** a problem report draft with personal data.
- **When** the coach previews before sending.
- **Then** emails, numbers, child and parent names and tokens are scrubbed; the coach checks before sending.

## Fixtures (fictional only)
report text with "aarav@x.com", "9876543210", "Ria Sen", "sb_secret_..." (fictional)

## Expected screens (prototype v4 view)
`support` report. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- Indian script names
- token-like strings
- nothing leaves before the coach confirms

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/diagnostics.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-43`, written by the lane that builds V8 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v8/`.
