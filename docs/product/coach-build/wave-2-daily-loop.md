# Wave 2: daily loop (Today, schedule, attendance edges, feedback and media, messaging delivery)

Goal: the tutor's day (open app, see what needs doing, mark attendance, change a class, post, message) is complete and has no known gaps.
Entry: wave 1 merged. Can run in parallel with waves 3 and 4 on separate branches where files do not overlap (note overlaps in the checkpoint).
Founder gates: lunar/festival holidays approach (W2-T4): default is let the tutor add their own holiday dates.

## W2-T1 Today gaps against the prototype
Sub-features: C4.1, DEBT-13 (attendance tile "Not available"). Read `docs/product/coach-plus/PROTOTYPE_TRACE.md` (54 steps: 7 built, 43 partly, 4 not); list the Today-related steps not built; pick those that apply to home tutors (single batch, kids lists) and skip academy-only ones, recording each skip with reason in the checkpoint. Files: `src/today/*`, `src/today/todayTilesService.ts`.
Test first: one test per step built, named after the trace step number (`tests/today-tiles.test.ts` additions); attendance tile shows the real count.
Done when: each chosen trace step is Built in the trace file with test name.

## W2-T2 Needs-you, end-of-day and tiles for new items
Sub-features: C4.2, C4.3. Add: voice drafts waiting (from W1), UPI payments awaiting confirmation (placeholder until W3-T3), workshop reminders (placeholder until W5-T4). Files: `src/today/needsYou.ts`, `NeedsYou.tsx`, `wrapUp.ts`, `todayTiles.ts`.
Test first: `tests/needs-you.test.ts` additions: each new kind sorts below overdue attendance and above optional items; empty state.
Done when: new kinds visible with fictional data.

## W2-T3 Schedule notices in-app and content-free
Sub-features: C5.2. Files: `src/classes/scheduleNotice.ts`, `cancel.ts`, `venue.ts`. Notice text for parents is shown in the parent inbox; push is content-free (W0-T2).
Test first: `tests/schedule-notice.test.ts` additions: notice goes to inbox record for each affected family only; no WhatsApp link rendered.

## W2-T4 Holidays for home tutors
Sub-features: C5.1, DEBT-06. Files: `src/holidays/*`, `src/classes/holiday.ts`, `nationalHolidays.ts`. Add tutor-entered holiday dates (society closures, festivals) that suppress generated classes.
Test first: `tests/holidays.test.ts`: tutor-added date removes that day's repeating class and shows a prompt to inform families.

## W2-T5 Make-up classes: schedule and accept
Sub-features: C5.3. Files: `src/classes/makeup.ts`, `MakeupCard.tsx` (WhatsApp link there removed in W0-T3). Flow: coach offers a slot, parent accepts in app, class instance created. Candidate `202611300071_makeup_classes` already holds the offer record; add acceptance as additive RPC in a new candidate `2026120X0001_makeup_accept.sql` (use the next free number).
Test first: `tests/makeup-classes.test.ts` additions + PGlite test for the RPC: accept creates exactly one class; second accept rejected; other parent cannot accept.

## W2-T6 Media hosted enablement and consent
Sub-features: C8.3. Files: `src/class-media/*`, `src/photos/*`. Confirm bucket and policies exist on dev (`list_tables`, `get_advisors` for security); fix gaps; consent captured through parent invite (design doc). 
Test first: `tests/class-media.test.ts` additions: media cannot be attached for a child without recorded consent.
Done when: hosted-state file updated with bucket status.

## W2-T7 Message delivery state (S3.1)
Sub-features: C9.1, S3.1. Files: `src/messages/*`, `supabase/functions/notify-batch`. Add delivery states queued, sent, failed (and read where the channel supports it) to message and announcement records; show a "not delivered, retry" chip to the tutor; durable inbox record always created even if push fails.
Test first: `tests/messages-inbox.test.ts` additions: push failure leaves message visible in inbox and marked failed; retry does not duplicate.

## W2-T8 Follow-up retry idempotency (DEBT-07)
Sub-features: C9.3. Files: `src/followups/*`, `src/classes/unwell.ts`, `UnwellCard.tsx`. Add an idempotency key per unwell notice and per follow-up send.
Test first: `tests/followups.test.ts` and an unwell test: retry after a partial failure sends only to families not yet told.

## W2-T9 Batch archive and restore verification (DEBT-03)
Sub-features: C3.1. Run founder checks 35 and 36 (`docs/product/FOUNDER_TEST_SCRIPT.md`) with fictional data on dev through a browser; AI runs them, records evidence. Fix whatever fails (cancelled class still counted as upcoming).
Test first: `tests/roster-lifecycle.test.ts`: an archived batch has no upcoming classes; leaving before a marked class keeps history.

## Wave 2 acceptance
Every C4, C5, C8, C9 row has no remaining "Gap" in FEATURE_MAP or a recorded founder decision; `npm run check` and relevant e2e (`e2e/class-lifecycle.spec.ts`, `coach-today-messages.spec.ts`, `feedback.spec.ts`) green; fresh reviewer signs off.
