# Hearing on the phone, Android (track 3): state and what is left

Ready for an independent look, 31 Dec 2026 (P524). Requirement: `docs/product/class-listener/ORDER.md`, `CONTRACT.md`; shapes: `listener/core/types.ts`. `ios/` belongs to P507; `scripts/listener/fetch-native.mjs`, `android/src/main/cpp/`, `Shruti.kt` and `Cutter.Rule` to P510.

## Built
`android/src/main/java/expo/modules/listenerhear/core/` (plain Kotlin, no Android):
| File | Does |
|---|---|
| Heard, Level | words, utterances (parted at 0.6 s), gaps, loud seconds (rule of the lab's quality.ts), the room's level |
| Cutter | stretches of at most 30 s cut at a pause, silence left out leniently |
| Sound (`Feed`, `Ahead`) | last minute from memory, older sound from the files, read ten seconds at a time; a sound file that is gone or empty is a gap (`Whole`); the recorder is never held up |
| Paper | `words-<engine>.jsonl` on the disk before anybody is told, `hear-<engine>.json` (how far, ms, gaps, runsAs, stays, why it gave up); goes on after a kill |
| StretchHearing | Shruti and the stand-in: waits while hot, a failed stretch is a gap, three in a row end it |
| Seam, SessionHearing | Android's recogniser in renewed sessions with 2 s overlap. Asks who the program is before every session; pauses while a second microphone client is there, then catches up; an unread pipe, or a recogniser that three times brings its own microphone client, ends it with `NOT_READ` |
| Ability (`Allowed`, `AndroidEngine`) | who may hear (decisions 5 and 21: Google's own only), what is shown and why, which languages must be downloaded, what one session listens for |
| Follow | keeps an engine on a class without JavaScript: running, stopped and gone on, or over; whatever breaks in an engine, out of memory too, ends that engine only |
| Live | the one engine of the running class: a new one is made ready before the old one is stopped, so one that cannot start gives its real reason (`Refusal`) at once and the old one goes on |
| Guard (`Care`, `Recording`) | a marker on the disk around every call into Shruti's C++, so that a crash is known at the next start (below); no hearing of another class with Shruti while one is recorded |
| Model | copies Shruti's model once out of the app's package to the disk, whole or not at all |

Beside it: `AndroidRecogniser` (recogniser, pipe, languages, download), `Engines` (abilities; `ready` opens one engine or refuses), `Hearings` (live, run, transcript for the whole app), `ListenerHearModule`; build.gradle, manifest, `expo-module.config.json`. `index.ts` puts on the marks (step 3; every engine's own low score counts, it only ever adds a mark) per utterance, names from `live` or from class.json. On an Intel emulator Shruti is greyed out ("no build for this kind of processor") and `stand-in` gives words. For Shruti `auto` and `hinglish` mean: she finds the language herself.

**Compiled** in a scratch merge with the shell (ee0c43f1) and the recorder (ad70ecec7): `:app:assembleRelease` made the whole app for arm64 and x86_64 (75 MB) with recorder, hearing, engine, model and its licence in it; the shell's checks of the APK (permissions, no backup, 16 KB pages) pass. NDK 27.1.12297006, the one of `scripts/install-android-sdk.py`; P510 used 27.2. The arm64 engine linked with 27.1 gave words for a computer voice under an emulated ARM processor (qemu), so 27.1 stays.

Tests, 31 Dec: `gradle -p tests/class-listener/hear/kotlin test` 123 pass, 5 need the real engine and are skipped; `npx vitest run tests/class-listener/hear` 26 pass. An hour of words (9,900) is marked in 0.7 s on a computer.

To compile by hand: first `node scripts/listener/fetch-native.mjs`; Java 17 for Gradle beside 21. When Maven Central answers 429: Google's mirror `https://maven-central.storage-download.googleapis.com/maven2` in an init script outside the repository, before all others.

**Sound the recorder dropped** for a slow engine is waited for until a closed file holds it; if none ever does, it is a gap with its reason, never silence (`Feed`). A stretch that ends in silence leaves its last half second to the next one, so whoever speaks just then keeps the first word (`Cutter`; the classes measured below were heard before this, the reviewer counted 443 against 442 wrong words on theirs).

**When Shruti's C++ crashes** the app and the recorder die with it; that cannot be caught in the same process, and the recorder's files keep all but the last seconds. `Guard` keeps it from happening again: `shruti-now.json` (class, first, end, version of the app, process, time) stands in the no-backup folder during every load and every stretch. Found at the next start, the phone is asked how that process ended (`Blame`; Android 11 and newer). Closed by the coach, stopped by the phone, an empty battery, an update, a crash of our Java: nothing is blamed and the stretch is heard again. A crash in C++: that stretch is a gap "Shruti broke the app off here" and is never given to her again, live or in `run`. After a crash while loading, or a second crash, she is greyed out until a new version of the app (or the same one installed anew). No reason known, Android 10 and older, or a call that had run for two minutes: that stretch is a gap, but she is never greyed out for it; a load that ends so, or for want of memory, twice running greys her out. If the marker cannot be written she does not hear. A marker or book that cannot be read, valid JSON of another shape too, never stops the engines: such a marker counts as a load that ended for no known reason, of the book what can be read is kept, and behind Shruti's name (Listening, transcript, report) stands "what was noted of an earlier crash could not be read" until the app is opened again. When a class or all are deleted, `shruti-broke.json` forgets their ids (`Guard.keep`, told by the recorder's `Recordings.onDeleted`; made good at the next start if that failed); how often she crashed and that she rests stay. `run` and `live` with Shruti are refused while another class is recorded, and end before their next stretch, with the reason, when such a recording begins; what was heard is kept. One call that runs for two minutes counts as hanging: `stopLive` comes back, and she is greyed out until the app is opened again.

**Risk that stays:** the first crash still ends a recording. When a recording begins while she hears another class, the stretch in work (30 s of sound at most) is still finished.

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

NOT RUN for Shruti: a phone, real voices, an hour at once, heat and battery.

## For the other tracks
- iPhone (P507): `index.ts` calls `download(engine)`, which must give the Ability, and listens to the event `onDownload` `{ engine, part }` (part 0 to 1 or null). Not in the Swift module when last read.
- Screens (P505): `hearAgain` writes `words-<engine>.jsonl` by itself, after `stopLive` has come back and only when `abilities` says `stays: phone`; but `hear-<engine>.json` keeps the old gaps, so `transcript` may still show them; `live` on a class that is over hears only the rest and keeps both files right.

NOT RUN: a phone or an emulator (Android's recogniser, the download of a language, the tap to the recorder, Shruti through the app); heat, battery, an hour at once.
