# S-13 Invite claim, approve, wrong-child rejected

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-13. Features: CP-G1 CP-G2. Level: D B. Phase: V3. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Invite link sent; parent claims; coach approves; a wrong-child claim is rejected and nothing becomes visible

## Given / When / Then
- **Given** a coach inviting a verified parent email.
- **When** the parent claims, the coach approves; a second parent claims the wrong child.
- **Then** approved parent sees only their child; the wrong-child claim is rejected and nothing becomes visible.

## Fixtures (fictional only)
parent@creative.test claims Ria; other@creative.test claims Ria (wrong)

## Expected screens (prototype v4 view)
`families`, `invite`, `claim`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- invite text contains no child content
- expired invite
- re-used link
- claim with unverified email denied
- direct API read of another child denied (RLS)

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X9, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/parent-identity-database.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-13`, written by the lane that builds V3 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v3/`.
