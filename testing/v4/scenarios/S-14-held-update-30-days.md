# S-14 Held update up to 30 days, none after disconnect

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-14; PRD R-G5 ("stored as Held for up to 30 days... delivered oldest first... After 30 days held items expire and are listed once to the coach") and R-G6 ("Access ends at once; held items are not delivered"); rules `08-rules-states-data.md` (Held update: Held up to 30 days, Delivered on connect, Expired). Contracts: `src/contracts/heldUpdate.ts`, `updateDelivery.ts`, `notificationPayload.ts`. Features: CP-G4. Level: D (database, plus unit on the contracts). Phase: V3. Owner: P43.

> Pack text: Update approved for an unconnected family is held up to 30 days and delivered on connect; after disconnect nothing is delivered

## Given / When / Then
- **Given** an approved update for Ria whose family is not connected, approved on day 0 (10:00).
- **When** the family connects on day 29, on day 31, or the family disconnects.
- **Then** on day 29 the update is delivered; on day 31 it is Expired, not delivered, and listed to the coach; after disconnect the parent loses the feed at once and nothing held or old is delivered, including after a later reconnect; push never carries content.

## Fixtures (fictional only)
- Update approved day 0 = 1 Dec 2026 10:00Z (unit); database: handoff `reviewed_at` aged by 29 days, 29d 23h 59m, 30d 1m, 31 days.
- Parent parent@creative.test (child Ria), coach meera@creative.test, rival coach rohan@creative.test; second update "Second approved update" for the order case (aged 5 days and 2 days).
- Contract boundary used: Held while strictly less than 30 days old; exactly 30 days is Expired (contract `heldUpdateStatus`; the pack says "up to 30 days", exact-day inclusion is an open question; the contract is followed).

## Expected screens (prototype v4)
Views `families` (held list) and `invite`. Exact copy: "N updates held for M families." on Families connected; row "Ria" with "Invited · N held"; invite note "N update(s) are held for this family until they connect (up to 30 days)."; after approve "Connected. N held update(s) delivered."; "What this parent sees": "This family is not connected, so they see nothing. N update(s) are held."; disconnect dialog "Parent access ends at once. Held updates are not delivered."; push "New update from your coach" under "Parent Plus". Empty: "Everyone is connected."

## Negative and boundary cases
- N1 exactly day 30 and 29d 23h 59m 59s -> S-14 T4 (unit), S-14 T12, T14 (database 29d 23h 59m delivered, 30d 1m not).
- N2 disconnect then reconnect: no old update revives -> S-14 T16.
- N3 two held updates keep order, oldest first -> S-14 T17.
- N4 held item never visible in push or before approval -> S-14 T11, T18.
- N5 expiry listing: only expired items, each once -> S-14 T6, T13.
- N6 junk or zoneless timestamps refused -> S-14 T7.
- N7 a delivered update cannot be delivered twice -> S-14 T5.
- N8 another academy sees nothing -> S-14 T18.

## X1 to X10
- X4 Two devices: T5 and T9 a delivered or withdrawn update cannot change again from a second device.
- X5 Access: T18 parent sees nothing before approval and a rival coach sees nothing; T19 coach sees only own held count.
- X9 History: T16 the old update stays cancelled (history kept) and does not revive; T13 the expired item is kept and marked, not deleted.
- X10 Connection: T7 invalid timestamps refused; T15 disconnect takes effect at once with no delivery on reconnect.
- Not applicable: X1, X2, X3, X6, X7, X8 because there is no typed input, list paging, safe-save form, media or undo in the held-update rule.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-14 T1..T7 | unit | testing/v4/unit/families/S-14-held-update-contract.test.ts | lifetime 30 days, day 29, day 31, boundary, no double delivery, expiry list, bad timestamps | PASS |
| S-14 T8..T11 | unit | same | delivery states, disconnect withdrawn is final, record has no content, push content-free | PASS |
| S-14 T12 | db | testing/v4/db/families/S-14-held-update.test.ts | day 29 and 29d 23h 59m delivered | PASS |
| S-14 T13 | db | same | day 31 not delivered, Expired | BLOCKED-BY P43 |
| S-14 T14 | db | same | 30d 1m not delivered | BLOCKED-BY P43 |
| S-14 T15 | db | same | after disconnect nothing delivered | PASS |
| S-14 T16 | db | same | reconnect does not revive old update | PASS |
| S-14 T17 | db | same | two held updates keep order | PASS |
| S-14 T18 | db | same | invisible before approval and to another academy | PASS |
| S-14 T19 | db | same | coach sees held count for own children | PASS |
| S-14 T22 | browser | testing/v4/e2e/S-14-held-update-30-days.spec.ts | "N updates held for M families." line | BLOCKED-BY P43 (strict run red by expect; default run NOT RUN, see notes) |
