# Feature coverage across the 55 canonical features

- Features with any mapped execution evidence: 0/80
- Features with hosted UI evidence: 0/80
- Features with direct hosted DEV/RLS evidence: 0/80
- Features with no mapped execution evidence: 80

## Features without mapped execution evidence

- academy-reports
- account-export-closure
- attendance-correction
- attendance-patterns
- attendance-tile-safety-badges
- cancel-reason
- checkins-reports-settings
- child-card
- child-progress-timeline
- class-announcements
- class-instructor
- class-reminders
- coach-needs-you
- coach-plus-class-share
- coach-plus-coach-page
- coach-plus-restyle
- coach-plus-week-fees-unwell
- coach-spotlight
- coach-v3-menu-toast
- coach-v3-nav-today
- coach-v3-post-contract
- coach-v3-schedule-post
- coach-v3-screens
- coach-v3-students-parity
- coach-v3-topbar-today-tiles
- core-academy-onboarding
- core-class-media
- core-classes-attendance
- core-feedback-observations
- core-fees
- core-parent-identity
- core-parent-workspace
- core-profile-photos
- core-roster
- core-roster-scan
- core-shell-diagnostics
- core-whatsapp-share
- end-of-day-queue
- excused-attendance
- fee-receipts
- fee-reminders
- fees-v3-parity
- followups
- holiday-calendar
- kind-checkins
- leave-one-batch
- login-academy-isolation
- login-recovery
- login-session-stability
- login-signin-verification
- login-signout-change-password
- login-signup-password-rules
- makeup-classes
- monthly-progress-report
- needs-you-fees-overdue
- parent-attendance
- parent-messages
- parent-notification-badge
- parent-quick-signals
- parent-reactions
- pause-resume
- pilot-polish
- provider-listing-publish
- provider-profile-verification
- quick-start-safety-card
- repeating-classes
- restore-archived
- safety-indicator
- safety-notes
- schedule-changes
- signal-attendance
- smart-attendance-defaults
- staff-roles
- support-cases
- teaching-path
- trial-enrolment
- trial-guards
- trial-requests
- venue-reschedule-history
- web-push

## Interpretation

Feature-level matches for legacy Playwright and browserless suites are based on explicit file/title aliases. They indicate related test activity, not proof that every canonical scenario in the feature passed.
Only an exact canonical scenario ID with verified scenario-level evidence can change that scenario to PASS. Unit/component tests and mocked-backend browser tests are not counted as hosted DEV/RLS journeys.
Overlapping suites are listed as coverage overlap in DUPLICATE-COVERAGE.csv; they are not automatically treated as duplicate tests.
