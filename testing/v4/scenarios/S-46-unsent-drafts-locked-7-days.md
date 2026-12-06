# S-46 Unsent drafts locked 7 days, sign-out warnings

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-46; `08-rules-states-data.md` rule 10 ("unsent drafts 7 days after session end"); prototype `A.expire` ("Your session ended. Please sign in again. Unsent drafts stay locked to you for up to 7 days.") and `A.signout`, M19. Features: CP-A4. Level: B. Phase: V1. Owner of open gaps: P31. The sign-out warning and sign-out-everywhere legs are in the existing `testing/v4/unit/auth/S-46-sign-out-warning.test.ts` (not edited); this file specifies and tests the 7 day lock leg.

> Pack text: Session ends with unsent drafts: drafts stay locked to that coach up to 7 days; sign out of this device warns; sign out everywhere requires confirm

## Given / When / Then
- **Given** coach A has an unsent attendance draft (2 marks) and an unsent observation draft on this device.
- **When** the session ends without the coach choosing to sign out (expiry, revoked), and later A or coach B signs in on the same device.
- **Then** the drafts are kept and locked to A: A finds them on sign-in up to day 7 (exactly 7 days is still kept, 6 days 23 hours 59 minutes kept); on day 8 they are gone; coach B can never read A's drafts (no draft owned by A is readable by B). A stricter reading of the sentence (A's drafts survive B signing in and out, T6) is recorded as a product question.

## Fixtures (fictional only)
- Coach A `aaaaaaaa-0000-4000-8000-000000000001`, coach B `bbbbbbbb-0000-4000-8000-000000000002`, academy `cccccccc-0000-4000-8000-000000000003`.
- Now `2026-12-10T10:00:00Z`. Attendance draft: session `sess-1`, marks `kid-1` present, `kid-2` absent, fingerprint "Batch A sample|2026-12-09T10:00Z". Observation draft with note "Fictional private note" (audience student, recipient `kid-1`).
- Ages tested: 1 day, 2 days, 6 days 23:59, 7 days, 8 days.

## Expected screens (prototype v4)
- Welcome after expiry: "Your session ended. Please sign in again. Unsent drafts stay locked to you for up to 7 days."
- `more` sign out: warning with unsent counts (existing tests), M19 for everywhere.
- Offline: sign out everywhere is refused (existing tests).

## Negative and boundary cases
- N1 day 7 kept, day 8 gone, 6d23h59m kept: T1, T2.
- N2 other coach cannot read the draft; the private note is not left readable: T3.
- N3 service-ended session keeps drafts (only a chosen sign out removes them): T4.
- N4 corrupt stored draft does not crash sign in and is not shown: T5.
- N5 confirm cancelled changes nothing: existing `S-46-sign-out-warning.test.ts` (M19) and not re-tested here.
- N6 A's drafts survive B signing in and out; A returns on day 3 and finds them: T6 (passes since P31's draft parking, `src/auth/draftLock.ts`; also browser B9).

## X1 to X10
- X5 Access: signed-in coach B cannot read coach A's unsent drafts (T3); an expired session does not delete them (T4).
- X6 Navigation: refresh or restart shows the true saved state, drafts are found again on sign-in (T1, T4).
- Not applicable: X1, X2, X3, X4, X7, X8, X9, X10 because the lock is a storage rule evaluated at sign-in; the warning copy and offline refusal are in S-46-sign-out-warning.

## Tests
| Test id | Level | File | Title | Status now |
|---|---|---|---|---|
| S-46-T1 | unit (real AuthProvider, in-memory storage) | testing/v4/unit/auth/S-46-draft-lock.test.ts | day 7 drafts kept for the same coach | PASS |
| S-46-T2 | unit | same | day 6 23:59 kept, day 8 gone | PASS |
| S-46-T3 | unit | same | other coach cannot read A's drafts | PASS |
| S-46-T4 | unit | same | service-ended session keeps drafts | PASS |
| S-46-T5 | unit | same | corrupt draft not shown | PASS |
| S-46-T6 | unit | same | A's drafts survive B signing in and out | PASS (also browser B9) |
| S-46-L1..L6 | unit | testing/v4/unit/auth/S-46-sign-out-warning.test.ts | warning, M19, global scope, offline (existing, not edited) | PASS (existing) |

## Browser journey (round 2)
`testing/v4/e2e/S-46-browser.spec.ts` B1 to B9 plus B6b: warning lists '1 unsent attendance draft', Keep editing changes nothing, no warning without drafts, exact M19 text with cancel, sign out everywhere confirm, day 7 kept, 6 days 23:59 kept, day 8 gone, coach B sees none of A's drafts, A's draft survives B signing in and out and A finds it on day 3. Attendance draft only; observation and voice drafts are covered by the unit tests.
