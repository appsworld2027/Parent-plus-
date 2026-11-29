# Coach Plus gap table (build order item 1)

AI-drafted 29 Nov 2026 under the founder's direction of that day. Evidence = a file that exists in this repository; "tests" means the test exists and passed in `npm run check` (753 unit, 20 component) on commit fc47dbb. Browser results are in the item-0 record in the checkpoint. **Works** = built and has passing tests; **Partly** = built but a listed behaviour is missing; **Missing** = nothing built; **Not tested** = built, no test that proves it. Nothing here was run on a real device or with real email.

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
| 3.1-F1 | Create and edit batch | Partly | src/roster/RosterScreen.tsx, e2e/roster.spec.ts; age, instructor, capacity, policy fields missing |
| 3.1-F2 | Archive and restore batch | Partly | archive exists (batches.archived_at); no restore for batches or students anywhere in src (checked 29 Nov) |
| 3.2-F1 | Add and edit student | Works | e2e/roster.spec.ts, tests/roster.test.ts, photo control |
| 3.2-F2 | Add to batches and search | Works | roster tests; search NOT separately tested |
| 3.2-F4 | Leave one batch with end date | Missing (UI) | enrolments.ends_on exists in the database and is read; no control to end one batch (checked src/roster, 29 Nov) |
| 3.2-F6 | Archive and restore student | Partly | archive_student exists (RosterScreen confirm text); no restore; linked-parent handling not shown |
| 4.1-F1 | Today's classes | Works | src/classes/TodayClasses.tsx, e2e/coach-priority.spec.ts. No instructor field exists anywhere in src |
| 4.2-F1 | Needs you: feedback | Works | docs/product/coach-needs-you (13 PASS), tests/needs-you*.test.ts |
| 5.1-F1 | One dated class | Works | e2e/classes.spec.ts, tests/classes*.test.ts; no instructor field in src |
| 5.2-F1 | Cancel and restore | Partly | cancel and Restore class both exist (ClassesScreen, e2e/schedule-changes.spec.ts); no reason field and no affected-families confirmation found |
| 7.1-F1 | Open class roster | Works | e2e/classes.spec.ts; nobody pre-marked |
| 7.1-F2 | Mark and save | Partly | present/late/absent works; **"excused" status missing** |
| 7.1-F3 | Draft and resume | Works | local drafts, tests/workspace-attendance.test.ts, e2e/classes.spec.ts |
| 7.2-F1 | Correct a saved mark with reason, versioned | Missing | only attendance_revision counter; no reason, no version table |
| 7.2-F2 | View history | Missing | no history view |
| 8.1-F1 | Write, draft, record, revise feedback | Works | e2e/observations.spec.ts, tests/observations*.test.ts |
| 8.2-F1 | Review audience and share | Works | e2e/feedback.spec.ts, tests/reviewed-feedback-database.test.ts |
| 8.2-F2 | Connect a parent | Works | e2e/parent-connections.spec.ts, tests/parent-identity-database.test.ts |
| 8.2-F3 | WhatsApp hand-off | Works | src/observations/whatsapp.ts, tests/whatsapp.test.ts; labelled hand-off only |
| 8.3-F1 | Media consent | Works | tests/class-media.test.ts, e2e/parent-feedback.spec.ts |
| 8.3-F2 | Upload and attach | Partly | private storage tested; retention rules not established (M2-30) |

## Ideas from the needs analysis and build order
| Idea | Status | Evidence / what is missing |
|---|---|---|
| Quick start for a new coach | Missing | no setup flow beyond academy name |
| Safety card visible at attendance | Partly | safety note on profile only (src/safety); not shown at attendance |
| Teaching path (typed, 3-4 stage draft, versions) | Missing | nothing built |
| One-minute class (Spotlight + quick taps) | Partly | src/today/spotlight.ts, smart attendance, signals; no quick observation taps |
| Class update preview + WhatsApp share kit (no child detail in group text) | Partly | class announcements; no group share kit |
| Child card | Partly | src/reports monthly report; lacks "what the class works on next" |
| Parent info sheet / coach-shared page | Missing | provider listing is private |
| Trial request and waitlist | Missing | |
| Flexible fee plans, coach-unwell notice, My Week | Missing | fees manual only |
| Rename to Coach Plus | Works | no "Parent Plus Coach" in app code (grep, 29 Nov) |
