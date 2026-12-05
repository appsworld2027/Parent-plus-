# Coach Plus gap table (build order item 1)

> Dated 29 November (30 pilot features only). It is not the current gap record: use [reconciliation/FEATURE_RECONCILIATION.md](../../../product/coach-plus/reconciliation/FEATURE_RECONCILIATION.md).

AI-drafted 29 Nov 2026 under the founder's direction of that day. Evidence = a file that exists in this repository; "tests" means the test exists and passed in `npm run check` (753 unit, 20 component) on commit fc47dbb. Browser results are in the item-0 record in the checkpoint. **Works** = built and has passing tests; **Partly** = built but a listed behaviour is missing; **Missing** = nothing built; **Not tested** = built, no test that proves it. Nothing here was run on a real device or with real email.

**Update 29 Nov (P5):** rows above marked "P5" were changed by package P5 (branch MM/coach-plus-p5). "Fixture + disposable DB" means: browser tests against the fictional fixture backend and SQL tests on an in-memory Postgres; the hosted parentplus-dev database is separate (see the P5 checkpoint).

## The 30 pilot features
| ID | Feature | Status | Evidence / what is missing |
|---|---|---|---|
| 1.1-F1 | Sign up | Works | docs/product/login-signup-password-rules; tests/auth.test.ts, e2e/auth.spec.ts. Breached-password refusal needs hosted Supabase Pro setting (founder-gated). Real email delivery NOT RUN (parked) |
| 1.1-F2 | Sign in | Works | login-signin-verification; e2e/auth.spec.ts. Rate limit and real inbox NOT RUN |
| 1.1-F3 | Password recovery | Partly | login-recovery; browser flow tested; real delivered email NOT RUN |
| 1.1-F4 | Create academy | Works | tests/login-academy-isolation-database.test.ts, e2e/foundation.spec.ts |
| 1.1-F5 | Email verification and resend | Partly | tests/login-verified-email-candidate.test.ts (candidate SQL not applied to hosted); real email NOT RUN |
| 1.1-F6 | Session, app entry and restore | Works | login-session-stability; browser tests. Android restart NOT RUN |
| 1.1-F7 | Sign out | Works | login-signout-change-password; browser tests. Offline sign-out and all-devices token life NOT RUN |
| 1.1-F8 | Change password | Works | same contract; browser tests |
| 1.1-F9 | Account and workspace isolation | Works | tests/login-academy-isolation-database.test.ts, tests/database.test.ts |
| 3.1-F1 | Create and edit batch | Partly | P5: instructor added (batch form, cards, class override) — tests/instructor.test.ts, tests/p5-database.test.ts INS-DB-01..04, e2e/class-lifecycle.spec.ts INS-E2E-01..03. Still missing: age range, capacity, policy fields. Hosted DB update not yet applied unless the checkpoint says so |
| 3.1-F2 | Archive and restore batch | Works (fixture + disposable DB) | P5: archive_batch / restore_batch / restore_student; tests/p5-database.test.ts RST-DB-01..07, e2e/roster-lifecycle.spec.ts RST-E2E-01..05. NOT RUN: real parent connection restore on a live app |
| 3.2-F1 | Add and edit student | Works | e2e/roster.spec.ts, tests/roster.test.ts, photo control |
| 3.2-F2 | Add to batches and search | Works | roster tests; search NOT separately tested |
| 3.2-F4 | Leave one batch with end date | Works (fixture + disposable DB) | P5: end_enrolment + "Leave <batch>" on the student profile; tests/p5-database.test.ts END-DB-01..06, e2e/roster-lifecycle.spec.ts END-E2E-01..03. NOT RUN: fee invoice after leaving, real device |
| 3.2-F6 | Archive and restore student | Works (fixture + disposable DB) | P5: Restore button on archived students; message states active parent connections and that revoked invites must be re-issued; RST-DB-01..03, RST-E2E-01..02 |
| 4.1-F1 | Today's classes | Works | Instructor line on Today (class override, else batch) — INS-E2E-01; tests/instructor.test.ts |
| 4.2-F1 | Needs you: feedback | Works | docs/product/coach-needs-you (13 PASS), tests/needs-you*.test.ts |
| 5.1-F1 | One dated class | Works | Instructor override on the class form — INS-E2E-01..02; INS-DB-02..04 |
| 5.2-F1 | Cancel and restore | Works (fixture + disposable DB) | P5: "Cancel class" asks reason + shows affected students, family notice carries the reason, restore clears it — CAN-DB-01..06, CAN-E2E-01..03, tests/cancel-reason.test.ts.  Closed 29 Nov: Edit class > status removed; holiday and unwell cancel with a reason ("Holiday…", "Coach unwell"); the database refuses a cancel without one |
| 7.1-F1 | Open class roster | Works | e2e/classes.spec.ts; nobody pre-marked |
| 7.1-F2 | Mark and save | Works | P5: excused added end to end (database constraint, save, draft, parent read already accepted it) — tests/attendance-excused.test.ts, EX-DB-01..03, EX-E2E-01 |
| 7.1-F3 | Draft and resume | Works | local drafts, tests/workspace-attendance.test.ts, e2e/classes.spec.ts |
| 7.2-F1 | Correct a saved mark with reason, versioned | Works (fixture + disposable DB) | P5: correction needs a 3-300 character reason, versioned in attendance_history — HIST-01..11, HIST-E2E-01..02. Closed 29 Nov: the plain Save is off once a saved mark is changed, and the database refuses it |
| 7.2-F2 | View history | Works (fixture + disposable DB) | P5: "View attendance history" lists versions newest first — HIST-APP-05..08, HIST-E2E-01,03,04 |
| 8.1-F1 | Write, draft, record, revise feedback | Works | e2e/observations.spec.ts, tests/observations*.test.ts |
| 8.2-F1 | Review audience and share | Works | e2e/feedback.spec.ts, tests/reviewed-feedback-database.test.ts |
| 8.2-F2 | Connect a parent | Works | e2e/parent-connections.spec.ts, tests/parent-identity-database.test.ts |
| 8.2-F3 | WhatsApp hand-off | Works | src/observations/whatsapp.ts, tests/whatsapp.test.ts; labelled hand-off only |
| 8.3-F1 | Media consent | Works | tests/class-media.test.ts, e2e/parent-feedback.spec.ts |
| 8.3-F2 | Upload and attach | Partly | private storage tested; retention rules not established (M2-30) |

## Ideas from the needs analysis and build order (updated 30 Nov 2026)
The statuses below replace the 29 Nov morning snapshot, which said "Missing" for slices built later that day. Step-by-step status against the prototype is in [PROTOTYPE_TRACE.md](../../../product/coach-plus/PROTOTYPE_TRACE.md).
| Idea | Status | Evidence |
|---|---|---|
| Quick start for a new coach | Built | src/quickstart; docs/product/quick-start-safety-card |
| Safety card visible at attendance | Built | src/safety, class safety card; e2e/class-safety.spec.ts |
| Teaching path (typed, 3-4 stage draft, versions) | Built; template stand-in, no voice, no real AI | src/teachingpath; docs/product/teaching-path |
| One-minute class (Spotlight + quick taps) | Built | src/classshare, src/today |
| Class update preview + WhatsApp share kit (no child detail in group text) | Built; real WhatsApp open NOT RUN | src/classshare; docs/product/coach-plus-class-share |
| Child card | Built | src/reports; docs/product/child-card |
| Parent info sheet / coach-shared page | Built (off by default); no separate info-sheet screen | src/coachpage; docs/product/coach-plus-coach-page |
| Trial request and waitlist | Partly (corrected 30 Nov): coach logs requests; enrol-after-trial and a visitor form exist but are not linked; no seat hold | src/trials; docs/product/trial-requests |
| Flexible fee plans, coach-unwell notice, My Week | Partly: calculator only, no plan versions or packs; unwell built; My Week for one academy | src/fees/plans.ts, src/classes/unwell.ts, src/today/MyWeekCard.tsx |
| Rename to Coach Plus | Works | app.json name "Coach Plus"; no "Parent Plus Coach" in app code |
