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

Tests: `gradle -p tests/class-listener/hear/kotlin test`, 46 pass (31 Dec; five more need the real engine, see below). This core was written before its tests: the tests found four faults, all repaired; no deliberate breaking of the code was done yet. The recogniser in the tests is a pretended one.

## Left, in this order (tests first)
0. Contract changed after this core was written (commit c73dad2dc; read it first). Not done yet:
   - Decision 5: `SessionHearing.second()` ends the engine for good when a second microphone client goes away with our session (`SECOND`), and its test says so. New: pause and catch up from the files; only an unread pipe greys it out. The recogniser gets sound only if it is com.google.android.as or its package has no INTERNET permission, else ready false with the reason; a test for the refusal.
   - Decision 11: `Hearing.download(engine, onProgress)`, `Ability.needs` 'download' (Hindi and English of Android).
   - Decision 13: module `ListenerHear`, expo-module.config.json with Android and Apple entries.
1 to 3. Done by P510: see "Shruti's real engine" below.
4. Android parts: `ListenerHearModule` (functions as in P507's Swift module: abilities, live, stopLive, run, cancel, transcript, event onUtterance), a service object that lives without JavaScript, `Recogniser` over SpeechRecognizer (main thread, non-blocking pipe, its real size), thermal status, PcmTap ear, sound from the recorder (P501 plans `Recordings.samples`; package `expo.modules.listenerrecorder`, Gradle project `:recorder`), build.gradle, expo-module.config.json.
   - Android after a kill: start = `ClassPaper.next` minus 2 s, `before` = the last words written; otherwise a word is lost at that place.
   - The program's name: system string `config_defaultOnDeviceSpeechRecognitionService`. "Phone" only for com.google.android.as. Word scores: confidence level 1 to 5, divided by 5.
   - stopLive hears what is recorded to its end; cancel ends at once. `live` on a class that is over hears the rest. The stand-in is listed only off arm64 or in a debug build.
5. `index.ts`: doubtful words with `mark()` of `admin/voice-lab/doubt/doubts.ts`, step 3, `loud` as `loudAt`, one window per few utterances; measure an hour.
6. Compile with the Android SDK, with P500's shell and P501's recorder joined. Independent look, pull request.

## Shruti's real engine (P510, 31 Dec 2026): it runs from Kotlin, proved on Linux
**Parts.** `scripts/listener/fetch-native.mjs` fetches engine, header, model, licence and notice by length and sha256 (they stand there) into `native/`, which Git ignores; a file that differs is refused and removed. `android/src/main/cpp/` is the C++ wrapper: 2 threads, 16 KB pages, an empty part on x86_64 Android. `core/Shruti.kt` is the bridge: `Shruti.missing()` (null, or why it cannot run here), `Shruti.open(model)` (checks the hash before every use), `hear`, `close`.
**Traps.** One state for the whole process: one call at a time, never on the main thread. The engine has no call that frees its memory, so `close()` only ends the hearing. The model is mapped and must stay mapped. The C++ names hang on `core.ShrutiNative`: keep it if code is ever shrunk. No failure text holds a word or a name. The maker's Linux library needs a newer libc++ than Ubuntu 24.04 has: `linux_libcxx.cpp` fills the one missing function, never in the app.
**Again by hand:** `TURNS="3 4 5" tests/class-listener/hear/real/real.sh <folder> "whole cut cut+names"`.

Computer voices, invented names, a server's processor. Notes one by one, wrong words, beside the lab's engine in the browser (`testing/voice-lab/hear-MEASURED.md`, voices made anew each time):

| 42 notes alone | Here | Lab |
|---|---|---|
| English quiet / noisy | 26 of 174 / 18 of 92 | 30 / 19 |
| Hindi quiet / noisy | 7 of 80 / 21 of 72 | 2 to 4 / 14 to 20 |
| Mixed quiet / noisy | 32 of 88 / 30 of 51 | 29 to 32 / 30 to 31 |

18 made-up classes (the notes in other orders, pauses of 0.7 to 6 s; the setting was chosen on 12 others):

| 1,671 words said | Whole at once | Cut at pauses |
|---|---|---|
| Wrong words | 551 | **487** |
| of these added / lost | 129 / 61 | 97 / 59 |
| English quiet / noisy | 70 of 522 / 161 of 276 | 71 / 96 |
| Hindi quiet / noisy | 13 of 240 / 80 of 216 | 20 / 88 |
| Mixed quiet / noisy | 105 of 264 / 122 of 153 | 94 / 118 |
| Words placed where a note was spoken | 1,636 of 1,741 | 1,653 of 1,709 |
| Wrong words that step 3 marks / misses | 385 / 192 | 328 / 175 |
| Right words marked for nothing | 411 | 433 |
| Longest single call | 5.1 s | 1.2 s |

- **Cutting is better on the whole, not for Hindi** (108 wrong against 93). `Cutter.Rule.short` is now 15 s instead of 10: 336 wrong words against 357 on the 12 classes, 487 against 529 on the 18 fresh ones. Ending a stretch after 2 s of silence matters most (357, without it 418). `pause`, `edge` and `over` changed little and stay; a higher `over` looked better, but computer voices are all equally loud, so this proof cannot show the quiet speech it would lose.
- **Times:** half of the words within 0.03 s of where they stand in the note alone, 95 of 100 within 0.07 s, the worst 3.1 s off.
- **Nobody speaks:** none in a quiet room; in 20 s of made-up gym noise with voices played backwards 45 invented words, of which step 3 marks 23. Cutting does not change this.
- **Names as keywords** make no difference to wrong words when cut (485).
- 0.04 s of work for each second of sound on two cores; 270 to 370 MB for the whole Java process, so no figure for a phone.
- **Noise stays the weak point:** about 4 of 10 words are wrong in noisy English and Hindi, more in mixed.

NOT RUN for Shruti: a phone, an emulator, the Android build through build.gradle, real voices, an hour at once, heat and battery. The arm64 library was built with NDK r27c and looked at, never run.

NOT RUN: everything on a phone or an emulator; the Android and TypeScript parts are not written.
