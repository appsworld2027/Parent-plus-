# Hearing on the phone, Android (track 3): state and what is left

IN PROGRESS, 31 Dec 2026 (P511 hands over to its successor). Requirement: `docs/product/class-listener/ORDER.md`, `CONTRACT.md`; shapes: `listener/core/types.ts`. `ios/` belongs to P507; `scripts/listener/fetch-native.mjs`, `android/src/main/cpp/`, `Shruti.kt` and `Cutter.Rule` to P510.

## Built
`android/src/main/java/expo/modules/listenerhear/core/` (plain Kotlin, no Android):
| File | Does |
|---|---|
| Heard, Level | words, utterances (parted at 0.6 s), gaps, loud seconds (rule of the lab's quality.ts), the room's level |
| Cutter | stretches of at most 30 s cut at a pause, silence left out leniently |
| Sound (`Feed`, `Ahead`) | last minute from memory, older sound from the files, read ten seconds at a time; the recorder is never held up |
| Paper | `words-<engine>.jsonl` on the disk before anybody is told, `hear-<engine>.json` (how far, ms, gaps, runsAs, stays, why it gave up); goes on after a kill |
| StretchHearing | Shruti and the stand-in: waits while hot, a failed stretch is a gap, three in a row end it |
| Seam, SessionHearing | Android's recogniser in renewed sessions with 2 s overlap. Asks who the program is before every session; pauses while a second microphone client is there, then catches up; an unread pipe, or a recogniser that three times brings its own microphone client, ends it with `NOT_READ` |
| Ability (`Allowed`, `AndroidEngine`) | who may hear (decision 5), what is shown and why, which languages must be downloaded, what one session listens for |
| Follow | keeps an engine on a class without JavaScript: running, stopped and gone on, or over |

Beside it, **written but never compiled**: `AndroidRecogniser` (recogniser, pipe, languages, download), `Engines` (abilities, how each is started), `Hearings` (live, run, transcript for the whole app), `ListenerHearModule`; build.gradle, manifest, `expo-module.config.json`. `index.ts` puts on the marks (step 3; every engine's own low score counts, it only ever adds a mark) per utterance, names from `live` or from class.json.

Tests, 31 Dec: `gradle -p tests/class-listener/hear/kotlin test` 61 pass; `npx vitest run tests/class-listener/hear` 11 pass. The core was broken on purpose in 14 places: 13 were found at once; the 14th (told before written) showed a weak test, now repaired and it finds it. An hour of words (9,900) is marked in 0.7 s on a computer.

## Left, in this order
1. Compile with P500's shell and P501's recorder (#991) joined, in a scratch merge only: Android SDK by `scripts/install-android-sdk.py`, Java 17 for Gradle (this machine has 21), then `:hear:compileReleaseKotlin`. Maven Central may answer 429: use Google's mirror `https://maven-central.storage-download.googleapis.com/maven2` in an init script outside the repository.
2. `Hearings.live` with a language that is not installed: the Refusal is thrown inside `Follow` and becomes "The engine broke off". Ask before the thread starts (`AndroidEngine.speech` is null), test first.
3. Shruti: P510 delivered the bridge on `origin/feat/class-listener-hear-native` (eafc128c): merge it. `core/Shruti.kt`: `Shruti.missing(): String?` (null: can run), `Shruti.open(model: File): Shruti` (an `Ears`, throws IOException with a plain reason), `close()`, `Shruti.MODEL` = "shruti.cact". One per process: hold one, close it when no class is heard. Copy the model once out of the APK's assets to the disk. Languages "hi", "en", "mixed": `auto` and `hinglish` become "mixed". The place is marked in `Engines.kt`.
   build.gradle: ndkVersion (P510 built with r27c and wrote "27.2.12479018 or newer"; `install-android-sdk.py` brings 27.1.12297006: settle that first), cmake argument `-DANDROID_STL=c++_static`, abiFilters arm64-v8a and x86_64, `externalNativeBuild { cmake { path "src/main/cpp/CMakeLists.txt" } }`, `sourceSets { main { assets.srcDirs += "../native/assets" } }`. First `node scripts/listener/fetch-native.mjs`. x86_64 is a stub.
4. Pull request into `feat/class-listener`, then an independent look.

## For the other tracks
- iPhone (P507): `index.ts` calls `download(engine)`, which must give the Ability, and listens to the event `onDownload` `{ engine, part }` (part 0 to 1 or null). Not in the Swift module when last read.
- Screens (P505): `hearAgain` writes `words-<engine>.jsonl` by itself, but `hear-<engine>.json` keeps the old gaps, so `transcript` may still show them; `live` on a class that is over hears only the rest and keeps both files right.
- Native engine (P510), from P502:
  - `scripts/listener/fetch-native.mjs` (P500's build script already calls it): huggingface.co/Cactus-Compute/cactus at revision `d5ad8824d2f5305114f9b2eceb1e7c682b4edfc1`, `releases/4.2.2/`: android-arm64/libcactus.a sha256 `c46f6455475f7af2c03490ad4f2723f5fe928c90096e1b23aaec4b00493b59ea`; linux-x86_64/libcactus.a `293170536a490f556aceb51834244d88572366236c7bc8554af1523f6a1b9b63`; cactus.h `79d1afac0ae2945590b55253de71a69c4e8ac79bd4e7d5d53bafd4ece36bab1b`; LICENSE (both makers) `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`. Model: facts/reuse.md; its NOTICE `4e2e035dfd9a58c597cb81e5d644635ce8fd2ebbd51e44cc22b8bc5bf4da8110`. All downloaded once and compared on 31 Dec. Into a folder that Git ignores.
  - C++ wrapper: `cactus_load`, `cactus_set_threads(2)`, `cactus_transcribe(..., word_timestamps 1, ...)`, answer `{"words":[{word,start,end,probability}]}`; keep the model's memory alive; 16 KB pages; a stub on x86_64. Let the same file build for Linux, so the JVM tests can run the real engine.
  - Proof on Linux with computer voices (`testing/v6/ai-measure/voices.py`; pip package piper-tts, five voices, the Gujarati one too): wrong words, times, marks, whole against cut, beside `testing/voice-lab/hear-MEASURED.md`. Cutting may add invented words: tune `Cutter.Rule` by this.

NOT RUN: everything on a phone or an emulator; the real engine; compiling the Android parts; the download of a language.
