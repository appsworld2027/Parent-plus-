# S-25 180s recording auto-stop

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-25; REQUIREMENTS CP-F1. Features: CP-F1. Level: U D B. Phase: V2. Owner of open gaps: P38.

> Pack text: Recording reaches 180 seconds: it stops and uses what was said; no loss

## Given / When / Then
- **Given** a coach recording on the Speak screen at 179 seconds.
- **When** the clock reaches 180 seconds.
- **Then** the recording stops by itself exactly once, the audio that was said is uploaded (no loss, length 180 s), the draft is requested once, and the coach sees why it stopped: "Reached 180 seconds. We used what was said."

## Fixtures (fictional only)
- Fake recording engine returning `{ seconds: 180, blob: "what-was-said" }`; fake timers (vitest) and the Playwright clock; fake microphone and MediaRecorder in the browser.
- Boundaries 179 / 180 / 181 s; engine reporting 181.7 s and 400 s (late timer); service seconds 179, 180, 181; database seconds 179, 180, 181, 0, -5, missing.

## Expected screens (prototype v4)
- View `speak`, step `rec`: "● Recording 180 s", "Reached the 180 second limit. It stops and uses what was said."; step `drafts`: note "Reached 180 seconds. We used what was said."; step `start`: "Up to 180 seconds."
- Built app: "Recording… <n>s of 180s", button "Stop recording", then "Saving your recording…"; messages "The recording could not be saved. Try again." and "The recording could not be uploaded. Try again." and "Recordings can be at most 180 seconds."; the cap reason line is missing (BLOCKED tests T8, B4).

## Negative and boundary cases
- N1 179 s still recording, 180 s stops, 181 s refused or trimmed: T2, T3, T9, D1, D2, B1, B3.
- N2 a background tab whose timer fires late still uploads at most 180 s: T4.
- N3 the Stop tap at the same moment as the cap stops once and uploads once: T5.
- N4 an upload failure after the auto-stop keeps the audio and Try again re-sends it: T6.

## X1 to X10
- X1 Input: length boundaries at 179, 180, 181 and 0 seconds in the recorder, the service and the database (T2, T3, T9, D1 to D3).
- X8 Usability: the coach is told why the recording stopped (T8, B4).
- Not applicable: X2, X3, X4, X5, X6, X7, X9, X10 because this scenario only covers the recording clock; failure states are S-24 and access is S-20.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-25-T1 | unit | testing/v4/unit/voice/S-25-recording-cap.test.tsx | cap is 180 and the screen counts toward it | PASS |
| S-25-T2 | unit | same | 179 s still recording, 180 s stops once and uploads what was said (N1) | PASS |
| S-25-T3 | unit | same | late stop 181.7 s trimmed to 180 s (N1) | PASS |
| S-25-T4 | unit | same | timer 400 s late: one stop, at most 180 s (N2) | PASS |
| S-25-T5 | unit | same | Stop at the moment of the cap: one stop, one upload (N3) | PASS |
| S-25-T6 | unit | same | upload failure after auto-stop keeps audio, Try again re-sends (N4) | PASS |
| S-25-T7 | unit | same | engine that cannot stop: plain message, no upload | PASS |
| S-25-T8 | unit | same | "Reached 180 seconds. We used what was said." shown | BLOCKED-BY P38 |
| S-25-T9 | unit | same | service accepts 179 and 180, refuses 181 (N1) | PASS |
| S-25-D1 | db | testing/v4/db/voice/S-25-note-length.test.ts | 179 s and 180 s stored (N1) | PASS |
| S-25-D2 | db | same | 181 s refused, nothing stored (N1) | PASS |
| S-25-D3 | db | same | 0, negative and missing refused | PASS |
| S-25-B1 | browser | testing/v4/e2e/S-25-recording-cap.spec.ts | 179 s still recording, nothing uploaded (N1) | PASS |
| S-25-B2 | browser | same | 180 s: one note of 180 s, draft asked once | PASS |
| S-25-B3 | browser | same | 181 s: still exactly one note (N1) | PASS |
| S-25-B4 | browser | same | "Reached 180 seconds. We used what was said." on screen | BLOCKED-BY P38 |
