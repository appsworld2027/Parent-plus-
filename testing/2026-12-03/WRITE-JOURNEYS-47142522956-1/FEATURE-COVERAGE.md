# Feature coverage across the 55 canonical features

- Features with any mapped execution evidence: 47/55
- Features with hosted UI evidence: 43/55
- Features with direct hosted DEV/RLS evidence: 6/55
- Features with no mapped execution evidence: 8

## Features without mapped execution evidence

- coach-plus-trial-waitlist
- core-profile-photos
- core-shell-diagnostics
- core-whatsapp-share
- excused-attendance
- monthly-progress-report
- quick-start-safety-card
- restore-archived

## Interpretation

Feature-level matches for legacy Playwright and browserless suites are based on explicit file/title aliases. They indicate related test activity, not proof that every canonical scenario in the feature passed.
Only an exact canonical scenario ID with verified scenario-level evidence can change that scenario to PASS. Unit/component tests and mocked-backend browser tests are not counted as hosted DEV/RLS journeys.
Overlapping suites are listed as coverage overlap in DUPLICATE-COVERAGE.csv; they are not automatically treated as duplicate tests.
