# Product backlog — what the AI Org builds next

The loop controller (`ai-loop`, mode `next`) takes the **first unchecked line** whenever nothing else is in flight,
and Maya turns it into a Feature Contract for founder approval. Reorder lines to change priority. Format:
`- [ ] <slug> — <one-line outcome> — <roadmap id>`. Tick `[x]` when shipped.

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
- [x] coach-plus-quick-start-safety — Quick start and safety card at attendance — Coach Plus
- [ ] coach-plus-teaching-path — Coach-approved teaching path with manual and stand-in drafting — Coach Plus (B1+B2 built and reviewed, device-only; B3 database and parent read NOT built)
- [ ] coach-plus-class-share — One-minute class close and WhatsApp share kit — Coach Plus
- [ ] coach-plus-child-card — Monthly child card — Coach Plus
- [ ] coach-plus-coach-page — Parent info sheet and coach-shared page (off by default) — Coach Plus
- [ ] coach-plus-trial-waitlist — Trial request and waitlist — Coach Plus
- [ ] coach-plus-week-fees-unwell — Flexible fees, coach-unwell notice, My Week — Coach Plus
