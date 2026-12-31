# Hearing on the phone, Android (track 3): state and what is left

IN PROGRESS, 31 Dec 2026 (P502 hands over). Requirement: `docs/product/class-listener/ORDER.md`, `CONTRACT.md`; shapes: `listener/core/types.ts`. `ios/` belongs to P507.

## Built: `android/src/main/java/expo/modules/listenerhear/core/` (plain Kotlin, no Android)
| File | Does |
|---|---|
| Heard, Level | words, utterances (parted at 0.6 s), gaps, loud seconds (rule of the lab's quality.ts), the room's level |
| Cutter | stretches of at most 30 s cut at a pause, silence left out leniently |
| Sound (`Feed`) | last minute from memory, older sound from the files; the recorder is never held up |
| Paper | `words-<engine>.jsonl` on the disk before anybody is told, `hear-<engine>.json` (how far, ms, gaps, runsAs, stays); goes on after a kill |
| StretchHearing | Shruti and the stand-in: waits while hot, a failed stretch is a gap, three in a row end it |
| Seam, SessionHearing | Android's recogniser in renewed sessions with 2 s overlap; busy, errors, pipe not read, second microphone client |

Tests: `gradle -p tests/class-listener/hear/kotlin test`, 35 pass (31 Dec). This core was written before its tests: the tests found four faults, all repaired; no deliberate breaking of the code was done yet. The recogniser in the tests is a pretended one.

## Left, in this order (tests first)
0. Contract changed after this core was written (commit c73dad2dc; read it first). Not done yet:
   - Decision 5: `SessionHearing.second()` ends the engine for good when a second microphone client goes away with our session (`SECOND`), and its test says so. New: pause and catch up from the files; only an unread pipe greys it out. The recogniser gets sound only if it is com.google.android.as or its package has no INTERNET permission, else ready false with the reason; a test for the refusal.
   - Decision 11: `Hearing.download(engine, onProgress)`, `Ability.needs` 'download' (Hindi and English of Android).
   - Decision 13: module `ListenerHear`, expo-module.config.json with Android and Apple entries.
1. `scripts/listener/fetch-native.mjs` (P500's build script already calls it): huggingface.co/Cactus-Compute/cactus at revision `d5ad8824d2f5305114f9b2eceb1e7c682b4edfc1`, `releases/4.2.2/`: android-arm64/libcactus.a sha256 `c46f6455475f7af2c03490ad4f2723f5fe928c90096e1b23aaec4b00493b59ea`; linux-x86_64/libcactus.a `293170536a490f556aceb51834244d88572366236c7bc8554af1523f6a1b9b63`; cactus.h `79d1afac0ae2945590b55253de71a69c4e8ac79bd4e7d5d53bafd4ece36bab1b`; LICENSE (both makers) `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`. Model: facts/reuse.md; its NOTICE `4e2e035dfd9a58c597cb81e5d644635ce8fd2ebbd51e44cc22b8bc5bf4da8110`. All downloaded once and compared on 31 Dec. Into a folder that Git ignores.
2. C++ wrapper: `cactus_load`, `cactus_set_threads(2)`, `cactus_transcribe(..., word_timestamps 1, ...)`, answer `{"words":[{word,start,end,probability}]}`; keep the model's memory alive; 16 KB pages; a stub on x86_64. Let the same file build for Linux, so the JVM tests can run the real engine.
3. Proof on Linux with computer voices (`testing/v6/ai-measure/voices.py`; pip package piper-tts, five voices, the Gujarati one too): wrong words, times, marks, whole against cut, beside `testing/voice-lab/hear-MEASURED.md`. Cutting may add invented words: tune `Cutter.Rule` by this.
4. Android parts: `ListenerHearModule` (functions as in P507's Swift module: abilities, live, stopLive, run, cancel, transcript, event onUtterance), a service object that lives without JavaScript, `Recogniser` over SpeechRecognizer (main thread, non-blocking pipe, its real size), thermal status, PcmTap ear, sound from the recorder (P501 plans `Recordings.samples`; package `expo.modules.listenerrecorder`, Gradle project `:recorder`), build.gradle, expo-module.config.json.
   - Android after a kill: start = `ClassPaper.next` minus 2 s, `before` = the last words written; otherwise a word is lost at that place.
   - The program's name: system string `config_defaultOnDeviceSpeechRecognitionService`. "Phone" only for com.google.android.as. Word scores: confidence level 1 to 5, divided by 5.
   - stopLive hears what is recorded to its end; cancel ends at once. `live` on a class that is over hears the rest. The stand-in is listed only off arm64 or in a debug build.
5. `index.ts`: doubtful words with `mark()` of `admin/voice-lab/doubt/doubts.ts`, step 3, `loud` as `loudAt`, one window per few utterances; measure an hour.
6. Compile with the Android SDK, with P500's shell and P501's recorder joined. Independent look, pull request.

NOT RUN: everything on a phone or an emulator; the real engine; the Android and TypeScript parts are not written.
