# S-05 Spoken answers to draft path, hidden until approved

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-05. Features: CP-F10. Level: B. Phase: V7. Status: **NOT RUN** until a real run is recorded in `REGISTER.csv`.

> Pack text: Given 4 spoken answers, when the draft path is made, then stages and signs use the coach's words and nothing is visible to parents until approved

## Given / When / Then
- **Given** a tutor answering the four Teaching Path questions by voice.
- **When** the draft path is made.
- **Then** stages and signs use the coach's own words, and nothing is visible to any parent until the coach approves.

## Fixtures (fictional only)
four answers incl. Roman Hindi line "Jab bachcha khud bole..."

## Expected screens (prototype v4 view)
`talk`, `paths`. Compare wording, states (empty, loading, error, offline, held, blocked) with `coach-plus-prototype-v4.html`.

## Negative and boundary cases
- fewer than 4 answers
- empty answer
- transcription fails (type instead)
- parent opens the path before approval sees nothing
- edit after approve creates a new version

## X1 to X10 notes (standard checks, `docs/product/coach-plus/REQUIREMENTS.md`)
- X1 Input: apply to this scenario (see negatives above).
- X5 Access: apply to this scenario (see negatives above).
- X9 History: apply to this scenario (see negatives above).
- Not applicable: X2, X3, X4, X6, X7, X8, X10 unless the builder adds a screen or list that makes them apply.

## Where the test lives
- Existing test (reuse): `none yet`.
- V4 test (independent): `testing/v4/e2e/` named with title prefix `S-05`, written by the lane that builds V7 using this spec; reviewer reruns it fresh.
- Result recorded in `testing/v4/REGISTER.csv`; evidence in `testing/v4/runs/<date>-v7/`.
