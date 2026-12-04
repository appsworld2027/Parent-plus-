# Wave 0: foundations (privacy gate, content-free push, hygiene)

Goal: nothing a parent can read about a child leaves the app by WhatsApp or push text; repo and dev project are in a known state before new features land.
Entry: README read; `MM/development` green (`npm run check`). Write checkpoint `docs/product/checkpoints/<date>-coach-wave-0.md` first.
Founder gates: none block this wave. Parked as debt on 4 Dec 2026: (a) WhatsApp decision = DEBT-18, apply the default in W0-T3; (b) Vercel previews (DEBT-15): leave as is; (c) provider and key = DEBT-17, W0-T5 is limited to writing the memo.
Parallel: T1 and T2 are independent; T3, T4 are independent.

## W0-T1 Keep child content out of WhatsApp
Sub-features: C8.2, C8.3, C5.2, C11.1 (share part). Detail: voice plan Task 1.
Files: (new) `src/privacy/childContentChannels.ts` exporting `childContentOutsideAppAllowed(): boolean` (returns false); gate in `src/observations/ObservationsScreen.tsx` (around line 289), `src/observations/WhatsAppReview.tsx`, `src/observations/whatsapp.ts`, `src/reports/MonthlyReportCard.tsx`, `src/reports/monthlyReport.ts`, `src/classshare/ClassCloseKit.tsx`, `src/classshare/plan.ts`, `src/class-media/service.ts`.
Test first: `tests/child-content-channels.test.ts`: `childContentOutsideAppAllowed()` is false; `tests/component/*` for each gated screen: no "Share on WhatsApp" control is rendered for feedback, monthly report, class close kit text, media. Existing `tests/monthly-report.test.ts` and `tests/class-share.test.ts` updated: keep builders, assert the screen offers in-app delivery only.
Do: hide or replace share controls; keep text builders for in-app use. Do not delete code paths other waves reuse.
Done when: `npm run check` passes; grep shows no UI that sends feedback, report or media text to `wa.me` for child content; PRD rows P7.4 note and C8.2 updated.
Note: monthly report delivery in-app is W1-T8; until then the monthly report has no outbound channel (acceptable, dev only).

## W0-T2 Content-free push
Sub-features: C9.2, S3.1 (partial). Detail: voice plan Task 2.
Files: (new) `supabase/functions/notify-batch/payload.ts` with `pushPayload(): {title:"Parent Plus", body:"New update from your coach", url:"/parent"}`; edit `supabase/functions/notify-batch/index.ts` to use it; `src/today/pushNotify.ts`: `notifyFamilies(batchId, _message?)` ignores any message.
Test first: `tests/notify-payload.test.ts` asserts payload equals the object above for any input; `tests/class-announcements.test.ts` asserts no batch name or coach text reaches the push body.
Done when: tests pass; Edge Function redeployed to `parentplus-dev` after a pre-change checkpoint (routine, authorised); deployed version confirmed with `get_edge_function`.

## W0-T3 WhatsApp inventory and decision
Sub-features: C9.3, C5.3, C6.1, C10.3.
Do: grep `wa.me|whatsapp` (list in README). For each hit write a row in `docs/product/coach-build/whatsapp-inventory.md` (new): file, what text it sends, contains child name or progress (yes/no), proposed action (remove / keep / move in-app). Do not ask the founder (parked as DEBT-18); apply this default and record it: keep fee reminders and trial replies (no progress content), move make-up offers, attendance alerts and check-ins that name a child in-app.
Test first: component tests for each changed screen assert the control is absent or in-app.
Done when: inventory merged; every row has an action and a test or "kept by founder decision <date>".

## W0-T4 Repo and dev-project hygiene
Sub-features: S2.1 (state), DEBT-15, DEBT-16, DEBT-01.
Do: (1) read-only: Supabase `list_migrations` on `parentplus-dev`; compare with `supabase/migrations` and `supabase/candidates`; write `docs/product/coach-build/hosted-state.md` (new): which candidates are applied. (2) Fix tests that compute "today" in UTC (`tests/roster-scan-database.test.ts`, `tests/coach-workflows-database.test.ts`, `e2e/roster-lifecycle.spec.ts`, others in DEBT-16): use a fixed clock. (3) Apply the founder's answer on previews (DEBT-15): if on, re-enable via Vercel `update_project`. (4) DEBT-01: retire the fictional test accounts only if a later task does not need them (decide at wave 6; do nothing now).
Test first: a failing run with clock set to 19:00 UTC for the DEBT-16 tests (use fake timers), then fix.
Done when: hosted-state file exists with evidence (migration list output summary, date); tests pass at any clock time.

## W0-T5 Free transcription provider memo and gate
Sub-features: C12.2. Detail: voice plan Task 6.
Do: shortlist free providers that allow audio transcription via API without retaining or training on audio; record quota, price after quota, languages (English and Hindi test with fictional clips), data-retention terms with source links, in `docs/superpowers/plans/…` memo (new file `docs/product/coach-build/provider-memo.md`). Present one recommendation and one fallback. Approval and key are parked as DEBT-17: do not wait for them. When the founder later supplies a key through the secure form (never in chat, repo or logs), store it as an Edge Function secret via `create_edge_function_secret`.
Done when: memo merged. The approval and secret are tracked in DEBT-17, not in this task.

## Wave 0 acceptance (fresh reviewer checks)
1. No UI path sends child feedback, report or media text to WhatsApp. 2. Push body is constant. 3. Inventory complete; decisions recorded. 4. Hosted state documented. 5. `npm run check` green at wave end; branch register reconciled.
