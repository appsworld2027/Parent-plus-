# Coach Home Tutor: Voice Feedback and Private Reports Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A home tutor speaks one class summary, reviews per-child drafts and approves; parents see approved feedback only inside Parent Plus; tutors can add a UPI payment link to fee reminders.

**Architecture:** Reuse what exists. Drafts are approved into the current `save_observation` then `queue_parent_feedback` path, so the parent contract and Parent app do not change. New work is additive: three small tables, one private bucket, one Edge Function modelled on `scan-roster`, and a pure rule-based splitter (no second AI provider). Transcription sits behind a swappable adapter, Free by default, Paid built but off.

**Tech Stack:** Expo/React Native (web and Android), TypeScript, Supabase (Postgres, RLS, Storage, Edge Functions on Deno), Vitest (unit, PGlite database, component tests), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md` (approved by the founder 4 Dec 2026; Free provider for now). Product context: `docs/product/PRD_STATUS_MAP.md`, `PRD.md` section 6A.

## Global Constraints

- Branch from `MM/development`; one task = one small pull request into `MM/development`; record parent branch, starting SHA and destination in a checkpoint under `docs/product/checkpoints/`; you merge into the parent and verify (BRANCH_MANAGEMENT.md). No push to `main` (needs founder `/approve`), no branch deletion, no force push.
- Test first: show the test failing, then passing. Independent review by someone who did not build the change before merge.
- Database changes are additive only, on the development project `parentplus-dev` only. Write the candidate under `supabase/candidates/`, write a checkpoint BEFORE applying, read back AFTER (SECURITY DEFINER, empty `search_path`, anon/public cannot execute, RLS on), and add a row to `docs/engineering/DATABASE_CHANGES.md`. Every new table has RLS and an RLS test.
- Fictional data only; no real child data in the repo or database. No secrets in the repo; provider keys only as Edge Function secrets supplied by the founder.
- Use the Free provider for now (founder decision, 4 Dec 2026). No paid service starts without founder approval of provider, key and monthly cap; Paid stays built but disabled by default and is not evaluated now.
- Audio retention: deleted on approve or discard, and at most 24 hours after upload. Unapproved transcripts and drafts deleted after 7 days. Recording length at most 3 minutes (180 seconds).
- Voice drafts may only contain text taken from the transcript. The system never adds praise or observations.
- Fee reminders on WhatsApp are not changed in this plan.
- `e2e/acceptance/**`, `.github/**`, `.ai-org/**`, `CODEOWNERS` are locked. If a change would touch them, stop and ask the founder for a contract-change authorisation (record it in `docs/product/<slug>/CONTRACT_CHANGE.md`).
- Each task also adds `docs/product/<slug>/SCENARIOS.csv` and `ACCEPTANCE.md`, runs `python3 scripts/scenario-workbook.py <slug>`, and adds a `docs/product/FOUNDER_TEST_SCRIPT.md` row (next free row number is 173 or higher; check). Run `npm run check` alone with no time limit before the PR.

## Review Focus

Failure modes the spec implies that no single task owns; each has a test named in the owning task.
1. Two children in one batch share a first name and the tutor says only the first name: draft must flag unclear, never guess (Task 5).
2. Transcript mentions a child who is not enrolled in that batch on the class date, or is paused: no draft for that child (Task 5).
3. Recording uploaded but the tutor never approves: audio and drafts are purged on schedule (Task 4).
4. Provider times out, returns empty text, or the phone is offline: tutor sees a retry and a typing fallback, nothing partial is published (Task 5, Task 6).
5. A second tutor or a parent tries to read another academy's voice note or draft: refused (Task 4).

## Reused existing code (do not rebuild)

| Need | Existing piece |
|---|---|
| Save and record feedback per child | `save_observation(target_academy, target_observation, expected_revision, target_batch, target_session, audience_kind, recipient_ids, note_text, desired_status)` via `saveObservation` in `src/observations/service.ts` |
| Hand reviewed feedback to the parent | RPC `queue_parent_feedback(target_academy, target_observation, expected_revision, target_request, selected_students, selected_media)` as called in `src/observations/ParentModuleReview.tsx` |
| Edge Function pattern (auth, owner check, byte cap, timeouts, monthly limit, no content logs) | `supabase/functions/scan-roster/handler.ts` and its test `tests/roster-scan-handler.test.ts` |
| Private bucket, signed upload, consent | `uploadClassMedia` in `src/class-media/service.ts`, migration `202611160011_reviewed_feedback_media.sql`, `202611150008_private_photos.sql` |
| Draft local storage on device | `src/observations/localDrafts.ts` |
| Roster, enrolments, sessions context | `loadObservationContext` in `src/observations/service.ts` |
| Fee payments with method `upi` and reference | `src/fees/*`, `fee_payments` table |
| Database tests | PGlite helper `tests/support/supabaseDatabase.ts`, pattern in `tests/web-push-candidate.test.ts` |
| Component tests | `tests/component/*.interact.test.tsx` |

---

### Task 1: Keep child content out of WhatsApp

**Files:**
- Create: `src/privacy/childContentChannels.ts`
- Modify: `src/observations/ObservationsScreen.tsx:289` (the `WhatsAppReview` line), `src/reports/MonthlyReportCard.tsx:51-63`, `src/classshare/ClassCloseKit.tsx:68-93`
- Test: `tests/child-content-channels.test.ts`, update `tests/component/ClassCloseKit.interact.test.tsx`, `tests/component/MonthlyReportCard.failclosed.interact.test.tsx`, `e2e/class-share.spec.ts`, `e2e/coach-priority.spec.ts` (lines asserting WhatsApp review)

**Interfaces:**
- Produces: `export const CHILD_CONTENT_OUTSIDE_APP: false` and `export function childContentOutsideAppAllowed(): boolean` returning it. One switch; later removal is a one-line change.

- [ ] **Step 1:** Write failing test `childContentOutsideAppAllowed() is false`, and component assertions that Post (recorded feedback), the monthly report and the class-close kit render no WhatsApp button or link for per-child or report text (`queryByText(/WhatsApp/)` is null), while copy-text on the report remains.
- [ ] **Step 2:** Run `npx vitest run tests/child-content-channels.test.ts` and `npx vitest run -c vitest.component.config.mts` on the changed component files; expected FAIL.
- [ ] **Step 3:** Implement `src/privacy/childContentChannels.ts`; gate the three UI sites with it. Do not touch `CheckinsCard`, `MakeupCard`, `CoachAttendanceAlerts`, `TrialRequestsCard` or `src/fees/*` (operational and fee messages stay; founder to decide separately, see open decisions in the spec).
- [ ] **Step 4:** Update the two e2e specs to assert the buttons are absent; confirm neither is under `e2e/acceptance/`. If `git grep -n "WhatsApp" e2e/acceptance` shows a hit for these sites, stop and ask the founder.
- [ ] **Step 5:** Run `npm run check`; expected PASS. Add scenarios (happy: report copy works; negative: no WhatsApp for child text).
- [ ] **Step 6:** Commit `feat: stop sharing child content through WhatsApp`.

### Task 2: Content-free push notices

**Files:**
- Create: `supabase/functions/notify-batch/payload.ts`
- Modify: `supabase/functions/notify-batch/index.ts:48-70`, `src/today/pushNotify.ts`
- Test: `tests/notify-payload.test.ts`, `tests/web-push.test.ts` (extend)

**Interfaces:**
- Produces: `export function pushPayload(): string` returning JSON `{"title":"Parent Plus","body":"New update from your coach","url":"/parent"}`. No batch name, no message.
- `notifyFamilies(batchId: string, _message?: string)` keeps its signature so callers (`ClassesScreen`, `UnwellCard`, `CoachAnnounce`) are unchanged; it stops sending the message text.

- [ ] **Step 1:** Failing tests: `pushPayload()` parses to exactly the three fixed fields; neither a batch name nor any text containing `Fictional` appears; `notify-batch/index.ts` no longer reads `body.message` into the payload (assert via source text check as `tests/ci-workflows.test.ts` does for workflows).
- [ ] **Step 2:** Run `npx vitest run tests/notify-payload.test.ts`; expected FAIL.
- [ ] **Step 3:** Implement `payload.ts`; make `index.ts` use it and accept but ignore `message`; keep rate limit `claim_push_broadcast` and target filtering as they are. Remove the message from `notifyFamilies` body.
- [ ] **Step 4:** Run tests and `npm run check`; expected PASS.
- [ ] **Step 5:** Deploy of the Edge Function to `parentplus-dev` is a hosted change: write the checkpoint first, deploy, read back the function list, record in DATABASE_CHANGES.md (the repo allows AI Edge Function deploys on the dev project).
- [ ] **Step 6:** Commit `feat: push notices carry no child or batch content`.

### Task 3: UPI payment link in fee reminders

**Files:**
- Create: `supabase/candidates/202612040001_academy_payment_settings.sql`, `src/fees/upiLink.ts`, `src/fees/PaymentDetailsCard.tsx`
- Modify: `src/fees/FeesScreen.tsx` (add the card; append the link to the reminder text built in `src/fees/reminder.ts`)
- Test: `tests/academy-payment-settings-database.test.ts`, `tests/upi-link.test.ts`, `tests/component/PaymentDetailsCard.interact.test.tsx`

**Interfaces:**
- Produces: table `public.academy_payment_settings(academy_id uuid primary key references public.academies(id), upi_id text check (upi_id ~ '^[A-Za-z0-9._-]{2,64}@[A-Za-z]{2,32}$'), updated_at timestamptz)`; RLS via `coach_private.owns_academy(academy_id)` for select, insert, update; no delete; no access for anon, parents or other academies.
- Produces: `export function upiLink(input: { vpa: string; payee: string; amountPaise: number; note: string }): string | null` returning `upi://pay?pa=...&pn=...&am=<rupees with 2 decimals>&cu=INR&tn=...` URL-encoded, or `null` for an invalid VPA, amount below 1 paise, or an empty payee. The note must not contain the child's name (callers pass `Fees <YYYY-MM>`).
- Consumes: `reminder(academy, invoice, today)` from `src/fees/reminder.ts`; the reminder text gets one extra line with the link only when a UPI ID is saved.

- [ ] **Step 1:** Failing tests. Database: owner can upsert own row; invalid VPA rejected; other coach, parent and anon cannot read or write; no delete. Rules: `upiLink` returns the exact expected string for a fictional input; returns `null` for `bad vpa`, amount 0, blank payee. Component: saving a valid ID shows "Payment details saved"; invalid shows an error and saves nothing.
- [ ] **Step 2:** Run the three test files; expected FAIL.
- [ ] **Step 3:** Write the candidate (additive, with rollback note in a comment), implement `upiLink`, the card (load and save through `supabase.from('academy_payment_settings')`), wire into `FeesScreen` and `reminder` consumers. Payment stays tutor-confirmed through the existing record-payment flow with method `upi`; no automatic "paid".
- [ ] **Step 4:** Run tests and `npm run check`; expected PASS.
- [ ] **Step 5:** Apply the candidate to `parentplus-dev` with checkpoint before and read-back after; record in DATABASE_CHANGES.md.
- [ ] **Step 6:** Commit `feat: UPI payment link for fee reminders`.

### Task 4: Voice notes storage, drafts tables, deletion (additive database)

**Files:**
- Create: `supabase/candidates/202612040010_voice_notes.sql`
- Test: `tests/voice-notes-database.test.ts`

**Interfaces:**
- Produces tables (all with `academy_id`, RLS via `owns_academy`, no parent access):
  - `public.voice_notes(id uuid pk, academy_id, batch_id, session_id uuid null, storage_path text, state text check in ('uploaded','transcribing','drafted','approved','discarded','failed'), duration_seconds integer check (duration_seconds between 1 and 180), created_at, expires_at timestamptz default now() + interval '24 hours')`
  - `public.voice_drafts(id uuid pk, voice_note_id, academy_id, transcript text, status text check in ('draft','approved','discarded'), expires_at timestamptz default now() + interval '7 days')`
  - `public.voice_draft_items(id uuid pk, draft_id, academy_id, student_id uuid null, name_unclear boolean, text text, status text check in ('pending','approved','skipped'))` where `student_id` must be enrolled in the note's batch (enforced in the function, not by trust in the client).
- Produces RPCs (SECURITY DEFINER, empty search_path): `create_voice_note(target_academy uuid, target_batch uuid, target_session uuid, seconds integer) returns uuid` (checks ownership, batch belongs to academy, session belongs to batch, creates the row and the storage path `<academy>/<note>.audio`); `discard_voice_note(target_note uuid) returns void` (marks discarded, deletes drafts and the audio object from `storage.objects`; the test must prove the object row is gone); `purge_expired_voice_data() returns integer` executable only by `service_role` (returns count of rows purged and lists paths for deletion by the caller).
- Produces private bucket `voice-notes` (not public, size limit 10 MB, allowed mime `audio/webm`, `audio/mp4`, `audio/mpeg`, `audio/wav`); upload allowed only to the owner's own `<academy>/` prefix, mirroring the `class-media` storage policy.

- [ ] **Step 1:** Failing tests: owner creates and reads own note; second coach, parent, anon denied on every table and RPC (Review Focus 5); duration 0 and 181 rejected; a batch from another academy rejected; `purge_expired_voice_data` is refused to `authenticated` and, as `service_role`, removes notes older than 24 hours and drafts older than 7 days but keeps fresh ones (Review Focus 3); no direct delete for `authenticated`.
- [ ] **Step 2:** Run `npx vitest run tests/voice-notes-database.test.ts`; expected FAIL.
- [ ] **Step 3:** Write the candidate following `202611160011_reviewed_feedback_media.sql` for bucket and policy style. Scheduling the purge: first check whether `pg_cron` is available on the Supabase project (read-only query on `pg_available_extensions`); if it is not, add a note to the checkpoint and have the Edge Function in Task 5 call `purge_expired_voice_data` at the start of every request as a stopgap. Record which route was used.
- [ ] **Step 4:** Run the test; expected PASS. Apply to `parentplus-dev` with checkpoint before and read-back after; add DATABASE_CHANGES.md row.
- [ ] **Step 5:** Commit `feat: voice note and draft tables with expiry`.

### Task 5: Transcribe and split (Edge Function, adapter, rule-based splitter)

**Files:**
- Create: `supabase/functions/voice-draft/handler.ts`, `supabase/functions/voice-draft/index.ts`, `supabase/functions/voice-draft/split.ts`, `supabase/functions/voice-draft/providers.ts`
- Test: `tests/voice-draft-handler.test.ts`, `tests/voice-split.test.ts`

**Interfaces:**
- Produces in `providers.ts`: `export type Transcriber = { name: string; transcribe(audio: Uint8Array, mime: string, signal: AbortSignal): Promise<{ text: string; language?: string }> }`; `export const fakeTranscriber(text: string): Transcriber`; `export function selectTranscriber(env: { provider: 'free' | 'paid' | 'fake'; freeKey?: string; paidKey?: string; paidEnabled: boolean }): Transcriber | null` returning `null` for `paid` unless `paidEnabled` is true. The concrete Free provider is added only after Task 6's memo is approved; until then `free` resolves to `null` and the handler answers `SETUP` (503).
- Produces in `split.ts`: `export type RosterChild = { id: string; name: string }`; `export type DraftItem = { studentId: string | null; nameUnclear: boolean; text: string }`; `export function splitByChild(transcript: string, roster: RosterChild[]): { items: DraftItem[]; classSummary: string }`. Rules: split into sentences; a sentence is assigned to a child only if it contains that child's full name or first name (case-insensitive, whitespace-normalised); first names shared by two roster children, or a capitalised token not on the roster, set `nameUnclear: true` with `studentId: null`; sentences with no name go into `classSummary`. Every `text` and the `classSummary` must be made only of substrings of the transcript.
- Produces in `handler.ts`: `createVoiceHandler(env: VoiceEnvironment, requestFetch?: typeof fetch): (request: Request) => Promise<Response>`, same shape and error codes as `createScanHandler` (`UNAUTHORIZED`, `INVALID_AUDIO`, `SETUP`, `LIMIT`, `LIMIT_MONTH`, `PROVIDER`, `UNAVAILABLE`, plus `NO_SPEECH`). Reads `note` id from the request, verifies ownership with the caller's token, loads the audio from the private bucket with the service key, rejects over 10 MB or non-audio, calls the transcriber with `AbortSignal.timeout(40000)`, loads enrolled children for the note's batch and session date (excluding paused, using the pause rule from `src/roster/pauses.ts` as reference), runs `splitByChild`, writes `voice_drafts` and `voice_draft_items`, sets note state to `drafted`, and never logs transcript, names or audio. Add a monthly limit through a new `reserve_voice_note` RPC added to the Task 4 candidate if not already there (copy `reserve_vision_roster_scan`).

- [ ] **Step 1:** Failing splitter tests with fictional names: single mention maps to the right child; "Aanya and Kabir both..." produces items for both; two children named `Riya` with only "Riya" spoken gives `nameUnclear` and `studentId: null` (Review Focus 1); unenrolled or paused child is not in the roster so gets no item (Review Focus 2); property test that every output string is a substring of the normalised transcript; Hindi (Devanagari) and mixed-script sentences are kept intact when no roster match.
- [ ] **Step 2:** Failing handler tests mirroring `tests/roster-scan-handler.test.ts`: missing or invalid bearer gives 401 before any provider call; another academy's note gives 403; oversized or non-audio gives 400 or 413; provider throws or returns empty text gives 502 or 422 (`NO_SPEECH`) and writes nothing (Review Focus 4); `paid` provider with `paidEnabled: false` is never called; no secret or transcript appears in any thrown or logged text.
- [ ] **Step 3:** Run both files; expected FAIL.
- [ ] **Step 4:** Implement `split.ts`, `providers.ts` (fake only), `handler.ts`, `index.ts` (reads secrets from `Deno.env`, as `scan-roster/index.ts` does).
- [ ] **Step 5:** Run tests and `npm run check`; expected PASS. Do not deploy yet.
- [ ] **Step 6:** Commit `feat: voice draft function with swappable transcriber`.

### Task 6: Free provider memo (founder gate) and Free provider

**Files:**
- Create: `docs/product/home-tutor/voice-provider-memo.md`
- Modify (only after approval): `supabase/functions/voice-draft/providers.ts`, `.env.example` (names only)
- Test: `tests/voice-provider-free.test.ts`

- [ ] **Step 1:** Write a short memo comparing at least three Free candidates (a free-tier cloud speech service, an open speech model on a free tier, and on-device dictation). For each, from the provider's own terms pages: does it keep or train on audio (hard pass or fail, privacy condition 2), free quota, languages (Hindi, English, mixed), maximum audio length, data location, key handling. Mark anything unverified as unverified. Include the fictional test set plan (10 adult-spoken samples, Hindi, English, mixed, 3 noisy) and the pass rule: names correctly matched in at least 9 of 10 and no more than one in five drafts needing correction.
- [ ] **Step 2:** Present the memo to the founder with one Recommended Free provider. Do not research Paid options or propose a cap now. **Stop here until the founder approves the Free provider and supplies its key through the secure route.** Do not proceed on assumption.
- [ ] **Step 3:** After approval: failing test `voice-provider-free.test.ts` using mocked `fetch` (no real network): request carries the key only in the provider's expected header, returns text, maps provider errors to `PROVIDER`, honours the abort signal. Implement in `providers.ts` and set `selectTranscriber('free')`. Set the key as an Edge Function secret (founder step); document the name in `.env.example`.
- [ ] **Step 4:** Run the founder's quality test using the fictional recordings; record results in the memo, including NOT RUN for anything not done. If Free fails the gate, report it to the founder and only then bring Paid options with cost; do not enable Paid.
- [ ] **Step 5:** Deploy `voice-draft` to `parentplus-dev` (checkpoint before, read back after, record). Commit `feat: free speech provider behind the adapter`.

### Task 7: Tutor flow: record, review, approve, delete audio

**Files:**
- Create: `src/voice/recorder.ts`, `src/voice/service.ts`, `src/voice/VoiceNoteEntry.tsx`, `src/voice/VoiceReview.tsx`, `src/voice/rules.ts`
- Modify: `src/observations/ObservationsScreen.tsx` (add the entry above the typed form); `package.json` only for the native recorder (see step 6)
- Test: `tests/voice-rules.test.ts`, `tests/voice-service.test.ts`, `tests/component/VoiceReview.interact.test.tsx`, `e2e/voice-feedback.spec.ts` (fake provider)

**Interfaces:**
- Produces in `recorder.ts`: `export type Recorder = { start(): Promise<void>; stop(): Promise<{ blob: Blob; seconds: number }>; cancel(): void }`; `export function createRecorder(): Recorder | null` returning `null` when the platform cannot record (the UI then offers typing only). Web uses `MediaRecorder`; a hard stop at 180 seconds.
- Produces in `service.ts`: `createAndUploadVoiceNote(academy: string, batch: string, session: string | null, rec: { blob: Blob; seconds: number }): Promise<string>` (calls `create_voice_note`, uploads to the signed path); `requestVoiceDraft(note: string): Promise<VoiceDraft>` (invokes `voice-draft`, maps error codes to plain messages); `approveVoiceDraft(academy: string, draft: VoiceDraft, items: ApprovedItem[]): Promise<void>`; `discardVoiceNote(note: string): Promise<void>`.
- `approveVoiceDraft` for each approved item with a `studentId`: `saveObservation(academy, { id: <new uuid>, revision: 0, batch, session, audience: 'student', recipients: [studentId], note: item.text }, 'recorded')` then `queue_parent_feedback` with `selected_students: [studentId]`, `selected_media: []`, a fresh `target_request` uuid; afterwards `discard_voice_note` (which removes audio and drafts). Items with `nameUnclear` or no `studentId` cannot be approved until the tutor picks a child. Nothing reaches a parent before this action.
- Consumes: Task 4 RPCs, Task 5 function.

- [ ] **Step 1:** Failing rules tests: `canApprove(items)` is false while any selected item has no `studentId`; duration over 180 is stopped; an empty text item is skipped. Service tests with the fake Supabase client: on provider failure no observation is saved and the audio is not discarded (so retry works); on approve, `save_observation` then `queue_parent_feedback` are called once per approved child in that order and `discard_voice_note` last; if `queue_parent_feedback` fails for one child the others still complete and the failure is listed (no silent loss).
- [ ] **Step 2:** Failing component test: with a fake recorder and fake draft, the tutor sees the transcript, per-child drafts, an "unclear name" picker, can edit text, approves, and sees a confirmation; typing fallback button is present whenever `createRecorder()` is `null` or the service errors.
- [ ] **Step 3:** Run the tests; expected FAIL.
- [ ] **Step 4:** Implement. Reuse `localDrafts.ts` to keep an unsent recording's metadata and the edited draft text on the device so an offline or crashed session loses nothing; retry uploads on reconnect.
- [ ] **Step 5:** Run unit, component, then `npx playwright test e2e/voice-feedback.spec.ts` against the fake provider; then `npm run check`; expected PASS.
- [ ] **Step 6:** Native recording: the repo has no audio package (only `expo-image-picker`). Web ships first with `MediaRecorder`. For Android, adding `expo-audio` (version matching Expo SDK 58) is a new dependency; add it in its own small PR after confirming compatibility, and keep `createRecorder()` returning `null` on native until then. Note: Bash network access may block `npm install` in some sessions; if so, report it and let the founder allow package installs.
- [ ] **Step 7:** Commit `feat: record, review and approve voice feedback`.

### Task 8: Skills, home practice, portfolio, parent monthly report (planned after Task 7 evidence)

These get their own detailed plan once Tasks 1 to 7 are merged and the founder has seen the voice flow, because their shape depends on what the tutors actually say. Fixed starting points, all reusing existing code:
- Skill checklists: new tables, not the `batch_teaching_paths.stages` JSON; start from the fixed tags in `src/observations/postForm.ts` (`SKILLS`).
- Home practice: a labelled suggestion line on the draft, approved by the tutor; the existing "try at home" line in the Post form is the display.
- Portfolio and reading clips: extend `class_media` kind to include audio and add a reading-clip consent flag to `coach_media_consent_events` before any clip is recorded.
- In-app monthly report for parents: build on `src/reports/monthlyReport.ts` and the Parent `timeline.ts`; remove the report's WhatsApp path (already hidden in Task 1).
Phone OTP, referrals, workshops and camps, kit fees stay out of scope.

## Open decisions for the founder (carried from the spec)
1. Approve the Free provider and supply its key (Task 6, gate). Paid is parked.
2. Whether other WhatsApp messages that name a child (check-ins, make-up offers, attendance alerts, trial replies, fee reminders) stay as they are.
3. A lawyer review of the privacy conditions before any real family uses voice.

## Self-review notes
- Spec coverage: privacy conditions (Tasks 1, 2, 4, 5, 6), voice pipeline (4, 5, 7), UPI (3), Free and Paid (5, 6), build order, retention (4), content-free push (2). Skills, portfolio and the parent report are deferred to Task 8 by design.
- Names are consistent: `splitByChild`, `Transcriber`, `createVoiceHandler`, `createAndUploadVoiceNote`, `approveVoiceDraft`, `upiLink`, `childContentOutsideAppAllowed`.
- Unverified assumptions to re-check at each task start: current signatures of `save_observation` and `queue_parent_feedback` on hosted, availability of `pg_cron`, Edge Function memory and time limits, and which e2e files are locked.
