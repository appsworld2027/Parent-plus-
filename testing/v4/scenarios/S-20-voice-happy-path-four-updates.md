# S-20 Voice feedback happy path, four updates

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-20. Features: CP-F1..F5. Level: U D B. Phase: V2. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Happy path: coach speaks about Ria, Aarav, Kiara and Vihaan; drafts show one note each; approve publishes four in-app updates, each visible only to its family

## Given / When / Then
- **Given** a batch of Ria, Aarav, Kiara, Vihaan.
- **When** the coach speaks the sample, reviews the drafts and approves.
- **Then** one note each, a batch note for the group remark, four in-app updates, each visible only to its own family; push body is content-free.

## Fixtures (fictional only)
prototype sample P-1 (testing/v4/eval/prototype-samples.json)

## Expected screens (prototype v4 view)
`speak` steps start, recording, review, done. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- approve with an empty draft refused
- double tap approve publishes once
- another family cannot read
- edit before approve respected
- audio deleted on approve

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X3 Safe saving: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X1, X2, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `tests/feedback-journey.test.ts`.
- V4 test (independent): `testing/v4/unit/` named with title prefix `S-20`, written by the lane that builds V2 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v2/`.
