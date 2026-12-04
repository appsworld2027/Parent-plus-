# WhatsApp inventory (W0-T1 and W0-T3, 4 Dec 2026)

Method: `grep -rniE "wa\.me|whatsapp" src supabase/functions`. No hits in `supabase/functions`. Founder confirmation is parked as DEBT-18; the default below was applied and is recorded here. Founder decision of 4 Dec 2026: child content never leaves the app by WhatsApp. Default for the rest: keep fee reminders and trial replies (no progress content); move make-up offers, attendance alerts and check-ins that name a child in-app.

Delivery in-app (parent receive path, Messages) is built in wave 1; until then the in-app screens show the text and a note that it stays in the app.

| File | What it sends | Child name or progress | Action | Test or decision |
|---|---|---|---|---|
| `src/observations/WhatsAppReview.tsx` (used by `ObservationsScreen.tsx`) | Parent feedback text per parent | Yes (progress) | Removed from the screen (component kept unused for history) | `tests/child-content-channels.test.ts` CCC-02 |
| `src/observations/whatsapp.ts` | Link builder `wa.me` | n/a | Keep (used by kept channels) | CCC-03 |
| `src/reports/MonthlyReportCard.tsx`, `monthlyReport.ts` | Monthly report | Yes | Share removed; builder kept for in-app use | `tests/component/MonthlyReportCard.inapp.interact.test.tsx`, `tests/monthly-report.test.ts` |
| `src/classshare/ClassCloseKit.tsx`, `plan.ts` | Group class update | No child name by rule, but class content | Share removed; `shareLink` builder kept, unused by UI | `tests/component/WhatsAppGate.test.tsx` GATE-03, `tests/class-share.test.ts` |
| `src/class-media/service.ts` | Setup error text mentioned WhatsApp | No | Wording changed | CCC-04 |
| `src/classes/MakeupCard.tsx` | Make-up offer | Yes (child name) | Moved in-app: button removed; yes/no logging kept | GATE-02, `MakeupCard.interact.test.tsx` MK-01/02 |
| `src/today/CoachAttendanceAlerts.tsx` | Attendance check-in message | Yes | Moved in-app: button and phone read removed | CCC-02 (static; screen needs a live database) |
| `src/checkins/CheckinsCard.tsx`, `service.ts` | Kind check-in message | Yes | Moved in-app: WhatsApp and share buttons removed; `service.ts` still loads a phone (unused by UI, trim in wave 1) | GATE-01 |
| `src/fees/FeesScreen.tsx` | Fee reminder, receipt | Amount and dues, no progress | Keep | Kept by default decision 4 Dec 2026 (DEBT-18) |
| `src/trials/TrialRequestsCard.tsx` | Trial proposed time, seat offer, reply | Child name, no progress | Keep | Kept by default decision 4 Dec 2026 (DEBT-18) |
| `src/visitors/VisitorRequestsCard.tsx` | Reply to a trial enquiry | Child name from the enquiry, no progress | Keep | Kept by default decision 4 Dec 2026 (DEBT-18) |
| `src/ui/menuRows.ts` | Menu subtitle "Share on WhatsApp" for My Class Page (public page, no child data) | No | Keep | Public coach page; not child content |
| `src/messages/MessageThread.tsx` | Text saying nothing goes by WhatsApp | No | Keep | n/a |
| `src/observations/ParentModuleReview.tsx` | Mentions only in explanatory text | No | Keep | n/a |

Open follow-ups: wave 1 adds the in-app delivery for make-up offers, attendance alerts, check-ins and the monthly report (W1-T8). Not covered by a browserless rendering test: `ObservationsScreen` and `CoachAttendanceAlerts` (static source check only).
