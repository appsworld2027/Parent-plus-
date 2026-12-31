# iPhone half of the Class listener (track 8): state and what is left

IN PROGRESS, 31 Dec 2026 (P517, after P507). Requirement: `docs/product/class-listener/ORDER.md` "IPHONE", `CONTRACT.md`. Branch `feat/class-listener-ios`; P500's shell (dd08cb1b2) is merged in.

**Built**
- `listener/modules/recorder/ios/`: `Core/` (folder, journal, ADTS, encoder, cutting; no iOS-only call), `Phone/` (Microphone, Player), module `ListenerRecorder`, events `status` and `play` as in P501's index.ts.
- `listener/modules/hear/ios/`: `Core/` (Follow leads an engine through the files, Store, Stretches, Apple, Shruti), module `ListenerHear`, events `onUtterance` and `onDownload` (`{ engine, part }`, part 0 to 1 or null; the contract has no name for it yet, asked for at P508).
- `scripts/listener/ios-tests.sh` (Swift tests, Mac or Linux), `ios-fetch.sh` (engine and model by hash, never in Git), `ios-compile.sh` (called by the job `listener-ios`).

**Decided**
- Engines read the recorder's files, always, about 5 s behind; so nothing is lost when iOS stops them behind a locked screen, and no `PcmTap` is needed in Swift.
- A call: silence is filled in, `silenced` is told; after an hour away the class ends with `microphone-lost`. Mixing is on, so music in another app does not take the microphone.
- Cactus 4.2.2 (facts/reuse.md lists the hash of 4.1.0; the pinned ones stand in ios-fetch.sh).
- `languages` is the phone's own supported list, and only there Hindi is told; `runsAs` is the name of the tool. `needs: 'download'` as long as one of the languages a class can need (Hindi, English, Hinglish, as far as the phone lists them) is not there. `download` fetches those from Apple, after a tap only; hearing never does, it says so and stops.
- `classes/` and `coach-voice/` are made and marked as left out of the backup when the app starts and again after `removeAll`, which clears both. The track of the coach's voice takes its folder from `Folder.phone.coachVoice()`, never makes it itself.
- The job fails when a module of ours is not in ExpoModulesProvider.swift, or it or Shruti's engine is not among the symbols of the finished app (`ios-linked.sh`).
- `voice` is always null: the coach's voice is not measured on the iPhone.

**Proved, on Linux only:** 39 Swift tests without Apple's tools; 12 source tests (`npx vitest run tests/class-listener/ios`).

**First Mac run, 52911020549 on b499bad87 (Xcode 27.1): FAILED.** PASS: engine and model by hash, xcframework, prebuild, pods with both modules (stand-in config). One compiler error, `Core/Wav.swift:8`, too long a sum; repaired in the commit of this text. It stopped the compiler before the files behind it, so more errors may follow.

**NOT RUN:** the Swift tests on a Mac, Apple's tools, Shruti, the start in the simulator, the compile for a real iPhone.

**Left, in this order**
0. Merge `feat/class-listener` (contract c73dad2dc, be50134d8), not done yet. For this track, tests first:
   - `Hearing.download(engine, onProgress)`, only after a tap, and `Ability.needs: 'download'` with `ready` false until then. `Apple.run` in `Core/Apple.swift` now downloads by itself: that must go. `native.test.ts` fails after the merge until `download` is there.
   - `coach-voice/` in Application Support: also out of the backup, and cleared by `removeAll`. Now only `classes/` is.
   - ios-compile.sh fails when either module is not linked; its stand-in for expo-module.config.json goes when P501's and P502's files are in the parent.
1. Read the run on this commit. To start one: `gh api -X POST repos/appsworld2027/parent-plus-/actions/workflows/android-preview.yml/dispatches -f ref=feat/class-listener-ios -f 'inputs[job]=listener-ios'`. Result: artifact `listener-ios-results`, `listener-ios/facts.txt` and a log for each stage.
2. Repair what the compiler says. Look first at: `Sound.delay` 2112 and `primeMethod` (the tone tests measure them), `import Cactus` through CocoaPods, `AsyncFunction` with async closures, results of the two transcribers.
3. Merge P501's and P502's halves once they are in the parent, and compare the names in P502's index.ts.
4. Independent look, pull request into `feat/class-listener`, report to P508 (session_01GSzEdfRVq4k4X9uNodG8UV), with the five lines below checked again.

**For the founder's iPhone 15, and what a compile does not prove**
1. Free way: a Mac with Xcode 27, the phone on a cable once, and the founder's own free Apple sign-in in Xcode; the app then runs 7 days and is installed again. Whether that free sign-in allows recording behind a locked screen is not verified.
2. Paid way: the Apple account for 99 USD a year; no weekly repeat. Not to be paid now.
3. GitHub's Mac cannot put it on the phone: it is unsigned there and must not get the founder's sign-in.
4. A compile does not prove: an hour with a locked screen, a real call, the real microphone, battery and heat.
5. Nor does it prove Hindi: only the iPhone's own list says it, on the screen of engines; nor how well Apple or Shruti hear a class.
