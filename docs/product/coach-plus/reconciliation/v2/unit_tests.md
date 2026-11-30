> Review evidence from one read-only agent, 30 Nov 2026 (baseline v2). A snapshot, not a decision: see [README](README.md) for what was applied. Findings are from reading unless it says executed.

# Unit test review (tests/*.ts) against the Coach Plus top tier

Read-only review, 30 Nov 2026. All 125 files matching tests/*.ts were opened and read (blank and import lines stripped for reading; imports were checked separately by an import-graph script from App.tsx, index.ts and the two edge function folders). Not read: none. No test was executed (no runner installed), so nothing here is a pass or fail result. tests/component, tests/support and fixtures are out of scope.

Authority: BASELINE.json. Prototype and explicit founder decisions (D-15) first; AI-drafted decisions never override. Absence from the prototype does not make a test obsolete. Paths: tests are /home/claude/parent-plus-/tests/<name>.test.ts; prototype lines are in /home/claude/parent-plus-/docs/product/coach-plus/prototype/src/. Prototype and test line numbers locate evidence; some prototype citations (4.today.js, wrap) point to the relevant function.

## Counts

- ALIGNED: 60
- PARTLY: 32
- OBSOLETE-conflicts-with-top-tier: 0
- TESTS UNWIRED CODE: 14
- NOT COACH PRODUCT: 19

No whole file is obsolete; conflicts are limited to named tests inside PARTLY files. "Aligned" means no conflict found, not full coverage. Some PARTLY rows are PARTLY for missing top-tier fields or an ambiguity; the row says which.

## Clearest conflicts (fix first)

1. staff-assistant-database L109 against founder D-15.
2. trial-requests L18 and trial-requests-candidate L39, L53: accept must hold a place; accepted can expire or cancel.
3. trial-enrolment L21 and candidate L66: parent confirmation before enrolment.
4. p5-database L122, L140; roster-lifecycle L9, L12; parent-database L109: restore and archive behaviour.
5. classes-database L69; class-safety L8; class-share L24; child-card L17, L30; monthly-report MR-03; my-week L22, L30; needs-you L56; overdue-fees L19; overdue-rows L28, L34; class-media L13; fee-reminders L7-L9; holidays HD-02; support-cases-candidate L26.

## Per file

### account-closure-candidate.test.ts
- Verdict: ALIGNED. Steps: 14.3.
- Evidence: Closure request with cancel; wired (account/rules.ts, AccountDataCard). Prototype (a.admin.js:28,30) has a deletion request with "Received · awaiting verification" and no cancel; cancel is additive. Second mechanism exists on the same migration number 202611300075 (DEF-B9).
- Change: Keep. Choose one closure mechanism.

### attendance-excused.test.ts
- Verdict: ALIGNED. Steps: 7.3.
- Tests cited: L32 "EX-06 monthly report does not count excused as held or as missed"; L44 "EX-08 smart defaults never count excused as attended and never suggest excused"
- Evidence: EX-06 leaves excused out of "held"; the prototype card total counts every recorded mark (n2.class.js:47) while its metric excludes excused (4.today.js:32). AMBIGUOUS. EX-08 suggestions are applied only on a coach tap (ClassesScreen.tsx:327), so "Nobody is pre-marked" (7.attend.js:6) holds.
- Change: Keep.

### attendance-history.test.ts
- Verdict: ALIGNED. Steps: 7.3.
- Evidence: Correction with reason and history (7.attend.js:14, founder D-15). The 3-character minimum is stricter.
- Change: Keep.

### attendance-patterns.test.ts
- Verdict: ALIGNED. Steps: 12.1 (adjacent).
- Evidence: 3-in-a-row alert is not a prototype surface; wired in App.tsx:221. Overlaps the check-in rules.
- Change: Keep. Settle one threshold set.

### auth.test.ts
- Verdict: ALIGNED. Steps: 1.1, 1.2, 1.4.
- Evidence: Infrastructure.
- Change: Add weak-password, resend-wait and expired-session cases.

### cancel-reason.test.ts
- Verdict: ALIGNED. Steps: 11.2.
- Evidence: Matches the reason requirement (6.schedule.js:28).
- Change: Keep.

### checkins.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 12.1.
- Tests cited: L14 "CK-01 three or more absences belong to the Attendance alert only, so the two cards never overlap"; L26 "CK-01 an unmarked class inside the run ends it; cancelled and future classes are ignored"
- Evidence: checkins/streakRules.ts is unreachable from App.tsx (so is CheckinsCard). If wired: L14 excludes 3+ absences, but missedTwice (n3.grow.js:43) has no upper bound; L26 lets an unmarked class end the run, the prototype looks only at marked classes (AMBIGUOUS). Requiring the batch name and per-class dismissal differ in detail.
- Change: Decide wire or retire. Reconcile L14 before wiring.

### child-card.test.ts
- Verdict: PARTLY. Steps: 9.1-9.3.
- Tests cited: L17 "CC-03 at most 3 observations, newest first"; L21 "CC-04 "what the class works on next" appears when the coach gives it, trimmed to 120 characters"; L30 "CC-06 too little recorded: says so plainly instead of padding"
- Evidence: L17 caps observations at 3; the prototype card carries all the month's observations (n2.class.js:47-48). L30 does not treat one note as thin; prototype thin = fewer than 2 (n2.class.js:48). L21 "Next in class" is not in the prototype (additive, not by itself a conflict). Name and wording guards remain valid.
- Change: Change L17 and L30 test-first with the code. Add approve, stale-after-change, home-idea and sign-level tests.

### class-announcements.test.ts
- Verdict: ALIGNED. Steps: 12.3.
- Evidence: Rules fit.
- Change: Add unfilled {template}, recipient-count change, duplicate, retry-failed-only (9.business.js:27-28).

### class-announcements-candidate.test.ts
- Verdict: ALIGNED. Steps: 12.3.
- Tests cited: L56 "CA-09 announcements older than 7 days are not shown to parents"
- Evidence: SQL rules on a disposable database. CA-09 7-day expiry is not in the prototype (AMBIGUOUS).
- Change: Keep.

### class-media.test.ts
- Verdict: PARTLY. Steps: 8.3.
- Tests cited: L13 "recognises supported video headers without accepting disguised HEIC images or arbitrary files"
- Evidence: The L13 test asserts a 25 MB video limit in its body (ClassMediaPanel.tsx:65, class-media/model.ts:13); prototype says up to 20 MB (8.updates.js:11). Photo and video limits differ in code, so confirm the intended cap. Consent tests align.
- Change: Move the video boundary to 20 MB with the code.

### class-reminders.test.ts
- Verdict: ALIGNED. Steps: none.
- Evidence: Not in prototype; valid.
- Change: Keep.

### class-safety.test.ts
- Verdict: PARTLY. Steps: 2.2, 7.2.
- Tests cited: L8 "SC-02 blank notes and no notes show nothing"
- Evidence: SC-02 expects nothing when notes are blank or absent. The prototype safety list shows every child, and says "Not provided. This does not mean there are no risks." (n2.class.js:38).
- Change: Require the missing-card state; keep the privacy cases.

### class-share.test.ts
- Verdict: PARTLY. Steps: 7.4, 8.1.
- Tests cited: L9 "CS-01 chips are fixed and short; tapNote joins known ids in order, ignores unknown and duplicates"; L24 "CS-04 the template update has class, date and a count; no child name; fits the limit"; L91 "SPOT-02 everyone already noted today: nobody offered (no repeat pestering)"
- Evidence: L9 fixed quick taps against path sign plus level (n2.class.js wrap; the quick taps are AI-drafted D-C3). L24 requires a present count; recapText (n2.class.js:29) is batch, date, topics, "Bring next time". L91 SPOT-02 is extra (minor). The 500 limit is AI D-C6. Name guard and wa.me tests align.
- Change: Rewrite L24 with the recap change. Add the 1:1 child message and presence recheck.

### classes.test.ts
- Verdict: ALIGNED. Steps: 7.3.
- Evidence: Fits.
- Change: Keep.

### classes-database.test.ts
- Verdict: PARTLY. Steps: 7.3, 11.2.
- Tests cited: L69 "protects timing after attendance; cancellation retains marks and blocks further saves"
- Evidence: L69 keeps marks through cancellation; the prototype refuses to cancel a class with attendance (6.schedule.js:28). Later cancel_class path (p5) is the one to check.
- Change: Keep the history guarantee; test that the app cancel path refuses.

### coach-page.test.ts
- Verdict: ALIGNED. Steps: 4.1.
- Tests cited: L41 "CP-07 the public view carries only whitelisted fields"
- Evidence: Same whitelist note as coach-page-database.
- Change: Keep.

### coach-page-database.test.ts
- Verdict: ALIGNED. Steps: 4.1.
- Tests cited: L56 "CP-06/07 publish gives a 64-character token; the public read returns only the whitelist, signed out"
- Evidence: Verified gate and private-field whitelist fit. The whitelist omits batches, open seats and fee, which the prototype page shows (n3.grow.js:9-17). AMBIGUOUS whether they arrive by another route.
- Change: Keep; when seats and fee are added, extend the whitelist deliberately.

### coach-page-text-screening-candidate.test.ts
- Verdict: ALIGNED. Steps: 4.1.
- Evidence: SQL rules on a disposable database. Hardening.
- Change: Keep.

### coach-plus-baseline.test.ts
- Verdict: ALIGNED. Steps: governance.
- Evidence: Infrastructure.
- Change: Keep.

### coach-plus-name.test.ts
- Verdict: ALIGNED. Steps: governance.
- Evidence: Infrastructure.
- Change: Keep.

### coach-summary.test.ts
- Verdict: ALIGNED. Steps: 10.1.
- Evidence: Fits.
- Change: Keep.

### coach-workflows-database.test.ts
- Verdict: ALIGNED. Steps: 2.4, 6.x.
- Tests cited: L124 "adds existing students atomically and retries without overwriting original membership dates"
- Evidence: Infrastructure and workflows. add_batch_students has no capacity case.
- Change: Add a capacity case.

### config.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Infrastructure.
- Change: Keep.

### crypto.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Infrastructure.
- Change: Keep.

### data-requests.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 14.3.
- Evidence: settings/dataRequests.ts and DataRequestsCard are unreachable. Behaviour ("received, awaiting verification") is close to the prototype.
- Change: Wire or retire. Proves nothing about the app today.

### data-requests-candidate.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 14.3.
- Evidence: account_requests SQL is listed as applied, but its client settings/dataRequests.ts is unreachable.
- Change: Keep while the table exists; settle DEF-B9.

### database.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Tests cited: L123 "saves and updates attendance without duplicates"
- Evidence: Legacy migration 001. L123 updates attendance with no reason through legacy save_attendance; later guard (p5) supersedes it. Not evidence for D-15.
- Change: Keep.

### diagnostics.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 14.2.
- Evidence: Infrastructure.
- Change: Add free-text redaction cases (a.admin.js:32).

### fee-plans.test.ts
- Verdict: PARTLY. Steps: 10.3, 10.5.
- Evidence: AI-drafted v1 calculator (per-class and sibling inputs are not in the prototype). No conflict proven. The prototype has versioned plans and pack, term and camp counting (n3.grow.js:36-38), none tested here. AMBIGUOUS.
- Change: Keep the arithmetic; add versioned-plan and pack counting tests.

### fee-receipts.test.ts
- Verdict: ALIGNED. Steps: 10.2.
- Evidence: Fits (9.business.js:40-43).
- Change: Keep.

### fee-reminders.test.ts
- Verdict: PARTLY. Steps: 10.4.
- Tests cited: L7 "FRM-01 friendly within 7 days"; L8 "FRM-02 polite at 8-21 days"; L9 "FRM-03 kind but clear at 22+ days, no threats"; L10 "FRM-04 none when paid, voided, not due, or due today"
- Evidence: L7-L9 pick a 3-level ladder automatically; the prototype coach chooses Gentle or Just the facts (n3.grow.js:39-40). L10 (nothing unless overdue) is not shown by the prototype (AMBIGUOUS).
- Change: Replace the ladder cases with tone-choice cases.

### feedback-journey.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent journey; valid.
- Change: Keep.

### fees.test.ts
- Verdict: ALIGNED. Steps: 10.1, 10.2.
- Evidence: Fits.
- Change: Add monthly invoice preview.

### fees-database.test.ts
- Verdict: ALIGNED. Steps: 10.1, 10.2.
- Evidence: Fits.
- Change: Add credit note and dispute.

### followups.test.ts
- Verdict: PARTLY. Steps: 12.4.
- Tests cited: L8 "FU-03 the outcome list is fixed"
- Evidence: FU-03 fixes a list that includes "Done"; the prototype outcomes are "Paid, recorded", "Parent replied", "No longer needed" (9.business.js:29-30). No paid-with-balance refusal.
- Change: Treat "Done" as AI-added (AMBIGUOUS). Add the balance guard.

### followups-candidate.test.ts
- Verdict: ALIGNED. Steps: 12.4.
- Evidence: SQL rules on a disposable database. No successful close with "Done" is asserted (lines 29 and 35 expect refusal after closing or for outsiders), so no conflict is asserted here. No paid-with-balance refusal is tested (9.business.js:30).
- Change: Add the balance guard case.

### g6-rules.test.ts
- Verdict: PARTLY. Steps: 12.1, 13.2, 14.3.
- Tests cited: L26 "KC-04 sending needs the coach-approved text and uses the family message function"
- Evidence: Check-in sends in-app send_family_message; the prototype opens WhatsApp (n3.grow.js:45). Wired. Attendance rate fits, but only that report. Closure cancel is additive.
- Change: Method difference: AMBIGUOUS whether in-app is acceptable (mock WhatsApp sets experience, not method).

### holidays.test.ts
- Verdict: PARTLY. Steps: 6.4.
- Evidence: Same HD-02 conflict. No affected-class preview or cancellation (6.schedule.js:18-19; DEF-A7).
- Change: Add preview and cancel tests.

### holidays-candidate.test.ts
- Verdict: PARTLY. Steps: 6.4.
- Evidence: SQL rules on a disposable database. HD-02 accepts any date 2000-2100; prototype requires today or later (6.schedule.js:19).
- Change: Add the past-date refusal.

### instructor.test.ts
- Verdict: ALIGNED. Steps: 13.3.
- Evidence: Fits.
- Change: Keep.

### learning-context-database.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: none.
- Evidence: Candidate 202611180021 is not in the applied list.
- Change: Keep.

### learning-feedback-context.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: none.
- Evidence: learning/feedbackContext.ts is unreachable.
- Change: Keep.

### login-academy-isolation-database.test.ts
- Verdict: ALIGNED. Steps: 1.3.
- Tests cited: L244 "AI-06 an unverified account cannot create an academy by function or direct insert"; L360 "AI-09 an unverified account cannot read protected academy records, even ones it owns"
- Evidence: Two it.fails record known gaps; they are not passes.
- Change: Keep; close the gaps.

### login-verified-email-candidate.test.ts
- Verdict: ALIGNED. Steps: 1.2.
- Evidence: SQL rules on a disposable database. Fits.
- Change: Keep.

### makeup-classes.test.ts
- Verdict: PARTLY. Steps: 11.4.
- Tests cited: L10 "MK-01/08 candidates: excused students of held classes and every member of cancelled classes in the last 45 days; nothing else"
- Evidence: Candidates limited to excused or cancelled; same D-11 ambiguity. Free-text time; no capacity check.
- Change: As above.

### makeup-classes-candidate.test.ts
- Verdict: PARTLY. Steps: 11.4.
- Tests cited: L35 "MK-02 absent, present, a held class without an excused mark, a blank or over-long time are refused"
- Evidence: SQL rules on a disposable database. MK-02 refuses an absent child; the sample eligible child k1 was Absent (2.data.js:18). D-11 is open, so AMBIGUOUS.
- Change: Do not change until D-11 is settled. Add capacity (6.schedule.js:34) and existing-class slot.

### migration-bundle.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Infrastructure.
- Change: Keep.

### monthly-report.test.ts
- Verdict: PARTLY. Steps: 9.1-9.3.
- Tests cited: L10 "MR-03 includes up to 3 newest coach notes of that month"; L22 "MR-12 only present/late count as attended; unknown statuses are ignored"
- Evidence: MR-03 caps at 3 (prototype: all). MR-12 excused exclusion differs from card total (AMBIGUOUS).
- Change: Change MR-03 with child-card.

### my-week.test.ts
- Verdict: PARTLY. Steps: 6.1.
- Tests cited: L22 "MW-02 overlap inside one academy is not a cross-academy clash"; L30 "MW-03 cancelled classes are shown as cancelled"
- Evidence: L22 same-academy overlap is not a clash; prototype flags any overlap (n3.grow.js:27). L30 shows cancelled classes; prototype leaves them out (n3.grow.js:26). Privacy test L36 aligns.
- Change: Update both; add own slots and under-30-minute travel warning.

### national-holidays.test.ts
- Verdict: ALIGNED. Steps: 6.3, 6.4.
- Tests cited: L10 "HC-05 hint never cancels anything, only prompts"
- Evidence: Hint data, not in prototype; valid.
- Change: Keep.

### native-accessibility.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Infrastructure.
- Change: Keep.

### needs-you.test.ts
- Verdict: PARTLY. Steps: 7.1.
- Tests cited: L56 "observation recorded exactly 7 days ago at 23:30 UTC (next day in Asia/Kolkata) counts as recent"
- Evidence: A note exactly 7 days old counts as recent; prototype needs date > TODAY-7 (4.today.js:5). It uses recorded observations, the prototype published updates (AMBIGUOUS).
- Change: Move the boundary with the code.

### needs-you-service.test.ts
- Verdict: ALIGNED. Steps: 7.1.
- Evidence: Loader behaviour fits.
- Change: Add the other queues.

### observations.test.ts
- Verdict: ALIGNED. Steps: 8.3.
- Evidence: Fits.
- Change: Keep.

### observations-database.test.ts
- Verdict: ALIGNED. Steps: 8.3.
- Evidence: Locked recipients fit.
- Change: Keep.

### overdue-fees.test.ts
- Verdict: PARTLY. Steps: 7.1, 10.1.
- Tests cited: L19 "AC-05 ended enrolment, AC-06 archived student, AC-12 due today, AC-13 voided are all excluded"
- Evidence: Excludes archived or ended-enrolment debts; prototype counts every overdue invoice (4.today.js:8; 2.data.js:34).
- Change: Count them, or record a founder decision.

### overdue-rows.test.ts
- Verdict: PARTLY. Steps: 7.1, 10.1.
- Tests cited: L28 "excludes: due today, future, zero or negative balance, voided, archived, ended, not yet started, unknown enrolment"; L34 "keeps an enrolment that ends today and drops one that ended yesterday"
- Evidence: Same exclusion.
- Change: As above.

### p5-database.test.ts
- Verdict: PARTLY. Steps: 7.3, 11.2, 12.5.
- Tests cited: L122 "RST-DB-02 restore reports how many parent connections are still active"; L140 "RST-DB-05 a batch with an upcoming scheduled class cannot be archived"
- Evidence: L122 restore leaves parent connections active; prototype: "Parent access stays off until a new approval" (5.roster.js:32; archive sets Not invited). L140 refuses to archive a batch with an upcoming class; prototype archives and cancels those classes (5.roster.js:11). Other correction and cancel guards align.
- Change: Change L122 and L140 test-first. Add pause, transfer, trial states.

### parent-attendance-contract.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### parent-attendance-projection.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app, candidate SQL; valid.
- Change: Keep.

### parent-database.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 5.5, 8.4.
- Tests cited: L99 "archive revokes outstanding invites, rejects first claims and preserves existing approved text history"; L109 "archive does not erase connected family history or break exact claim retry"
- Evidence: Mostly parent app. Conflict inside: L109 keeps the connected feed after archive; prototype archive turns parent access off (5.roster.js:32).
- Change: Revisit L109 with p5 L122.

### parent-identity-database.test.ts
- Verdict: ALIGNED. Steps: 5.5.
- Evidence: Fits.
- Change: Keep.

### parent-messages.test.ts
- Verdict: ALIGNED. Steps: 12.2.
- Evidence: No-delivery-claim wording is fine; prototype also shows Queued, Sent, Failed and Retry (9.business.js:19-21).
- Change: Add those states if delivery is tracked.

### parent-messages-candidate.test.ts
- Verdict: PARTLY. Steps: 12.2.
- Tests cited: L45 "MS-06 report works for both sides; the other side cannot read reports"
- Evidence: SQL rules on a disposable database. L45 report stores a report but opens no support case; prototype A.report opens one (9.business.js:23; DEF-B2). Ended-enrolment block untested (DEF-B4).
- Change: Extend, do not weaken.

### parent-model.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### parent-quick-signals-candidate.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### parent-reactions.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### parent-reactions-candidate.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### parent-unseen.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### photos.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Infrastructure.
- Change: Keep.

### progress-timeline.test.ts
- Verdict: NOT COACH PRODUCT. Steps: 8.4.
- Evidence: Parent app; valid.
- Change: Keep.

### provider-listing-database.test.ts
- Verdict: PARTLY. Steps: 4.3.
- Evidence: Listing has title, description, sport, age, location, price. Missing capacity (not below enrolment), required trial terms, cancellation policy (a.admin.js:7). Locked acceptance may depend on the fields.
- Change: Additive tests; the "Sport" label needs a separate decision.

### provider-verification-database.test.ts
- Verdict: PARTLY. Steps: 2.3.
- Evidence: Requires photo ID and qualification; states draft, pending, rejected, verified. Prototype has Under review, Expired, Suspended too (a.admin.js:2; b.shell.js:34). Missing states, not a proven contradiction.
- Change: Add the states.

### quick-start.test.ts
- Verdict: ALIGNED. Steps: 2.1.
- Evidence: Fits (n3.grow.js:4).
- Change: Add the duplicate class name refusal.

### quick-start-wiring.test.ts
- Verdict: ALIGNED. Steps: 2.1.
- Evidence: Fits.
- Change: Keep.

### repeating-classes.test.ts
- Verdict: ALIGNED. Steps: 6.3.
- Tests cited: L13 "RC-02 skips national holidays with their name (Christmas 2026-12-25 is a Friday)"
- Evidence: One weekday for 1-12 weeks; prototype picks weekdays and an end date with preview, and invalidates a stale preview (6.schedule.js:13-17). RC-02 auto-skips national holidays; the prototype skips academy holidays only (AMBIGUOUS).
- Change: Add multi-weekday, end date, stale preview.

### report-data.test.ts
- Verdict: ALIGNED. Steps: 13.2.
- Evidence: reports/data.ts is live through holidays/rules.ts. Infrastructure.
- Change: Keep.

### report-service.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.2.
- Evidence: reports/reportService.ts unreachable.
- Change: Wire or retire.

### reports-export.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.2.
- Tests cited: L6 "RP-01 three reports each with a one-line definition"
- Evidence: reportRules.ts unreachable. If wired: 3 reports against 4 (Communication missing); Enrolment lacks State (a.admin.js:19-23). It is the only formula-neutralising test.
- Change: Prefer wiring; add Communication.

### reviewed-feedback-database.test.ts
- Verdict: ALIGNED. Steps: 8.3.
- Evidence: Consent, immutable snapshots, group media. Fits.
- Change: Keep.

### roster.test.ts
- Verdict: ALIGNED. Steps: 2.4, 12.5.
- Evidence: Fits.
- Change: Add capacity cases.

### roster-lifecycle.test.ts
- Verdict: PARTLY. Steps: 12.5.
- Tests cited: L6 "RST-APP-01 no linked parents: says history is back and invites need re-issuing"; L9 "RST-APP-02 linked parents: says how many connections are active again, singular and plural"; L12 "RST-APP-03 archive refusal explains the upcoming classes; restore refusal explains the name clash; other errors fall back"
- Evidence: L9 says connections are active again after restore (conflicts 5.roster.js:32). L12 expects batch archive refused for upcoming classes (conflicts 5.roster.js:11). L6 history/re-invite message aligns for the no-parent case. END-APP-04 one-year cap is stricter.
- Change: Change L9 and L12 with p5. Add end date before marked attendance.

### roster-scan-database.test.ts
- Verdict: ALIGNED. Steps: 2.4.
- Evidence: Reviewed import and quota.
- Change: Keep.

### roster-scan-handler.test.ts
- Verdict: ALIGNED. Steps: 2.4.
- Evidence: Fits; infrastructure.
- Change: Keep.

### roster-scan-model.test.ts
- Verdict: ALIGNED. Steps: 2.4.
- Evidence: Fits.
- Change: Keep.

### safety-notes.test.ts
- Verdict: ALIGNED. Steps: 2.2.
- Evidence: Fits the note subset.
- Change: Keep.

### safety-notes-candidate.test.ts
- Verdict: ALIGNED. Steps: 2.2.
- Evidence: SQL rules on a disposable database. One note per child. Prototype card also has emergency contact, pick-up and parent consent (n2.class.js:39-41).
- Change: Add those fields as new tests.

### schedule-changes.test.ts
- Verdict: ALIGNED. Steps: 6.4, 11.2.
- Evidence: Fits.
- Change: Keep.

### schedule-notice.test.ts
- Verdict: ALIGNED. Steps: 11.2, 11.3.
- Evidence: Message composition only. The prototype sends nothing until the coach chooses; these tests do not show send timing.
- Change: Add a test that no notice goes out unchosen.

### security-hardening-candidate.test.ts
- Verdict: ALIGNED. Steps: 4.1, infra.
- Evidence: SQL rules on a disposable database. Permission hardening.
- Change: Keep.

### signal-attendance.test.ts
- Verdict: ALIGNED. Steps: 7.3.
- Evidence: Not in prototype; tap-to-apply, does not pre-mark.
- Change: Keep.

### smart-defaults.test.ts
- Verdict: ALIGNED. Steps: 7.3.
- Evidence: Not in prototype; wired as a tap-to-apply suggestion.
- Change: Keep.

### spotlight.test.ts
- Verdict: ALIGNED. Steps: 7.4 (adjacent).
- Evidence: Separate surface. Wrap-up suggestion (up to 3 present children, longest not noticed, n2.class.js:4) is not what this tests.
- Change: Keep.

### staff-assistant-database.test.ts
- Verdict: PARTLY. Steps: 13.1, 7.3.
- Tests cited: L109 "re-marking with the new revision works; a stale revision saves nothing"
- Evidence: L109 "re-marking with the new revision works" changes saved marks with no reason. Founder D-15 (REQUIREMENTS.md:253,452) allows only the coach, with reason and history. Top-tier conflict (DEF-B1; DECISIONS_LOG.md:24: assistant saves first marks only). L104 first save and the stale-revision half stay valid. L163 re-saves identical marks and would need review under the fix.
- Change: Replace the re-mark expectation with a refusal; keep the stale-revision assertion.

### staff-assistant-rules.test.ts
- Verdict: ALIGNED. Steps: 13.1.
- Evidence: Fits. Expiry is additive.
- Change: Add the refusal message for changing saved marks.

### superpowers-setup.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Agent tooling.
- Change: Keep.

### support-cases.test.ts
- Verdict: PARTLY. Steps: 14.1, 14.2.
- Tests cited: L8 "SC-02 lists are fixed"; L17 "SC-05 problem text refuses emails, phone numbers and token-like strings"
- Evidence: L8 fixes the outcome list (no free reason). L17 refuses text with contacts or tokens; prototype redacts emails, numbers, known names and tokens (a.admin.js:32). Same safety aim, different experience (AMBIGUOUS). No name case, no failed urgent alert "call 112" case (a.admin.js:35).
- Change: Add those cases.

### support-cases-candidate.test.ts
- Verdict: PARTLY. Steps: 14.1.
- Tests cited: L26 "SC-03 closes only with a listed outcome, once"
- Evidence: SQL rules on a disposable database. L26 closes once with a listed outcome. Prototype closes, reopens, escalates and records appeals, each with a written reason (a.admin.js:36-37). "Once" blocks reopen.
- Change: Keep permission and listed-input guards; add reopen, escalate, appeal; restate L26.

### teaching-path.test.ts
- Verdict: ALIGNED. Steps: 3.1-3.3.
- Evidence: Fits. No test for the four questions (n1.path.js:21) or the promise-wording block on approval (n1.path.js:64-65; DEF-A9).
- Change: Add both.

### teaching-path-candidate.test.ts
- Verdict: ALIGNED. Steps: 3.2, 3.3.
- Evidence: SQL rules on a disposable database. Fits.
- Change: Keep.

### teaching-path-store.test.ts
- Verdict: ALIGNED. Steps: 3.2.
- Evidence: Device store; does not cover loading the published path on a new device (DEF-A2).
- Change: Keep.

### teaching-path-sync.test.ts
- Verdict: ALIGNED. Steps: 3.2, 3.3.
- Evidence: Fits.
- Change: Keep.

### trial-enrolment.test.ts
- Verdict: PARTLY. Steps: 5.2-5.4.
- Tests cited: L21 "TE-05/06 canEnrol: accepted, or waitlisted with an accepted seat offer; nothing else"
- Evidence: canEnrol is true for any accepted request without recorded confirmation.
- Change: As above. TE-01 "a proposal holds no place" is consistent: only Accepted holds.

### trial-enrolment-candidate.test.ts
- Verdict: PARTLY. Steps: 5.2-5.4.
- Tests cited: L66 "TE-05 enrol creates student, contact and enrolment atomically and marks enrolled"; L74 "TE-05 a waitlisted request with an accepted seat offer can be enrolled; without a guardian name no contact is made"
- Evidence: SQL rules on a disposable database. L66 enrols straight after accept; prototype requires the parent's confirmation to be recorded (9.business.js:14). L74 allows no guardian name and no contact; prototype enrolment carries the parent and sets Invited.
- Change: Add the confirmation precondition. Add duplicate-child and oldest-first one-offer cases.

### trial-requests.test.ts
- Verdict: PARTLY. Steps: 5.1, 5.2, 5.4.
- Tests cited: L18 "TR-12 accepted wording promises no held seat"
- Evidence: L18 requires wording that acceptance holds no place; same conflict.
- Change: As above.

### trial-requests-candidate.test.ts
- Verdict: PARTLY. Steps: 5.1, 5.2.
- Tests cited: L39 "TR-03 accept records the decision and does NOT enrol anyone or hold a seat"; L53 "TR-05 a waitlisted request can later be accepted; a decided one cannot change"
- Evidence: SQL rules on a disposable database. L39 accept holds no seat; prototype "Accept (holds a place)" and seats() subtracts accepted trials (9.business.js:2,7,12). L53 a decided request cannot change; prototype Accepted can become Expired or Cancelled. L39 no-enrol half stays valid.
- Change: Change the seat and terminal-state expectations; add capacity refusal.

### unwell-notice.test.ts
- Verdict: ALIGNED. Steps: 11.1.
- Evidence: Fits (n3.grow.js:31-34). Wording differs slightly.
- Change: Keep.

### venue-reschedule.test.ts
- Verdict: ALIGNED. Steps: 6.2, 11.3.
- Evidence: Fits the subset.
- Change: Keep.

### venue-reschedule-candidate.test.ts
- Verdict: ALIGNED. Steps: 6.2, 11.3.
- Evidence: SQL rules on a disposable database. Per-batch note. Prototype venue list has slot, rent amount, approval and a 45-day end warning (n3.grow.js:29).
- Change: Add those and the reschedule overlap warning.

### vision-mapping.test.ts
- Verdict: ALIGNED. Steps: 2.4.
- Evidence: Infrastructure.
- Change: Keep.

### vision-quota-database.test.ts
- Verdict: NOT COACH PRODUCT. Steps: -.
- Evidence: Infrastructure.
- Change: Keep.

### visitor-requests.test.ts
- Verdict: PARTLY. Steps: 4.2.
- Tests cited: L7 "VT-02 phone is cleaned to digits with an optional leading +, 10..13 digits"; L10 "VT-02 child name 1..80, a phone, note at most 200"
- Evidence: Same: phone required, no age or parent name.
- Change: As above.

### visitor-requests-candidate.test.ts
- Verdict: PARTLY. Steps: 4.2.
- Tests cited: L24 "VT-02 bad token, wrong length, blank name, bad phone, long note, contact details in text: all return false and store nothing"; L31 "VT-04 limits: 3 per phone per day however it is written, 10 unseen per hour (seen ones free the window), 20 unseen in total"
- Evidence: SQL rules on a disposable database. Phone-based request; prototype asks child name, age 2-17 and parent first name per batch, with trial or waitlist and a duplicate refusal (n3.grow.js:17-19). Collecting a phone is not in the prototype (AMBIGUOUS); missing fields are gaps. L31 limits and verified-only gate remain valid.
- Change: Add age, parent name, batch, waitlist, duplicate.

### web-push.test.ts
- Verdict: ALIGNED. Steps: none.
- Evidence: Not in prototype; valid.
- Change: Keep.

### web-push-candidate.test.ts
- Verdict: ALIGNED. Steps: none.
- Evidence: Not in prototype; valid.
- Change: Keep.

### whatsapp.test.ts
- Verdict: ALIGNED. Steps: 8.1.
- Evidence: Fits.
- Change: Keep.

### workspace-account-eligibility.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller.
- Change: Keep as candidate checks; not product evidence.

### workspace-attendance.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller. If ever wired, L27/L45/L79 let assigned instructors re-mark saved attendance with no reason: check against D-15 first.
- Change: Keep as candidate checks; not product evidence.

### workspace-authorization.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller.
- Change: Keep as candidate checks; not product evidence.

### workspace-feedback.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller.
- Change: Keep as candidate checks; not product evidence.

### workspace-foundation.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller.
- Change: Keep as candidate checks; not product evidence.

### workspace-roster-transactions.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller.
- Change: Keep as candidate checks; not product evidence.

### workspace-staff-lifecycle.test.ts
- Verdict: TESTS UNWIRED CODE. Steps: 13.1 (future).
- Evidence: Workspace candidate SQL; DATABASE_CHANGES.md "Not applied". Private functions, no app caller.
- Change: Keep as candidate checks; not product evidence.

### wrap-up.test.ts
- Verdict: ALIGNED. Steps: 7.1.
- Tests cited: L8 "EQ-01 counts started, unmarked classes today"
- Evidence: End-of-day card counts today only; the prototype queue also counts earlier past classes without attendance (4.today.js). Gap, not shown to conflict.
- Change: Cover older unmarked classes in the queue.

## Important prototype behaviours with no test found in tests/*.ts
Component tests were not reviewed, so some of these may be covered there. "No test found" comes from reading, not from a coverage tool.

- 1.1/1.2: weak password refusal; resend wait.
- 2.1: duplicate class name in quick start. 2.2: emergency contact, pick-up, parent consent.
- 3.1/3.2: four teaching questions; promise-wording block; keep at least one sign per stage.
- 4.2/4.3: visitor age and parent name, waitlist and duplicate refusal; listing capacity, trial terms, cancellation policy.
- 5.2-5.4: accepted trials reduce seats; accept refused when full; parent confirmation; invite and first invoice on enrolment (9.business.js:14); one waitlist offer at a time, oldest first.
- 6.1: own slots, travel warning. 6.2: 45-day venue end warning. 6.3: multi-weekday and stale preview. 6.4: affected-class list and cancellation.
- 7.1: full queue set (parent approvals, failed updates, unread messages, open cases). 7.4: suggest 3 present children; sign levels; voice note.
- 8.1: per-child 1:1 message and presence recheck. 8.3: audience review signature, Scheduled/Failed/Removed states.
- 9.x: approval, invalidation when records change, home idea, sign and level.
- 10.2-10.5: credit note, dispute, invoice preview, versioned fee plan, pack/term/camp count-once and renewal due.
- 11.3: reschedule overlap warning. 11.4: make-up capacity, expiry, existing-class slot.
- 12.2: ended enrolment blocks messaging; report opens a case. 12.3: template placeholder, count recheck, duplicate, retry failed only. 12.4: paid refused while balance remains. 12.5: pause, transfer, leave date before marked attendance.
- 13.1: ownership handover, suspend, assistant may not change saved marks. 13.2: Communication report, State column.
- 14.1: reopen, escalate, appeal, restricted case access, urgent alert failure with "call 112". 14.2: redaction of names and tokens in free text.

## Limits
- Verdicts rest on reading test source and prototype source; nothing was run and the hosted database was not queried. Applied/not applied comes from docs/engineering/DATABASE_CHANGES.md.
- FEATURE_RECONCILIATION.md and AUDIT.md were read only in targeted parts (headings, defect and unwired-code sections); their priority ranking was not reused.
- Reachability is static import analysis; it does not prove a reachable module is visible to users.
