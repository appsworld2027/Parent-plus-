# Coach wave 1: recorder (W1-T2, W1-T6), 4 Dec 2026

Branch `ai/coach-w1-recorder` off `MM/development`.

## W1-T2 recording feasibility
- `npx expo install expo-audio` succeeded (`expo-audio ~58.0.12`); no network block. Config plugin added in `app.json` with a microphone permission text.
- Web: records with `MediaRecorder` (`createWebEngine`), producing a Blob plus mime and seconds. Verified only through fake-engine component tests; a real 5-second browser recording was NOT RUN (no browser or microphone here).
- Native (Android/iOS): `expo-audio` is installed but no native engine is wired yet. `createWebEngine()` returns null off web, so native shows "cannot record yet" and no upload control. Wiring `useAudioRecorder` needs a device to verify (NOT RUN). Native upload fallback (document picker) is not built.
- Web fallback: "Upload a recording" file input (audio/*, duration read from metadata, over 180 s refused). Also used when the microphone is denied or MediaRecorder is missing.

## W1-T6 recorder and upload
- `src/voice/Recorder.tsx`: start, stop, 180 s auto-stop, retry keeps the recording, plain denied-permission message, cancels on unmount.
- `src/voice/service.ts`: `createAndUploadVoiceNote(batchId, audio, client?)`, `requestVoiceDraft(voiceNoteId, client?)` with an injectable client. Assumed contract (to match W1-T3/T5 when they merge): RPC `create_voice_note({p_batch, p_seconds, p_mime})` returns `{id, path}`; upload to bucket `voice-notes` at `path`; Edge Function `voice-draft` with `{voiceNoteId}`. Adjust the names if the backend branch differs. Not called against any hosted service.
- "Speak feedback" button on `ObservationsScreen` (needs a batch chosen; after upload it requests the draft and says review is next; nothing is sent to parents). Review/approve is W1-T7.

## Tests
- `tests/voice-service.test.ts` (7), `tests/component/Recorder.interact.test.tsx` (6). Written before the code; the service test was run and failed (module missing), the component test was not run separately before implementation.
- `npm run check`: exit 0 (1744 unit, 449 component).
- NOT RUN: Playwright, real browser/device recording, hosted backend, `export:android`.
