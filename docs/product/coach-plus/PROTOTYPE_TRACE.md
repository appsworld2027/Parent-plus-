# Coach Plus: prototype trace (30 Nov 2026)

> **Read this first.** Since baseline v2 (30 Nov 2026) the Status column uses full-prototype parity. The earlier "slice built" totals (40/14/0) are history in git. The "Not built or partly built" notes and older-PRD crosswalk below may be older than the table; the table wins.

**What this is.** The single map from the Coach Plus prototype ([coach-plus-prototype.html](prototype/coach-plus-prototype.html), v3 "All Journeys", sources in [prototype/src/](prototype/src/)) to what is built, what tests and scenarios cover it, and which requirement and older PRD item it corresponds to. The prototype's own journey list is `prototype/src/n4.journey.js` (14 phases, 54 steps). The prototype is the intended experience; where the app differs, this table says so.

**Order of authority:** (1) the latest founder-approved Coach Plus prototype and explicit founder decisions; (2) product requirements reconciled with that prototype; (3) business rules, architecture and technical specifications that stay compatible with it; (4) existing code, tests and workflows. The older [PRD.md](../../../PRD.md) (PP-F01-F27, 19 Nov) is crosswalked below and is superseded for the coach app. Regenerate/check with `npm run check:prototype`.

**How "Built" is decided.** The app does what the whole prototype step shows (by reading code unless run evidence is cited). A narrower slice, even with passing tests, is **Partly built**. Evidence cells describe what exists. "New" in the Requirement column means the idea comes from the Coach Plus build order, not the 28 Nov requirements export.

| Phase | Step (prototype view) | Status | Evidence | Scenario folders (docs/product/) | Requirement | PP-F | Founder test row |
|---|---|---|---|---|---|---|---|
| 1. Join | Create account (`signup`) | **Built** | src/auth; e2e/auth.spec.ts | login-signup-password-rules | C1 / 1.1-F1 | F01 | - |
| 1. Join | Verify email (`checkmail`) | **Partly built** | verified-email gate applied to parentplus-dev (migration verified_email_gate); real email delivery NOT RUN | login-signin-verification | C1 / 1.1-F5 | F01 | - |
| 1. Join | Create workspace (`academy`) | **Built** | src/onboarding; tests/login-academy-isolation-database.test.ts | login-academy-isolation | C1 / 1.1-F4 | F01,F04 | - |
| 1. Join | Sign in later (`welcome`) | **Built** | src/auth; e2e/auth.spec.ts (sign-in, recovery, sign-out) | login-recovery, login-session-stability | C1 / 1.1-F2,F3,F6,F7 | F01 | - |
| 2. First 10 minutes | Quick start (`quick`) · new idea | **Partly built** | src/quickstart; tests/quick-start*.test.ts; e2e/quick-start.spec.ts | quick-start-safety-card | New (Coach Plus A) | - | 31 |
| 2. First 10 minutes | Safety cards (`safety`) · new idea | **Partly built** | src/safety; src/classes safety card; e2e/class-safety.spec.ts | safety-notes, quick-start-safety-card | New / C11 | F18 | 31 |
| 2. First 10 minutes | Provider profile (`profile`) · new idea | **Partly built** | src/provider; C1.2 verification (locked e2e/acceptance/provider-*.spec.ts) | provider-profile-verification | C1 | F03 | - |
| 2. First 10 minutes | Add or import children (`students`) · new idea | **Built** | src/roster; roster scan; e2e/roster*.spec.ts | core-roster, core-roster-scan | C3 | F05 | - |
| 3. Capture my way of teaching | Talk through four questions (`talk`) · new idea | **Partly built** | src/teachingpath: typed answers + template stand-in drafter; NO voice recording, NO real AI | teaching-path | New (Coach Plus B) | F10 | 32 |
| 3. Capture my way of teaching | Edit and approve (`path`) · new idea | **Partly built** | src/teachingpath approve/versions; tests/teaching-path*.test.ts; e2e/teaching-path.spec.ts | teaching-path | New (B) | F10 | 32 |
| 3. Capture my way of teaching | What parents see (`pathparent`) · new idea | **Partly built** | parent sees latest approved version only; e2e/teaching-path-parent.spec.ts | teaching-path | New (B3) | F10,F16 | 32 |
| 4. Get found | Build my Class Page (`classpage`) · new idea | **Partly built** | src/coachpage; tests/coach-page*.test.ts; e2e/coach-page.spec.ts | coach-plus-coach-page | New (6) | F17 | 80 |
| 4. Get found | See it as a parent (`visitor`) · new idea | **Partly built** | src/coachpage/PublicCoachPage.tsx exists; visitor trial form on the shared page (src/visitors, applied migration visitor_requests); the coach sees requests with Call and WhatsApp; tests/visitor-requests*.test.ts | coach-plus-coach-page, trial-requests | New / C6 | F07,F17 | 80, 84 |
| 4. Get found | Public listing rules (`listing`) · new idea | **Partly built** | src/provider/ListingScreen; locked e2e/acceptance/provider-listing-publish.spec.ts (label "Sport" vs "Activity" mismatch noted) | provider-listing-publish | C1.3 | F17 | - |
| 5. Trial, join, waitlist | Trial requests (`trials`) · new idea | **Partly built** | src/trials; tests/trial-requests*.test.ts; e2e/trial-requests.spec.ts | trial-requests | C6 | F07 | 84 |
| 5. Trial, join, waitlist | Answer a trial (`trial`) · new idea | **Partly built** | propose a time: src/trials/rules.ts proposeTrialTime, TrialRequestsCard; tests/trial-enrolment*.test.ts; accept/decline/waitlist as before | trial-requests, trial-enrolment | C6 | F07 | 84, 85 |
| 5. Trial, join, waitlist | Enrol after the trial (`convert`) · new idea | **Partly built** | src/trials enrolTrialChild; supabase/candidates/202611300070_trial_enrolment.sql (enrol_trial_child); tests/trial-enrolment-candidate.test.ts, tests/component/TrialEnrolment.interact.test.tsx | trial-enrolment | C6 | F05,F07 | 85 |
| 5. Trial, join, waitlist | Waitlist (`waitlist`) · new idea | **Partly built** | seat offer and family reply: offer_trial_seat, log_seat_reply; tests/trial-enrolment*.test.ts | trial-requests, trial-enrolment | C6 | F07 | 84, 85 |
| 5. Trial, join, waitlist | Connect a parent (optional) (`student`) · new idea | **Built** | parent connection built (e2e/parent-connections.spec.ts); pause not built; leave one batch built | core-parent-identity, leave-one-batch | C3 / C9 | F05,F27 | 36 |
| 6. Plan my week | My Week (`myweek`) · new idea | **Partly built** | src/today/MyWeekCard.tsx; one academy only (multi-academy needs unapplied candidates 015-021); venue clashes not built | coach-plus-week-fees-unwell | C5 / 2.1-F1 | F08 | 81 |
| 6. Plan my week | Venue notes (`venues`) · new idea | **Partly built** | venue and rent note (coach-only): src/classes/VenueCards.tsx, supabase/candidates/202611300072_venue_reschedule.sql; rent approvals NOT built; tests/venue-reschedule*.test.ts | venue-reschedule-history | C5 | F08 | 88 |
| 6. Plan my week | Repeating classes (`repeat`) · new idea | **Partly built** | src/classes/repeat.ts, RepeatClassesCard.tsx (weekly plan, preview, skips holidays and duplicates); tests/repeating-classes.test.ts, tests/component/RepeatClassesCard.interact.test.tsx | repeating-classes | C5 / 5.1-F2 | F08 | 86 |
| 6. Plan my week | Holidays (`holidays`) · new idea | **Partly built** | fixed-date national holidays plus the coach's own saved holidays (src/holidays, applied migration academy_holidays; the repeat planner skips them); lunar festivals still manual; tests/holidays*.test.ts | holiday-calendar | C5 | F08 | 25 |
| 7. Run the class | Today (`today`) · new idea | **Partly built** | src/today (Needs you, Spotlight, End of day, My Week) | coach-needs-you, coach-spotlight, end-of-day-queue | C4 | F14 | 2 |
| 7. Run the class | Safety at a glance (`safety`) · new idea | **Partly built** | src/safety; src/classes safety card; e2e/class-safety.spec.ts | safety-notes, quick-start-safety-card | New / C11 | F18 | 31 |
| 7. Run the class | Attendance (`attend`) · new idea | **Built** | src/classes; excused, correction with history; e2e/classes.spec.ts | core-classes-attendance, excused-attendance, attendance-correction | C7 | F09,F19 | 33, 34 |
| 7. Run the class | Topics and notice 2–3 children (`wrap`) · new idea | **Partly built** | src/classshare/ClassCloseKit.tsx; tests/class-share.test.ts | coach-plus-class-share | New (C) | F10 | 85 |
| 8. Share on WhatsApp | Share kit (`sharekit`) · new idea | **Partly built** | group recap without names via WhatsApp hand-off; real WhatsApp open NOT RUN | coach-plus-class-share | New (C) | F12 | 85 |
| 8. Share on WhatsApp | Class info sheet (`infosheet`) · new idea | **Not built** | covered by the coach page (src/coachpage); no separate class info sheet screen found | coach-plus-coach-page | New (6) | F17 | 80 |
| 8. Share on WhatsApp | Longer update, with photo consent (`post`) · new idea | **Partly built** | class media + consent exist (src/class-media); a longer class update with photos is out of scope of the class-share slice | core-class-media | C8 | F11 | - |
| 8. Share on WhatsApp | Parent app view (optional) (`parent`) · new idea | **Partly built** | src/parent (Parent app: teaching path, announcements, attendance, reactions) | parent-attendance, child-progress-timeline | Parent PRD | F15 | 27 |
| 9. Show progress | Month at a glance (`cards`) · new idea | **Not built** | src/reports + child card; tests/child-card.test.ts | child-card, monthly-progress-report | C8 / New (5) | F16 | 26, 83 |
| 9. Show progress | Check and approve a card (`card`) · new idea | **Partly built** | same; "add one home idea, approve, share" per child-card contract | child-card | New (5) | F10,F16 | 83 |
| 9. Show progress | When there is little to show (`card`) · new idea | **Partly built** (wording differs; refusal with nothing recorded not verified) | same; "add one home idea, approve, share" per child-card contract | child-card | New (5) | F10,F16 | 83 |
| 10. Get paid | Monthly fees (`fees`) | **Built** | src/fees; e2e/fees.spec.ts | core-fees | C10 | F13 | - |
| 10. Get paid | Record a part payment (`inv`) | **Partly built** | part payment recorded in src/fees | core-fees, fee-receipts | C10 | F13 | 15 |
| 10. Get paid | Packs, terms, camps (`feetypes`) | **Not built** | fee plan calculator only; packs/terms/camps counting and renewals not built | coach-plus-week-fees-unwell | C10 | F13 | 81 |
| 10. Get paid | Polite reminder (`remind`) | **Partly built** (no tone choice or pre-due reminder) | fee reminder ladder on WhatsApp; no automatic sending | fee-reminders | C10 | F13 | 21 |
| 10. Get paid | Fee plan versions (`plan`) | **Not built** | calculator only, no plan versions table ("old invoices never change" not built) | coach-plus-week-fees-unwell | C10 | F13 | 81 |
| 11. When things change | I cannot teach today (`unwell`) · new idea | **Partly built** (family message states a health reason; the prototype shares none) | src/classes/unwell.ts; tests/unwell-notice.test.ts | coach-plus-week-fees-unwell | New (8) | F12 | 81 |
| 11. When things change | Cancel one class (`class`) · new idea | **Partly built** | cancel with reason and honest notice; tests/cancel-reason.test.ts | cancel-reason, schedule-changes | C5 | F08 | 17, 38 |
| 11. When things change | Reschedule (`resched`) · new idea | **Partly built** | old and new times kept by a database trigger; history list in the batch screen (VenueCards.tsx); tests/venue-reschedule-candidate.test.ts; family notice as before (schedule-changes) | schedule-changes, venue-reschedule-history | C5 | F08 | 17, 88 |
| 11. When things change | Make-up classes (`makeups`) · new idea | **Partly built** | src/classes/makeup.ts, MakeupCard.tsx; supabase/candidates/202611300071_makeup_classes.sql; offer record only (attendance never changed); in-app parent view NOT built; tests/makeup-classes*.test.ts, tests/component/MakeupCard.interact.test.tsx | makeup-classes | C5 / 5.3-F1 | F08 | 87 |
| 12. Keep families | Kind check-in (`checkins`) · new idea | **Partly built** | src/checkins/{rules.ts,CheckInCard.tsx}: fact-only draft after 3+ absences in a row, coach edits and approves, sent through the in-app thread; no automatic sending; tests/g6-rules.test.ts, tests/component/G6.interact.test.tsx | kind-checkins | C11 | F14 | 91
| 12. Keep families | Parent messages (`messages`) · new idea | **Partly built** | src/messages/{rules.ts,MessageThread.tsx,CoachThread.tsx}; supabase/candidates/202611300074_parent_messages.sql; in-app thread per connected child with block and report; no push, delivery or read receipts; tests/parent-messages*.test.ts, tests/component/MessageThread.interact.test.tsx | parent-messages | C9 | F12 | 90 |
| 12. Keep families | Announcement (`announce`) · new idea | **Partly built** | class announcements with recipient preview, reminders, push | class-announcements, class-reminders, web-push | C9 | F12 | 12 |
| 12. Keep families | Follow-ups (`followups`) · new idea | **Partly built** | src/followups/{rules.ts,FollowupsCard.tsx}; supabase/candidates/202611300073_followups.sql; closes only with a recorded outcome; manual creation only (automatic items from fees/trials/make-ups not built); tests/followups*.test.ts | followups | C9/C11 | F14 | 89 |
| 12. Keep families | Pause or leave (`student`) · new idea | **Partly built** | parent connection built (e2e/parent-connections.spec.ts); pause not built; leave one batch built | core-parent-identity, leave-one-batch | C3 / C9 | F05,F27 | 36 |
<<<<<<< HEAD
| 13. Grow | Staff and roles (`staff`) | **Partly (steps 1-2 of 3)** | read-only assistant limited to attendance for assigned batches, added by email or by single-use invite link (`src/staff/inviteLink.ts`, candidate 080): `src/staff/*` (rules, AssistantsCard, AssistantAttendance, AssistantGate), candidate `supabase/candidates/202611300079_staff_assistant_attendance.sql`; role editing NOT built; workspace candidates 015-021 validated on a disposable database, not applied | `tests/staff-assistant-*.test.ts` (database, rules, invites), `tests/component/StaffAssistant.interact.test.tsx` | C2 | F04,F27 | [ACCEPTANCE](../staff-roles/ACCEPTANCE.md) |
=======
| 13. Grow | Staff and roles (`staff`) | **Partly built** | read-only assistant limited to attendance for assigned batches: `src/staff/*` (rules, AssistantsCard, AssistantAttendance, AssistantGate), candidate `supabase/candidates/202611300079_staff_assistant_attendance.sql`; invites by link and role editing NOT built; workspace candidates 015-021 validated on a disposable database, not applied | `tests/staff-assistant-*.test.ts`, `tests/component/StaffAssistant.interact.test.tsx` | C2 | F04,F27 | [ACCEPTANCE](../staff-roles/ACCEPTANCE.md) |
>>>>>>> origin/MM/development
| 13. Grow | Reports (`reports`) | **Partly built** | monthly progress report per child plus academy attendance report with definitions (src/reports/academyReport.ts, AcademyReportCard.tsx); fee and per-batch reports NOT built | monthly-progress-report, academy-reports | C11 | F14 | 26, 92
| 13. Grow | All batches (`batches`) | **Partly built** | src/roster batches create/edit/archive/restore | restore-archived, class-instructor | C3 | F05 | 35, 37 |
| 14. Trust and account | Support and safety cases (`support`) | **Partly built** | src/support/{rules.ts,SupportCasesCard.tsx}; applied migration support_cases; tests/support-cases*.test.ts, tests/component/SupportCasesCard.interact.test.tsx | support-cases | C11 / 11.3-F1 | F20 | 94 |
| 14. Trust and account | Report a problem (`problem`) | **Partly built** (refuses private details where the prototype redacts them; two cards) | same card; refuses emails, phones, keys; adds app version | support-cases | C11 | F20 | 94 |
| 14. Trust and account | Settings, export, closure (`settings`) | **Partly built** | sign out, change password, data export file and closure request (src/account/*, supabase/candidates/202611300075_account_closure.sql); closure records a request only, nothing is deleted | login-signout-change-password, account-export-closure | C11 | F21 | 93

**Totals (54 steps): Built 7, Partly built 43, Not built 4.** Statuses are parity with the whole prototype step (baseline v2), from reading code; see [the matrix](reconciliation/FEATURE_RECONCILIATION.md). A built narrower slice shows as Partly built.

## Not built or partly built: what the prototype promises that the app does not yet do
Not built: staff role editing (G7 step 3). Partly: staff and roles (assistant, attendance only), venue notes (rent approvals not built), voice capture (typed only), visitor requests (a form exists; requests are not linked to trial requests), My Week for several academies, holidays (fixed dates only), fee packs and plan versions, kind check-ins, reports, settings export and closure. These need a founder-visible plan; they are not in the 29 Nov build packages P1-P5. See [GAP_TABLE.md](GAP_TABLE.md) for the older 30 pilot features.

## Older PRD (PP-F) to Coach Plus crosswalk
| PP-F | PRD title | Coach Plus phase / status |
|---|---|---|
| F01 | Identity and sign-in | 1 Join: built (email and password, not OTP: PRD says OTP, the app does not) |
| F02 | Parent household and child profile | Parent app (not coach scope) |
| F03 | Provider setup and verification | 2 Profile, 4 Listing: built |
| F04 | One identity with parent and provider roles | 13 Staff: partly (read-only attendance assistant) |
| F05 | Enrolment relationship and guardian access | 5 Connect a parent, 13 Batches: built |
| F07 | Trial request, capacity, response | 5 Trial: partly (visitor form not linked to trials; no seat hold) |
| F08 | Dated schedules, recurrence, exceptions | 6, 11: partly (weekly repeat only) |
| F09 | Attendance with correction history | 7 Attendance: built |
| F10 | Feedback, skills, home activities | 3, 7, 9: built |
| F11 | Media and recipient controls | 8 Post: partly |
| F12 | Messages, announcements, delivery state | 8, 11, 12: partly (messages exist; no coach inbox or alert) |
| F13 | Invoices, payments, receipts | 10 Get paid: built except packs and plan versions |
| F14 | Metrics and actionable queues | 4 Today, 13 Reports: partly |
| F17 | Marketplace and public profile | 4 Get found: coach page and private listing built; marketplace search not built |
| F18, F19 | Privacy, consent, audit history | Per AGENTS.md Part 1 privacy is not a gate before launch; consent for photos and attendance history are built |
| F20 | Support, disputes, complaints | 14: partly (private case list) |
| F21 | Account settings, export, deletion | 14: partly |
| F22 | Validate or defer AI, gamification | AI is a template stand-in; no gamification (rules ban scores, stars, streaks) |
| F23 | Provider subscription and transaction fee | **Conflicts:** Coach Plus rule is "free for coaches". Coach Plus wins |
| F15, F16, F24-F27 | Parent next action, progress sharing, governance, metrics, acceptance, lifecycle | Parent app, governance or later scope |

## Where the app and the prototype visibly differ in design
**G10 built 30 Nov 2026 (option B).** Coach screens (54 coach-only files) now import `coachColors` from `src/ui/coachTheme.ts`: Coach Plus pastels sun #F2D58A, rose #F1B9C7, mint #AEDFC8, grape #CDBBEB, tangerine #F5C6A2, blue #B2D4F0 (sky stays #3ABEFF, as in the prototype's `0.css`); same dark base. `useTheme()` and `ThemeProvider` exist for shared components (default = Parent palette); no shared component uses them yet. Parent and shared files (14, listed in `tests/component/coach-palette.test.tsx`) stay on `prototypeColors`, unchanged. VIS-01/02/04 now assert Coach Plus values, VIS-03 unchanged. Not covered: the saturated literals still inside shared files (`PrototypeFrame` focus ring) and `src/parent/model.ts` child colours (Parent).
