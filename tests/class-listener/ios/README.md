# iPhone half of the Class listener (track 8): state and what is left

IN PROGRESS, 31 Dec 2026 (P528, after P517 and P507). Requirement: `docs/product/class-listener/ORDER.md` "IPHONE", `CONTRACT.md`. Branch `feat/class-listener-ios`; P500's shell (dd08cb1b2) is merged in.

**Built**
- `listener/modules/recorder/ios/`: `Core/` (folder, journal, ADTS, encoder, cutting; no iOS-only call), `Phone/` (Microphone, Player), module `ListenerRecorder`, events `status` and `play` as in P501's index.ts.
- `listener/modules/hear/ios/`: `Core/` (Follow leads an engine through the files, Store, Stretches, Apple, Shruti), module `ListenerHear`, events `onUtterance` and `onDownload` (`{ engine, part }`, part 0 to 1 or null).
- `scripts/listener/ios-tests.sh` (Swift tests, Mac or Linux), `ios-fetch.sh` (engine and model by hash, never in Git), `ios-compile.sh` (called by the job `listener-ios`).

**Decided**
- Engines read the recorder's files, always, about 5 s behind; so nothing is lost when iOS stops them behind a locked screen, and no `PcmTap` is needed in Swift.
- A call: silence is filled in, `silenced` is told; after an hour away the class ends with `microphone-lost`. Mixing is on, so music in another app does not take the microphone.
- Cactus 4.2.2 (facts/reuse.md lists the hash of 4.1.0; the pinned ones stand in ios-fetch.sh).
- `languages` is the phone's own supported list, and only there Hindi is told; `runsAs` is the name of the tool. `needs: 'download'` as long as one of the languages a class can need (Hindi, English, Hinglish, as far as the phone lists them) is not there. `download` fetches those from Apple, after a tap only; hearing never does, it says so and stops.
- `classes/` and `coach-voice/` are made and marked as left out of the backup when the app starts and again after `removeAll`, which clears both. The track of the coach's voice takes its folder from `Folder.phone.coachVoice()`, never makes it itself.
- The job fails when a module of ours is not in ExpoModulesProvider.swift, or it or Shruti's engine is not among the symbols of the finished app (`ios-linked.sh`).
- A deleted class stays deleted: its id takes no write until the app starts anew, and only class.json or the recorder makes a folder, never the hearing side. Sound that cannot be read is a gap with its reason, second by second.
- `voice` is always null: the coach's voice is not measured on the iPhone.

**Proved, on Linux only:** 47 Swift tests without Apple's tools (`LISTENER_IOS_TESTS=/w bash scripts/listener/ios-tests.sh` in the image swift:6.2-noble); 13 source tests (`npx vitest run tests/class-listener/ios`).

**Mac runs.** 52911020549 (b499bad87): one compiler error, repaired. 52912619016 (0c17c0337, Xcode 27.1): the whole app compiled and linked for the simulator, 61 MB; Shruti's engine and model in it. FAILED on two Swift tests that crashed where Apple's decoder reads a recording back; 52915209519 (367dcb17c): the app compiled and linked for the simulator AND for a real iPhone (61 MB, both modules, engine and model in it); the same two tests crashed again, and Apple's report named the cause: our decoder asked the converter for its format while the converter was asking us. Repaired after it. 52917810277 (054890d05): no crash any more; 50 of 51 Swift tests pass with Apple's encoder and decoder, a tone stands within 5 ms of its place, an hour is about 14 MB; both compiles pass. RED for one test: Shruti wrote "forward role" for "forward roll" (11 s of computer voice in 0.4 s; also "to day" and "practised"). That counts as wrong: 4 of 21 words. P527 decided: no word is accepted for another and none is taken out; a word with a twin that sounds the same cannot test an engine, so the test has a new sentence of the same length with five required words, exact, written before any run, and as an extra at most 4 of 21 words wrong. The first sentence is still measured and told in facts.txt. If the new one fails, it stays red. 52920312991 (ee63f7dee) was cancelled by the next run after 39 s of its compile step and proves nothing: two runs on one branch do not run side by side. 52920802951 (982f72179): **the app starts in the simulator**, still runs after 20 s and draws the shell's screen; both compiles pass. That screen says "not in this build" for recorder and hearing, because their shared halves were not in the branch: no native function was called from the app. RED for one test: Shruti wrote "elbows" for "elbow" (2 of 21 words wrong, the other is "practice" for "practise"; the other four required words are right). The first sentence again 4 of 21, "role" for "roll". Nothing loosened, no third sentence. 52941597245 never started (GitHub had no free Mac). 52945244249 (d479bfef8, with the recorder, hearing, screens, gate and comparison of the other tracks in it, no stand-in): the app starts, runs on after 20 s and shows the real first screen, "Class listener", "Start class", "No class yet"; both compiles pass; RED for the same one word, same count. The result on the last commit stands in pull request #999, not here, so that the run and the look see the same commit.

**What Apple's tools said on that Mac (macOS 27.0.1, not an iPhone):** SpeechTranscriber is not there at all; DictationTranscriber lists 20 languages, English of India too, NO Hindi; English would not download there.

**NOT RUN:** a class recorded or heard from the started app (nothing is tapped there), Apple's tool writing words, a real download with its progress, any real phone. `modules/hear/index.ts` listens to `onDownload`, as the contract says.

**Left**
1. The first look (8933f8c74) found two faults, repaired with tests that failed first: a deleted class came back with its words; unreadable sound became silence without a gap. Its ruling: the red sentence ("elbow") stays as it is, is told as FAIL and does not stop the merge into `feat/class-listener`; the Mac job is therefore always red, so read every line of facts.txt. The second and last look covers the difference only. To start a run, never while another one goes on this branch: `gh api -X POST repos/appsworld2027/parent-plus-/actions/workflows/android-preview.yml/dispatches -f ref=feat/class-listener-ios -f 'inputs[job]=listener-ios'`; about 27 minutes. Result: artifact `listener-ios-results`, `listener-ios/facts.txt` first, `started.png` for the start, `*.ips` after a crash (its `triggered` thread names the line).
2. After its MERGE: pull request #999 into `feat/class-listener`.
3. On a list, not now: the microphone taken back during a call without a look whether the sound is all zero; one class that cannot be repaired stops the recovery of the others; a file of sound that lost its content but not its line is read as silence without a gap.

**For the founder's iPhone 15, and what a compile does not prove**
1. Free way: a Mac with Xcode 27, the phone on a cable once, and the founder's own free Apple sign-in in Xcode; the app then runs 7 days and is installed again. Whether that free sign-in allows recording behind a locked screen is not verified.
2. Paid way: the Apple account for 99 USD a year; no weekly repeat. Not to be paid now.
3. GitHub's Mac cannot put it on the phone: it is unsigned there and must not get the founder's sign-in.
4. A compile does not prove: an hour with a locked screen, a real call, the real microphone, battery and heat.
5. Nor does it prove Hindi: only the iPhone's own list says it, on the screen of engines; nor how well Apple or Shruti hear a class.
