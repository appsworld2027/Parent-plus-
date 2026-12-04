# Wave 1: voice feedback (record, split by child, approve) plus minimum parent receive path

Goal: a tutor speaks up to 180 seconds for a batch; the app drafts one note per child; the tutor edits and approves; each parent sees only their child's note in Parent Plus.
Entry: wave 0 merged. No provider key is needed to build (DEBT-17 parked): develop and test against a fake transcriber behind the adapter; the live provider run is NOT RUN until the key exists. Design: `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md`. Task detail for T3 to T7 is in the voice plan (`docs/superpowers/plans/2026-12-04-coach-home-tutor-voice-feedback.md`, Tasks 4, 5, 7); this file only fixes order, names and acceptance.
Founder gates: none (provider key parked as DEBT-17). Package install of `expo-audio` may be blocked: try first (W1-T2); if refused, tell the founder in one line that a network setting must allow package installs, and meanwhile build the web path and an "upload a recording" fallback.

## W1-T1 Parent receive path (minimum)
Sub-features: P3.3 / P7.4 minimum, C8.2. Files: `src/parent/*` (18 files; start with the screen that lists coach updates, see `tests/progress-timeline.test.ts`, `parent-model.test.ts`). Reuse reviewed feedback already shown to parents via `queue_parent_feedback`.
Test first: component test: a parent with two children sees only the approved note for their own child; no other child's name or text appears. Database test (PGlite): another parent cannot select it.
Done when: an approved observation appears on the parent screen and in the existing push (content-free).

## W1-T2 Recording feasibility (spike, throwaway then keep)
Do: add `expo-audio` (`npx expo install expo-audio`), record 5 seconds on web and in Expo; produce a Blob/file URI usable for upload; document result in the wave checkpoint. If install fails, record the error and use file-upload fallback.
Done when: checkpoint states which platforms record and which fall back.

## W1-T3 Voice tables, RPCs, bucket (voice plan Task 4)
Sub-features: C12.1, S2.1, S4.2. File: (new) `supabase/candidates/202612040010_voice_notes.sql` (additive only): tables `voice_notes`, `voice_drafts`, `voice_draft_items`; private bucket `voice-notes`; RPCs `create_voice_note`, `discard_voice_note` (also deletes the storage object), `purge_expired_voice_data`; RLS: only the owning coach in the academy.
Test first: `tests/voice-notes-database.test.ts` (PGlite): owner can create; another coach cannot read; `discard_voice_note` removes the row and requests object deletion; `purge_expired_voice_data` removes audio older than 24 h and unapproved drafts older than 7 days; duration over 180 s is rejected.
Done when: tests pass; migration applied to `parentplus-dev` after pre-change checkpoint; `list_migrations` shows it; `pg_cron` availability checked (`list_extensions`). If `pg_cron` is missing, record that purge runs through a scheduled Edge Function instead and add that task to wave 6.

## W1-T4 Transcriber adapter and splitter (voice plan Task 5, part 1)
Sub-features: C12.2. Files: (new) `supabase/functions/voice-draft/transcriber.ts` (`interface Transcriber { transcribe(audio: Uint8Array, mime: string): Promise<{text: string; language: string}> }`, `selectTranscriber(env): Transcriber` returns Free adapter by default, Paid adapter only when `VOICE_PAID_ENABLED=true`), `supabase/functions/voice-draft/splitByChild.ts` (`splitByChild(text: string, roster: {id: string; name: string}[]): {items: {studentId: string|null; text: string}[]; unassigned: string}`).
Test first: `tests/voice-split.test.ts`: names split correctly; two children with same first name become `studentId: null` and are listed as unassigned for the tutor to choose; text with no names goes to unassigned; Hindi and English fixtures; nicknames not guessed.
Done when: pure function tests pass; Paid adapter exists but `selectTranscriber` never returns it unless the flag is set (test).

## W1-T5 voice-draft Edge Function (voice plan Task 5, part 2)
Pattern: copy the structure of `supabase/functions/scan-roster/handler.ts` (bearer check, owner check, streamed byte cap, `AbortSignal.timeout`, monthly limit RPC, no content logging). File: (new) `supabase/functions/voice-draft/handler.ts` exporting `createVoiceHandler(deps)`; `index.ts` wires deps.
Test first: `tests/voice-draft-handler.test.ts`: 401 without bearer; 403 for non-owner; 413 over byte cap; 504 on timeout; transcript and draft written; audio object deleted after success; logs contain no transcript text.
Done when: tests pass; function deployed to `parentplus-dev` with the fake transcriber; the live-provider run (quality, latency) is recorded as NOT RUN under DEBT-17.

## W1-T6 Tutor recorder and upload (voice plan Task 7, part 1)
Sub-features: C12.1, C8.1. Files: (new) `src/voice/Recorder.tsx`, `src/voice/service.ts` with `createAndUploadVoiceNote(batchId, audio): Promise<{voiceNoteId: string}>` and `requestVoiceDraft(voiceNoteId): Promise<Draft>`; entry point button on the batch screen in `src/observations/ObservationsScreen.tsx` ("Speak feedback").
Test first: component test for Recorder (start, stop, 180 s auto-stop, retry on failure, permission denied message); service test with fake client.
Done when: tests pass; works on web at minimum.

## W1-T7 Review, approve, discard (voice plan Task 7, part 2)
Sub-features: C12.3, C4.2. Files: (new) `src/voice/ReviewDraft.tsx`, `service.ts` adds `approveVoiceDraft(draftId, edits)` calling existing `save_observation(...)` then `queue_parent_feedback(...)` with `audience_kind` per child, and `discardVoiceNote(id)`. Needs-you integration: drafts waiting appear in `src/today/NeedsYou.tsx` and `wrapUp.ts`.
Test first: `tests/voice-approve.test.ts`: approving creates one reviewed observation per child with only that child as recipient; unassigned text blocks approval until assigned or discarded; discard deletes audio; edits are saved; double-approve is idempotent (uses `expected_revision`).
Done when: end-to-end on dev with fictional data: speak, draft, approve, parent sees it (W1-T1), nothing in WhatsApp; Playwright spec `e2e/voice-feedback.spec.ts` (new) uses a fixture audio file and a stubbed transcriber.

## W1-T8 In-app monthly report for parents
Sub-features: C11.1, P7.4. Files: `src/reports/monthlyReport.ts` (builder exists), parent screen in `src/parent/*`. Delivery: store the generated report as a reviewed observation or a report row visible to that child's parent; coach previews and taps "Send in app".
Test first: `tests/monthly-report.test.ts` extended: sent report visible only to that child's parent; coach cannot send without preview.
Done when: replaces the WhatsApp delivery removed in W0-T1.

## Wave 1 acceptance
1. Spoken note to approved per-child parent updates, within 3 taps for the tutor after recording. 2. Audio gone after approve, discard or 24 h (database test). 3. Transcripts and drafts gone after 7 days if unapproved. 4. No child text in push or WhatsApp. 5. Free provider only unless flag set. 6. `npm run check` and the new e2e spec pass; fresh reviewer signs off; status map rows C12.1 to C12.3 updated with test names.
