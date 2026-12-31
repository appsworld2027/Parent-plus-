# The recorder of the Class listener

Requirement: `docs/product/class-listener/ORDER.md`, sections 1 and 5. Shapes and files: `CONTRACT.md` beside it. TypeScript face: `index.ts` (`recorder: Recorder`). iPhone: `ios/`, same function and event names (`ListenerRecorder`; events `status` and `play`).

**How it works.** `RecorderService` (foreground, type microphone, wake lock) runs one `ClassRecorder` on one thread: sound in, silence measured, engines told (`PcmTap`), one AAC encoder, files of 78 frames (4.992 s). Each frame is written at once and each file synced and then written in `pieces.jsonl`. `android/src/main/java/.../core/` holds everything that can lose a class and needs no phone.

**For the engines** (`implementation project(':recorder')`):
- `Recordings.borrow()`: the microphone for something that is not a class; null while a class has it. Close the loan when it is `recalled`: a starting class waits for it one second at most (`Lender`).
- `Turns.SHERPA`: one call at a time into sherpa-onnx, which IndicConformer (`first`) and the coach's voice (`second`) share. The recorder itself never takes a turn; on its threads and the main one nobody waits (`Busy` at once).
- `PcmTap.add(ear)`: an ear added during a class gets `onStart` first and then sound from that moment. Places are counted from the first sample of the class; a call gives zeros. Each ear has a thread and its own copy of the sound, so it may be slow or hang. Half a minute waits for a slow ear; when there is more, all that waits is dropped at once, `firstSample` jumps, and what was left out is in the files.
- `Recordings.read(context, classId, first, count) { part -> true }` or `Recordings.samples(...)`: sound from the closed files, exact count, silence where nothing was recorded. `Recordings.end(...)`: how far they can be read; during a class the newest five seconds, and what the encoder still holds, are only in the tap. When `onStop` comes, the files hold the whole class. Not on the main thread.
- `Recordings.onDeleted.add { context -> }`: called after one class or all were deleted, for what an engine noted of classes outside their folders.
- The coach's voice sample goes into `filesDir/coach-voice/`: Delete all removes that folder.

**What the numbers mean.** `Meter.battery` is percent (0 to 100, -1 unknown), `Meter.at` seconds of the class. `Piece.silenced`: more than half of it was not heard. `recorder.json` in the class folder keeps state, reason, seconds and missing seconds; "recording" with a reason means that the class ended but its last file is not listed yet, which the next start makes good.

**What the screens should know.** `ask()` shows the phone's question only until it is allowed. `play()` is refused while a class is recorded; so is deleting that class. `start()` of a class that was cut off goes on in the same class, directly after its last second. `recovered()` closes cut-off classes and names those found since the app began. `write()` takes the small files of the contract, not the recorder's own; `class.json` comes first, and after a delete every write to that class is refused. `drop()` takes away a file of `cut()`.

**Sound file in place of the microphone** (emulator). Build with `LISTENER_TEST_SOUND=true` or `-PlistenerTestSound=true`; then `adb push hour.wav /sdcard/Android/data/com.parentplus.coach.listener/files/test-sound.wav` (WAV, PCM16, one channel, 16 kHz; it starts again when it ends). Without the flag the file is never looked at. The microphone permission is still needed: the real microphone stays open and is read, its sound thrown away, so that a call that closes it is noticed.

**Tests.** `gradle -p listener/modules/recorder/android/jvm test` (plain Java); `npx vitest run tests/class-listener/recorder`; in a generated app `./gradlew :recorder:connectedDebugAndroidTest` (the real codec, needs an emulator or phone).
