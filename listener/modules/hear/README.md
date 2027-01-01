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

- **She stops in long stretches;** what she left out is given to her again: next part.

NOT RUN for Shruti: a phone, an hour at once, heat and battery.

## Real voices (P578, 1 Jan 2027): she stopped writing while somebody still spoke
**Cause.** The cutter loses no speech: inside the recordings it left out nothing as loud as the voice, and no other pause, edge or silence rule helped. Two things were mixed up in "115 whole, 188 cut" of 548 mixed words:
- **The ruler.** Many of those short recordings begin or end inside the next sentence, and their text leaves those words out. Without silence around them Shruti skips them; with it she writes them, and they count as added. Half a second of silence on both sides, without any cutter, costs 24 to 32 of the 41 words lost on the tuning half.
- **The engine.** Recordings of 7 s cannot show it: in stretches of 10 s and more she often stops writing while the voice goes on. In real lectures put together again without clipped sentences, 23 of 73 such stretches ended early, and 14 of 100 words were lost. Computer voices hardly show it.

**Repair** (`Shruti.leftOut`): where the voice goes on for 1.5 s and more without a word, that part is given to her again, at most 4 rounds. "Voice" is no more than 7 dB below the words she did write. Without that line, or with 10 dB, she invented words in the made-up noisy notes with speech (+68 and +7 of 215); with 7 dB none more there, but more where nobody speaks (the price, below). When hearing again fails, the words she wrote before stay. `Cutter` and its rules are unchanged.

Wrong words, the app's own Kotlin on Linux, adults, public sets. Halves by speaker (the read Hindi sentences, whose speakers are not told, by sentence); rules chosen on the first, the second looked at once:

| Shruti, cut | Tuning half, before | after | Unseen half, before | after |
|---|---|---|---|---|
| Mixed lectures, 80 to 110 s without a break | 764 of 2,677 | **548** | 562 of 2,210 | **418** |
| Hindi conversations of 14 min (2 and 1) | 1,277 of 4,350 | **1,213** | 563 of 2,099 | 563 |
| Short recordings joined with pauses, Hindi | 271 of 977 | **240** | 101 of 550 | 101 |
| the same, Indian English | 218 of 739 | 218 | 70 of 286 | 70 |
| the same, mixed | 97 of 263 | 86 | 62 of 271 | 58 |
| 18 made-up classes (turns 3 to 5; fresh 6 to 8) | 120 of 557 | 120 | 189 of 557 | 189 |

- Lectures: 95 % between 4 and 12 points fewer wrong on the tuning half, 3 and 10 on the unseen one. The other gains are within or near chance.
- **The price:** where nobody speaks in the made-up gym (50 clips of 10 s and 2 notes) she invents 1,020 words instead of 765. On hiss and in silence still none.
- **What the price does to a summary** (independent look, own robot voices and made-up noise, a rough guide): most of these words are marked as doubtful; in 16 runs, 8 of them with 8 names given, no listed name was written, so no line about a child and no praise for one. That noise gave two to three times as many invented words as before, not a third more. Lines without a name do rise: nobody speaking, English chosen, 1 before and 5 after, one of them a false "injury".
- Engine work there: about 60 % more when nobody speaks, up to double in noise with speech. Between the calls for one stretch neither heat nor stop is asked, and one guard covers them all: a crash in C++ while hearing again loses that stretch.
- About a tenth more sound is heard, in the lectures more.

**IndicConformer, same cutter, unchanged:** conversations 1,101 of 4,350 and 517 of 2,099 wrong, fewer than Shruti after the repair; lectures 931 of 2,677 and 726 of 2,210, more than she. Hindi recordings whole 202 of 977 and 55 of 550, joined and cut 182 and 67: no clear difference.
12 recordings whose text does not fit the sound are left out (P576 left out 10 with two more engines). Counting rule and sources: branch `review/p576-real-voices`.

NOT RUN: a phone, echo and distance with the repair, an hour at once.

## IndicConformer Hindi (P569, 31 Dec 2026): IN PROGRESS
**Parts.** `core/Indic.kt` words from signs, one engine for all hearings, the memory rule, and `IndicHere`, which puts the card and a class together with them (`Engines.kt` only gives it what Android says); `core/IndicFiles.kt` the two files (138 MB, after a tap, by the loader of the coach's voice); `indic/IndicEngine.kt` the only place that touches sherpa-onnx 1.13.8, which `coach-voice` brings into the app. `Guard` keeps a second book for it (`indic-now.json`, `indic-broke.json`): one crash, or one kill for want of memory in its work, and it rests until a new version. It gives times but no scores. English alone is refused.
**Again by hand:** `tests/class-listener/hear/real/indic.sh` after `real.sh` and `silence.py`.

Measured on Linux with the app's own Kotlin, the same library version and model; computer voices, invented names. Wrong words; Shruti on the same sounds:

| | IndicConformer, pieces of 4 to 8 s (chosen) | 6 to 10 s | 10 to 20 s | Shruti, cut |
|---|---|---|---|---|
| Classes, Hindi quiet | 16 of 240 | 19 | 23 | **7** |
| Classes, Hindi noisy | **31 of 216** | 39 | 45 | 83 |
| Classes, mixed quiet | 118 of 264 | 119 | 119 | **105** |
| Classes, mixed noisy | **76 of 153** | 80 | 78 | 107 |
| Nobody speaks, hiss, 50 clips | none | none | none | none |
| Nobody speaks, made-up gym with voices played backwards, 50 clips of 10 s | 67 words in 33 clips | 147 in 35 | 52 in 15 | 855 in 50 |
| Work for each second of sound, 2 threads | 0.066 s | 0.071 s | 0.074 s | 0.041 s |
| Most memory of the whole Java process | 612 MB | 690 MB | 752 MB | 354 MB |

- The length was chosen on these same classes, so its lead over the other lengths may be luck; its lead over Shruti in noise is not small.
- **Skipping silence:** on hiss there were no invented words with or without it. On the gym noise it does not help: heard whole (10 s) 52 words in 15 clips, cut to 4 to 8 s 67 in 33. It saves work and battery, no more.
- Before the engine the Java process had about 285 MB, so the engine needs about 330 MB at 4 to 8 s. `IndicAble.NEEDS_MB` = 700 free above Android's own line is about twice that: a choice, not measured on a phone.
- Step 3 marks 74 of its wrong words and misses 163, because it gives no score; Shruti's: 345 and 216.

**One library, two users.** The coach's voice works in the same sherpa-onnx. `Turns.SHERPA` (recorder, `core/Turns.kt`) lets one call in at a time: loading, one piece, closing. The words of a class go first, the marks give way between two stretches. The turn comes before every other lock and before the marker of a crash, so a crash of one is not laid on the other. Nobody waits on the main thread or on `listener-recorder` and `listener-ear` (refused at once), nor for ever: after 15 s that piece is a gap, and an engine that cannot be closed stays in the memory for the next class.

**When the app dies in its work during a class,** the recording ends at that moment: a crash of C++ cannot be caught. Proved on plain Java: the marker, the reason and the rest until a new version of the app (`IndicTest`). The journey "indic" (`tests/class-listener/hear/emulator.mjs`) ends the app twice while the marker stands, by signal 9 (Android writes that down like a kill for want of memory) and by 11 (a crash of C++), and looks at what the coach then has and sees. Its result: PASS, run 53034007005, below. Not proved: a real want of memory on a phone, where Android may also end the app between two pieces; then the engine is not blamed and does not rest.

**On the emulator** (Android 17, Intel, 16 KB pages, the real model from its real address; a computer voice reads three invented Hindi sentences again and again):
- **"indic" PASS, run 53034007005** (journey 00361063e, APK of a5f4c1e2e). Greyed out before the download, nothing fetched before the tap, both files right by their hash (137.7 MB received, 3.6 kB sent, nothing else left the app). More than 75 s of a class heard: Hindi letters only, five of six expected words (लाइन, खड़े, हाथ, मैदान, पानी; not गेंद). Many small words were wrong: this shows that it works, not how well it hears. 364 MB for the whole app while it heard, 2.0 GB free.
- Signal 9 and signal 11 in the middle of its work: 48 s of sound each time and the words until then are kept, the app says that the class was cut off, and the engine rests with the reason that fits.
- start, short, killed and voice PASS in run 53023085009 (e00085ba1, the same app code). The robot was changed since, and these four were not run again with it.
- "indic" was red before (53023085009, 53030747732) by faults of the robot alone: it turned round above the button Start, read a field the app never writes, and typed while the keyboard connected anew. No app code was changed for it.

**APK for phones, arm64 alone:** 84,628,383 bytes (run 53023087569).

NOT RUN: a phone, real voices, heat, battery, an hour; Compare with Shruti on the emulator (she has no build for Intel); marks and words at the same moment in the real app (only on plain Java).

## For the other tracks
- iPhone (P507): `index.ts` calls `download(engine)`, which must give the Ability, and listens to the event `onDownload` `{ engine, part }` (part 0 to 1 or null). Not in the Swift module when last read.
- Screens (P505): `hearAgain` writes `words-<engine>.jsonl` by itself, after `stopLive` has come back and only when `abilities` says `stays: phone`; but `hear-<engine>.json` keeps the old gaps, so `transcript` may still show them; `live` on a class that is over hears only the rest and keeps both files right.

NOT RUN: a phone or an emulator (Android's recogniser, the download of a language, the tap to the recorder, Shruti through the app); heat, battery, an hour at once.
