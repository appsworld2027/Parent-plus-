> **Superseded for build order (4 Dec 2026).** This list is history: its Coach Plus items are built; do not use it as the work queue. Current build direction: `docs/product/coach-build/00-OPERATING-BRIEF.md`.

# Product backlog — what the AI Org builds next

> A ticked line means that slice was built, not that it matches the whole Coach Plus prototype. See coach-plus/PROTOTYPE_TRACE.md.

The loop controller (`ai-loop`, mode `next`) takes the **first unchecked line** whenever nothing else is in flight,
and Maya turns it into a Feature Contract for founder approval (Coach Plus slices do not wait: see the founder direction of 29 Nov in AGENTS.md). Reorder lines to change priority. Format:
`- [ ] <slug> — <one-line outcome> — <roadmap id>`. Tick `[x]` when built with evidence (a test file or checkpoint named on the line). Corrected 30 Nov 2026: six Coach Plus lines were unticked although built.

- [x] coach-needs-you — Coach "Needs you" list on Today (children needing feedback) — M2-41
- [x] needs-you-fees-overdue — Coach "Needs you" shows overdue fees with one tap to the student's fee record — M2-41
- [x] parent-quick-signals — Parent can tell the coach "running late / missing today / dropped off" in one tap — M2-06
- [x] class-announcements — Coach posts one announcement to a whole batch's families — M2-50
- [x] attendance-patterns — Coach sees children absent 3 classes in a row on Today — M2-12
- [x] fee-receipts — Coach views and shares a receipt for each recorded payment — Fees
- [x] child-progress-timeline — Parent sees coach updates grouped by month, newest first — Parent Home
- [x] schedule-changes — Coach restores a cancelled class and marks a whole day as a holiday — M2-05
- [x] end-of-day-queue — Coach sees what is unfinished at the end of the day (attendance, feedback drafts) — M2-17
- [x] parent-notification-badge — Parent sees a "new from your coach" banner and can mark it read — M2-40 (in-app; push not built)
- [x] fee-reminders — Coach sends a gentle, escalating fee reminder on WhatsApp — M2-34
- [x] class-reminders — Coach reminds a batch's families about the next class in one tap — M2-04
- [x] web-push — Parents get browser alerts for coach notices even when the app is closed — M2-40 (web channel; native Android needs Firebase)
- [x] coach-spotlight — Coach Today suggests up to 3 children to observe today (M2-18) — M2-18  (single Spotlight kept: the MM/development version; the parallel spotlight-rotation build was retired in the merge)
- [x] smart-attendance-defaults — Suggests usual attendance from each child's last 5 classes; coach still saves — M2-09
- [x] holiday-calendar — Schedule prompts on fixed-date national holidays (lunar festivals not covered) — M2-07
- [x] monthly-progress-report — Coach prepares and shares a child's monthly attendance and notes summary — M2-23
- [x] parent-attendance — Parent sees their child's class attendance (ported from AM/consolidated onto parentplus-dev; flag-gated, non-production) — Parent
- [x] safety-notes — Coach keeps a private safety/health note per student (never shown to parents) — M2-43
- [x] parent-reactions — Parent reacts with one tap to reviewed feedback; coach sees counts — M2-24
- [x] signal-attendance — Coach can apply parents' running-late/missing/dropped-off signals to attendance in one tap, then save — M2-10

## Coach Plus (founder direction 29 Nov; read docs/product/coach-plus/START_HERE.md; no approval wait)
- [x] coach-plus-baseline — Verify the Coach Plus rename and current checks, then write the gap table — Coach Plus
- [x] quick-start-safety-card — Quick start and safety card at attendance — Coach Plus
- [x] teaching-path — Coach-approved teaching path with manual and stand-in drafting — Coach Plus (B1-B3 built: tests/teaching-path*.test.ts, candidate 202611290034, hosted `teaching_path` + review fixes; evidence docs/product/checkpoints/2026-11-29-p1-teaching-path-b3.md; browser/device checks per that file)
- [x] coach-plus-class-share — One-minute class close and WhatsApp share kit — Coach Plus (tests/class-share.test.ts; evidence 2026-11-29-coach-plus-p2-class-share.md; real WhatsApp share NOT run)
- [x] child-card — Monthly child card — Coach Plus (tests/child-card.test.ts; evidence 2026-11-29-p3-child-card-trials.md)
- [x] coach-plus-coach-page — Parent info sheet and coach-shared page (off by default) — Coach Plus (tests/coach-page*.test.ts, candidates 202611290040-063; evidence 2026-11-29-p4-coach-page-week-fees.md)
- [x] trial-requests — Trial request and waitlist — Coach Plus (tests/trial-requests*.test.ts; evidence 2026-11-29-p3-child-card-trials.md; accepting a trial does not hold a seat, see docs/product/OPEN_ISSUES.md)
- [x] coach-plus-week-fees-unwell — Flexible fees, coach-unwell notice, My Week — Coach Plus (tests/fee-plans.test.ts, unwell-notice.test.ts, my-week.test.ts; evidence 2026-11-29-p4-coach-page-week-fees.md and coach-plus-p5.md)
- [x] trial-enrolment — Propose a time, seat offer, enrol after a trial — Coach Plus G1 (tests/trial-enrolment*.test.ts; evidence 2026-11-30-g1-g4-prototype-gaps.md)
- [x] repeating-classes — Weekly repeating classes with preview — Coach Plus G2 (tests/repeating-classes.test.ts; evidence 2026-11-30-g1-g4-prototype-gaps.md)
- [x] makeup-classes — Make-up classes — Coach Plus G3 (tests/makeup-classes*.test.ts; evidence 2026-11-30-g1-g4-prototype-gaps.md)
- [x] venue-reschedule-history — Venue notes and reschedule history — Coach Plus G4 (tests/venue-reschedule*.test.ts; evidence 2026-11-30-g1-g4-prototype-gaps.md)
- [x] followups — Follow-up queue (closes only with an outcome) — Coach Plus G5a (tests/followups*.test.ts; evidence 2026-11-30-g1-g4-prototype-gaps.md)
- [x] parent-messages — In-app parent messages with block and report — Coach Plus G5b (tests/parent-messages*.test.ts; evidence 2026-11-30-g1-g4-prototype-gaps.md)
- [x] checkins-reports-settings (ALTERNATIVE build, code kept and tested but NOT wired in the app; the wired G6 is kind-checkins, academy-reports, account-export-closure) — Kind check-in, reports with CSV export, own-data download and tracked closure request — Coach Plus G6 (tests/checkins.test.ts, reports-export.test.ts, data-requests*.test.ts; evidence 2026-11-30-g6-checkins-reports-settings.md)
- [x] support-cases — Private support and safety case list (closes only with an outcome) and a no-storage Report a problem — Coach Plus G8 (tests/support-cases*.test.ts; evidence 2026-11-30-g8-support-cases.md)
- [ ] pilot-polish — Pilot polish: slice 1 own holidays built (tests/holidays*.test.ts); visitor trial form, fee plan versions, My Week for several academies and voice NOT built — Coach Plus G9
- [x] kind-checkins — Kind check-in (coach-approved, fact-only) — Coach Plus G6a (tests/g6-rules.test.ts, tests/component/G6.interact.test.tsx)
- [x] academy-reports — Academy attendance report with definitions — Coach Plus G6b
- [x] account-export-closure — Settings data export and closure request — Coach Plus G6c (tests/account-closure-candidate.test.ts)
