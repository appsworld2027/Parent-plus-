# Build plan: close the Coach Plus prototype gaps (30 Nov 2026)

Founder said "yes" (30 Nov, chat) to building the missing prototype journeys, starting with trial enrolment, repeating classes and make-ups, then restyling. Source: [PROTOTYPE_TRACE.md](../../../product/coach-plus/PROTOTYPE_TRACE.md) (Built 28, Partly 17, Not built 9). Each package follows the repository loop: contract (`docs/product/<slug>/ACCEPTANCE.md`, AI-drafted, recommended option taken) -> test first (shown failing) -> build -> browserless tests -> SCENARIOS.csv + workbook + founder test row -> `npm run check`, `check:features`, `check:prototype` -> update PROTOTYPE_TRACE.md row -> independent review by a fresh agent -> checkpoint -> push to MM/development. Fictional data only. Database changes additive on `parentplus-dev`, validated on a disposable database first, recorded in `docs/engineering/DATABASE_CHANGES.md`.

| Pkg | Slug | Trace steps closed | Notes and recommended decisions (reversible) |
|---|---|---|---|
| G1 | trial-enrolment | Enrol after the trial; Answer a trial (propose a time); Waitlist (seat offer) | Accepting a trial does not hold a seat; "Enrol" is a separate confirm step that creates the student and enrolment in the chosen batch and tells the family. Waitlist offer is coach-sent, family reply is logged by the coach. Needs a function in the trial-requests migration pattern (see `supabase/candidates/202611290035_trial_requests.sql`) |
| G2 | repeating-classes | Repeating classes (REQUIREMENTS 5.1-F2) | Weekly pattern for a batch, preview before creating, fixed horizon (8 weeks), no duplicates, skips holidays marked in the calendar. Pure generator + preview first, then database insert |
| G3 | makeup-classes | Make-up classes (5.3-F1) | Coach offers a make-up for an excused or cancelled class; family acceptance logged by coach; completion records status `make_up` (parent app already labels it). Never changes the original absence |
| G4 | venue-reschedule-history | Venue notes; Reschedule | Venue and rent note per batch (coach-only); reschedule keeps old and new times in history |
| G5 | parent-messages-followups | Parent messages; Follow-ups | Needs tables, RLS, block and report; the largest package. Close a follow-up only with an outcome |
| G6 | checkins-reports-settings | Kind check-in; Reports; Settings export and closure | Check-in is a coach-approved message that states a fact, never a prediction; data export as a file; account closure keeps history per retention note |
| G7 | staff-roles | Staff and roles | Depends on workspace candidates 015-021 (NOT applied; validate on a disposable database before applying). Highest risk: access control |
| G8 | support-cases | Support and safety cases; Report a problem | Simple case list for the coach; no operations console |
| G9 | pilot-polish | Visitor trial form; Voice capture; Fee packs and plan versions; My Week for several academies; holidays beyond fixed dates | Voice stays simulated until a provider key exists (founder-only item); visitor form reuses the coach-page public link |
| G10 | coach-plus-restyle | Visual alignment | Move the Coach workspace to the Coach Plus pastel palette (`src/ui/prototypeTheme.ts` vs `prototype/src/0.css`), replace VIS-01..04 coach checks with Coach Plus ones, keep the Parent (Aurora) look and its checks. Do last |

Order: G1, G2, G3, G4, then G5, G6, G8, G9, G7, G10 (access-control work last once everything else is stable). Each package ends with its own checkpoint under `docs/product/checkpoints/`.

Known traps: `testing/test-pack` generator (`scripts/build-test-pack.py`) re-quotes every SCENARIOS.csv and drops merged TEST_DATA rows; fix it before regenerating. Time-of-day tests must stay on IST dates (use `e2e/support/time.ts` `soonToday()`). `e2e/acceptance/**`, `.github/workflows/**`, `.ai-org/**` and CODEOWNERS are not edited by build work.
