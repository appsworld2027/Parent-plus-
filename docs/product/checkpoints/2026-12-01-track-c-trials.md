# Track C (Dev): trials DEF-A4, A5, A11: 1 Dec 2026
Branch `ai/fix-trials-a4-a5-a11`. Parent `origin/MM/development`, start SHA b97dbe2dc4308213d4911ae50289f83323c7e07f. Purpose: audit remediation step 3. Destination: merge into MM/development via controller. No PR opened by this track.
Skills used: test-driven-development (red then green), systematic-debugging (NULL logic in enrol guard found by test TG-02), verification-before-completion.

Defects, red then green
- A4: TG-01..05 (tests/trial-guards-candidate.test.ts), TG-C3..C7 (tests/component/TrialGuards.interact.test.tsx), TG-U1..U3 (tests/trial-guards.test.ts).
- A5: TG-C1, TG-C2. Cause: accepted rows shared a 20-row limit with declined ones and only the newest 5 were shown.
- A11: TG-06..10.
Mutation checks: 7 mutations (remove time guard, reply guard, ambiguity guard, always-create, archived reuse, accepted query, always-offer Accept) each turned the right tests red.

Database change list (candidate only, NOT applied to any hosted database)
- supabase/candidates/202612010003_trial_guards.sql: create or replace of decide_trial_request, log_seat_reply, enrol_trial_child. No tables, columns, grants widened. Rollback: re-run 202611300070_trial_enrolment.sql.
- Decisions (reversible, AI-drafted): see docs/product/trial-guards/ACCEPTANCE.md.

Older tests (tests/trial-enrolment-candidate.test.ts) still validate the earlier file only and are intentionally unchanged.
Not run: hosted DB, preview/device walk, Playwright.
Founder test script row: 108 (renumbered from 106 by the controller).

## Review fixes (independent review: approve with fixes)
- Name+phone-only reuse, clear refusal when a phone is missing (TG-11..13), ended-enrolment test (TG-15), no duplicate contact (TG-14), canEnrol-without-time test (TG-U4), refusal text shown in card (TG-U5, TG-C8). Mutation checks re-run: all four new mutations killed.
- Deliberate e2e flow change: e2e/trial-requests.spec.ts TR-03 now proposes a time before Accept (expectations unchanged; asserts Accept is absent first); fixture e2e/support/backend.ts gained the propose_trial_time rpc and refuses accept without a time. The original TR-03 was reproduced red locally (timeout clicking Accept), green after.
- DB change list unchanged: only 202612010003_trial_guards.sql (create or replace of 3 functions), updated matching rule. Not applied anywhere.
