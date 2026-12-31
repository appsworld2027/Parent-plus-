# The coach's voice, Android: state and what is left

IN PROGRESS, 31 Dec 2026 (P555, P557). Requirement: `docs/product/class-listener/ORDER.md` point 2, `CONTRACT.md` decision 25. The measurement: `tests/class-listener/coach-voice/measure/README.md`.

| Part | Does |
|---|---|
| `core/Rule.kt` | the thresholds of the measurement; under 3 s always "unsure" |
| `core/Take.kt` | one sentence read aloud: ends by itself, refuses what is too quiet, short, loud or noisy |
| `core/Sample.kt` | `coach-voice/voice.json`: 512 numbers and an id. **The sound is never written down.** A sentence in another voice is refused. Sentences not read to the end go by “Not now”, by leaving the page and at the next start of the app (`leave`) |
| `core/Model.kt` | the 30 MB model: after a tap, goes on by Range, SHA-256 before every use, outside `coach-voice/` and outside the backup |
| `core/Broke.kt` | after a crash of the C++ engine it rests until another version of the app |
| `CoachVoices.kt`, `ListenerCoachVoiceModule.kt` | recorder's microphone, engine, one piece of work at a time, nothing while a class is recorded |
| `voices.ts` | `voices-<engine>.json`, joined in `App.tsx`; the summary gets the words without marks |

**One library.** IndicConformer uses the same sherpa-onnx, so loading, each stretch and closing are a turn each (`Turns` in the recorder); the words of a class go first between two stretches. The marker of a crash stands only within such a turn. After 20 s without a turn the marks are given up with a reason and made when the class is opened again.

**One microphone.** A sentence borrows it (`Recordings.borrow`), and Start is grey meanwhile. A class wins all the same: it calls the loan back, waits a second at most and records; the sentence is thrown away.

The marks are made when a class is opened and seen the next time it is opened. Marks of a deleted or older sample are not shown.

## Built and run on an emulator (P557, 31 Dec 2026)
The build compiles for arm64 and x86_64: 42 libraries on 16 KB pages, the same permissions as before, no symbol shared with Shruti's engine. The app grows from 76.1 to 134.1 MB, about half of it for the emulator's processor. So the founder's APK holds arm64 alone (`architectures_for` in `scripts/listener/build_checks.py`, proven from the APK itself); only the APK for the emulator holds both.
On an emulator (Android 11, Intel, without KVM, so very slow), with computer voices: linked, greyed out with its reason without the model, nothing fetched before the tap, the model fetched from its real address and right by its hash. The whole journey "voice" passed on GitHub's emulator (Android 17, pages of 16 KB, run 52997998005): sentences, another voice refused, marks in the transcript, delete, Delete all. A real phone and microphone: NOT RUN.

**By hand:** `scripts/listener/build-android.py` for the app; the same with `LISTENER_TEST_SOUND=true` for the emulator only, then `node tests/class-listener/coach-voice/emulator.mjs` (it makes its own sounds); on GitHub the journey "voice" of `android-preview.yml`, job listener-emulator. The module's build unpacks from the engine's package only the classes and the two libraries for arm64 and x86_64. When Maven Central answers 429, an init script must turn every address of it into the mirror (hear README), also for plugins; putting the mirror before it is not enough.

**NOT RUN:** a phone; a coach; the real microphone; an iPhone (no part for it).
