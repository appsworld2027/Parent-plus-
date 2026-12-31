# Class listener: facts, android (31 Dec 2026, read by an agent; UNVERIFIED means what it says)

**VERDICT**
1. **Write a small own Kotlin module for capture.** expo-audio 58.0.12 cannot do this job.
2. **Pieces:** AAC-LC in ADTS, one encoder that never restarts, a new file every 5 s.
3. **The Android recogniser fits on paper** (pipe, segmented session, Hindi/English switching). Nothing found proves it on an M36 or on a current OnePlus. Probe the phone at run time and grey the engine out if it is missing.
4. **New option:** ML Kit GenAI Speech Recognition, Basic mode (API 31+, hi-IN beta, takes a file descriptor).

I ran nothing on a phone or emulator. Doc abbreviations: `DEV` = https://developer.android.com, `EA` = node_modules/expo-audio/android/src/main/java/expo/modules/audio, `ESR` = expo-speech-recognition 58.2.0 npm package.

## 1. Recording

**Permissions and service**
- Declare FOREGROUND_SERVICE, FOREGROUND_SERVICE_MICROPHONE and RECORD_AUDIO, with service type `microphone` in both the manifest and `startForeground()` (DEV/develop/background-work/services/fgs/service-types).
- POST_NOTIFICATIONS is not needed to start the service. If refused, the notice shows only in Task Manager, not in the drawer (DEV/develop/ui/views/notifications/notification-permission). The order wants a visible notice, so ask for it.
- `app.json` blocks RECORD_AUDIO. The repo's React Native catalog has minSdk 24, targetSdk 36, compileSdk 37 (node_modules/react-native/gradle/libs.versions.toml).

**While-in-use rule (Android 14+)**
- Start the service while the activity is visible; otherwise it throws SecurityException. `checkSelfPermission` still says GRANTED in the background, so it is no guard.
- Exemptions include a tap on a notification or widget (DEV/develop/background-work/services/fgs/restrictions-bg-start).
- Consequence: after a process kill, do not rely on START_STICKY to resume the microphone. Post "Recording stopped, tap to continue"; the tap is an exempt start. (Inference from the rule; test it.)
- The 6-hour limit covers `dataSync` and `mediaProcessing`, not `microphone` (DEV/develop/background-work/services/fgs/timeout).

**Android 16 and 17**
- Android 17 background audio hardening covers playback, audio focus and volume. Recording is not in the affected API list (DEV/about/versions/17/changes/bg-audio). Playing a clip from the background can be silenced without an error.
  - Test: `adb shell cmd audio set-enable-hardening throw`.
- Android 17 adds per-app memory limits for all apps, which matters for Shruti and IndicConformer. A kill appears in ApplicationExitInfo as "MemoryLimiter:AnonSwap". Test with `am memory-limiter manual <pid> <MB>` (DEV/about/versions/17/behavior-changes-all).
- Android 16: jobs running beside a foreground service now have a quota (DEV/about/versions/16/behavior-changes-all). Do not run recognition as a WorkManager job.
- I found no new background-microphone rule on the 16 and 17 behaviour-change pages.

**Calls and other apps** (DEV/media/platform/sharing-audio-input)
- During a call the call gets the audio and an ordinary app gets **silence, not an error**. VoIP (MODE_IN_COMMUNICATION) counts as a call.
- Two ordinary apps: the one with its UI on top wins; if neither has one, the latest to start wins. So a voice note in another app silences ours. `setPrivacySensitive(true)` (API 30+) gives priority over ordinary apps, but also blocks a privileged assistant from capturing at the same time.
- Register `AudioRecordingCallback` before starting and read `isClientSilenced()`. Log silenced spans as "missing minutes". Add an all-zero PCM check, because the callback fires only on a change.

**Stops and kills**
- Task Manager "Stop" removes the whole app without any callback. Check for REASON_USER_REQUESTED at next start. Test: `adb shell cmd activity stop-app PACKAGE` (DEV/develop/background-work/services/fgs/handle-user-stopping).
- Samsung: it promised that from One UI 6 foreground services of apps targeting Android 14+ work as intended. The same page still lists sleeping-app lists (https://dontkillmyapp.com/samsung).
- OnePlus: aggressive, resets its settings, "no known solution on the developer end"; users lock the app in Recents and choose "Don't optimize" (https://dontkillmyapp.com/oneplus; the page describes older models).
- One UI 9 behaviour: UNVERIFIED.
- Wake lock: hold a PARTIAL_WAKE_LOCK for the class, since the encoder and engines need the CPU. Whether AudioRecord alone keeps the CPU awake: UNVERIFIED.

**Why expo-audio is not enough**

| Need | Finding |
|---|---|
| Background recording | `AudioRecorder` only: MediaRecorder plus a microphone service (EA/service/AudioRecordingService.kt:121-124) |
| PCM tap | `AudioStream` exists, but never registers with that service. PCM reaches JS as main-queue events about every 100 ms (EA/AudioStream.kt:22, 276-289) |
| Compressed stream | No. The stream writer makes WAV or raw PCM only (EA/AudioStreamFileWriter.kt:10) |
| Gapless pieces | No. Each MediaRecorder file needs stop, prepare, start |
| Call silencing | No `isClientSilenced` handling anywhere in the source |
| Wake lock | None in the source |
| Restart | START_NOT_STICKY (EA/service/AudioRecordingService.kt:55) |
| Lock-screen notice | VISIBILITY_SECRET, hidden on a secure lock screen (same file, `buildNotification`) |

Also, `AudioRecorder` and `AudioStream` together would be two microphone clients, which the order forbids.

**Module shape:** one AudioRecord (16 kHz mono PCM16) in the service, feeding (a) encoder and files, (b) a bounded queue per engine. A slow engine drops or replays from file and never blocks capture. JS receives only status and words.

**Piece format**
One hour: raw PCM is 115.2 MB. Compressed: 16 kbps 7.2 MB, 24 kbps 10.8 MB, 32 kbps 14.4 MB. ADTS headers add about 0.4 MB at 16 kHz (calculated).

- **Choose AAC-LC ADTS at 32 kbps.** Encoding and ADTS are supported on all Android versions; the Opus encoder needs Android 10+ (DEV/media/platform/supported-formats).
- ffmpeg test on 60 s (not MediaCodec):
  - One encoder cut at frame boundaries into 13 pieces, then joined: **byte-identical**, 60.096 s.
  - A new encoder per piece: 60.8 s, so padding builds up and times drift.
  - A file cut mid-frame still decoded up to the cut.
- Ogg/Opus is smaller for speech, but MediaMuxer's Ogg output (API 29+) is a container per file, so pieces do not simply concatenate. Second choice.
- `fsync` at each piece end, plus an index line (piece, first sample, sample count, silenced yes/no). Loss on a crash should be at most one piece.
- **Seeking:** Media3 needs constant-bitrate seeking switched on for ADTS (DEV/media/media3/exoplayer/troubleshooting). expo-audio's Android source never sets it. So use the index: open the right 5 s piece (plus the next) and seek inside; or after class remux once to .m4a without re-encoding.

## 2. Android's on-phone recogniser

**API facts** (DEV/reference/android/speech/RecognizerIntent and .../SpeechRecognizer)
- `EXTRA_AUDIO_SOURCE` (API 33) takes a ParcelFileDescriptor. Defaults: PCM16, 16000 Hz, 1 channel. **If the recogniser does not support it, it opens the microphone itself.**
- Setting `EXTRA_SEGMENTED_SESSION` to `EXTRA_AUDIO_SOURCE` ends the session "when and only when the audio is closed". Results come through `onSegmentResults`. It "may have no effect" on some implementations.
- Language switch, allowed languages, word timing, word confidence and `RECOGNITION_PARTS` are API 34. Both language models must be downloaded. Times are offsets from session start, so add the session's first sample.
- `checkRecognitionSupport` is API 33; `triggerModelDownload` with progress is API 34 and may show the user a dialog.
- **`createOnDeviceSpeechRecognizer` is marked deprecated in a future API ("10000")**, in favour of `EXTRA_PREFER_OFFLINE`. That extra "may have no effect", so it is a weaker privacy promise. Keep the on-device call.
- Calls must be on the main thread. The base RecognitionService default is one session at a time (AOSP RecognitionService.java:77), so expect BUSY on overlap.

**Microphone-conflict guard:** the app cannot ask whether the pipe is honoured. Check that the pipe is really being drained, and that `getActiveRecordingConfigurations()` shows no second client. If either fails, stop the engine and grey it out.

**Pacing**
- SpeechRecognizer docs state none. ESR deliberately delays 4 KB chunks (15 ms on-device) and advises a longer delay "to avoid unprocessed audio chunks". Live capture is naturally real time; pace replays at about 1x first, then measure faster.
- ML Kit STREAMING explicitly needs about 32,000 bytes/s.

**Hindi and engines**
- ESR's README says language detection works only with `com.google.android.as` (Android System Intelligence) and that on-device locales are likely empty for other packages. It verified file input on a Galaxy S23 Ultra, Android 14.
- A Hindi-English field report (https://hackernoon.com/testing-androids-on-device-speech-recognition-with-hindi-english-code-switching):
  - hi-IN with en-IN switching worked, with Devanagari output.
  - "dizzy" became डीसी until HIGH_PRECISION switching was used.
  - A **OnePlus 9R on Android 12 crashed**, having no on-device recogniser. Check `isOnDeviceRecognitionAvailable` and catch the exception.
- In AOSP the recogniser is a config string, empty by default (core/res config.xml:4999), so each maker decides. Hindi on the M36, One UI 9 or the OnePlus: **UNVERIFIED**; print the installed, pending and supported lists on the Report screen.

**ML Kit alternative** (https://developers.google.com/ml-kit/genai/speech-recognition/android)
- `genai-speech-recognition:1.0.0-beta1`, minSdk 26. Basic mode: API 31+, hi-IN beta. `fromPfd` takes 16 kHz mono PCM16. Gives word start times in streaming mode only. I found no word confidence or language switching documented.
- Advanced mode's chipset list does not include Exynos 1380, the M36's chip per GSMArena (6 or 8 GB RAM).
- GenAI calls from the background, even from a foreground service, may be refused (`BACKGROUND_USE_BLOCKED`, https://developers.google.com/ml-kit/genai). Whether this hits Basic mode: UNVERIFIED. It does affect a Gemini Nano summary with the screen locked.

**Emulator**
- One PR reports that an Android 15 **Play Store** image has System Intelligence as its recogniser and reports en-US available. Hindi was not checked (https://github.com/tata1mg/catalyst-core/pull/630).
- Feed the hour's sound file through a debug-only source in our module, not the emulator microphone.

**Privacy proof**
- For: Google says features in Private Compute Core have no direct network access; model downloads go through Private Compute Services (https://security.googleblog.com/2021/09/introducing-androids-private-compute.html). The architecture paper says they lack INTERNET permission since Android 12 (arXiv 2209.10317). Seen in search extracts only.
- Limit: this covers Google's component, not a maker's own recogniser. SpeechRecognizer's class docs still warn it is "likely to stream audio to remote servers".
- So show the engine's package name, and claim "stayed on the phone" only for `com.google.android.as` through the on-device call. Prove it: run in aeroplane mode, and check on the phone with `dumpsys package` that the package lacks INTERNET.

## Prove first on the M36
1. Probe: recogniser package, Hindi and English lists, pipe honoured.
2. 60 minutes locked, with one phone call and one WhatsApp voice note.
3. Whether one segmented session lasts an hour. UNVERIFIED; plan to rotate sessions at silences, replaying a few seconds of overlap.