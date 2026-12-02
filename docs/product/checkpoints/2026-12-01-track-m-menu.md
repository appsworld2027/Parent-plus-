# Track M checkpoint: V3 Menu, New in v3, Signed-in toast (1 Dec 2026, Dev/Quinn)

- Branch `ai/v3-menu-toast`; immediate parent `MM/development`; starting SHA c03beb8583ee36f62bdb06ebfa57b31ac2fd02d3; destination: PR into `MM/development` (not merged by this track).
- Purpose: BUILD_LIST 35-39 (Menu screen, rows in V3 order, New in v3 list, move connection/diagnostics/holidays/support cases/font licence, auto-dismiss Signed in toast).
- Founder authorisation for acceptance navigation steps: 1 Dec 2026 "You can change the contract as per latest V3 model". Changes listed in `docs/product/coach-v3-menu-toast/CONTRACT_CHANGE.md`.

## Where every function lives now (menu button in the top bar, then...)
| Function | Now |
|---|---|
| Profile | Menu > Profile and verification (also New in v3 none) |
| Listing | Menu > Listing (also My Class Page) |
| Settings (password, data) | Menu > Settings and account > Settings |
| Sign out / Return to sign in | Menu > Settings and account |
| Holidays (add) | Menu > Settings and account (also Schedule > Holidays chip) |
| Connection status | Menu > Support and safety |
| Diagnostics, dev checks, sanitized report, font licence | Menu > Support and safety |
| Support cases | Menu > Support and safety |
| Staff and assistants | Menu > Staff and roles |
| Reports | Menu > Reports |
| Parent messages, announcements | Menu > Messages and announcements (still on Today) |
| Visitor requests | Menu > Trials (batch trials stay on the batch in Students) |
| My Week | Menu > New in v3 > My Week (still on Today) |
| Updates | Menu > Updates opens Post (V3 list of drafts/published/failed not built) |
| Batches, My Teaching Path, Child cards | open Students |
| Packs, terms, camps | opens Fees; Quick start opens Today |

## Honest "Not built yet" rows (tagged, open an explanatory page with a way back)
Activity history, All coach journeys, Waitlist and seats.

## Toast
`ActionFeedback` auto-dismisses the `auth-sign-in` success notice after 4 s (explicit `autoDismissMs` also supported). Errors and other notices stay until dismissed. AuthGate (Track L) not touched.

## Evidence (see end of file for final counts)
Unit tests/menuRows.test.ts, component MenuList and ActionFeedback.autodismiss, e2e/coach-v3-menu.spec.ts (MENU-01..07). Mutation checks: disabling auto-dismiss, breaking the profile target and removing a Not-built key each fail the named tests.
