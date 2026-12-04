# Feature coverage across the 55 canonical features

- Features with any mapped execution evidence: 64/80
- Features with hosted UI evidence: 51/80
- Features with direct hosted DEV/RLS evidence: 6/80
- Features with no mapped execution evidence: 16

## Features without mapped execution evidence

- academy-reports
- account-export-closure
- attendance-tile-safety-badges
- checkins-reports-settings
- coach-plus-restyle
- coach-v3-menu-toast
- coach-v3-nav-today
- coach-v3-post-contract
- coach-v3-schedule-post
- coach-v3-students-parity
- coach-v3-topbar-today-tiles
- fees-v3-parity
- kind-checkins
- pilot-polish
- staff-roles
- venue-reschedule-history

## Interpretation

Feature-level matches for legacy Playwright and browserless suites are based on explicit file/title aliases. They indicate related test activity, not proof that every canonical scenario in the feature passed.
Only an exact canonical scenario ID with verified scenario-level evidence can change that scenario to PASS. Unit/component tests and mocked-backend browser tests are not counted as hosted DEV/RLS journeys.
Overlapping suites are listed as coverage overlap in DUPLICATE-COVERAGE.csv; they are not automatically treated as duplicate tests.
