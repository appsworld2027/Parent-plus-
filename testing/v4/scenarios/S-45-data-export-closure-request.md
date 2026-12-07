# S-45 Data export and closure request: verified, nothing deleted before verification

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-45; `06-feature-list.md` CP-M5 (data export request) and CP-M6 (account closure request, verified, retention rule); `09` section 4 ("Rights: export and closure requests with verification; retention rule D-27 open"); `08` rule 10. Features: CP-M7 per the register. Level: D (database) with a unit and component leg. Phase: V8. Owner of the open parts: P28.

> Pack text: Data export and closure request: verified, nothing deleted until verification; retention rule applies

## Given / When / Then
- **Given** the owner of "Fictional Clay Studio" (confirmed e-mail) with students Ria Test and Aarav Test, and a second academy with "Other Academy Child"; and an owner whose e-mail is not confirmed.
- **When** the owner asks for an export and for account closure, then asks again; and the unverified owner asks.
- **Then** each request is stored once in state "received" (shown as "Received · awaiting verification"); nothing is deleted by a request or by verification, because the retention rule (D-27) is still open; the unverified requester is refused; the export holds only this academy's rows; another academy can neither request, read nor change these rows.

## Fixtures (fictional only)
Owner `owner@example.test` (confirmed), other coach `other@example.test`, unverified `unverified@example.test` (e-mail not confirmed). Students "Ria Test", "Aarav Test" (own), "Other Academy Child" (other academy). Export date 2026-12-05, file `coach-plus-data-2026-12-05.json` with keys academy, exported_on, students, enrolments, batches.

## Expected screens (prototype v4)
View `settings`, block "Your data". Exact copy: "Request data export", "Request account deletion" (confirm text "This starts a verified request. It does not delete anything yet."), pending "<kind> request: Received · awaiting verification", note "Retention rules need legal review (D-27). Nothing is exported or deleted here." Existing app copy: "Your data", "Download my data", "Request account closure", "Confirm closure request", "Cancel", "Closure request received. Nothing is deleted yet.", "You already have an open closure request.", "Could not record the request. Nothing was changed.", "Your data could not be loaded. Nothing was changed.", "Sharing is not available here. Nothing was changed.", "Your data file is ready. It holds your students, enrolments and batches; it does not include contacts, fees or attendance." Empty: an academy with nothing gets a valid file with empty lists. Offline or error: nothing recorded, nothing delivered.

## Negative and boundary cases
- N1 unverified requester refused, nothing stored -> S-45 T7.
- N2 duplicate request answers "already", one row; export and closure may both be open -> S-45 T3, T16.
- N3 export contains only own academy: query filter and file contents -> S-45 T6, T12.
- N4 nothing deleted by a request, and no deletion exists in the request code -> S-45 T1, T2, T9.
- N5 verification state exists and a verified request still deletes nothing -> S-45 T8, T19.
- N6 other academy refused and cannot read; clients cannot write the table; unknown kind and signed-out refused -> S-45 T4, T5.
- N9 wired path: second closure refused, cancel and re-request, other academy refused -> S-45 T20, T21, T22, T23.
- N7 confirm step before recording; double tap records once; failure says nothing changed -> S-45 T14, T15, T18, T13.
- N8 empty academy file is valid -> S-45 T11.

## X1 to X10
- X3 Safe saving: T3 and T15 repeat requests record once; T18 a failed save claims no success.
- X5 Access: T5 other academy and direct writes refused; T7 unverified requester refused; T6 and T12 export holds own rows only.
- X9 History: T1 the request row keeps kind, status and creator; T8 the "received" to "verified" transition must be allowed by the table (history of who and when comes with verified_at, an open design point for the builder).
- Not applicable: X1 (the only inputs are fixed kinds, T4), X2 (the card has no list state beyond T17), X4, X6, X7, X8, X10 because requests are single owner actions with no media or bulk edits; offline behaviour is covered by T13/T18.

## Tests
| Test | Level | File | Title | Status now |
|---|---|---|---|---|
| S-45 T1 to T6 | db | testing/v4/db/hardening/S-45-data-export-closure-request.test.ts | stored once as received, nothing deleted, duplicates, unknown kind and signed-out, other academy and direct writes, own-academy rows | PASS |
| S-45 T7 | db | same | unverified requester refused | MOVED to `testing/v4/launch/S-45-launch.test.ts` (DEBT-21, launch-only; runs with `npm run check:v4-launch`) |
| S-45 T8 | db | same | received to verified allowed, nothing deleted | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-45 T9 | db | same | no deletion in the request code | PASS |
| S-45 T20 to T22 | db | same | wired closure path (request_account_closure): once, other academy refused, cancel and re-request | PASS |
| S-45 T23 | db | same | unverified owner refused on the wired closure path | MOVED to `testing/v4/launch/S-45-launch.test.ts` (DEBT-21, launch-only) |
| S-45 T10 to T13 | component | testing/v4/unit/hardening/S-45-data-export-closure-card.test.tsx | file keys, empty file, own-academy filter, failed load | PASS |
| S-45 T14 to T18 | component | same | confirm step, double tap once, already open, received wording, failure | PASS |
| S-45 T19 | component | same | statusLabel('verified') reads "Verified" | PASS (strict run 6 Dec 2026, P96, MM 4ad87d4) |
| S-45 one path | component + unit | tests/component/DataRequestsCard.interact.test.tsx ST-05, tests/settings-data-mount.test.ts ST-06/ST-07, tests/component/G6.interact.test.tsx CL-03, EX-04 | Settings mounts DataRequestsCard (real status incl. Verified); backup card has no closure; backup export filtered to own academy (P96 #303) | PASS (on branch; MM after #303 merges) |
| S-45 browser leg | browser | none | request closure from Settings in a real browser | NOT RUN: accepted gap (G8 P96). The e2e fixture backend has no `account_requests` route; the card and its mount are covered browserlessly above. |

Open questions: the retention period (D-27) is undecided, so no test asserts a deletion date. Resolved 6 Dec 2026 (PROVISIONAL decision P28, built by P96 in #303): `account_requests` and `DataRequestsCard` are the one closure path and are mounted in Settings; `AccountDataCard` keeps only the full backup export (own-academy filter covered by EX-04) and no closure; table `account_closure_requests` and its functions stay (additive only) and T20 to T22 still cover them server-side.

## Launch-only tests (DEBT-21)
Pre-launch the data-request functions accept an owner without a confirmed e-mail (founder decision, AGENTS.md section 8, '5 Dec 2026 (evening)'). T7 and T23 (unconfirmed e-mail refused) moved verbatim to `testing/v4/launch/S-45-launch.test.ts`; run `npm run check:v4-launch`; move back at launch. They pass today because the product still refuses; they must keep passing at launch.
