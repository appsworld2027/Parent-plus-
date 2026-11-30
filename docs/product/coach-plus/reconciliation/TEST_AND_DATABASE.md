# Coach Plus test and database reconciliation

> Superseded for test verdicts and database findings by the [v2 deep review](v2/README.md). Its "inventory only" rows are no longer the latest view.
30 Nov 2026, `f09a898`. Static audit: nothing was executed, no hosted database was contacted. Rows marked "inventory only" are not reviewed verdicts.

## Lead correction: prototype-visuals
`e2e/prototype-visuals.spec.ts` was partly updated for G10: Coach palette values come from the Coach Plus prototype. VIS-01, VIS-02 and VIS-04 still compare Coach sizes, radius, heading type, navigation shape, an icon path and tab names with the old Coach/Tutor HTML. Read by the lead.

## Test audit (HEAD f09a898). Nothing was executed; no pass/fail claim.
Files: 213 test files (123 tests/*.test.ts, 29 component, 47 e2e, 11 acceptance, 3 qa/lab). **175 were only inventoried** by script (test counts, imports, SQL loaded, term grep, skip grep); "provisionally valid" is NOT a reviewed verdict. Of the rest, few were read in full (see Read column). "No longer relevant": none established.

### Configs / CI (VERIFIED)
- vitest.config.mts: tests/**/*.test.ts. vitest.component.config.mts: tests/component/**/*.test.tsx. playwright.config.ts: testDir e2e (includes acceptance); env sets only the parent-attendance flag.
- .github/workflows/checks.yml: runs on PR, push to main, manual. test:report (tsc + both vitest), test:e2e, exports, workspace Postgres concurrency. A push to MM/development alone is not triggered (comment says covered by the open integration PR; PR existence NOT CHECKED).
- checks.yml job "workspace-concurrency" is a required-looking green check for **unapplied candidate** workspace SQL only.
- qa-lab.yml: both steps continue-on-error; only scheduled runs open an issue. Green does not mean passing. Excluded from default vitest/playwright.
- local-service-tests.yml: manual only (tests/local-supabase/*, not in default runs).
- check:features, check:prototype, check:links are not run by any workflow, and no test calls check:prototype. AGENTS.md:90 cites browserless-report.yml, which does not exist (it is a job in checks.yml).
- Only skip found: e2e/acceptance/login-signup-password-rules.spec.ts:365 test.fixme SU-12 (service-side 15-char password rule), so it is unproven. No .only/.skip elsewhere by grep.

### Outdated-rule search
No test found asserting star rewards, gamification streaks, a coach paid plan, "Coach/Tutor" naming, or PP-F IDs as required content. "streak" = consecutive absences; "star" hits are none (App.tsx:67 uses a 'star' icon for Listing, untested). qa/lab/persona-journeys.spec.ts forbids PP-F IDs and sample numbers. "solo-tutor" is only a fixture archetype name. Old M2-xx IDs are labels in comments/titles, not rules. The real old-oracle risk is prototype-visuals.

### prototype-visuals: rejects correct Coach Plus UI
reference() loads founders/prototypes/ParentPlus_Coach_Tutor_App.html for coach (:14-17).
- VIS-01 :55-58: phone background, button radius/type, input styles from OLD .btn/.in.
- VIS-02 :75-77: heading type from .title h2 (old 30px final rule; Coach Plus src/0.css h1 27px/-.4px); nav height/radius/position from .nav (old 70px/24 floating; Coach Plus #nav radius 20, in-flow); Today SVG path (Coach Plus uses text glyphs); :80 stat radius from .stat; :89 requires tab "Feedback" (Coach Plus nav says "Post"; App.tsx:286-288 maps to Feedback).
- VIS-04: coach phone width/height/radius from old .phone (Coach Plus #phone 390x820, radius 26).
- Only palette lines :63-64,:82 use Coach Plus, via prototype/src/0.css. 0.css is verbatim inside the baseline HTML (checked).
So the CI e2e job locks old geometry. Fix: split Parent (VIS-03, keep) from Coach and re-baseline Coach. Whether it currently passes: NOT RUN.

### False confidence
- Candidate DB tests mostly load base 001-014 plus one or a few candidates. No test builds the full applied-per-doc chain, so cross-file interactions (e.g. 070 over 035 with P5 and 079; closure plus requests; security_hardening over later functions) are unproven. staff-assistant loads only 034_p5+079. venue, makeup, followups, messages, holidays, support each load their file alone on the base. VERIFIED from loaded filenames.
- PGlite + tests/fixtures/supabase-base.sql is not hosted Auth/PostgREST/Storage (tests/support/supabaseDatabase.ts:3).
- E2E uses in-page fake backends (e2e/support/*): RPC rules and RLS are not exercised.
- Unwired-code tests (9 files above) stay green while the user cannot reach the feature. Unreachable src: checkins/service, CheckinsCard, streakRules; settings/DataRequestsCard, dataRequests; reports/ReportsCard, reportService, reportRules; learning/feedbackContext.
- Component tests mount cards directly: this does not prove App wiring.

### Missing scenarios
Found by grep/read of relevant files and requirements; absence across all 213 files was not exhaustively proven (INFERRED unless noted).
1. P-01: app shows safety on student profile (RosterScreen.tsx:279) and in Classes (ClassesScreen.tsx:321), not on the batch roster view (RosterScreen.tsx:~325-345) (VERIFIED). Add a roster test once the placement is decided.
2. Trial: confirmed time required before accept/enrol; family confirmation; propose-only is no booking (6.2-F2-T1); expiry/cancel (6.2-F3); duplicate active request (6.1-F1-T2); capacity, last-seat race, accepted-trial holds, retry consumes once (6.2-F1-T1, 6.3-F1-T2; app has no capacity); existing-student match (6.3-F1-T3). Prototype blocks import over batch cap.
3. D-15/7.2: assistant cannot change a saved mark, or must give a reason; reason present in history; two-writer conflict.
4. Roles: prototype Coach role is blocked from MANAGE screens incl. infosheet and assigned-batch limits. App has only owner + attendance assistant (no coach role), so those are missing capability. Test assistant is denied every other table/RPC on the full chain.
5. Quick start age: wire.ts:16 saves age '' (quick-start-wiring QS-04 asserts it). No test of how age-dependent screens treat a child with no age; REQUIREMENTS 3.2-F1 lists age. The prototype import requires age. Decision needed.
6. Needs-feedback queue vs 2-3 rotation: no scenario reconciles them.
7. 2.1-F1 academy switching tests (T1-T3): not built. 1.3-F2 listing: unapproved/suspended is covered for coach page (coach-page-database CP-02, CP-10); expired status not seen.
8. App-level wiring test: each shipped card reachable by role from App (several new G-cards have only component tests; whether e2e covers each was checked only by filename: no e2e spec named for followups, makeups, venue, messages, support, holidays, visitor, staff, settings/closure).
9. Full-chain DB test of all applied files in hosted order, twice, plus cross-academy/parent/anon matrix.
10. X10 offline refusal/reconnect for the new G-features; coach-unwell notice partial delivery.
11. Coach Plus visual/journey oracle for the 14 phases.

### Per-file table
| File | Class | Read | Note |
|---|---|---|---|
| e2e/acceptance/coach-needs-you-fees-overdue.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/coach-needs-you.spec.ts | VALID per requirement; product conflict | partial | 7-day queue (4.2-F1, REQUIREMENTS.md:129) conflicts with prototype 2-3 rotation; unresolved in DECISIONS_LOG |
| e2e/acceptance/coach-spotlight.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/login-academy-isolation.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/login-recovery.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/login-session-stability.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/login-signin-verification.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/login-signout-change-password.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/login-signup-password-rules.spec.ts | provisionally valid | inventory only |  |
| e2e/acceptance/provider-listing-publish.spec.ts | ENFORCES OUTDATED LABEL (locked) | partial | requires "Sport" field (:14,:50); START_HERE item 6 says general activity; DECISIONS_LOG keeps it pending contract change |
| e2e/acceptance/provider-profile-verification.spec.ts | provisionally valid | inventory only |  |
| e2e/attendance-correction.spec.ts | provisionally valid | inventory only |  |
| e2e/attendance-patterns.spec.ts | provisionally valid | inventory only |  |
| e2e/auth.spec.ts | provisionally valid | inventory only |  |
| e2e/child-progress-timeline.spec.ts | Parent (not classified) | inventory |  |
| e2e/class-announcements.spec.ts | provisionally valid | inventory only |  |
| e2e/class-lifecycle.spec.ts | provisionally valid | inventory only |  |
| e2e/class-reminders.spec.ts | provisionally valid | inventory only |  |
| e2e/class-safety.spec.ts | provisionally valid | inventory only |  |
| e2e/class-share.spec.ts | provisionally valid | inventory only |  |
| e2e/classes.spec.ts | provisionally valid | inventory only |  |
| e2e/coach-page.spec.ts | provisionally valid | inventory only |  |
| e2e/coach-parent-journey.spec.ts | provisionally valid | inventory only |  |
| e2e/coach-priority.spec.ts | provisionally valid | inventory only |  |
| e2e/coach-workflows.spec.ts | provisionally valid | inventory only |  |
| e2e/end-of-day-queue.spec.ts | provisionally valid | inventory only |  |
| e2e/fee-receipts.spec.ts | provisionally valid | inventory only |  |
| e2e/fee-reminders.spec.ts | provisionally valid | inventory only |  |
| e2e/feedback.spec.ts | provisionally valid | inventory only |  |
| e2e/fees.spec.ts | provisionally valid | inventory only |  |
| e2e/foundation.spec.ts | VALID | full |  |
| e2e/monthly-report.spec.ts | provisionally valid | inventory only |  |
| e2e/needs-you-fees.spec.ts | provisionally valid | inventory only |  |
| e2e/observations.spec.ts | provisionally valid | inventory only |  |
| e2e/parent-attendance.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-connections.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-feedback.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-identity.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-notification-badge.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-quick-signals.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-reactions.spec.ts | Parent (not classified) | inventory |  |
| e2e/parent-workspace.spec.ts | Parent (not classified) | inventory |  |
| e2e/prototype-visuals.spec.ts | NEEDS MODIFICATION (high) | full | VIS-01/02/04 use old Coach/Tutor HTML as Coach oracle (:16) |
| e2e/provider-revoke.spec.ts | provisionally valid | inventory only |  |
| e2e/quick-start.spec.ts | provisionally valid | inventory only |  |
| e2e/roster-lifecycle.spec.ts | provisionally valid | inventory only |  |
| e2e/roster-scan.spec.ts | provisionally valid | inventory only |  |
| e2e/roster.spec.ts | provisionally valid | inventory only |  |
| e2e/safety-notes.spec.ts | provisionally valid | inventory only |  |
| e2e/schedule-changes.spec.ts | provisionally valid | inventory only |  |
| e2e/signal-attendance.spec.ts | provisionally valid | inventory only |  |
| e2e/smart-defaults.spec.ts | provisionally valid | inventory only |  |
| e2e/teaching-path-parent.spec.ts | Parent (not classified) | inventory |  |
| e2e/teaching-path.spec.ts | provisionally valid | inventory only |  |
| e2e/trial-requests.spec.ts | provisionally valid | inventory only |  |
| e2e/web-push.spec.ts | provisionally valid | inventory only |  |
| e2e/week-fees-unwell.spec.ts | provisionally valid | inventory only |  |
| e2e/workspace-entry.spec.ts | VALID | full |  |
| qa/lab/persona-db.test.ts | NEEDS MODIFICATION (coverage) | partial | loads migrations/ only (persona-db.test.ts beforeAll), none of the applied candidates |
| qa/lab/persona-journeys.spec.ts | VALID; tied to current labels | partial | requires Feedback tab; report-only |
| qa/lab/qa-probes.spec.ts | VALID (partial read) | partial |  |
| tests/account-closure-candidate.test.ts | provisionally valid | inventory only |  |
| tests/attendance-excused.test.ts | provisionally valid | inventory only |  |
| tests/attendance-history.test.ts | provisionally valid | inventory only |  |
| tests/attendance-patterns.test.ts | VALID (partial read) | partial |  |
| tests/auth.test.ts | provisionally valid | inventory only |  |
| tests/cancel-reason.test.ts | provisionally valid | inventory only |  |
| tests/checkins.test.ts | SUPERSEDED / unwired | titles/imports | replaced by checkins/rules + CheckInCard (2-absence streak card) |
| tests/child-card.test.ts | provisionally valid | inventory only |  |
| tests/class-announcements-candidate.test.ts | provisionally valid | inventory only |  |
| tests/class-announcements.test.ts | provisionally valid | inventory only |  |
| tests/class-media.test.ts | provisionally valid | inventory only |  |
| tests/class-reminders.test.ts | provisionally valid | inventory only |  |
| tests/class-safety.test.ts | provisionally valid | inventory only |  |
| tests/class-share.test.ts | provisionally valid | inventory only |  |
| tests/classes-database.test.ts | provisionally valid | inventory only |  |
| tests/classes.test.ts | provisionally valid | inventory only |  |
| tests/coach-page-database.test.ts | provisionally valid | inventory only |  |
| tests/coach-page-text-screening-candidate.test.ts | provisionally valid | inventory only |  |
| tests/coach-page.test.ts | provisionally valid | inventory only |  |
| tests/coach-summary.test.ts | provisionally valid | inventory only |  |
| tests/coach-workflows-database.test.ts | provisionally valid | inventory only |  |
| tests/component/AttendanceCorrection.test.tsx | provisionally valid | inventory only |  |
| tests/component/CheckinsCard.interact.test.tsx | SUPERSEDED / unwired | titles/imports | CheckinsCard unreachable |
| tests/component/ClassCloseKit.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/ClassCloseKit.test.tsx | provisionally valid | inventory only |  |
| tests/component/CoachThread.test.tsx | provisionally valid | inventory only |  |
| tests/component/DataRequestsCard.interact.test.tsx | SUPERSEDED / unwired | titles/imports | replaced by AccountDataCard |
| tests/component/FollowupsCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/G6.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/HolidaysCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/MakeupCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/MessageThread.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/MonthlyReportStages.test.tsx | provisionally valid | inventory only |  |
| tests/component/NeedsYou.test.tsx | provisionally valid | inventory only |  |
| tests/component/Plus4Cards.test.tsx | provisionally valid | inventory only |  |
| tests/component/QuickStartGate.test.tsx | provisionally valid | inventory only |  |
| tests/component/RepeatClassesCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/ReportsCard.interact.test.tsx | SUPERSEDED / unwired | titles/imports | replaced by AcademyReportCard |
| tests/component/SafetyAndReactions.test.tsx | provisionally valid | inventory only |  |
| tests/component/Spotlight.test.tsx | provisionally valid | inventory only |  |
| tests/component/StaffAssistant.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/SupportCasesCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/TeachingPathCard.test.tsx | provisionally valid | inventory only |  |
| tests/component/TrialEnrolment.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/TrialRequestsCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/UnwellCard.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/VenueCards.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/VisitorRequests.interact.test.tsx | provisionally valid | inventory only |  |
| tests/component/coach-palette.test.tsx | VALID vs app palette; limited | full | checks tokens and imports by regex, not layout; lists unwired DataRequestsCard |
| tests/component/useTheme.test.tsx | provisionally valid | inventory only |  |
| tests/config.test.ts | provisionally valid | inventory only |  |
| tests/crypto.test.ts | provisionally valid | inventory only |  |
| tests/data-requests-candidate.test.ts | SUPERSEDED / unwired | titles/imports | tests orphaned applied table account_requests |
| tests/data-requests.test.ts | SUPERSEDED / unwired | titles/imports | settings/dataRequests unreachable |
| tests/database.test.ts | provisionally valid | inventory only |  |
| tests/diagnostics.test.ts | provisionally valid | inventory only |  |
| tests/fee-plans.test.ts | provisionally valid | inventory only |  |
| tests/fee-receipts.test.ts | provisionally valid | inventory only |  |
| tests/fee-reminders.test.ts | provisionally valid | inventory only |  |
| tests/feedback-journey.test.ts | Parent (not classified) | inventory |  |
| tests/fees-database.test.ts | provisionally valid | inventory only |  |
| tests/fees.test.ts | provisionally valid | inventory only |  |
| tests/followups-candidate.test.ts | provisionally valid | inventory only |  |
| tests/followups.test.ts | provisionally valid | inventory only |  |
| tests/g6-rules.test.ts | provisionally valid | inventory only |  |
| tests/holidays-candidate.test.ts | provisionally valid | inventory only |  |
| tests/holidays.test.ts | provisionally valid | inventory only |  |
| tests/instructor.test.ts | provisionally valid | inventory only |  |
| tests/learning-context-database.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/learning-feedback-context.test.ts | SUPERSEDED / unwired | titles | learning/feedbackContext unreachable; future capability, keep (not obsolete) |
| tests/login-academy-isolation-database.test.ts | provisionally valid | inventory only |  |
| tests/login-verified-email-candidate.test.ts | provisionally valid | inventory only |  |
| tests/makeup-classes-candidate.test.ts | provisionally valid | inventory only |  |
| tests/makeup-classes.test.ts | provisionally valid | inventory only |  |
| tests/migration-bundle.test.ts | VALID, harness only / no product value | full | dev process or build artefact check |
| tests/monthly-report.test.ts | provisionally valid | inventory only |  |
| tests/my-week.test.ts | VALID per logged decision | titles | multi-academy week; 2.1-F1 change logged in DECISIONS_LOG; live app is one academy |
| tests/national-holidays.test.ts | provisionally valid | inventory only |  |
| tests/native-accessibility.test.ts | VALID | full |  |
| tests/needs-you-service.test.ts | provisionally valid | inventory only |  |
| tests/needs-you.test.ts | VALID per requirement; product conflict | partial | 7-day queue (4.2-F1, REQUIREMENTS.md:129) conflicts with prototype 2-3 rotation; unresolved in DECISIONS_LOG |
| tests/observations-database.test.ts | provisionally valid | inventory only |  |
| tests/observations.test.ts | provisionally valid | inventory only |  |
| tests/overdue-fees.test.ts | provisionally valid | inventory only |  |
| tests/overdue-rows.test.ts | provisionally valid | inventory only |  |
| tests/p5-database.test.ts | provisionally valid | inventory only |  |
| tests/parent-attendance-contract.test.ts | Parent (not classified) | inventory |  |
| tests/parent-attendance-projection.test.ts | Parent (not classified) | inventory |  |
| tests/parent-database.test.ts | Parent (not classified) | inventory |  |
| tests/parent-identity-database.test.ts | Parent (not classified) | inventory |  |
| tests/parent-messages-candidate.test.ts | provisionally valid | inventory only |  |
| tests/parent-messages.test.ts | provisionally valid | inventory only |  |
| tests/parent-model.test.ts | Parent (not classified) | inventory |  |
| tests/parent-quick-signals-candidate.test.ts | Parent (not classified) | inventory |  |
| tests/parent-reactions-candidate.test.ts | Parent (not classified) | inventory |  |
| tests/parent-reactions.test.ts | Parent (not classified) | inventory |  |
| tests/parent-unseen.test.ts | Parent (not classified) | inventory |  |
| tests/photos.test.ts | provisionally valid | inventory only |  |
| tests/progress-timeline.test.ts | Parent (not classified) | inventory |  |
| tests/provider-listing-database.test.ts | provisionally valid | inventory only |  |
| tests/provider-verification-database.test.ts | provisionally valid | inventory only |  |
| tests/quick-start-wiring.test.ts | VALID | full |  |
| tests/quick-start.test.ts | provisionally valid | inventory only |  |
| tests/repeating-classes.test.ts | provisionally valid | inventory only |  |
| tests/report-data.test.ts | provisionally valid | inventory only |  |
| tests/report-service.test.ts | SUPERSEDED / unwired | titles/imports | reports/reportService unreachable |
| tests/reports-export.test.ts | SUPERSEDED / unwired | titles/imports | reports/reportRules unreachable |
| tests/reviewed-feedback-database.test.ts | provisionally valid | inventory only |  |
| tests/roster-lifecycle.test.ts | provisionally valid | inventory only |  |
| tests/roster-scan-database.test.ts | provisionally valid | inventory only |  |
| tests/roster-scan-handler.test.ts | provisionally valid | inventory only |  |
| tests/roster-scan-model.test.ts | provisionally valid | inventory only |  |
| tests/roster.test.ts | provisionally valid | inventory only |  |
| tests/safety-notes-candidate.test.ts | provisionally valid | inventory only |  |
| tests/safety-notes.test.ts | provisionally valid | inventory only |  |
| tests/schedule-changes.test.ts | provisionally valid | inventory only |  |
| tests/schedule-notice.test.ts | provisionally valid | inventory only |  |
| tests/security-hardening-candidate.test.ts | provisionally valid | inventory only |  |
| tests/signal-attendance.test.ts | provisionally valid | inventory only |  |
| tests/smart-defaults.test.ts | provisionally valid | inventory only |  |
| tests/spotlight.test.ts | provisionally valid | inventory only |  |
| tests/staff-assistant-database.test.ts | NEEDS MODIFICATION | partial | :109-112 approves assistant overwriting marks without reason (D-15, 7.2-F1) |
| tests/staff-assistant-rules.test.ts | provisionally valid | inventory only |  |
| tests/superpowers-setup.test.ts | VALID, harness only / no product value | full | dev process or build artefact check |
| tests/support-cases-candidate.test.ts | provisionally valid | inventory only |  |
| tests/support-cases.test.ts | provisionally valid | inventory only |  |
| tests/teaching-path-candidate.test.ts | provisionally valid | inventory only |  |
| tests/teaching-path-store.test.ts | provisionally valid | inventory only |  |
| tests/teaching-path-sync.test.ts | provisionally valid | inventory only |  |
| tests/teaching-path.test.ts | provisionally valid | inventory only |  |
| tests/trial-enrolment-candidate.test.ts | NEEDS MODIFICATION | partial | :67 approves accept with empty note/time then enrol, no confirmation (6.3-F1) |
| tests/trial-enrolment.test.ts | NEEDS MODIFICATION | partial | canEnrol :22 approves any accepted row |
| tests/trial-requests-candidate.test.ts | VALID (partial read) | partial |  |
| tests/trial-requests.test.ts | VALID (partial read) | partial |  |
| tests/unwell-notice.test.ts | provisionally valid | inventory only |  |
| tests/venue-reschedule-candidate.test.ts | provisionally valid | inventory only |  |
| tests/venue-reschedule.test.ts | provisionally valid | inventory only |  |
| tests/vision-mapping.test.ts | provisionally valid | inventory only |  |
| tests/vision-quota-database.test.ts | provisionally valid | inventory only |  |
| tests/visitor-requests-candidate.test.ts | provisionally valid | inventory only |  |
| tests/visitor-requests.test.ts | provisionally valid | inventory only |  |
| tests/web-push-candidate.test.ts | provisionally valid | inventory only |  |
| tests/web-push.test.ts | provisionally valid | inventory only |  |
| tests/whatsapp.test.ts | provisionally valid | inventory only |  |
| tests/workspace-account-eligibility.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/workspace-attendance.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/workspace-authorization.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/workspace-feedback.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/workspace-foundation.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/workspace-roster-transactions.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/workspace-staff-lifecycle.test.ts | NOT PRODUCT EVIDENCE (candidate-only) | SQL list (+attendance head) | unapplied 015-021 SQL; keep as candidate validation |
| tests/wrap-up.test.ts | provisionally valid | inventory only |  |

Support/fixtures (tests/support, tests/fixtures, e2e/support, qa/lab personas/configs, tests/local-supabase) were inventoried only, apart from supabaseDatabase.ts head. testing/ spreadsheets and docs/product SCENARIOS were not audited.


## DB / API audit (HEAD f09a898). Static only: no SQL run, no hosted connection.
"Applied" = what docs/engineering/DATABASE_CHANGES.md records. The hosted state itself is NOT CHECKED.

### Applied vs not (VERIFIED as a doc claim)
- Applied per doc: migration 20261117090944; candidates 202611270022-26, 202611280030, 202611290034 (both), 035, 040, 050, 060-063, 202611300070-079 (both 075s) (DATABASE_CHANGES.md:20-53); migrations 270023_quick_signals, 280031-33. Updates 001-014 sit in a separate ledger that was not re-verified (:7-9).
- Not applied: candidates 015-021, parent_attendance_api/projection.sql, workspace_account_eligibility.sql (DATABASE_CHANGES.md:57-58). 021 is covered only by the "015-021" range wording.
- Doc defects: account_requests is listed twice (:47 and :52). The "29 entries" snapshot (:5) predates the 30 Nov MCP rows (:42-53), which have no version ids. Seven entries have no matching repo SQL file (push_endpoint_ssrf_guard, web_push_endpoint_hardening, web_push_rate_limit, teaching_path_review_fixes, coach_page_hardening, coach_page_contact_screening, p5_close_reason_bypasses); doc says content may be folded elsewhere (:55), NOT CHECKED. So a repo replay is not proven to equal the hosted schema. :36 links 022 to the directory only. GAP_TABLE.md:14 still says the verified-email SQL is not applied, contradicting :36 (stale).
- supabase/candidates/README.md and AGENTS.md:71 tell the reader to treat DATABASE_CHANGES.md as the authority; README wording "not production migrations / do not run" predates applied candidates (INFERRED confusing).

### App calls vs unapplied-only objects (VERIFIED by script plus name resolution)
- Scanned literal .rpc/.from calls and wrapper calls (call/rpc<T>) in src, App.tsx, supabase/functions. Every resolved RPC/table is defined in migrations 001-014 or an applied-per-doc file. None depends only on 015-021 or the projection files. No src reference calls coach_private.workspace_* or learning_*. ('parentplus-class-media' is a storage bucket.)
- Limit: tables passed as variables (parent/service.ts:19, fees/service.ts:28, roster, observations, today, account export) were not all expanded by the script; the lists read (parent, export) are 001-014 tables.
- src/parent/attendance.ts:12-13 accepts workspace_* or academy_* field names: tolerant of the unapplied projection, no dependency.
- Edge notify-batch needs claim_push_broadcast from applied 290050 (index.ts:52-53). Whether the deployed function matches source: NOT CHECKED.

### Orphaned schema / duplicate implementation
- Two G6 closure designs are both applied: account_closure_requests (075_account_closure.sql), used by wired AccountDataCard (App.tsx:237; account/rules.ts:17-18); and account_requests + request_account_action (075_account_requests.sql), called only by src/settings/dataRequests.ts:13, whose only UI DataRequestsCard is unreachable from App.tsx/index.ts (VERIFIED, import graph). Result: an unused applied table/RPC, still executable by any authenticated owner. A closure recorded in one is invisible to the other.

### Numbering collisions (VERIFIED)
202611270023 (migrations/parent_quick_signals vs candidates/provider_verification); 202611270026 (class_announcements, provider_verified_list); 202611290034 (coach_plus_p5, teaching_path); 202611300075 (account_closure, account_requests). Hosted versions are apply timestamps, not filenames, and apply order differs (022 applied after 063-era work, :36). Do not replay by filename without an explicit order.

### Destructive statements (VERIFIED by grep)
- No DROP TABLE/COLUMN or TRUNCATE statement found (079 only blocks truncate, :41-42).
- Present: drop policy/trigger/index if exists then recreate; constraint replacement (070:8-9 trial status; 290034_p5:8 attendance status; 062:2; 290050:179; 140006:22; 160012:86-88; 160014:38); 270025:4 drops function decide_provider_profile(uuid,text,text) and :17-22 drops policies; DELETEs inside scoped functions (e.g. 300077:39, 300074:73, 034_teaching_path:55 prunes old path versions beyond 20).
- Since 11f2e73 the new constraint change is 070 only; it widens statuses.

### RLS
- All tables added in 070-079 enable RLS (071:21, 072:11,46, 073:18, 074:33, 075:11/10, 076:16, 077:11, 078:15, 079:44-46). Policy correctness was not fully reviewed.
- Without RLS: coach_private.roster_scan_usage, roster_imports (150009:5-14) and vision_scan_months (150010:5-9); client roles revoked. Not new. Other script hits use dynamic enable loops (NOT individually verified).
- 078: submit_visitor_request is anon-executable (:51). Abuse/rate limits NOT CHECKED here.

### Behaviour findings in new SQL (VERIFIED)
- HIGH, vs D-15 / 7.2-F1: assistant_save_attendance overwrites saved marks (079 ON CONFLICT DO UPDATE, final loop) within the -3d/+1d window, with no reason. The history trigger takes a reason only from coach.correction_reason (290034_p5:~88-93), so history gets reason NULL. REQUIREMENTS.md:218 needs a reason; :251 says only the coach corrects. tests/staff-assistant-database.test.ts:109-112 approves it. AssistantAttendance.tsx:25 reloads after save; whether the UI invites re-save was not fully read.
- Trial: decide_trial_request(...,'accepted','') needs no proposed or confirmed time, and enrol_trial_child allows any 'accepted' row with no family confirmation (070: decide function; enrol guard). 6.3-F1 says "after required confirmations". The earlier finding is still present in the app.
- Trial/seats: no capacity or hold concept in SQL or src (grep capacity|seats: none). P-02 as worded does not apply to the app; the underlying gap (6.2-F1-T1, 6.2-F3, D-06/D-14) is missing capability. Prototype has batch cap.
- No expiry/cancel state for trials (070:9 status list) vs 6.2-F3.

### Parent app impact
- `git diff --stat 11f2e73 HEAD -- supabase`: 12 files, +798/-3, all under candidates/. No change to supabase/migrations or functions.
- Parent-facing: 074 parent messages (ParentApp.tsx:245 MessageThread; ParentApp +2 lines since baseline). 078 is signed-out visitor to coach. 070-073, 075-077, 079 are coach-side with no new parent grants found; 072 adds an AFTER UPDATE trigger on class_sessions (:62), so a failure there would block reschedules (INFERRED).
- AuthGate.tsx:232 routes coach-module users without an academy through AssistantGate (coach module only).
- Parent tests, hosted advisors, grants on hosted: NOT RUN / NOT CHECKED.
