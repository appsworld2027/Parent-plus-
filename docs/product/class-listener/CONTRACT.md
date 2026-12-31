# Class listener: the contract between the tracks

Status: IN FORCE, 31 Dec 2026 (P499). Requirement: [ORDER.md](ORDER.md). Shapes: `listener/core/types.ts`. Only the orchestrator changes these two and ORDER.md stays as it is. A track that needs another shape asks; it does not work around it.

## Decisions
1. **An app of its own in `listener/`**, with its own `app.json`, `package.json`, entry and native modules. It has no `node_modules`: it uses the root's, same versions. So the live app's `app.json`, `package.json`, `index.ts`, `src/` and bundle stay byte for byte as they are, and the microphone block there is never lifted. Name "Coach Plus Preview", package `com.parentplus.coach.listener`.
2. **One microphone, one recorder**, our own Kotlin service: one AudioRecord (16 kHz, mono, PCM16), one AAC encoder, files of 5 s (ADTS, 32 kbps, about 15 MB an hour), synced to disk, one line each in `pieces.jsonl`. expo-audio cannot do this (no gapless pieces, no notice of a call).
3. **Engines listen to the recorder** through `PcmTap`; a slow engine catches up from the files and never holds up the recording.
4. **Shruti** runs on its maker's own engine for phones (Cactus 4.2.2, by hash) with the lab's own model file (29.5 MB, by hash, put into the APK at build time, never into Git). Two threads, stretches of at most 30 s cut at a pause, not its streaming call. No build for Intel exists: on the emulator Shruti is greyed out and the engine `stand-in` gives words.
5. **Android's recogniser:** only `createOnDeviceSpeechRecognizer`, sound through a pipe. If the pipe is not read, or a second microphone client appears, it stops and is greyed out. "Stays on the phone" is said only when the program is Google's `com.google.android.as`; otherwise "unknown".
6. **Summary:** (c) important moments and (f) come from rules on the phone, never from an AI: the lab holds back safety words from an AI and that stays. (a), (b), (d), (e) come from an AI that sees only picked passages, or from rules alone.
7. **Names are hidden on the phone** with the lab's own code before the gate; the server hides again. A passage with an unknown word where a person's name would stand stays on the phone.
8. **One new door on the server,** `class-summary`, in `voice-lab`; additive, no SQL, same admin check, same 20 a day. An hour's request stays under 5,000 tokens in and 2,000 out (Groq allows 8,000 a minute).
9. **No backup:** `allowBackup` false, so Google's backup never takes a recording along. Nothing about words, names or sound in any log.
10. Emulator, APK and iPhone jobs go into the existing `android-preview.yml`: a new workflow file could not be started by hand before it is in `main`.

## Files of one class (app-private folder `classes/<id>/`)
`class.json` ClassInfo; `pieces.jsonl` one Piece a line; `000001.aac` and on; `meters.jsonl`; `words-<engine>.jsonl` one final Utterance a line; `summary-<ai>.json`; `ratings.json`; `compare.json`; `report.json`. Delete one removes the folder; Delete all removes every folder and the coach's voice sample.

`PcmTap` (Kotlin, in the recorder module, package `expo.modules.listenerrecorder`): `object PcmTap { interface Ear { fun onStart(classId: String); fun onPcm(samples: ShortArray, firstSample: Long); fun onStop() }; fun add(e: Ear); fun remove(e: Ear) }`. Called on the recorder's thread: copy and return at once. The hear module depends on the Gradle project of the recorder.

## Who owns which file
| Track | Session | Owns alone | Waits for |
|---|---|---|---|
| 0 Contract | orchestrator | this file, `listener/core/`, `docs/MASTER_INDEX.md`, `docs/quality/TRACEABILITY.csv`, SESSION_STATE | nothing |
| 1 Shell and build | P500 | `listener/app.json`, `package.json`, `metro.config.js`, `index.tsx`, `App.tsx`, `listener/plugins/`; **`.github/workflows/android-preview.yml`**; `scripts/listener/build*`, `scripts/listener/emulator/` | nothing; emulator journeys need 2 and 6 |
| 2 Recorder, Android | P501 | `listener/modules/recorder/` without `ios/` | nothing |
| 3 Hearing, Android | P502 | `listener/modules/hear/` without `ios/`; `scripts/listener/fetch-*` | live hearing needs 2; until then a sound file |
| 4 Summary and server door | P503 | `listener/summary/`; the new door in `supabase/functions/voice-lab/` and `_shared/voice-lab/` | nothing |
| 5 Test classes, acceptance | P504 | `testing/class-listener/cases/`, `testing/class-listener/score/`; ACCEPTANCE.md, SCENARIOS.csv, PHONE_SCRIPT.md here | nothing; never reads track 4 |
| 6 Screens and report | P505 | `listener/screens/` without `compare/`, `listener/report/` | nothing: works with stand-ins of the types |
| 7 Compare and gate | P506 | `listener/gate/`, `listener/compare/`, `listener/screens/compare/` | nothing: works with stand-ins |
| 8 iPhone | P507 | `listener/modules/*/ios/`, `scripts/listener/ios*` | its job in the workflow is put in by track 1 |

Tests stand in `tests/class-listener/<track>/`, each track in its own folder. The app's `app.json` and `package.json` in the root belong to nobody: they do not change. Each track works on `feat/class-listener-<track name>` and merges into `feat/class-listener` by a pull request after an independent look; that branch goes into `pilot/development`.

## Privacy, as a test
Only `listener/gate/` may name `fetch`, `XMLHttpRequest`, `WebSocket` or a web address (test over the source, native code included; the one exception is a model download, which only receives). `Gate.sound` needs a `Tap`, made by one button and used once. On the emulator all traffic of the app goes through a recording proxy during the hour: no request with sound, and none at all without a tap or a summary.

## What the parts give each other
`listener/modules/recorder/index.ts` exports `recorder: Recorder`; `modules/hear/index.ts` exports `hearing: Hearing`; `gate/index.ts` exports `gate: Gate`; `summary/index.ts` exports `summarise: Summarise`; `screens/index.tsx` exports `Screens` with all of these as props, `screens/compare/index.tsx` exports `Compare` likewise; `App.tsx` joins them. Until a part is there, use a stand-in in your own test folder.
