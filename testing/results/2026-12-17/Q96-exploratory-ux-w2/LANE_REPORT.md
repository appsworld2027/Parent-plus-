# Q96 exploratory-ux-w2 lane report (build cfd8cd030d, preview o2jl6n2bj)

Ran (UI, 390px Chromium, own accounts qa-q96-*): sign-up, sign-in validation, forgot password, explore preview, onboarding, first-run Today, Menu, Schedule/Students/Fees/Post empty states, add-student validation and duplicate handling, fee plan UPI save, auth-timeout behaviour. 19 rows in RESULTS.csv.

Not run: all five charters CH-03, CH-16, CH-23, CH-25, CH-27 (money flow, session-plan safety, staff removal, announcements, two-academy isolation) and the fee amount/date validation probes. Reason: BLOCKED(backend). From about 08:40 UTC the parentplus-dev auth service and REST timed out (30 s) on every call for 35+ minutes (health 200 once at 08:51); Supabase MCP still reported ACTIVE_HEALTHY. Accounts for tutor, owner, ownerb (second academy) and gym were created beforehand, so the next run can start directly at the charters.
One row (Q96-FEE-01, "Loading your batches..." until UPI saved) is NOT RUN: seen once, needs a re-run on a fresh account.

Findings: 7 defect drafts, none privacy/money. No overlap with QA-DEF ids except noted (add-student duplicate warning exists; 6335 is about Quick start).
Limits: no 360/1280 spot checks, no a11y tooling, no Hindi checks; a student count lag (header said 2 children after adding a 3rd) was seen once and not confirmed so not filed.
