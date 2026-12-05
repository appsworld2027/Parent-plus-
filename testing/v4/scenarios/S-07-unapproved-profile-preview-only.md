# S-07 Unapproved profile: Class Page preview only

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-07. Features: CP-B4. Level: D B. Phase: V6. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given an unapproved profile, when sharing the Class Page, then only preview works and sharing is blocked

## Given / When / Then
- **Given** a coach whose provider profile is not approved.
- **When** they open Share the Class Page.
- **Then** only Preview works; sharing (link, QR) is blocked with the reason.

## Fixtures (fictional only)
profile status Draft, Submitted, Approved

## Expected screens (prototype v4 view)
`pview`, `sharekit`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- status Rejected/Suspended/Expired also blocked
- direct API call to publish is denied
- preview never exposes child data
- approval changes enable sharing only after refresh

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X2 Screen states: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X1, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/coach-page.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-07`, written by the lane that builds V6 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v6/`.
