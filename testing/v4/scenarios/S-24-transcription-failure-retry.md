# S-24 Transcription failure retry, 24h audio retention

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-24; REQUIREMENTS CP-F2; `09-ai-privacy-safeguarding.md` (audio retention, never in logs). Features: CP-F2. Level: U D B. Phase: V2. Owner of open gaps: P38.

> Pack text: Transcription fails or times out: coach sees retry and keeps the audio up to 24 hours; nothing is sent; after approve or discard the audio is deleted

## Given / When / Then
- **Given** a recording whose transcription fails (provider error, 40 s timeout, or "(audio unclear)" = no speech, sample P-5).
- **When** the coach looks at the result.
- **Then** the coach is told the audio is kept up to 24 hours and nothing was sent, a "Try again" is offered that re-uses the same recording (no new recording), nothing is saved or queued, nothing is logged; retry succeeds on the same note; the audio is deleted on approve, on discard, or after 24 hours (23 h 59 min kept, 24 h 01 min purged).

## Fixtures (fictional only)
- Function: fake transcriber throwing, never answering (timeout 25 ms), or returning blank; success text = P-1; note id 2222..., audio path `<academy>/<note>.audio`.
- Database: one voice note per test, a `storage.objects` row for the audio, time moved by shifting `created_at` and `expires_at` together.
- Screen: Post tab, class Clay Juniors, a stand-in recorder; the voice service functions are spies.

## Expected screens (prototype v4)
- View `speak`, step `fail`: "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent." with buttons "Try again" and "Type instead".
- Step `wait` (offline): "You are offline. The recording is kept on this phone and waits to send. Nothing is marked as sent." and button "I am back online".
- Step `start`: "Up to 180 seconds. Audio is deleted when you approve or discard, and within 24 hours. Nothing reaches a parent until you approve."
- Built app today: "The draft could not be made. Your recording is kept. Try again." (asserted as the minimum, R1, T7); no retry button and no offline wait state (BLOCKED tests).

## Negative and boundary cases
- N1 retry succeeds on the same note and only then is the audio deleted: T4, T7, D8, B2.
- N2 the 24 hour purge: 23 h 59 min kept, 24 h 01 min deleted and queued for blob removal: D3.
- N3 discard deletes the audio now: D4.
- N4 audio and text never reach logs or the response body: T5, T6.
- N5 offline during retry shows a wait state and nothing is marked sent: R4.

## X1 to X10
- X2 Screen states: failure, retry, wait and success states of the Speak screen (R1 to R4, B1 to B3).
- X3 Safe saving: a failure saves no draft and deletes no audio (T1 to T3, D2); retry makes the draft once (T4); the purge is repeatable (D8).
- X5 Access: the purge job is not callable by a coach or anon and another coach cannot discard the note (D7).
- X10 Connection: offline keeps the recording and does not claim sent (R4); provider timeout is answered 504 TIMEOUT (T2).
- Not applicable: X1, X4, X6, X7, X8, X9 because no input field, list, report or history screen is added by this scenario.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-24-T1 | unit | testing/v4/unit/voice/S-24-transcription-failure.test.ts | provider error 502, audio kept, no draft | PASS |
| S-24-T2 | unit | same | timeout 504, audio kept, no draft | PASS |
| S-24-T3 | unit | same | no speech 422 NO_SPEECH, audio kept, no draft | PASS |
| S-24-T4 | unit | same | retry succeeds: one draft, audio deleted once (N1) | PASS |
| S-24-T5 | unit | same | nothing written to any log (N4) | PASS |
| S-24-T6 | unit | same | failure body leaks no transcript or path (N4) | PASS |
| S-24-T7 | unit | same | service: same note id on retry, message says recording is kept (N1) | PASS |
| S-24-R1 | unit | testing/v4/unit/voice/S-24-retry-screen.test.tsx | failed draft: "recording is kept", nothing sent | PASS |
| S-24-R2 | unit | same | "Try again" re-asks with the same recording | BLOCKED-BY P38 |
| S-24-R3 | unit | same | copy "We could not turn this into text. The audio is kept up to 24 hours. Nothing was sent." | BLOCKED-BY P38 |
| S-24-R4 | unit | same | offline wait state (N5) | BLOCKED-BY P38 |
| S-24-D1 | db | testing/v4/db/voice/S-24-audio-retention.test.ts | default retention is exactly 24 hours | PASS |
| S-24-D2 | db | same | failed transcription: audio readable, nothing drafted or sent | PASS |
| S-24-D3 | db | same | 23 h 59 min kept, 24 h 01 min purged and queued (N2) | PASS |
| S-24-D4 | db | same | discard deletes the audio now (N3) | PASS |
| S-24-D5 | db | same | draft made: audio marked deleted and queued; approve keeps it so | PASS |
| S-24-D6 | db | same | unapproved draft removed after 7 days, approved kept | PASS |
| S-24-D7 | db | same | purge not callable by coach or anon; other coach cannot discard | PASS |
| S-24-D8 | db | same | purge repeatable | PASS |
| S-24-B1 | browser | testing/v4/e2e/S-24-transcription-retry.spec.ts | failure keeps the recording, nothing sent or discarded | PASS |
| S-24-B2 | browser | same | "Try again" re-asks with the same recording, then the review shows (N1) | BLOCKED-BY P38 |
| S-24-B3 | browser | same | failure screen promises 24 hour retention | BLOCKED-BY P38 |
