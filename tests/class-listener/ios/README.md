# iPhone half of the Class listener (track 8): state and what is left

IN PROGRESS, 31 Dec 2026 (P507 hands over). Requirement: `docs/product/class-listener/ORDER.md` "IPHONE", `CONTRACT.md`. Branch `feat/class-listener-ios`; P500's shell (dd08cb1b2) is merged in.

**Built**
- `listener/modules/recorder/ios/`: `Core/` (folder, journal, ADTS, encoder, cutting; no iOS-only call), `Phone/` (Microphone, Player), module `ListenerRecorder`, events `status` and `play` as in P501's index.ts.
- `listener/modules/hear/ios/`: `Core/` (Follow leads an engine through the files, Store, Stretches, Apple, Shruti), module `ListenerHear`, event `onUtterance`.
- `scripts/listener/ios-tests.sh` (Swift tests, Mac or Linux), `ios-fetch.sh` (engine and model by hash, never in Git), `ios-compile.sh` (called by the job `listener-ios`).

**Decided**
- Engines read the recorder's files, always, about 5 s behind; so nothing is lost when iOS stops them behind a locked screen, and no `PcmTap` is needed in Swift.
- A call: silence is filled in, `silenced` is told; after an hour away the class ends with `microphone-lost`. Mixing is on, so music in another app does not take the microphone.
- Cactus 4.2.2 (facts/reuse.md lists the hash of 4.1.0; the pinned ones stand in ios-fetch.sh).
- Whether Hindi is there, and what is installed, is told in `runsAs` of `abilities()`; `languages` is the phone's own supported list.
- `voice` is always null: the coach's voice is not measured on the iPhone.

**Proved, on Linux only:** 33 Swift tests without Apple's tools; 9 source tests (`npx vitest run tests/class-listener/ios`).

**NOT RUN:** no Mac has compiled any of this yet. `Core/Sound.swift`, `Core/Apple.swift`, the Cactus branch of `Core/Shruti.swift`, `Phone/`, both modules, both podspecs, the xcframework, SoundTests and RealTests have never been compiled. Expect errors on the first run.

**Left, in this order**
1. Start: `gh api -X POST repos/appsworld2027/parent-plus-/actions/workflows/android-preview.yml/dispatches -f ref=feat/class-listener-ios -f 'inputs[job]=listener-ios'`. The first run (52909889155) waited more than 7 minutes for a Mac. Result: artifact `listener-ios-results`, `listener-ios/facts.txt` and one log for each stage.
2. Repair what the compiler says. Look first at: `Sound.delay` 2112 and `primeMethod` (the tone tests measure them), `import Cactus` through CocoaPods, `AsyncFunction` with async closures, results of the two transcribers.
3. Merge P501's and P502's halves once they are in the parent; then remove the stand-in for `expo-module.config.json` from ios-compile.sh, and compare the names in P502's index.ts.
4. Independent look, pull request into `feat/class-listener`, report to P499, with the five lines below checked again.

**For the founder's iPhone 15, and what a compile does not prove**
1. Free way: a Mac with Xcode 27, the phone on a cable once, and the founder's own free Apple sign-in in Xcode; the app then runs 7 days and is installed again. Whether that free sign-in allows recording behind a locked screen is not verified.
2. Paid way: the Apple account for 99 USD a year; no weekly repeat. Not to be paid now.
3. GitHub's Mac cannot put it on the phone: it is unsigned there and must not get the founder's sign-in.
4. A compile does not prove: an hour with a locked screen, a real call, the real microphone, battery and heat.
5. Nor does it prove Hindi: only the iPhone's own list says it, on the screen of engines; nor how well Apple or Shruti hear a class.
