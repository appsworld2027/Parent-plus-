# Wave 4: business rules (trials, seats, roster pause, staff, one academy, sign-in, profile)

Goal: sign-up, trial-to-enrolment, roster and staff behave correctly and safely.
Entry: wave 2 may still be in progress; avoid overlapping files with wave 2 (roster, trials).
Founder gates: (a) I-7 seat hold on trial accept (default: hold the seat for 48 hours, release if not enrolled); (b) I-10 sign-in method conflict (default: keep email sign-in; phone OTP is out of scope and would need paid SMS); (c) pricing conflict free vs paid (default: free for tutors now).

## W4-T1 Trials: confirm before reply, e2e
Sub-features: C6.1, C6.2, DEBT-08. Files: `src/trials/TrialRequestsCard.tsx`, `rules.ts`. Add a confirm step before sending Accept or Decline with a typed reply.
Test first: component test: reply is not sent until confirmed; `e2e/trial-*.spec.ts` (check existing names) covers request, propose time, accept.

## W4-T2 Seat hold on accept (I-7)
Sub-features: C6.3. Additive RPC or column in a new candidate (next free number) `trial_seat_hold`: accepted trial holds one seat for N hours.
Test first: PGlite test: capacity 1, two accepts, second gets waitlist; hold expires; enrol converts hold to seat.

## W4-T3 Child matching and concurrent enrol (DEBT-13)
Sub-features: C6.3. Replace exact phone-digit compare with normalised phone plus name check; add a lock (row lock or unique constraint) so two simultaneous enrols cannot both succeed.
Test first: concurrency test using `npm run test:workspace:postgres` pattern (`scripts/test-workspace-concurrency.mjs`) or PGlite sequential equivalent: two enrol calls, one succeeds.

## W4-T4 Pause and resume migration
Sub-features: C3.2. Apply candidate `202612020010_enrolment_pause_resume.sql` after a fresh review; tests `tests/enrolment-pause-database.test.ts`, `enrolment-pause-rules.test.ts` already exist. Wire UI in `src/roster/pauses.ts`, `RosterScreen.tsx`.
Done when: applied on dev (list_migrations), tests pass, paused child excluded from attendance and invoices (add tests for those two).

## W4-T5 Staff roles and suspension
Sub-features: C2.2, C2.3, S1.2. Files: `src/staff/*`. Home tutors rarely need staff; scope: allow assistant role beyond attendance only where a role matrix row exists; add suspend and reactivate for an assistant.
Test first: `tests/staff-assistant-rules.test.ts` additions: suspended assistant cannot read or write; owner can reactivate; matrix test lists every role and action.

## W4-T6 One own academy per coach (changed 21 Dec 2026)
Sub-features: C2.1. Decision CHANGED 21 Dec 2026 (D-ONB-14, `../onboarding-v2/DECISIONS.md`): every coach has one own academy and may also join others. The guard rejects a second OWN academy with a clear message (joining another academy is allowed), and a test that existing flows still work.
Test first: `tests/login-academy-isolation-database.test.ts` addition.

## W4-T7 Sign-in recovery and real email
Sub-features: C1.1. Files: `src/auth/*`. Verify password recovery, expired link, retry limit, lockout on dev with a real inbox owned by the AI test mailbox if available; otherwise mark NOT RUN. DEBT-04 (leaked password protection) is a founder dashboard switch: remind in checkpoint.
Test first: `tests/auth.test.ts` additions for expired and reused recovery tokens (using the client abstraction); e2e `auth.spec.ts`.

## W4-T8 Provider verification states and listing preview
Sub-features: C1.2, C1.3. Files: `src/provider/*`. Show states submitted, under review, approved, rejected, expired, suspended; show rejection reason; resubmit; preview is separate from publish.
Test first: `tests/provider-verification-database.test.ts` additions; component tests for each state. Locked `e2e/acceptance/**`: do not edit; if a locked test conflicts, stop and ask for written authorisation.

## Wave 4 acceptance
Each row in FEATURE_MAP for C1, C2, C3.2, C6 closed or a recorded founder decision; `npm run check` green; reviewer signs off.
