# S-08 Page text refuses flat number/phone/child names

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-08. Features: CP-B4. Level: U. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given a page text with a flat number or 10-digit phone, when saving, then it is refused; child names are refused

## Given / When / Then
- **Given** a Class Page text editor.
- **When** the coach saves text with a flat number, a 10-digit phone, or a child name.
- **Then** each is refused with its own reason; clean text saves.

## Fixtures (fictional only)
"Flat 4B Rose Apts", "98765 43210", "Ria is our best", clean "Pinch pots, ages 4 to 7"

## Expected screens (prototype v4 view)
`pview` edit. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- phone with spaces/dashes/+91
- 9 and 11 digits
- child name from the roster
- empty
- 1000+ chars
- Hindi text
- markup like <b>

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/coach-page-text-screening-candidate.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-08`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
