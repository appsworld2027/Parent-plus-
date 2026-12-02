# Track O checkpoint: Pause / Resume enrolment (2 Dec 2026)
- Branch: `ai/enrolment-pause-resume`. Immediate parent: `MM/development`. Starting SHA: 852581d50fb731a68e95c90351a950557774e94e. Intended destination: PR into `MM/development` (not merged by this track).
- Purpose: V3 3.2-F5 / BUILD_LIST item 18, Pause and Resume an enrolment from the Student profile Enrolments card.
- Database: candidate `supabase/candidates/202612020010_enrolment_pause_resume.sql` only. NOT applied to any hosted database; the controller applies after independent review.
- Status log: slice 1 SQL candidate + 25 PGlite tests (done); slice 2 service/rules/UI (see PR).
