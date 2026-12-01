# Trial guards (audit DEF-A4, A5, A11)
AI-drafted, not separately approved. Candidate: supabase/candidates/202612010003_trial_guards.sql (not applied anywhere).

Decisions (recommended option taken, reversible):
- Accepting a request needs a proposed time. Enrolling needs a proposed time AND a family "yes" (waitlisted ones also need the seat offer).
- A family reply can now be logged on an accepted request (before, only waitlisted requests with a seat offer).
- Accepted requests are never cut off from the list; only declined/enrolled ones are limited to the newest few.
- Enrolling reuses an existing active child ONLY on same name (ignoring case and spaces) AND same guardian phone (digits, both sides non-empty). Same name with a missing phone on either side is refused with: 'A child with this name already exists without a matching phone. Add the phone in the roster or confirm the child first' (fail-safe, recommended option, reversible). Same name with a different phone is a different child. Two matches refuse; archived children are not reused; a child already in the batch is not enrolled twice; an ended enrolment refuses ('Review the ended enrolment before rejoining'). A reused child always already has a contact with that phone, so no guardian contact is added or duplicated (TG-14). The coach sees these three refusal texts in the card.

Acceptance: see SCENARIOS.csv (TG-01..10 database, TG-C1..C7 component, TG-U1..U3 unit).
Rollback: re-run 202611300070_trial_enrolment.sql. No table or column changes.
Founder test script row: 108.
